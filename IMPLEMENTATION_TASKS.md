# Tic-Tac-Toe — Implementation Task Plan

> **Reference documents:**
> - [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md) — architecture, components, folder structure
> - [`STEP_BY_STEP_IMPLEMENTATION_GUIDE.md`](STEP_BY_STEP_IMPLEMENTATION_GUIDE.md) — detailed instructions per module
>
> **Agent instructions:** Process sub-tasks ONE AT A TIME in order. After completing
> each sub-task, update its status to `[x] done` and add any context notes needed
> by the next sub-task before continuing.

---

## Sub-Task Index

| # | Sub-Task | Status |
|---|---|---|
| 1 | Project Scaffolding & Configuration | [ ] pending |
<!-- DECISIONS: Mobile = React Native + Expo; Web scaffold = Vite + React -->
| 2 | Database Layer (SQLite + Migrations) | [ ] pending |
| 3 | Backend — Auth Module | [ ] pending |
| 4 | Backend — Game Engine (Board, Turns, Win/Draw) | [ ] pending |
| 5 | Backend — REST API Routes | [ ] pending |
| 6 | Backend — Socket.IO Real-Time Layer | [ ] pending |
| 7 | Web Frontend — Foundation (Context, Services, Router) | [ ] pending |
| 8 | Web Frontend — Login & Register Pages | [ ] pending |
| 9 | Web Frontend — Dashboard Page | [ ] pending |
| 10 | Web Frontend — Game Page + Board Component | [ ] pending |
| 11 | Mobile Frontend — Foundation & Auth Screens | [ ] pending |
| 12 | Mobile Frontend — Dashboard & Game Screens | [ ] pending |
| 13 | Unit Tests — Game Engine | [ ] pending |
| 14 | Integration Tests — Auth & Sockets | [ ] pending |
| 15 | Local Run Verification & README | [ ] pending |

---

## Sub-Task 1 — Project Scaffolding & Configuration

### Intent
Create the three project roots (`BACKEND/`, `WEB/`, `MOBILE/`), install all
dependencies, and configure environment files so every subsequent sub-task has a
working, runnable skeleton to build on.

### Expected Outcomes
- `BACKEND/` has `package.json`, all npm packages installed, folder structure
  created, `.env` with `PORT` and `JWT_SECRET`, `nodemon` dev script.
- `WEB/` is a Vite + React project with Bootstrap, `socket.io-client`, `axios`,
  `react-router-dom` installed, and `src/` sub-folders created.
- `MOBILE/` is an Expo React Native project with `socket.io-client`, `axios`,
  `@react-navigation/native` and related packages installed, and `src/` sub-folders
  created.
- A root-level `.gitignore` covers `node_modules/`, `.env`, and build outputs.

### Todo List
1. Create `BACKEND/` folder; run `npm init -y`; install runtime dependencies:
   `express`, `socket.io`, `better-sqlite3`, `bcryptjs`, `jsonwebtoken`, `dotenv`,
   `cors`; install dev dependencies: `nodemon`, `jest`, `supertest`.
2. Create `BACKEND/.env` with `PORT=4000` and a random `JWT_SECRET` string.
3. Create `BACKEND/` internal folder tree:
   `src/auth/`, `src/game/`, `src/sockets/`, `src/routes/`, `src/middleware/`,
   `src/services/`, `db/migrations/`.
4. Create `BACKEND/server.js` as a minimal Express stub that loads `.env`, creates
   an HTTP server, mounts JSON body parser and CORS, and listens on `PORT` (no
   routes yet — just a health-check `GET /` returning `{ status: 'ok' }`).
5. Add `"dev": "nodemon server.js"` and `"start": "node server.js"` scripts to
   `BACKEND/package.json`.
6. Scaffold `WEB/` using Vite React template (`npm create vite@latest WEB -- --template react`).
7. Inside `WEB/`, install: `bootstrap`, `react-router-dom`, `axios`,
   `socket.io-client`.
8. Import Bootstrap CSS in `WEB/src/main.jsx`.
9. Create `WEB/src/` sub-folders: `components/`, `pages/`, `hooks/`, `services/`,
   `context/`.
10. Create `WEB/.env` with `VITE_API_URL=http://localhost:4000/api` and
    `VITE_SOCKET_URL=http://localhost:4000`.
11. Scaffold `MOBILE/` using Expo: `npx create-expo-app MOBILE --template blank`.
12. Inside `MOBILE/`, install: `axios`, `socket.io-client`, `@react-navigation/native`,
    `@react-navigation/stack`, `react-native-screens`, `react-native-safe-area-context`,
    `@react-native-async-storage/async-storage`.
13. Create `MOBILE/src/` sub-folders: `screens/`, `components/`, `hooks/`,
    `services/`, `context/`.
