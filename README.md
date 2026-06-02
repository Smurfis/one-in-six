# One in Six

Play-money dice gambling simulator. There are no payments, withdrawals, or real-money flows. All balances are virtual credits used for gameplay and analytics.

## Stack

- React + Vite frontend
- Node.js + Express backend
- PostgreSQL persistence
- Crypto RNG with `crypto.randomInt`
- RTP simulator and API tracking

## Quick Start

1. Start PostgreSQL:

```bash
docker compose up -d postgres
```

2. Copy `server/.env.example` to `server/.env`.
3. Install dependencies:
```bash
npm install
npm run install:all
```

4. Start both apps:

```bash
npm run dev
```

Frontend: `http://localhost:5173`

Backend: `http://localhost:4000`

## API

Use `X-Session-Token` from `POST /api/auth/demo` for authenticated gameplay requests.

- `POST /api/auth/demo` creates or returns a demo user session.
- `GET /api/me` returns the current user.
- `POST /api/bet` starts a round and deducts the bet.
- `POST /api/roll` rolls server-side crypto RNG for an active round.
- `POST /api/cashout` pays out an active winning streak.
- `GET /api/rtp` returns aggregate RTP stats.

## RTP Simulation

```bash
npm run simulate -- --rounds=1000000
```

The simulator uses crypto RNG for dice and cashout decisions. It does not use `Math.random()`.
By default it models immediate cashout after the first successful roll, which is the rational baseline for the MVP payout table and targets roughly 95% RTP. Use `--cashout-percent=20` to explore lower-frequency cashout behavior.
