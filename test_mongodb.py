
from config.db import check_connection

if check_connection():
    print("Database is Ready!")