14. Create root `.gitignore` covering `node_modules/`, `*.env`, `dist/`, `build/`,
    `.expo/`.
15. Verify each project starts without errors:
    - `BACKEND/`: `node server.js` → health check responds.
    - `WEB/`: `npm run dev` → Vite dev server starts.
    - `MOBILE/`: `npx expo start` → Expo bundler starts.

### Relevant Context
- Guide Section 1.1–1.5
- Folder structure: Plan Section 4
- Backend entry point: Guide Section 2.1

### Status
[ ] pending

---

## Sub-Task 2 — Database Layer (SQLite + Migrations)

### Intent
Create the SQLite connection singleton and all migration scripts so the database
schema is automatically applied when the server boots. All future modules read/write
through this layer.

### Expected Outcomes
- `BACKEND/db/database.js` opens `db/tictactoe.db`, enables WAL mode, runs
  migrations, and exports the connection.
- Four migration scripts create tables: `users`, `games`, `game_players`, `moves`,
  `scores`.
- A `migrations` tracking table prevents duplicate runs.
- Importing `database.js` from `server.js` auto-applies migrations on startup.

### Todo List
1. Create `BACKEND/db/database.js`:
   - Use `better-sqlite3` to open the file at a path read from `.env`
     (`DB_PATH`, default `./db/tictactoe.db`).
   - Enable WAL journal mode immediately after opening.
   - Create a `migrations` table if it does not exist (columns: `id`, `name`,
     `applied_at`).
   - Read all `.js` files from `db/migrations/` in alphabetical order; for each
     one, check if it is already in the `migrations` table; if not, run it inside
     a transaction and record it.
   - Export the `db` instance.
2. Create `BACKEND/db/migrations/001_create_users.js`:
   - Creates table `users` with columns: `id` (INTEGER PK autoincrement),
     `username` (TEXT unique not null), `password_hash` (TEXT not null),
     `created_at` (TEXT default current timestamp).
3. Create `BACKEND/db/migrations/002_create_games.js`:
   - Creates table `games` with columns: `id` (TEXT PK — a UUID), `player_count`
     (INTEGER), `board_size` (INTEGER), `win_length` (INTEGER), `board_state`
     (TEXT — JSON), `turn_index` (INTEGER default 0), `status`
     (TEXT default 'active'), `winner_id` (INTEGER nullable FK → users),
     `created_at` (TEXT).
4. Create `BACKEND/db/migrations/003_create_game_players.js`:
   - Creates table `game_players` with columns: `game_id` (TEXT FK → games),
     `user_id` (INTEGER FK → users), `player_index` (INTEGER), `symbol` (TEXT).
   - Primary key on `(game_id, user_id)`.
5. Create `BACKEND/db/migrations/004_create_moves_and_scores.js`:
   - Creates table `moves`: `id` (INTEGER PK autoincrement), `game_id` (TEXT FK),
     `user_id` (INTEGER FK), `row` (INTEGER), `col` (INTEGER),
     `placed_at` (TEXT default current timestamp).
   - Creates table `scores`: `user_id` (INTEGER PK FK → users), `wins` (INTEGER
     default 0), `losses` (INTEGER default 0), `draws` (INTEGER default 0).
6. Import `db/database.js` in `BACKEND/server.js` before `app.listen` so migrations
   run at boot.
7. Verify: start the backend, confirm `tictactoe.db` is created, and all five tables
   exist (use SQLite CLI or a DB browser).

### Relevant Context
- Guide Section 1.6 and 4.3
- `BACKEND/db/` folder
- `better-sqlite3` synchronous transaction pattern

### Status
[ ] pending

---

## Sub-Task 3 — Backend — Auth Module

### Intent
Implement user registration, login, JWT issuance, and the authentication middleware
so all protected routes and socket connections can verify identity.

### Expected Outcomes
- `POST /api/auth/register` creates a new user with a hashed password.
- `POST /api/auth/login` returns a signed JWT on success.
- `src/middleware/authenticate.js` validates JWTs and attaches `req.user`.
- Passwords are never stored in plain text.
- Duplicate username and invalid credential cases return correct HTTP status codes.

### Todo List
1. Create `BACKEND/src/auth/authService.js`:
   - `registerUser(username, password)`: validate inputs, check for duplicate
     username, hash password with `bcryptjs` (cost 12), insert user row, insert
     matching `scores` row with zeros, return the new user ID.
   - `loginUser(username, password)`: look up user by username; if not found return
     `null`; compare password with `bcrypt.compare`; if mismatch return `null`;
     if match sign a JWT (payload: `{ userId, username }`, expiry `24h`) and return
     the token string.
