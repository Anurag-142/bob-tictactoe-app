# Tic-Tac-Toe Scalable Game — Implementation Plan

> **Planning document only.** No schema, SQL, API contracts, or implementation code is included.

---

## 1. Solution Overview

### Objective
Build a scalable, multi-player Tic-Tac-Toe–style game with dynamic board sizing,
accessible from both web and mobile, with secure user authentication and real-time
session tracking.

### Scope
| In Scope | Out of Scope |
|---|---|
| User login / logout | Social / OAuth login |
| Dynamic board creation (2+ players) | AI / bot opponents |
| Real-time game loop via WebSockets | Spectator mode |
| Win / draw detection | Game replays |
| Score dashboard | Payment or subscription |
| Cross-platform: Web + Mobile | Push notifications (post-MVP) |

### Users
| Role | Description |
|---|---|
| **Player** | End-user who registers, logs in, and plays games |
| **System Admin** | Backend maintainer with direct database / server access |

### Functional Requirements
1. **Authentication** — Register, log in, log out with session management.
2. **New Game** — Select number of players; system derives board size and win length.
3. **Dynamic Board Rendering** — Board dimensions and cell count adapt to player count.
4. **Round-Robin Turns** — Players take turns in order; server enforces turn sequence.
5. **Win / Draw Detection** — Server checks rows, columns, and diagonals after every move.
6. **Score Tracking** — Wins, losses, and draws are persisted and displayed per player.

### Non-Functional Requirements
- **Responsive UI** — Works on desktop browsers and mobile screen sizes.
- **Secure Passwords** — Passwords hashed with a strong one-way algorithm; tokens signed.
- **Lightweight Backend** — Single Node.js process; game logic kept stateless where possible.
- **Portable Deployment** — SQLite as the MVP database; no external DB service required.
- **Real-Time** — Moves broadcast to all players in a room with minimal latency.

### Assumptions
| # | Assumption |
|---|---|
| A | Board size = `(N + 1) × (N + 1)` where N = number of players |
| B | Win condition = N consecutive marks in any row, column, or diagonal |
| C | Minimum 2 players per game |
| D | SQLite is sufficient for MVP load |
| E | Each game session maps to a dedicated Socket.IO room |

---

## 2. High-Level Architecture

### Architecture Diagram

```
┌──────────────────────┐        ┌──────────────────────┐
│   WEB (React +       │        │  MOBILE (React Native │
│   Bootstrap)         │        │  / Capacitor)         │
│                      │        │                        │
│  Auth Pages          │        │  Auth Screens          │
│  Game Board          │        │  Game Board            │
│  Dashboard           │        │  Dashboard             │
└────────┬─────────────┘        └──────────┬─────────────┘
         │  HTTPS / WSS                     │  HTTPS / WSS
         └──────────────────┬───────────────┘
                            ▼
              ┌─────────────────────────┐
              │   BACKEND               │
              │   Node.js + Express     │
              │   + Socket.IO           │
              │                         │
              │  ┌───────────────────┐  │
              │  │  REST API Layer   │  │
              │  │  /auth  /games    │  │
              │  │  /scores          │  │
              │  └────────┬──────────┘  │
              │           │             │
              │  ┌────────▼──────────┐  │
              │  │  Game Engine      │  │
              │  │  Board · Turns    │  │
              │  │  Win Detection    │  │
              │  └────────┬──────────┘  │
              │           │             │
              │  ┌────────▼──────────┐  │
              │  │  Socket.IO Hub    │  │
              │  │  Rooms · Events   │  │
              │  └───────────────────┘  │
              └────────────┬────────────┘
                           │  SQL (better-sqlite3)
                           ▼
              ┌─────────────────────────┐
              │   DATABASE              │
              │   SQLite                │
              │                         │
              │  users · games          │
              │  moves · scores         │
              └─────────────────────────┘
```

### Web / Mobile → Backend → Database Interaction
- Clients communicate with the backend over **HTTPS** for REST calls (auth, game setup,
  score retrieval) and over **WSS** (WebSocket Secure) for real-time game events.
- The backend is the single source of truth; clients never write directly to the database.
- All game-state mutations flow through the Game Engine before being persisted.

