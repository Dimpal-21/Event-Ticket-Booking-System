
from django.test import SimpleTestCase
from bookings.services import create_booking


class BookingValidationTests(SimpleTestCase):

    def test_booking_rejects_invalid_quantity(self):
        success, message = create_booking(
            "6b1d743e613ab3f1fd271d89",
            {
                "event_id": "6b1d743e613ab3f1fd271d89",
                "quantity": "abc"
            }
        )

        self.assertFalse(success)
        self.assertEqual(message, "Enter a valid ticket quantity.")

    def test_booking_rejects_zero_quantity(self):
        success, message = create_booking(
            "6b1d743e613ab3f1fd271d89",
            {
                "event_id": "6b1d743e613ab3f1fd271d89",
                "quantity": 0
            }
        )

        self.assertFalse(success)
        self.assertEqual(message, "Ticket quantity must be greater than zero.")

    def test_booking_rejects_negative_quantity(self):
        success, message = create_booking(
            "6b1d743e613ab3f1fd271d89",
            {
                "event_id": "6b1d743e613ab3f1fd271d89",
                "quantity": -2
            }
        )

        self.assertFalse(success)
        self.assertEqual(message, "Ticket quantity must be greater than zero.")
