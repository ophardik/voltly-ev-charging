# Voltly Mobile

Beautiful React Native (Expo) app for India's EV drivers — with **3D battery animations**, login/signup, and full charging features.

## Features

- **Auth** — Sign up, sign in, secure JWT tokens
- **3D Battery** — Floating Three.js battery with liquid fill animation
- **Map** — Find chargers across India
- **Charge** — Estimate time & cost for your Indian EV
- **Compare** — Rank nearby chargers by price (₹)
- **Live** — Real-time port availability
- **Trip** — Plan routes with charging stops
- **Car Select** — India EV models (Tata, Mahindra, MG, BYD...)

## Setup

```bash
cd mobile
npm install
cp .env.example .env
npm start
```

**API URL** (in `.env`):
- Android emulator: `http://10.0.2.2:3001`
- iOS simulator: `http://localhost:3001`
- Physical device: `http://YOUR_PC_IP:3001`

Start backend first: `cd backend && npm run dev`

## Auth API

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me`