2. Create `BACKEND/src/middleware/authenticate.js`:
   - Read the `Authorization` header; extract the token from `Bearer <token>`.
   - Verify with `jsonwebtoken.verify` using `JWT_SECRET`.
   - On success attach `{ userId, username }` to `req.user` and call `next()`.
   - On failure respond 401 with `{ error: 'Unauthorized' }`.
3. Create `BACKEND/src/routes/authRoutes.js`:
   - `POST /register`: validate body fields (username 3–30 chars, password 6+ chars);
     call `authService.registerUser`; respond 201 on success, 409 on duplicate, 400
     on validation failure.
   - `POST /login`: validate body fields; call `authService.loginUser`; respond 200
     with `{ token }` on success, 401 on failure.
4. Mount `authRoutes` in `server.js` under `/api/auth`.
5. Export `authenticate` middleware for use in all other route files.

### Relevant Context
- Guide Section 2.2
- `BACKEND/src/auth/`, `src/middleware/`, `src/routes/`
- Sub-Task 2 must be complete (users + scores tables exist)

### Status
[ ] pending

---

## Sub-Task 4 — Backend — Game Engine (Board, Turns, Win/Draw)

### Intent
Build the three pure-function modules that form the game engine. These have no
I/O dependencies and are the most critical logic in the system.

### Expected Outcomes
- `board.js` correctly produces `(N+1)×(N+1)` boards with symbol maps.
- `turnManager.js` correctly cycles turns in round-robin order.
- `winDetector.js` correctly identifies wins in all four directions and draws.
- All three modules are fully unit-testable in isolation.

### Todo List
1. Create `BACKEND/src/game/board.js`:
   - Export `createBoard(playerCount)`:
     - Validate `playerCount >= 2`.
     - Compute `boardSize = playerCount + 1`.
     - Compute `winLength = playerCount`.
     - Create a `boardSize × boardSize` 2-D array filled with `null`.
     - Build `symbolMap`: an array of length `playerCount` where index `i` holds the
       symbol for player at index `i`. Use letters for 2 players (`X`, `O`); for
       more, use `P1`–`PN`.
     - Return `{ board, boardSize, winLength, symbolMap }`.
2. Create `BACKEND/src/game/turnManager.js`:
   - Export `getCurrentPlayerIndex(gameState)` → returns `gameState.turnIndex`.
   - Export `advanceTurn(gameState)` → returns a new game state object with
     `turnIndex` incremented modulo `gameState.playerCount`.
   - Export `isPlayerTurn(gameState, playerIndex)` → returns true if
     `gameState.turnIndex === playerIndex`.
3. Create `BACKEND/src/game/winDetector.js`:
   - Export `detectResult(board, lastRow, lastCol, winLength, symbol)`:
     - Define a helper `countDirection(dr, dc)` that walks from `(lastRow, lastCol)`
       in direction `(dr, dc)` and counts consecutive cells with the same `symbol`.
     - Check four axis pairs:
       - Horizontal: `(0, 1)` + `(0, -1)`
       - Vertical: `(1, 0)` + `(-1, 0)`
       - Diagonal: `(1, 1)` + `(-1, -1)`
       - Anti-diagonal: `(1, -1)` + `(-1, 1)`
     - For each axis pair, sum the counts from both directions + 1 (for the placed
       cell itself). If the sum >= `winLength`, return `{ result: 'win' }`.
     - After all checks, scan the board for any `null` cell. If none found, return
       `{ result: 'draw' }`.
     - Otherwise return `{ result: 'continue' }`.

### Relevant Context
- Guide Section 2.3, 2.4, 2.5
- Plan Section 5.2, 5.3
- These modules are imported by Sub-Task 5 (routes) and Sub-Task 6 (sockets)

### Status
[ ] pending

---

## Sub-Task 5 — Backend — REST API Routes

### Intent
Expose the game lifecycle (create game, fetch game state, fetch scores, fetch active
games) over HTTP so the frontend can bootstrap sessions before the socket connection
takes over.

### Expected Outcomes
- `POST /api/games` creates a new game, stores it in SQLite, and returns the game ID
  and initial state.
- `GET /api/games/:id` returns the current state of a game.
- `GET /api/games` returns the authenticated user's active games.
- `GET /api/scores` returns the authenticated user's win/loss/draw totals.
- All routes require a valid JWT.

### Todo List
1. Create `BACKEND/src/services/gameService.js`:
   - `createGame(playerCount, creatorUserId)`:
     - Generate a UUID for the game ID (use `crypto.randomUUID()` — built into
       Node 15+).
     - Call `createBoard(playerCount)` from `board.js`.
     - Serialise the board to JSON.
     - Insert a row into `games`.
     - Insert a row into `game_players` for the creator at `player_index = 0`.
     - Insert a row into `scores` for the creator if not already present.
     - Return the new game ID and initial game state.
   - `getGameState(gameId)`:
     - Read the game row from `games`.
     - Read all `game_players` rows for the game.
     - Parse `board_state` from JSON.
     - Return a combined object with game metadata, player list, and current board.
   - `getActiveGames(userId)`:
     - Query `game_players` joined with `games` where `games.status = 'active'` and
       `game_players.user_id = userId`.
     - Return an array of game summaries.
