# Fast Delivery Sample

A simple project with `Angular + FastAPI` to list orders and display routes between Point A (establishment) and Point B (customer) using `OpenStreetMap + Leaflet`.

![Preview](doc/preview.png)

## Project Structure

- `frontend/`: Angular application
- `backend/`: FastAPI backend with SQLite 

## Running the Backend

Install dependencies:

```bash
python3 -m pip install --break-system-packages -r backend/requirements.txt
```

Start the API:

```bash
python3 -m uvicorn app.main:app --reload --port 8000
```

The API runs on `http://127.0.0.1:8000`.

## Running the Frontend

Navigate to the frontend folder and start Angular:

```bash
cd frontend
npm install
npm start
```

The frontend expects the API at `http://localhost:8000`.

## Map and Routing

The frontend uses:

- `Leaflet` for the map
- `OpenStreetMap` as the base map
- `OSRM` to calculate routes

No API key configuration needed for this version.
 

## API Endpoints

- `GET /health` - Health check
- `GET /pedidos` - List all orders
- `GET /pedidos/{id}` - Get order by ID
- `POST /pedidos` - Create new order
- `PATCH /pedidos/{id}/entregar` - Mark order as in delivery