### Real-Time Turn Broadcast Lifecycle (Socket.IO)
```
Player A places move
      │
      ▼
Client emits  "move"  event → Backend Socket.IO Hub
      │
      ▼
Hub delegates to Game Engine (validate turn, apply move)
      │
      ├─► Win / draw detected?
      │       └─► Emit  "game-over"  to room; persist result + scores
      │
      └─► Turn continues?
              └─► Emit  "board-update"  to room (new board state + next player)
```

---

## 3. Component Design

### Frontend (Web — `WEB/`)
| Responsibility | Notes |
|---|---|
| Authentication UI | Login / register forms; JWT stored in memory or secure storage |
| Game Lobby | Create game (select player count), join existing game |
| Dynamic Board Component | Renders an N×N grid; cell click dispatches a move event |
| Turn Indicator | Highlights whose turn it is; disables input for non-active players |
| Game-Over Overlay | Announces winner or draw; offers rematch / exit |
| Dashboard / Scoreboard | Fetches and displays scores; lists active / past games |
| Socket.IO Client | Connects to room on game start; handles board-update / game-over |

### Frontend (Mobile — `MOBILE/`)
- Mirrors Web functionality built with **React Native** screens (or Capacitor-wrapped
  React pages).
- Touch-optimised board cells; responsive layouts for small viewports.
- Shares game logic types / utilities with the Web layer where possible.

### Backend (`BACKEND/`)
| Responsibility | Notes |
|---|---|
| **Auth Module** | Register, login, logout; password hashing; JWT issuance and verification |
| **Game Engine** | Derives board dimensions, initialises state, validates and applies moves |
| **Win / Draw Detector** | Runs after each move; checks all win vectors for the active player |
| **Turn Manager** | Maintains ordered player list; advances turn index in round-robin order |
| **Socket.IO Hub** | Manages rooms; routes events; broadcasts board state to room members |
| **Score Service** | Reads and writes cumulative win/loss/draw counts per player |
| **REST API** | Express routes for auth, game lifecycle, and score queries |

### Database (`BACKEND/db/`)
| Responsibility | Notes |
|---|---|
| Persist users and hashed credentials | Queried only by Auth Module |
| Store game sessions and board state | JSON-serialised board stored per game row |
| Record every move with timestamps | Enables audit trail and potential replay |
| Maintain score aggregates | Updated transactionally on game-over |

---

## 4. Folder Structure

```
Tic-Tac-Toe/
├── IMPLEMENTATION_PLAN.md       ← This document
│
├── WEB/                         ← React + Bootstrap web client
│   ├── public/                  ← Static assets (favicon, index.html)
│   └── src/
│       ├── components/          ← Reusable UI components (Board, Cell, Modal)
│       ├── pages/               ← Route-level pages (Login, Lobby, Game, Dashboard)
│       ├── hooks/               ← Custom React hooks (useSocket, useAuth, useGame)
│       ├── services/            ← Axios/fetch wrappers for REST API calls
│       └── context/             ← React context providers (AuthContext, GameContext)
│
├── MOBILE/                      ← React Native or Capacitor mobile client
│   └── src/
│       ├── screens/             ← Screen-level components (LoginScreen, GameScreen)
│       ├── components/          ← Mobile-specific UI components
│       ├── hooks/               ← Shared or mobile-specific hooks
│       └── services/            ← API and socket service wrappers
│
└── BACKEND/                     ← Node.js + Express + Socket.IO server
    ├── src/
    │   ├── auth/                ← Registration, login, JWT helpers
    │   ├── game/                ← Board engine, turn manager, win detector
    │   ├── sockets/             ← Socket.IO event handlers and room management
    │   ├── routes/              ← Express route definitions (/auth, /games, /scores)
    │   ├── middleware/          ← JWT verification, error handler
    │   └── services/            ← Score service, utility helpers
    ├── db/
    │   ├── database.js          ← SQLite connection and initialisation
    │   └── migrations/          ← Sequential schema migration scripts
    └── server.js                ← Entry point; mounts Express + Socket.IO
```

### Folder Responsibility Summary
| Folder | Owns |
|---|---|
| `WEB/src/pages` | Route-level view composition |
| `WEB/src/components` | Stateless, reusable UI pieces |
| `WEB/src/hooks` | Side-effect logic (socket, auth state) |
| `WEB/src/services` | All outbound HTTP and WebSocket calls |
| `MOBILE/src/screens` | Mobile navigation targets |
| `BACKEND/src/auth` | Identity and session concerns |
| `BACKEND/src/game` | Pure game logic — no I/O dependencies |
| `BACKEND/src/sockets` | Real-time event routing |
| `BACKEND/src/routes` | HTTP surface; thin controllers only |
| `BACKEND/db` | Data access layer; all SQL lives here |