2. Create `BACKEND/src/services/scoreService.js`:
   - `getScores(userId)`: query the `scores` table for the given user; return
     `{ wins, losses, draws }`.
   - `updateScores(gameId, winnerId)`: in a single transaction, iterate all players
     in `game_players` for this game; increment `wins` for the winner, `losses` for
     all others; if draw, increment `draws` for all.
3. Create `BACKEND/src/routes/gameRoutes.js`:
   - Apply `authenticate` middleware to all routes in this file.
   - `POST /`: validate `playerCount` (integer, 2–8); call `gameService.createGame`;
     respond 201 with `{ gameId, gameState }`.
   - `GET /`: call `gameService.getActiveGames(req.user.userId)`; respond 200.
   - `GET /:id`: call `gameService.getGameState(req.params.id)`; respond 200 or 404.
4. Create `BACKEND/src/routes/scoreRoutes.js`:
   - Apply `authenticate` middleware.
   - `GET /`: call `scoreService.getScores(req.user.userId)`; respond 200.
5. Mount routes in `server.js`:
   - `/api/games` → gameRoutes
   - `/api/scores` → scoreRoutes
6. Add a global error-handling middleware at the bottom of `server.js` (after all
   routes) that catches unhandled errors and returns `{ error: message }` with a
   500 status.

### Relevant Context
- Guide Section 2.2 (auth middleware), 4.1, 4.3
- Sub-Task 3 (authenticate middleware) and Sub-Task 4 (game engine) must be complete

### Status
[ ] pending

---

## Sub-Task 6 — Backend — Socket.IO Real-Time Layer

### Intent
Implement the real-time event hub that broadcasts moves, turn changes, and game-end
events to all players in a game room.

### Expected Outcomes
- Socket connections are authenticated via JWT at handshake.
- `join-game` event places the socket in the correct room and emits current state.
- `move` event validates the move, applies it, detects win/draw, persists state, and
  broadcasts `board-update` or `game-over` to the room.
- Invalid moves emit an `error` event to the offending socket only.

### Todo List
1. Create `BACKEND/src/sockets/socketHandler.js` that exports
   `registerSocketHandlers(io)`:
   - Add JWT authentication middleware to `io` using `io.use(...)`:
     - Read `socket.handshake.auth.token`, verify with `jsonwebtoken`.
     - On success set `socket.data.user = { userId, username }` and call `next()`.
     - On failure call `next(new Error('Authentication error'))`.
   - In the `io.on('connection', socket => { ... })` callback, register these events:
2. **`join-game` handler** (`{ gameId }`):
   - Load game state via `gameService.getGameState(gameId)`.
   - Verify `socket.data.user.userId` is in the player list.
   - Call `socket.join('game:' + gameId)`.
   - Emit `game-state` back to the joining socket with the full current state.
3. **`move` handler** (`{ gameId, row, col }`):
   - Load the current game state from the database.
   - Check `game.status === 'active'`; if not, emit `error` to socket.
   - Find the player's `playerIndex` in `game_players`; call `isPlayerTurn`; if not
     their turn, emit `error` to socket.
   - Validate `row` and `col` are integers within `[0, boardSize - 1]`.
   - Validate `board[row][col] === null`; if occupied, emit `error` to socket.
   - Place the player's symbol on the board at `(row, col)`.
   - Run `detectResult(board, row, col, winLength, symbol)`.
   - **If `continue`:** call `advanceTurn(gameState)`, serialise and persist the
     updated board + new turn index to the `games` table, insert a row into `moves`,
     emit `board-update` to room `'game:' + gameId` with `{ board, nextPlayerId,
     nextPlayerIndex }`.
   - **If `win` or `draw`:** update `games.status` to `'finished'`, set
     `games.winner_id` if win, call `scoreService.updateScores(gameId, winnerId)`,
     emit `game-over` to room with `{ result, winnerId, updatedScores }`.
4. **`leave-game` handler** (`{ gameId }`):
   - Call `socket.leave('game:' + gameId)`.
5. **`disconnect` handler:**
   - Log the disconnection; do not end the game (allow reconnection).
6. Import and call `registerSocketHandlers(io)` in `server.js` after Socket.IO is
   attached to the HTTP server.

### Relevant Context
- Guide Section 2.6
- Plan Section 2 (real-time lifecycle diagram)
- Sub-Tasks 4 and 5 must be complete

### Status
[ ] pending

---

