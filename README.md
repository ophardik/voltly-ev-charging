# Voltly — EV Charging Platform

A premium EV charging companion with a CRED-inspired dark UI, 3D battery visualizations, and intelligent charging features.

## Features

### 1. Discover — Find Chargers Near You
- Geolocation with permission handling
- Dark-themed interactive map (CartoDB dark tiles)
- Search by city or address
- Filters: connector type, AC/DC, fast charge (50kW+), search radius
- Horizontal scrolling charger cards with smooth animations

### 2. Calculate — Battery & Target Charge
- 3D animated battery visualization
- Set current SOC, target SOC, battery capacity
- Adjustable charger power (7kW – 350kW)
- Real-time estimates: time, energy, cost, rate

### 3. Compare — Charging Cost Comparison
- Ranks nearby chargers by total charging cost
- Shows time, power, distance, and port availability
- Highlights best price with gold badge

### 4. Live — Real-Time Availability
- Port-level status: available, charging, occupied
- Estimated time until each port is free
- Auto-refresh every 30 seconds
- Pulsing status indicators

### 5. Trip — Journey Planning
- Plan routes with automatic charging stops
- OSRM routing integration
- Stop-by-stop: arrival SOC, charge time, cost, availability
- Google Maps navigation link

## Tech Stack

| Layer    | Technology                                    |
|----------|-----------------------------------------------|
| Frontend | React, TypeScript, Vite, Tailwind, Framer Motion |
| Backend  | Node.js, Express, TypeScript                  |
| Maps     | Leaflet + CartoDB Dark / OpenStreetMap        |
| Data     | Open Charge Map API                           |
| Routing  | OSRM (Open Source Routing Machine)            |

## Prerequisites

- Node.js 18+
- [Open Charge Map API key](https://openchargemap.org/site/develop/api) (free)

## Setup

### Backend

```bash
cd backend
npm install
```

Create `.env`:

```
PORT=3001
OCM_API_KEY=your_api_key_here
CORS_ORIGIN=http://localhost:5173
```

```bash
npm run dev
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/chargers` | Nearby chargers |
| POST | `/api/calculate` | Charging time & cost estimate |
| POST | `/api/compare` | Cost comparison across chargers |
| GET | `/api/availability` | Live port availability |
| POST | `/api/trip` | Trip planning with charging stops |
| GET | `/api/health` | Health check |

## Design

- **Dark premium theme** inspired by CRED
- **3D battery** with CSS perspective transforms
- **Glass morphism** cards with ambient gradient orbs
- **Framer Motion** page transitions and micro-interactions
- **Gold + teal** accent palette

## License

MIT
