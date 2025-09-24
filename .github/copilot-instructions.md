# Copilot Instructions for rainwater-smart-city

## Overview
This project is a smart rainwater monitoring dashboard for smart cities, consisting of a Python Flask backend and a modern JavaScript frontend. It collects, analyzes, and visualizes environmental sensor data (temperature, humidity, turbidity, water level) and integrates with OpenWeather and optionally Azure IoT Hub.

## Architecture
- **Backend (`backend/server.py`)**: Flask API server. Handles telemetry ingestion, data persistence (JSON/CSV), weather/forecast integration, and exposes REST endpoints for frontend consumption. Optional Azure IoT Hub forwarding if configured.
- **Frontend (`public/`)**: Static HTML/CSS/JS dashboard. Uses Chart.js for data visualization. Fetches data from Flask API endpoints.
- **Data Storage**: Sensor readings are stored in `backend/data/readings.json` (recent 2000) and `backend/data/readings.csv` (all, for export).

## Key Endpoints
- `/api/telemetry` (POST): Ingests device telemetry (JSON: device_id, temperature, humidity, turbidity, water_level).
- `/api/readings` (GET): Returns recent sensor readings (limit param).
- `/api/latest` (GET): Returns latest reading with tank analysis.
- `/api/weather` (GET): Returns current weather and rain forecast.
- `/api/prediction` (GET): Combines forecast and tank level for overflow advice.
- `/api/export` (GET): Download all readings as CSV.

## Developer Workflows
- **Run backend**: `python backend/server.py` (ensure Flask, Flask-CORS, python-dotenv, requests installed)
- **Frontend**: Open `public/index.html` in browser (served by Flask for API access)
- **Environment**: Configure `.env` in project root for API keys and settings (see `server.py` for required vars)
- **Testing**: No formal test suite; test via API calls and dashboard UI

## Conventions & Patterns
- All API endpoints are under `/api/` except static files
- Sensor data is always timestamped UTC ISO format
- Tank level is analyzed as percent of `TANK_CAPACITY` (from `.env`)
- Weather/rainfall uses OpenWeather API (API key required)
- Azure IoT Hub integration is optional and auto-detected
- Frontend uses Chart.js and Tailwind via CDN

## Integration Points
- **OpenWeather**: Requires `OPENWEATHER_API_KEY` in `.env`
- **Azure IoT Hub**: Requires `AZURE_IOT_HUB_DEVICE_CONNECTION_STRING` in `.env` and `azure-iot-device` package

## Examples
- To POST telemetry: `curl -X POST http://localhost:5000/api/telemetry -H "Content-Type: application/json" -d '{"device_id":"esp32-01","temperature":25,"humidity":70,"turbidity":10,"water_level":300}'`
- To fetch readings: `GET /api/readings?limit=50`

## References
- Backend logic: `backend/server.py`
- Frontend: `public/index.html`, `public/script.js`, `public/style.css`
- Data: `backend/data/readings.json`, `backend/data/readings.csv`

---
For more details, see code comments in `server.py` and UI logic in `script.js`.