## Sub-Task 7 — Web Frontend — Foundation (Context, Services, Router)

### Intent
Build the shared infrastructure that every web page depends on: authentication
context, API service, socket service, and the router shell. No visible UI yet —
this sub-task creates the wiring.

### Expected Outcomes
- `AuthContext` provides `user`, `token`, `login()`, `logout()` app-wide.
- `useAuth` hook reads from `AuthContext`.
- `api.js` auto-attaches JWT to all requests, handles 401 → logout.
- `socketService.js` wraps `socket.io-client` with `joinGame`, `sendMove`,
  `onBoardUpdate`, `onGameOver`, `disconnect`.
- App router has routes for `/login`, `/register`, `/dashboard`, `/game/:id`.
- Protected routes redirect to `/login` if not authenticated.

### Todo List
1. Create `WEB/src/context/AuthContext.jsx`:
   - State: `{ user: null, token: null }`.
   - On mount, read `token` from `localStorage`; if present, decode the JWT payload
     (use `atob` on the middle base64 segment — no library needed); if not expired,
     restore `user` and `token` into state.
   - `login(token)`: decode payload, set `user` and `token` in state, store token
     in `localStorage`.
   - `logout()`: clear state and `localStorage`.
   - Wrap children in `AuthContext.Provider`.
2. Create `WEB/src/hooks/useAuth.js` — returns `useContext(AuthContext)`.
3. Create `WEB/src/services/api.js`:
   - Base URL from `import.meta.env.VITE_API_URL`.
   - Each function reads the token from `localStorage` and sets the `Authorization`
     header.
   - Export: `register(username, password)`, `login(username, password)`,
     `createGame(playerCount)`, `getActiveGames()`, `getScores()`,
     `getGameState(gameId)`.
   - If any request returns 401, call `window.dispatchEvent(new Event('auth:logout'))`
     so the app can react globally.
4. Create `WEB/src/services/socketService.js`:
   - Lazily create a single socket instance using `import.meta.env.VITE_SOCKET_URL`
     and `{ auth: { token: localStorage.getItem('token') }, transports: ['websocket'] }`.
   - Export: `connect()`, `joinGame(gameId)`, `sendMove(gameId, row, col)`,
     `onBoardUpdate(cb)`, `onGameOver(cb)`, `onError(cb)`, `offBoardUpdate()`,
     `offGameOver()`, `disconnect()`.
5. Create `WEB/src/components/ProtectedRoute.jsx`:
   - Uses `useAuth`; if `user` is null, renders `<Navigate to="/login" />`.
   - Otherwise renders `<Outlet />`.
6. Update `WEB/src/App.jsx`:
   - Wrap the entire app in `<AuthProvider>`.
   - Define routes using `react-router-dom`:
     - `/login` → `LoginPage`
     - `/register` → `RegisterPage`
     - Protected group → `/dashboard`, `/game/:id`.
   - Add a global listener for `auth:logout` event that calls `logout()` and
     navigates to `/login`.

### Relevant Context
- Guide Section 3.1, 3.2, 3.3
- Sub-Tasks 3, 5, 6 (backend) must be running and accessible

### Status
[ ] pending

---

## Sub-Task 8 — Web Frontend — Login & Register Pages

### Intent
Build the authentication UI so users can create accounts and log in, wiring the
forms to the API service and AuthContext.

### Expected Outcomes
- `/login` — form submits, stores JWT, redirects to `/dashboard`.
- `/register` — form submits, shows success, redirects to `/login`.
- Client-side validation shows inline errors before submission.
- Server-side errors (duplicate user, wrong password) are displayed clearly.
- Already-authenticated users are redirected away from login/register.

### Todo List
1. Create `WEB/src/pages/LoginPage.jsx`:
   - Controlled form with `username` and `password` fields.
   - Client validation: both required, username >= 3 chars, password >= 6 chars.
   - On submit: call `api.login(username, password)`; on success call
     `authContext.login(token)` then `navigate('/dashboard')`; on error display
     "Invalid username or password".
   - Link to `/register`.
   - Bootstrap layout: centered `Container` → `Row` → `Col-md-4` → `Card`.
2. Create `WEB/src/pages/RegisterPage.jsx`:
   - Same Bootstrap card layout.
   - Extra field: `confirmPassword`; validate it matches `password`.
   - On submit: call `api.register(username, password)`; on success `navigate('/login')`
     with a flash message; on 409 display "Username already taken".
   - Link back to `/login`.
3. In `WEB/src/App.jsx`, add redirect logic: if user is already logged in and
   navigates to `/login` or `/register`, redirect to `/dashboard`.

### Relevant Context
- Guide Section 3.4
- Sub-Task 7 must be complete (AuthContext, api.js, router)
- Sub-Task 3 backend auth routes must be running

