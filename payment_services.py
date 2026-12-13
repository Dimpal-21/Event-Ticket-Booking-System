
from config.db import db
from django.conf import settings
from bson import ObjectId
from datetime import datetime
import razorpay


payment_orders_collection = db["payment_orders"]
bookings_collection = db["bookings"]
events_collection = db["events"]

# Unique indexes to prevent duplicate payment orders/bookings
payment_orders_collection.create_index(
    "order_id",
    unique=True
)

bookings_collection.create_index(
    "payment_order_id",
    unique=True,
    sparse=True
)


def get_razorpay_client():
    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        raise ValueError("Razorpay API keys are not configured.")

    return razorpay.Client(
        auth=(
            settings.RAZORPAY_KEY_ID,
            settings.RAZORPAY_KEY_SECRET
        )
    )


def create_payment_order(user_id, data):
    event_id = data.get("event_id", "")

    try:
        quantity = int(data.get("quantity"))
    except (TypeError, ValueError):
        return False, "Enter a valid ticket quantity."

    if quantity <= 0:
        return False, "Ticket quantity must be greater than zero."

    try:
        event_object_id = ObjectId(event_id)
        user_object_id = ObjectId(user_id)
    except Exception:
        return False, "Invalid event ID or user ID."

    event = events_collection.find_one({
        "_id": event_object_id
    })

    if not event:
        return False, "Event not found."

    if event.get("available_seats", 0) < quantity:
        return False, "Not enough seats available."

    try:
        ticket_price = float(event["ticket_price"])
        total_price = ticket_price * quantity
        amount_paise = int(round(total_price * 100))
    except (TypeError, ValueError, KeyError):
        return False, "Invalid event ticket price."

    if amount_paise <= 0:
        return False, "Invalid payment amount."

    try:
        client = get_razorpay_client()

        order = client.order.create({
            "amount": amount_paise,
            "currency": "INR",
            "receipt": f"evt_{ObjectId()}"
        })

        payment_orders_collection.insert_one({
            "user_id": user_object_id,
            "event_id": event_object_id,
            "event_title": event["title"],
            "quantity": quantity,
            "ticket_price": ticket_price,
            "total_price": total_price,
            "amount_paise": amount_paise,
            "order_id": order["id"],
            "status": "created",
            "created_at": datetime.utcnow()
        })

        return True, {
            "key_id": settings.RAZORPAY_KEY_ID,
            "order_id": order["id"],
            "amount": amount_paise,
            "currency": "INR",
            "event_title": event["title"],
            "quantity": quantity,
            "total_price": total_price
        }

    except Exception as error:
        print("Razorpay Order Error:", str(error))
        return False, "Unable to create payment order."


def verify_payment(user_id, data):
    try:
        user_object_id = ObjectId(user_id)

        order_id = data.get("razorpay_order_id")
        payment_id = data.get("razorpay_payment_id")
        signature = data.get("razorpay_signature")

        if not order_id or not payment_id or not signature:
            return False, "Payment details are missing."

        payment_order = payment_orders_collection.find_one({
            "order_id": order_id,
            "user_id": user_object_id,
            "status": "created"
        })

        if not payment_order:
            return False, "Payment order not found or already processed."

        client = get_razorpay_client()

        # Verify payment signature on backend
        client.utility.verify_payment_signature({
            "razorpay_order_id": order_id,
            "razorpay_payment_id": payment_id,
            "razorpay_signature": signature
        })

        # Fetch payment details directly from Razorpay
        payment = client.payment.fetch(payment_id)

        if payment.get("order_id") != order_id:
            return False, "Payment order mismatch."

        if payment.get("status") != "captured":
            return False, "Payment is not captured yet."

        if payment.get("amount") != payment_order["amount_paise"]:
            return False, "Payment amount mismatch."

        if payment.get("currency") != "INR":
            return False, "Invalid payment currency."

        # Claim this order so duplicate requests cannot process it
        claim = payment_orders_collection.update_one(
            {
                "_id": payment_order["_id"],
                "status": "created"
            },
            {
                "$set": {
                    "status": "processing",
                    "payment_id": payment_id
                }
            }
        )

        if claim.modified_count == 0:
            return False, "Payment is already being processed."

        # Reserve seats only after payment is verified
        seat_result = events_collection.update_one(
            {
                "_id": payment_order["event_id"],
                "available_seats": {
                    "$gte": payment_order["quantity"]
                }
            },
            {
                "$inc": {
                    "available_seats": -payment_order["quantity"]
                }
            }
        )

        if seat_result.modified_count == 0:
            payment_orders_collection.update_one(
                {"_id": payment_order["_id"]},
                {
                    "$set": {
                        "status": "refund_required"
                    }
                }
            )

            return False, (
                "Payment received, but seats are unavailable. "
                "Refund is required."
            )

        booking = {
            "user_id": user_object_id,
            "event_id": payment_order["event_id"],
            "event_title": payment_order["event_title"],
            "quantity": payment_order["quantity"],
            "ticket_price": payment_order["ticket_price"],
            "total_price": payment_order["total_price"],
            "status": "confirmed",
            "payment_id": payment_id,
            "payment_order_id": order_id,
            "booked_at": datetime.utcnow()
        }

        # Insert booking. Restore seats if insertion fails.
        try:
            booking_result = bookings_collection.insert_one(booking)

        except Exception as error:
            events_collection.update_one(
                {"_id": payment_order["event_id"]},
                {
                    "$inc": {
                        "available_seats": payment_order["quantity"]
                    }
                }
            )

            payment_orders_collection.update_one(
                {"_id": payment_order["_id"]},
                {
                    "$set": {
                        "status": "paid_unbooked"
                    }
                }
            )

            print("Booking Insert Error:", str(error))
            return False, (
                "Payment received, but booking could not be created. "
                "Admin assistance is required."
            )

        # Mark payment order as paid after booking insertion
        payment_orders_collection.update_one(
            {
                "_id": payment_order["_id"],
                "status": "processing"
            },
            {
                "$set": {
                    "status": "paid",
                    "booking_id": booking_result.inserted_id,
                    "paid_at": datetime.utcnow()
                }
            }
        )

        return True, {
            "message": "Payment successful and booking confirmed.",
            "booking_id": str(booking_result.inserted_id),
            "event_title": payment_order["event_title"],
            "quantity": payment_order["quantity"],
            "total_price": payment_order["total_price"],
            "status": "confirmed"
        }

    except razorpay.errors.SignatureVerificationError:
        return False, "Invalid payment signature."

    except Exception as error:
        print("Payment Verification Error:", str(error))
        return False, "Payment verification failed."
