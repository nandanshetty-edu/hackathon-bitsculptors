import os
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from flask_socketio import SocketIO
from pymongo import MongoClient

# ---------------- CONFIGURATION & SETUP ----------------
print("💧 Initializing Dhara-Grid [Simplified Edition]...")
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

MONGODB_URI = os.getenv("MONGODB_URI")

if not MONGODB_URI:
    print("❌ Missing MONGODB_URI environment variable")
    exit(1)

# ---------------- MONGODB ----------------
client = MongoClient(MONGODB_URI)
db = client.get_database("dhara_grid_final_db")
readings_collection = db.readings
devices_collection = db.devices
print("✅ MongoDB connected.")

# ---------------- FLASK + SOCKETIO ----------------
app = Flask(__name__, static_folder=str(BASE_DIR / "public"), static_url_path="")
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*", async_mode="eventlet")
print("✅ Flask & SocketIO initialized.")

# ---------------- MOCK DEVICE ----------------
if devices_collection.count_documents({}) == 0:
    devices_collection.insert_one({
        "device_id": "TANK_A",
        "address": "Kumta, Karnataka",
        "capacity_liters": 2000,
        "tank_depth_cm": 180.0,
        "catchment_area_sqm": 80
    })

# ---------------- HELPERS ----------------
def serialize_mongo(doc):
    if not doc:
        return {}
    doc = dict(doc)
    doc.pop("_id", None)
    return doc

# ---------------- MOCK DATA EMITTER ----------------
# For testing without Event Hub, simulating ESP32 data
import threading
import time
import random

def mock_device_data():
    while True:
        data = {
            "device_id": "TANK_A",
            "temperature": round(random.uniform(20, 30), 2),
            "humidity": round(random.uniform(40, 60), 2),
            "water_level": round(random.uniform(0, 100), 2),
            "turbidity": round(random.uniform(0, 50), 2),
            "timestamp": datetime.utcnow().isoformat()
        }
        readings_collection.insert_one(data)
        socketio.emit("new_data_arrival", data)
        time.sleep(5)  # simulate new data every 5 seconds

threading.Thread(target=mock_device_data, daemon=True).start()

# ---------------- DASHBOARD ROUTE ----------------
@app.route("/")
def index():
    return send_from_directory(app.static_folder, "index.html")

@app.route("/api/readings")
def get_readings():
    docs = readings_collection.find().sort("timestamp", -1).limit(50)
    return jsonify([serialize_mongo(doc) for doc in docs])

# ---------------- START SERVER ----------------
if __name__ == "__main__":
    print(f"🌍 Dhara-Grid running at http://localhost:5001")
    socketio.run(app, host="0.0.0.0", port=5001)