### Status
[ ] pending

---

## Sub-Task 9 — Web Frontend — Dashboard Page

### Intent
Build the main post-login screen showing active games, scores, and a new-game
creation flow.

### Expected Outcomes
- `/dashboard` shows the user's active games and win/loss/draw totals.
- "New Game" form validates player count and navigates to the game on creation.
- The scores panel updates live when a `game-over` socket event fires.
- Authenticated-only; unauthenticated access redirects to `/login`.

### Todo List
1. Create `WEB/src/pages/DashboardPage.jsx`:
   - On mount, in parallel: call `api.getActiveGames()` and `api.getScores()`.
   - **Active Games section**: render each game as a Bootstrap `Card` showing game
     ID (truncated), player count, and a "Resume" button that navigates to
     `/game/:id`.
   - **Scores section**: render a Bootstrap `Table` or badge cluster showing wins,
     losses, draws for the logged-in user.
   - **New Game section**: a small inline form with a number input (min 2, max 8,
     label "Number of Players") and a "Create Game" button.
     - On submit: validate input; call `api.createGame(playerCount)`; on success
       navigate to `/game/:gameId`.
   - **Live score refresh**: in a `useEffect`, connect the socket service and listen
     for `game-over` events; when received, re-fetch scores and re-render the scores
     section. Clean up the listener on unmount.
   - **Logout button** in the header: call `authContext.logout()` then navigate to
     `/login`.

### Relevant Context
- Guide Section 3.5
- Sub-Tasks 5 and 7 must be complete (game routes, api.js, socket service)

### Status
[ ] pending

---

## Sub-Task 10 — Web Frontend — Game Page + Board Component

### Intent
Build the real-time game screen with the dynamic board, turn indicator, move
submission via Socket.IO, and the game-over overlay.

### Expected Outcomes
- `/game/:id` fetches initial state and joins the socket room.
- Board renders with the correct `(N+1)×(N+1)` grid.
- Only the current player's cells are clickable; others are visually disabled.
- Moves sent via socket; board updates from `board-update` events only.
- `game-over` event shows the overlay with winner or draw.

### Todo List
1. Create `WEB/src/components/Cell.jsx`:
   - Props: `symbol`, `isClickable`, `onClick`.
   - Renders a `<button>` with fixed aspect ratio (use Bootstrap `ratio` or
     inline style `aspect-ratio: 1`).
   - Shows `symbol` if filled; blank if empty.
   - Hover highlight when `isClickable`; grey + `cursor: not-allowed` otherwise.
2. Create `WEB/src/components/Board.jsx`:
   - Props: `boardState`, `boardSize`, `currentPlayerIndex`, `myPlayerIndex`,
     `symbolMap`, `onCellClick`, `disabled`.
   - Renders a CSS grid: `display: grid; grid-template-columns: repeat(boardSize, 1fr)`.
   - Maps over the 2-D `boardState` array; for each cell renders `<Cell>`.
   - A cell is clickable only when `!disabled`, cell value is `null`, and
     `myPlayerIndex === currentPlayerIndex`.
3. Create `WEB/src/components/GameOverOverlay.jsx`:
   - Props: `result`, `winnerUsername`, `onReturnToDashboard`, `onPlayAgain`.
   - Renders a Bootstrap `Modal` (or full-screen overlay) with the announcement.
4. Create `WEB/src/pages/GamePage.jsx`:
   - Read `gameId` from `useParams()`.
   - On mount: call `api.getGameState(gameId)` to get initial state; then call
     `socketService.joinGame(gameId)`.
   - State: `board`, `boardSize`, `winLength`, `symbolMap`, `players`,
     `currentPlayerIndex`, `myPlayerIndex`, `gameStatus`, `winner`, `scores`.
   - Register `socketService.onBoardUpdate(...)` listener: update `board` and
     `currentPlayerIndex` from the event payload.
   - Register `socketService.onGameOver(...)` listener: set `gameStatus` and
     `winner`.
   - `handleCellClick(row, col)`: call `socketService.sendMove(gameId, row, col)`.
   - Render:
     - Turn indicator banner: "Your turn" (green) or "Waiting for [username]" (grey).
     - `<Board>` component with all props wired.
     - `<GameOverOverlay>` rendered when `gameStatus !== 'active'`.
   - On unmount: call `socketService.offBoardUpdate()`, `socketService.offGameOver()`,
     `socketService.disconnect()`.
5. Make the board responsive: set a `max-width` on the board container so it does not
   expand beyond the viewport. Use `vw` units or Bootstrap `col` constraints.

### Relevant Context
- Guide Section 3.6, 3.7
- Sub-Tasks 6 (socket events) and 7 (socket service) must be complete

### Status
[ ] pending

---

