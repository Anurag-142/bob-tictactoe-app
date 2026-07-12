# Tic-Tac-Toe — Scalable Multiplayer Game

A real-time, multi-player Tic-Tac-Toe game with dynamic board sizes, accessible via
**Web (React + Bootstrap)** and **Mobile (React Native / Expo)**, powered by a
**Node.js + Express + Socket.IO** backend and **SQLite** database.

---

## Architecture Overview

```
WEB (React + Vite)        MOBILE (React Native / Expo)
        │                          │
        └────────── HTTPS / WSS ───┘
                        │
                  BACKEND (Node.js)
                  Express REST API
                  Socket.IO Hub
                  Game Engine
                        │
                  SQLite (better-sqlite3)
```

> See [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md) for the full architecture
> and [`STEP_BY_STEP_IMPLEMENTATION_GUIDE.md`](STEP_BY_STEP_IMPLEMENTATION_GUIDE.md)
> for detailed module-by-module instructions.

---

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| **Node.js** | 18 LTS or higher | [nodejs.org](https://nodejs.org) |
| **npm** | 9+ | Ships with Node |
| **Expo CLI** | latest | `npm install -g expo-cli` |
| **Android Studio** | optional | for Android emulator |
| **Xcode** | optional (macOS only) | for iOS simulator |

---

## Project Structure

```
Tic-Tac-Toe/
├── BACKEND/               Node.js + Express + Socket.IO server
│   ├── db/                SQLite connection + migrations
│   ├── src/
│   │   ├── auth/          Auth service (bcrypt + JWT)
│   │   ├── game/          Pure game engine (board, turns, win/draw)
│   │   ├── middleware/    JWT authenticate middleware
│   │   ├── routes/        Express route definitions
│   │   ├── services/      Game service + score service
│   │   └── sockets/       Socket.IO event handlers
│   ├── __tests__/         Unit + integration tests
│   └── server.js          Entry point
│
├── Prog-Files/
│   ├── WEB/               React + Vite + Bootstrap web client
│   │   └── src/
│   │       ├── components/ Board, Cell, GameOverOverlay, ProtectedRoute
│   │       ├── context/    AuthContext
│   │       ├── hooks/      (useAuth via context)
│   │       ├── pages/      Login, Register, Dashboard, Game
│   │       └── services/   api.js, socketService.js
│   │
│   └── MOBILE/            React Native + Expo mobile client
│       └── src/
│           ├── components/ Board
│           ├── context/    AuthContext
│           ├── screens/    Login, Register, Dashboard, Game
│           └── services/   api.js, socketService.js, config.js
│
├── IMPLEMENTATION_PLAN.md
├── STEP_BY_STEP_IMPLEMENTATION_GUIDE.md
└── IMPLEMENTATION_TASKS.md
```

---

## Environment Variables

### `BACKEND/.env`

| Variable | Example | Description |
|---|---|---|
| `PORT` | `4000` | HTTP server port |
| `JWT_SECRET` | `changeme_32chars` | Secret for signing JWTs — **change in production** |
| `DB_PATH` | `./db/tictactoe.db` | Path to the SQLite file |

### `Prog-Files/WEB/.env`

| Variable | Example | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:4000/api` | Backend REST base URL |
| `VITE_SOCKET_URL` | `http://localhost:4000` | Backend Socket.IO URL |

### `Prog-Files/MOBILE/src/config.js`

Edit `API_URL` and `SOCKET_URL` to point to your machine's LAN IP when testing on
a physical device (e.g., `http://192.168.1.42:4000`).

---

## Quick Start

### 1 — Backend

```bash
cd BACKEND
# create .env if it doesn't exist
echo "PORT=4000" > .env
echo "JWT_SECRET=change_this_to_a_long_random_secret" >> .env
echo "DB_PATH=./db/tictactoe.db" >> .env

npm install
npm run dev
# → Backend listening on port 4000
# → SQLite migrations run automatically on first boot
```

### 2 — Web Frontend

```bash
cd Prog-Files/WEB
# .env is already configured for localhost development
npm install
npm run dev
# → Vite dev server at http://localhost:5173
```

Open `http://localhost:5173` in a browser. Register an account, create a game, and
open a second tab to simulate a second player joining.

### 3 — Mobile (Expo)

```bash
cd Prog-Files/MOBILE
npm install

# Edit src/config.js — replace localhost with your LAN IP if testing on a device
# e.g.: export const API_URL = 'http://192.168.1.42:4000/api';

npx expo start
# Scan the QR code with Expo Go on your phone, or press:
#   a  → Android emulator
#   i  → iOS simulator (macOS only)
```

---

## Running Tests

All tests live in `BACKEND/__tests__/` and use **Jest**.

```bash
cd BACKEND
npm test
```

Expected output:
```
PASS __tests__/board.test.js
PASS __tests__/turnManager.test.js
PASS __tests__/winDetector.test.js
PASS __tests__/auth.integration.test.js
PASS __tests__/socket.integration.test.js

Tests: 37 passed, 37 total
```

### Test Coverage

| File | What it tests |
|---|---|
| `board.test.js` | Board creation for 2, 3, 5 players; symbol assignment; error on invalid count |
| `turnManager.test.js` | Round-robin turn cycling, wrap-around, `isPlayerTurn` accuracy |
| `winDetector.test.js` | Win in all 4 directions, draw detection, last-cell win edge case |
| `auth.integration.test.js` | Register, duplicate user, login, wrong password, missing/expired token |
| `socket.integration.test.js` | JWT connect/reject, join-game, board-update broadcast, wrong-turn error, win sequence |

---

## Gameplay Rules

| Rule | Value |
|---|---|
| Minimum players | 2 |
| Maximum players | 8 |
| Board size | `(playerCount + 1) × (playerCount + 1)` |
| Win condition | `playerCount` consecutive marks in any row, column, or diagonal |
| Turn order | Round-robin, enforced server-side |

---

## Production Considerations

| Concern | Recommendation |
|---|---|
| **Scaling sockets** | Add `@socket.io/redis-adapter` + a Redis instance |
| **Database** | Migrate from SQLite to PostgreSQL when multi-instance deployment is needed |
| **TLS** | Place an nginx reverse proxy in front; terminate HTTPS/WSS there |
| **JWT expiry** | Default 24h; shorten and add refresh tokens for production |
| **Frontend hosting** | `npm run build` in `WEB/` → serve `dist/` from a CDN (Netlify, Vercel) |
| **Secrets** | Use the hosting platform's secret manager; never commit `.env` |
