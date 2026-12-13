
from django.test import SimpleTestCase
from events.services import create_event


class EventValidationTests(SimpleTestCase):

    def test_event_requires_title(self):
        success, message = create_event({
            "title": "",
            "venue": "Ahmedabad",
            "date": "2026-12-25",
            "ticket_price": 500,
            "total_seats": 100
        })

        self.assertFalse(success)
        self.assertEqual(message, "Event title is required.")

    def test_event_requires_venue(self):
        success, message = create_event({
            "title": "Tech Conference",
            "venue": "",
            "date": "2026-12-25",
            "ticket_price": 500,
            "total_seats": 100
        })

        self.assertFalse(success)
        self.assertEqual(message, "Event venue is required.")

    def test_event_requires_date(self):
        success, message = create_event({
            "title": "Tech Conference",
            "venue": "Ahmedabad",
            "date": "",
            "ticket_price": 500,
            "total_seats": 100
        })

        self.assertFalse(success)
        self.assertEqual(message, "Event date is required.")

    def test_event_rejects_negative_price(self):
        success, message = create_event({
            "title": "Tech Conference",
            "venue": "Ahmedabad",
            "date": "2026-12-25",
            "ticket_price": -100,
            "total_seats": 100
        })

        self.assertFalse(success)
        self.assertEqual(message, "Ticket price cannot be negative.")

    def test_event_rejects_zero_seats(self):
        success, message = create_event({
            "title": "Tech Conference",
            "venue": "Ahmedabad",
            "date": "2026-12-25",
            "ticket_price": 500,
            "total_seats": 0
        })

        self.assertFalse(success)
        self.assertEqual(message, "Total seats must be greater than zero.")