## Sub-Task 11 — Mobile Frontend — Foundation & Auth Screens

### Intent
Set up navigation, shared context, and auth screens for the React Native mobile app,
reusing service logic from the web layer where possible.

### Expected Outcomes
- Stack navigator with `Login`, `Register`, `Dashboard`, `Game` screens.
- `AuthContext` and `useAuth` work identically to the web version (with
  `AsyncStorage` replacing `localStorage`).
- `api.js` and `socketService.js` are functionally identical to the web versions
  but read environment config from a `MOBILE/.env` (loaded via `expo-constants` or
  a `config.js` file).
- Login and Register screens mirror web functionality using React Native primitives.

### Todo List
1. Create `MOBILE/src/context/AuthContext.js`:
   - Same logic as the web `AuthContext` but use `AsyncStorage.getItem/setItem/
     removeItem` for token persistence.
   - Wrap the app in `AuthProvider` inside `MOBILE/App.js`.
2. Create `MOBILE/src/hooks/useAuth.js` — same pattern as web.
3. Create `MOBILE/src/services/api.js`:
   - Base URL from a `MOBILE/src/config.js` file that exports
     `API_URL` and `SOCKET_URL` (pointing to the backend LAN IP during development,
     e.g., `http://192.168.x.x:4000`).
   - Identical function signatures to the web `api.js`.
4. Create `MOBILE/src/services/socketService.js`:
   - Identical to the web socket service but reads `SOCKET_URL` from `config.js`.
5. Set up navigation in `MOBILE/App.js`:
   - `NavigationContainer` wrapping a `Stack.Navigator`.
   - Screen entries for `Login`, `Register`, `Dashboard`, `Game`.
   - Auth guard: if no user in `AuthContext`, default screen is `Login`; otherwise
     `Dashboard`.
6. Create `MOBILE/src/screens/LoginScreen.js`:
   - `View` with `TextInput` (username), `TextInput` (password, `secureTextEntry`),
     `TouchableOpacity` for submit, `Text` for errors.
   - Same submit logic as the web Login page.
7. Create `MOBILE/src/screens/RegisterScreen.js`:
   - Same as web Register page, using React Native primitives.

### Relevant Context
- Guide Section 3.8
- Sub-Tasks 3 and 7 can serve as reference; architecture is identical

### Status
[ ] pending

---

## Sub-Task 12 — Mobile Frontend — Dashboard & Game Screens

### Intent
Build the Dashboard and Game screens for mobile, adapting the web components to
React Native with touch-optimised layout and the `Dimensions` API for dynamic board
sizing.

### Expected Outcomes
- Dashboard screen shows active games and scores, new-game creation, and logout.
- Game screen renders a correctly sized board, turn indicator, and game-over modal.
- Board cells are large enough for comfortable touch (≥ 44 pt each).
- All real-time socket behaviour is identical to the web game page.

### Todo List
1. Create `MOBILE/src/screens/DashboardScreen.js`:
   - `useEffect` to fetch active games and scores on mount.
   - Active games rendered as a `FlatList` of `TouchableOpacity` cards.
   - Scores shown as `Text` labels.
   - A number input + button for new game creation.
   - Socket listener for `game-over` to refresh scores.
   - Logout button in the header area.
2. Create `MOBILE/src/components/Board.js`:
   - Use `Dimensions.get('window').width` to compute a total board pixel width
     (e.g., 90% of screen width).
   - Cell size = `boardPixelWidth / boardSize`.
   - Render using nested `View` rows and `TouchableOpacity` cells.
   - Same clickable/disabled logic as the web `Board` component.
3. Create `MOBILE/src/screens/GameScreen.js`:
   - Same lifecycle as web `GamePage`: fetch initial state, join socket room,
     register listeners, handle `board-update` and `game-over`.
   - Render: turn indicator `Text`, `Board` component, `Modal` for game-over.
   - On unmount: clean up socket listeners.

### Relevant Context
- Guide Section 3.8
- Sub-Task 11 must be complete
- Web Game Page (Sub-Task 10) is the reference implementation

### Status
[ ] pending

---

## Sub-Task 13 — Unit Tests — Game Engine

### Intent
Add Jest unit tests for all three pure game-engine modules to verify correctness
before integration.

### Expected Outcomes
- Board generation tests cover 2, 3, and 5-player cases and initial state.
- Win detector tests cover horizontal, vertical, diagonal, anti-diagonal wins,
  draw, continue, and the last-cell-is-a-win edge case.
- Turn manager tests cover initial state, advancement, wrap-around, and
  `isPlayerTurn` accuracy.
- All tests pass with `npm test` in `BACKEND/`.

### Todo List
1. Configure Jest in `BACKEND/package.json`: add `"test": "jest"` script; add a
   `jest` config block specifying `testEnvironment: 'node'` and the test match
   pattern `**/__tests__/**/*.test.js`.
