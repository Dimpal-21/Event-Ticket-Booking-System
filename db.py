
from pymongo import MongoClient

MONGO_URL = "mongodb://localhost:27017"

client = MongoClient(
    MONGO_URL,
    serverSelectionTimeoutMS=5000
)

db = client["event_booking_db"]

def check_connection():
    try:
        client.admin.command("ping")
        print("MongoDB Connected Successfully!")
        return True
    except Exception as e:
        print("MongoDB Connection Error:", e)
        return False