---

## 5. Module Breakdown

### 5.1 Authentication & Session Tracking
- **Register** — Accept username + password; hash password; insert user record.
- **Login** — Verify credentials; issue signed JWT with user ID and expiry.
- **Logout** — Client discards token; optionally server-side token deny-list for MVP.
- **Session Guard** — Middleware validates JWT on every protected route and socket
  connection handshake.
- **Scope** — Auth Module (`BACKEND/src/auth/`) + `AuthContext` on both frontends.

### 5.2 Dynamic Board Engine
- **Board Initialisation** — Given N players, create an `(N+1) × (N+1)` 2-D array
  filled with empty markers.
- **Player Assignment** — Assign a unique symbol or colour to each player (P1–PN).
- **State Serialisation** — Board state serialised to JSON for storage and transmission.
- **Scope** — `BACKEND/src/game/board.js`; Board Component on both frontends.

### 5.3 Turn & Win / Draw Detection
- **Turn Manager** — Circular index over the player list; incremented after each valid move.
- **Move Validation** — Confirm it is the requesting player's turn and the cell is empty.
- **Win Check** — After each move, scan all rows, columns, and both diagonals for N
  consecutive marks belonging to the active player.
- **Draw Check** — If no empty cells remain and no winner is found, declare a draw.
- **Scope** — `BACKEND/src/game/turnManager.js` and `BACKEND/src/game/winDetector.js`.

### 5.4 Dashboard & Scoreboard
- **Active Games List** — REST endpoint returns games where status = `active` and the
  requesting user is a participant.
- **Score Aggregates** — Per-user totals (wins, losses, draws) fetched from the scores
  table.
- **Live Score Update** — On game-over event, socket broadcasts updated scores to the
  room; dashboard refreshes without polling.
- **Scope** — `BACKEND/src/services/scoreService.js`; Dashboard page on both frontends.

---

## 6. Implementation Roadmap

### Phase Overview

```
Phase 1 ── Project Scaffolding & Auth
Phase 2 ── Game Engine & REST API
Phase 3 ── Real-Time Layer (Socket.IO)
Phase 4 ── Frontend — Web Client
Phase 5 ── Frontend — Mobile Client
Phase 6 ── Dashboard & Score Tracking
Phase 7 ── Integration, Testing & Hardening
```

### Phase Detail

| Phase | Description | Effort | Depends On |
|---|---|---|---|
| **1 — Scaffolding & Auth** | Initialise three project roots (WEB, MOBILE, BACKEND); configure linting/formatting; implement register, login, JWT middleware; set up SQLite connection and migrations | Medium | — |
| **2 — Game Engine & REST API** | Build board initialiser, turn manager, and win/draw detector as pure functions; expose REST routes for game creation, move submission, and game status | Medium | Phase 1 |
| **3 — Real-Time Layer** | Integrate Socket.IO server; implement room creation on game start, move events, board-update broadcast, and game-over broadcast | Medium | Phase 2 |
| **4 — Web Frontend** | Build Login, Lobby, Game, and Dashboard pages; wire up Socket.IO client; render dynamic board; handle turn indicators and game-over overlay | Large | Phase 3 |
| **5 — Mobile Frontend** | Replicate Web screens in React Native / Capacitor; ensure touch-optimised layout; share service layer with Web where possible | Large | Phase 3 |
| **6 — Dashboard & Scores** | Implement score persistence on game-over; build score REST endpoint; render scoreboard on Dashboard (web + mobile) | Small | Phase 4, 5 |
| **7 — Integration & Hardening** | End-to-end testing of full game flow; security review (password hashing, JWT expiry, input sanitisation); performance check; deployment documentation | Medium | Phase 6 |

### Effort Key
| Label | Meaning |
|---|---|
| Small | Focused, single-concern work |
| Medium | Multi-file, cross-layer coordination required |
| Large | Full UI + wiring across components and services |

### Critical Path
```
Scaffolding & Auth
      │
      ▼
Game Engine & REST API
      │
      ▼
Real-Time Layer (Socket.IO)
      │
      ├──► Web Frontend ──┐
      │                    ├──► Dashboard & Scores ──► Integration & Hardening
      └──► Mobile Frontend ┘
```

---

*End of Implementation Plan*