2. Create `BACKEND/__tests__/board.test.js`:
   - Test `createBoard(2)` → 3×3 board, 2 symbols, winLength 2, all cells null.
   - Test `createBoard(3)` → 4×4 board, 3 symbols, winLength 3.
   - Test `createBoard(5)` → 6×6 board, 5 symbols.
   - Test `createBoard(1)` throws or returns an error.
3. Create `BACKEND/__tests__/winDetector.test.js`:
   - For each scenario, manually construct a `board` array and call `detectResult`.
   - Horizontal win (N=2, 2 cells in a row on a 3×3).
   - Vertical win.
   - Diagonal win.
   - Anti-diagonal win.
   - Board full, no winner → draw.
   - Board mid-game, no winner → continue.
   - Last empty cell filled creating a win → win (not draw).
   - Win on a 4×4 board (N=3, 3 in a row).
4. Create `BACKEND/__tests__/turnManager.test.js`:
   - Initial `getCurrentPlayerIndex` returns 0.
   - `advanceTurn` on last player wraps to index 0.
   - `advanceTurn` N times returns to the start.
   - `isPlayerTurn(gameState, 0)` returns true when `turnIndex === 0`.
   - `isPlayerTurn(gameState, 1)` returns false when `turnIndex === 0`.

### Relevant Context
- Guide Section 6.1
- Sub-Task 4 must be complete

### Status
[ ] pending

---

## Sub-Task 14 — Integration Tests — Auth & Sockets

### Intent
Add integration tests that spin up the real Express + SQLite + Socket.IO stack
against an in-memory database and verify end-to-end auth flows and socket game
sequences.

### Expected Outcomes
- Auth route tests cover registration, duplicate user, login success, wrong
  password, missing token, expired token.
- Socket tests cover JWT validation at connect, two-player move broadcast, wrong-turn
  error, and a complete win sequence.
- All tests pass with `npm test` in `BACKEND/`.

### Todo List
1. Create `BACKEND/__tests__/auth.integration.test.js`:
   - Before all tests: initialise an in-memory SQLite DB, run migrations, start the
     Express server on a test port.
   - After all tests: close the server and database.
   - Test cases per Guide Section 6.2 (registration, duplicate, login success, wrong
     password, no token, expired token).
   - Use `supertest` for HTTP assertions.
2. Create `BACKEND/__tests__/socket.integration.test.js`:
   - Use `socket.io-client` in the test to connect two sockets with valid JWTs.
   - Test: valid connect succeeds.
   - Test: invalid JWT is disconnected with an error.
   - Test: Player 1 joins a game room and receives `game-state`.
   - Test: Player 1 emits a valid `move`; both sockets receive `board-update`.
   - Test: Player 2 emits a `move` on Player 1's turn; only Player 2 receives an
     `error` event.
   - Test: A complete win sequence results in both sockets receiving `game-over`
     with the correct winner.

### Relevant Context
- Guide Section 6.2
- Sub-Tasks 3, 4, 5, 6 must be complete

### Status
[ ] pending

---

## Sub-Task 15 — Local Run Verification & README

### Intent
Verify that all three projects start cleanly, a full game can be played end-to-end
in a browser, and write a `README.md` with clear startup instructions.

### Expected Outcomes
- Backend, web, and mobile all start without errors following the README instructions.
- A complete game (register → login → create game → play to win → see score on
  dashboard) works in a browser using two tabs.
- `README.md` at the project root covers prerequisites, setup, and startup commands
  for all three layers.

### Todo List
1. Verify `BACKEND/`: `npm run dev` starts without errors; SQLite file is created;
   health check `GET /` responds; `npm test` passes all unit and integration tests.
2. Verify `WEB/`: `npm run dev` starts; login and register pages render; a user
   can register, log in, create a game, make moves in two tabs, and see the
   game-over overlay; scores update on the dashboard.
3. Verify `MOBILE/`: `npx expo start` launches; login screen renders and connects
   to the backend; a full game flow works on the emulator.
4. Write `README.md` at the workspace root with:
   - **Prerequisites** section listing Node.js version, Expo CLI, optional Android
     Studio / Xcode.
   - **Quick Start** section with numbered commands for starting each layer.
   - **Environment Variables** table for `BACKEND/.env` and `WEB/.env`.
   - **Project Structure** section linking to the folder layout in
     `IMPLEMENTATION_PLAN.md`.
   - **Running Tests** section with `cd BACKEND && npm test`.
   - **Architecture Reference** link to `IMPLEMENTATION_PLAN.md`.

### Relevant Context
- Guide Section 7.1
- All previous sub-tasks must be complete

### Status
[ ] pending

---

*End of Task Plan*
