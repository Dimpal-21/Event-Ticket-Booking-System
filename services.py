
from config.db import db
from bson import ObjectId
from datetime import datetime

events_collection = db["events"]

    

def create_event(data):
    title = data.get("title", "").strip()
    description = data.get("description", "").strip()
    venue = data.get("venue", "").strip()
    date = data.get("date")
    time = data.get("time")

    try:
        ticket_price = float(data.get("ticket_price"))
        total_seats = int(data.get("total_seats"))
    except (TypeError, ValueError):
        return False, "Enter valid ticket price and total seats."

    if not title:
        return False, "Event title is required."

    if not venue:
        return False, "Event venue is required."

    if not date:
        return False, "Event date is required."

    if ticket_price < 0:
        return False, "Ticket price cannot be negative."

    if total_seats <= 0:
        return False, "Total seats must be greater than zero."

    event = {
        "title": title,
        "description": description,
        "venue": venue,
        "date": date,
        "time": time,
        "ticket_price": ticket_price,
        "total_seats": total_seats,
        "available_seats": total_seats,
        "created_at": datetime.utcnow()
    }

    try:
        events_collection.insert_one(event)
        return True, "Event created successfully."
    except Exception as e:
        return False, f"Event creation failed: {str(e)}"


def get_all_events():
    events = list(events_collection.find())

    for event in events:
        event["_id"] = str(event["_id"])

    return events
def get_event_by_id(event_id):
    try:
        event = events_collection.find_one({
            "_id": ObjectId(event_id)
        })

        if not event:
            return None

        event["_id"] = str(event["_id"])
        return event

    except Exception:
        return None
def search_events(query):
    query = query.strip()

    if not query:
        return []

    events = list(events_collection.find({
        "$or": [
            {"title": {"$regex": query, "$options": "i"}},
            {"venue": {"$regex": query, "$options": "i"}}
        ]
    }))

    for event in events:
        event["_id"] = str(event["_id"])

    return events
def update_event(event_id, data):
    try:
        result = events_collection.update_one(
            {"_id": ObjectId(event_id)},
            {"$set": data}
        )

        if result.matched_count == 0:
            return False, "Event not found."

        return True, "Event updated successfully."

    except Exception:
        return False, "Invalid event ID."


def delete_event(event_id):
    try:
        result = events_collection.delete_one({
            "_id": ObjectId(event_id)
        })

        if result.deleted_count == 0:
            return False, "Event not found."

        return True, "Event deleted successfully."

    except Exception:
        return False, "Invalid event ID."
