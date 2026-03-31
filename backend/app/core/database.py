from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings

class Database:
    client: AsyncIOMotorClient = None

database = Database()

async def connect_db():
    database.client = AsyncIOMotorClient(settings.MONGODB_URL)
    print(f"✅ Connected to MongoDB: {settings.DATABASE_NAME}")

async def close_db():
    if database.client:
        database.client.close()
        print("🔌 MongoDB connection closed")

def get_db():
    return database.client[settings.DATABASE_NAME]

# Shortcut — use db.users, db.messages, etc. anywhere
class DBProxy:
    def __getattr__(self, name):
        return get_db()[name]

db = DBProxy()
