# Step-by-Step Implementation Guide
## Scalable Tic-Tac-Toe — Web + Mobile + Backend

> **Reference:** [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md)
> **Convention:** All instructions are written in plain English describing *what to do
> and why*, not *verbatim code*. Each section maps directly to the architecture and
> module breakdown defined in the Implementation Plan.

---

## Table of Contents

1. [Environment Setup](#1-environment-setup)
2. [Backend Implementation](#2-backend-implementation)
3. [Frontend Implementation — Web + Mobile](#3-frontend-implementation--web--mobile)
4. [Integration Steps](#4-integration-steps)
5. [Validation Rules](#5-validation-rules)
6. [Testing](#6-testing)
7. [Deployment](#7-deployment)

---

## 1. Environment Setup

### 1.1 Prerequisites — Install Global Tools

Before creating any project folder, ensure the following are installed on the
development machine:

- **Node.js (LTS)** — Download and install from the official Node.js website.
  Confirm the installation by checking the version numbers of both `node` and `npm`
  in a terminal.
- **npm** — Ships with Node. Upgrade it to the latest version after installing Node.
- **Git** — For source control. Initialise a repository at the root of the project
  once the folder structure is created.
- **React Native CLI or Expo CLI** — Install globally via npm. Use Expo CLI for a
  managed workflow (simpler setup). Use React Native CLI if direct native module
  access is required.
  - Alternatively, install the **Capacitor CLI** globally if the mobile layer will
    be a Capacitor-wrapped version of the React web app instead of a standalone
    React Native project.
- **Android Studio / Xcode** — Required only if targeting native device emulators.
  For Capacitor with a web app, a browser-based test is sufficient during development.

### 1.2 Create the Root Project Structure

Create a top-level folder named `Tic-Tac-Toe`. Inside it, create three sub-folders:
`WEB`, `MOBILE`, and `BACKEND`. Each is an independent project with its own
`package.json`.

```
Tic-Tac-Toe/
├── WEB/
├── MOBILE/
└── BACKEND/
```

### 1.3 Scaffold the Web Project (`WEB/`)

Navigate into `WEB/` and use **Create React App** or **Vite** to bootstrap a new
React project:

- **Create React App** — `npx create-react-app .` inside `WEB/`. This sets up
  Webpack, Babel, and a default `src/` structure automatically.
- **Vite (recommended for speed)** — `npm create vite@latest . -- --template react`.
  Lighter and faster for development.

After scaffolding, install **Bootstrap** via npm. Import Bootstrap's CSS in the
application entry point (`main.jsx` or `index.js`) so its grid and utility classes
are available globally.

Install **socket.io-client** via npm — this is the Socket.IO client library that
the web frontend will use to communicate with the backend in real time.

Install **axios** (or use the built-in `fetch` API) for making HTTP requests to the
REST backend.

Create the sub-folders inside `WEB/src/`:

- `components/` — for reusable UI pieces
- `pages/` — for route-level views
- `hooks/` — for custom React hooks
- `services/` — for API and socket wrappers
- `context/` — for React context providers

Install **react-router-dom** via npm to handle client-side routing between pages
(Login, Lobby, Game, Dashboard).

### 1.4 Scaffold the Mobile Project (`MOBILE/`)

**Option A — React Native with Expo:**
Navigate to the project root and run `npx create-expo-app MOBILE`. This generates a
ready-to-run React Native project with a managed build workflow.

Install the same socket and HTTP dependencies (`socket.io-client`, `axios`) inside
the `MOBILE/` project.

Mirror the folder structure from `WEB/src/` using `screens/` instead of `pages/`,
and `components/`, `hooks/`, `services/` as before.

**Option B — Capacitor wrapping the React Web App:**
After the `WEB/` project is working, add Capacitor to it by installing
`@capacitor/core` and `@capacitor/cli` as dev dependencies. Run the Capacitor
initialisation command, then add the Android and/or iOS platforms. The web app's
build output is then wrapped into a native shell. In this approach there is no
separate `MOBILE/` source tree — the `WEB/` source serves both targets.

### 1.5 Scaffold the Backend Project (`BACKEND/`)

Navigate into `BACKEND/` and run `npm init -y` to create a `package.json`.

Install the following packages:

- **express** — the HTTP server framework
- **socket.io** — the WebSocket library for real-time events
- **better-sqlite3** — a synchronous SQLite driver; works well in a single-process
  Node.js server
- **bcryptjs** — for hashing and verifying passwords
- **jsonwebtoken** — for signing and verifying JWT tokens
- **dotenv** — for loading environment variables (secrets, port numbers) from a
  `.env` file

Install **nodemon** as a development dependency so the server restarts automatically
when files change.

Create the sub-folders inside `BACKEND/`:

```
BACKEND/
├── src/
│   ├── auth/
│   ├── game/
│   ├── sockets/
│   ├── routes/
│   ├── middleware/
│   └── services/
├── db/
│   └── migrations/
└── server.js
```

Create a `.env` file at the root of `BACKEND/` and add:
- `PORT` — the port the server will listen on (e.g., 4000)
- `JWT_SECRET` — a long, random string used to sign JWTs; never commit this to
  source control

Add a `.gitignore` at each project root that excludes `node_modules/`, `.env`, and
any build output folders.

### 1.6 SQLite Setup

Inside `BACKEND/db/database.js`, the database initialisation logic should do the
following when the backend starts:

1. Open (or create) a SQLite file at a configured path (e.g., `db/tictactoe.db`).
2. Enable WAL (Write-Ahead Logging) mode on the connection — this improves
   concurrent read performance.
3. Run all pending migration scripts from `db/migrations/` in numerical order so
   the schema is always up-to-date when the server boots.
4. Export the live database connection so all modules import and reuse the same
   instance.

Migration scripts in `db/migrations/` are plain numbered files (e.g.,
`001_create_users.js`, `002_create_games.js`). Each one checks whether its changes
have already been applied (using a `migrations` tracking table) before running its
`CREATE TABLE` or `ALTER TABLE` statements.

---

## 2. Backend Implementation

### 2.1 Express Application Entry Point (`server.js`)

The `server.js` file is the single boot file for the backend. It should:

1. Load environment variables from `.env` using `dotenv`.
2. Create an Express application instance.
3. Mount global middleware in this order:
   - JSON body parser — so Express can read JSON request bodies
   - CORS middleware — so the web and mobile frontends can reach the backend across
     origins during development; restrict origins in production
   - Request logger (optional but useful during development)
4. Import and mount all route modules under their respective path prefixes
   (`/api/auth`, `/api/games`, `/api/scores`).
5. Mount a global error-handling middleware at the end of the middleware chain.
6. Create an HTTP server from the Express app (using Node's built-in `http.createServer`).
7. Attach the Socket.IO server to the HTTP server.
8. Open the database connection (by importing `db/database.js`).
9. Start listening on the configured port.

This single entry point keeps startup sequencing explicit and easy to reason about.

### 2.2 Auth Routes and Session Middleware (`src/auth/` + `src/routes/`)

**Password Hashing:**
Use `bcryptjs` to hash passwords before saving them. A bcrypt cost factor (work
factor) of 10–12 is a sensible default. Never store plain-text passwords. When
verifying a login, use bcrypt's compare function, which safely handles timing
attacks by design.

**JWT Issuance:**
After a successful login, use `jsonwebtoken` to sign a token containing the user's
ID and a short expiry (e.g., 24 hours). Sign using the `JWT_SECRET` from `.env`.
Return the token to the client in the response body. The client will include it in
the `Authorization: Bearer <token>` header on all subsequent requests.

**Registration Route (`POST /api/auth/register`):**
1. Read the username and password from the request body.
2. Validate that both fields are present and meet minimum length requirements.
3. Check whether the username already exists in the database.
4. If the username is free, hash the password and insert the new user row.
5. Return a success response (do not auto-login on registration; keep flows separate).

**Login Route (`POST /api/auth/login`):**
1. Read the username and password from the request body.
2. Look up the user by username.
3. If no user is found, return a generic "invalid credentials" response — do not
   reveal whether the username exists.
4. Use bcrypt to compare the supplied password against the stored hash.
5. If the comparison passes, sign a JWT and return it.

**JWT Middleware (`src/middleware/authenticate.js`):**
Create an Express middleware function that:
1. Reads the `Authorization` header from the incoming request.
2. Extracts the token from the `Bearer <token>` format.
3. Verifies the token using `jsonwebtoken` and the same `JWT_SECRET`.
4. If valid, attaches the decoded payload (user ID) to `req.user` and calls `next()`.
5. If invalid or missing, returns a 401 Unauthorized response immediately.

Apply this middleware to every route except the public auth endpoints (register,
login). Also apply it to Socket.IO connections via the handshake authentication
option.

**Logout:**
For the MVP, logout is handled entirely on the client by discarding the stored JWT.
No server-side token blacklist is needed at this stage.

### 2.3 Dynamic Board-Generation Logic (`src/game/board.js`)

The board generator is a pure function — it takes a number and returns data. It has
no database or socket dependencies.

**How it works:**
1. Accept the number of players (`N`) as input. Validate that `N >= 2`.
2. Compute the board size: `size = N + 1`. This means 2 players → 3×3 board,
   3 players → 4×4 board, 4 players → 5×5 board, and so on.
3. Create a 2-D array of dimensions `size × size`, initialising every cell to a
   neutral value representing "empty" (e.g., `null` or `0`).
4. Compute the win length: `winLength = N`. This is the number of consecutive marks
   a player must place in a row, column, or diagonal to win.
5. Assign player symbols. For each player index (1 through N), assign a symbol.
   Two players traditionally get `X` and `O`. For three or more, use letters, numbers,
   or colour codes. Store the mapping as an array: index 0 → Player 1's symbol.
6. Return an object containing the board array, win length, player symbol map, and
   board size.

This function is called once when a game is created, and its output is serialised to
JSON and stored in the database.

### 2.4 Turn Engine (`src/game/turnManager.js`)

The turn manager maintains whose turn it is and enforces the round-robin order.

**State it tracks:**
- The ordered list of player IDs in the game (set at game creation and never
  changed).
- The current turn index (starts at 0, pointing to the first player).

**Operations it exposes:**
1. `getCurrentPlayer(gameState)` — returns the player ID at the current turn index.
2. `advanceTurn(gameState)` — increments the turn index and wraps around using
   modulo arithmetic so after the last player it goes back to the first.
3. `isPlayerTurn(gameState, playerId)` — returns true if the given player ID matches
   the current turn index.

The game state (including the turn index) is serialised to JSON and stored in the
database after every move, so the turn is always recoverable if the server restarts.

### 2.5 Win/Draw Detection Service (`src/game/winDetector.js`)

This is also a pure function — it takes the board array, the last move's coordinates,
and the win length, and returns the result.

**Win detection logic:**
After a player places a mark at `(row, col)`, only lines that pass through that cell
need to be checked. This avoids scanning the entire board after every move.

Check four line directions through `(row, col)`:
1. **Horizontal** — scan left and right along `row`.
2. **Vertical** — scan up and down along `col`.
3. **Diagonal (top-left to bottom-right)** — scan in both `(+1,+1)` and `(-1,-1)`
   directions.
4. **Anti-diagonal (top-right to bottom-left)** — scan in `(+1,-1)` and `(-1,+1)`
   directions.

For each direction, count consecutive cells with the same player symbol as the cell
just placed. If the count in any direction reaches `winLength`, return "win" with the
winning player's ID.

**Draw detection logic:**
After checking for a win (and not finding one), scan the board for any remaining
`null` (empty) cells. If none remain, return "draw". Otherwise, return "continue".

Return one of three outcomes: `{ result: 'win', winner: playerId }`,
`{ result: 'draw' }`, or `{ result: 'continue' }`.

### 2.6 Socket.IO Event Handlers (`src/sockets/`)

The Socket.IO layer is the real-time communication hub. Set it up in a dedicated
module that receives the `io` server instance as a parameter.

**Connection handling:**
When a client connects, validate their JWT from the handshake `auth` object. If
invalid, disconnect the socket immediately with an error message.

**Room management:**
Each game session gets a dedicated room named by its game ID (e.g., `game:abc123`).
When a player opens the game screen, the client emits a `join-game` event with the
game ID. The server:
1. Verifies the player is a participant in that game.
2. Calls `socket.join(roomId)` to add them to the room.
3. Emits the current board state back to just that socket so it renders the latest
   state on connect.

**Move handling (`move` event):**
When a client emits a `move` event with `{ gameId, row, col }`:
1. Load the current game state from the database.
2. Check that the game is still active.
3. Use `isPlayerTurn` to confirm the emitting socket's user is the current player.
4. Validate that the chosen cell `(row, col)` is within bounds and is empty.
5. Update the board array in the game state with the player's symbol.
6. Run the win/draw detector on the updated board.
7. If the game continues: advance the turn, persist the updated game state, then
   emit `board-update` to the entire room with the new board and next player ID.
8. If win or draw: mark the game as finished in the database, update scores, then
   emit `game-over` to the room with the result and winner (if applicable), followed
   by the updated score data.

**Disconnect handling:**
When a socket disconnects, the server does not end the game. The player can
reconnect and rejoin the room. Optionally, start a reconnection timer in a future
iteration.

---

## 3. Frontend Implementation — Web + Mobile

### 3.1 AuthContext and useAuth Hook

Before building any page, set up authentication state at the app level.

Create `AuthContext` in `WEB/src/context/AuthContext.jsx` (and equivalently for
mobile). This context holds:
- The current user's ID and username (or `null` if logged out).
- The JWT token.
- A `login(token)` function that stores the token and decodes the user payload.
- A `logout()` function that clears the stored token and user state.

Store the JWT in memory during the session. For persistence across page refreshes,
also store it in `localStorage` (web) or `AsyncStorage` (React Native). On app
load, read from storage and restore the session if a valid, non-expired token is
found.

Create a `useAuth` hook in `WEB/src/hooks/useAuth.js` that simply reads from the
`AuthContext`. This makes it easy for any component to access current user state
without importing the context directly.

### 3.2 API Service Layer (`src/services/api.js`)

Create a central API module that configures a base URL pointing to the backend (e.g.,
`http://localhost:4000/api`). All HTTP calls go through this module.

The module should:
1. Attach the stored JWT as the `Authorization: Bearer` header automatically on
   every request. Read the token from the same storage location as `AuthContext`.
2. Export named functions for each action:
   - `register(username, password)`
   - `login(username, password)` — returns the JWT
   - `createGame(playerCount)` — returns a game ID and initial state
   - `getActiveGames()` — returns the user's active games
   - `getScores()` — returns score aggregates for the current user

### 3.3 Socket Service (`src/services/socketService.js`)

Create a Socket.IO client wrapper that:
1. Creates a single socket connection to the backend URL, passing the JWT in the
   `auth` option.
2. Exposes `joinGame(gameId)` — emits the `join-game` event.
3. Exposes `sendMove(gameId, row, col)` — emits the `move` event.
4. Exposes `onBoardUpdate(callback)` — registers a listener for `board-update`.
5. Exposes `onGameOver(callback)` — registers a listener for `game-over`.
6. Exposes `disconnect()` — cleans up the connection when leaving the game screen.

This wrapper keeps Socket.IO details isolated; pages and components never import
`socket.io-client` directly.

### 3.4 Login Page (`pages/LoginPage.jsx`)

The login page is the entry point for unauthenticated users. Build it as a
centered Bootstrap card (or React Native `View`) containing:

- A text input for the username.
- A password input for the password (masked).
- A "Log In" button.
- A link or secondary button to switch to the registration form.
- An inline error message area for failed logins.

**Behaviour:**
1. On submit, call the `login` API service function.
2. If successful, store the JWT via `AuthContext.login()` and navigate to the
   Dashboard page using the router.
3. If the API returns an error, display a human-readable message (e.g., "Invalid
   username or password"). Do not expose whether the username or password was wrong.

The registration form follows the same pattern, calling `register()` first and then
automatically navigating to the Login page or directly logging the user in.

### 3.5 Dashboard Page (`pages/DashboardPage.jsx`)

The Dashboard is the home screen for a logged-in user. It has two main sections:

**Active / Recent Games Panel:**
- On page load, call `getActiveGames()` from the API service.
- Render each game as a card showing the game ID, number of players, and current
  status.
- Each card has a "Resume" button that navigates to the Game page with the game ID.
- Include a "New Game" button that opens the game creation flow.

**Scoreboard Panel:**
- On page load, call `getScores()` from the API service.
- Display the current user's wins, losses, and draws.
- This section also listens for the `game-over` socket event (if a game is active)
  and refreshes the score display automatically without a full page reload.

**New Game Creation:**
- Show a small form or modal asking for the desired number of players (minimum 2).
- On confirm, call `createGame(playerCount)` from the API service.
- On success, navigate directly to the Game page using the returned game ID.

### 3.6 Dynamic Board Component (`components/Board.jsx`)

This is the most important reusable component in the application.

**Props it accepts:**
- `boardState` — the 2-D array of the current board (array of arrays).
- `boardSize` — the number of rows/columns (derived from player count).
- `currentPlayerId` — the ID of the player whose turn it is.
- `myPlayerId` — the ID of the logged-in user.
- `playerSymbols` — a mapping of player ID to symbol/colour.
- `onCellClick(row, col)` — callback fired when the user clicks a cell.

**Rendering logic:**
1. Render a CSS grid (using Bootstrap's grid or a custom inline style) with
   `boardSize` columns and `boardSize` rows. The grid dimensions are dynamic — set
   the `grid-template-columns` style to repeat `boardSize` equal-width columns.
2. For each cell in the 2-D array, render a `<Cell>` sub-component.
3. Pass each cell its current value (the player symbol or empty), its position
   `(row, col)`, and whether it is clickable (only empty cells are clickable, and
   only when it is `myPlayerId`'s turn).

**Cell component:**
- Renders a square `<button>` or `<div>`.
- Displays the player symbol if the cell is filled, or blank if empty.
- Shows a hover highlight when the cell is both empty and clickable.
- Calls `onCellClick(row, col)` on click.
- Is visually disabled (grey out, no pointer) when it is not the user's turn or
  the cell is already filled.

**Responsiveness:**
- Use `vw`-based or percentage-based sizing so the board scales gracefully on small
  screens.
- On mobile, ensure cells are large enough to tap comfortably (minimum 44×44 px).

### 3.7 Game Page (`pages/GamePage.jsx`)

The Game page orchestrates the real-time game session.

**On mount:**
1. Read the game ID from the URL route parameters.
2. Call the API to fetch the current game state (board, player list, turn index,
   status).
3. Connect to the Socket.IO service and emit `join-game` with the game ID.
4. Register listeners for `board-update` and `game-over`.

**State it maintains:**
- `boardState` — the current 2-D board array.
- `currentPlayerId` — whose turn it is right now.
- `gameStatus` — `active`, `won`, or `draw`.
- `winner` — the winning player's ID (if any).

**Turn Indicator:**
Render a banner or badge above the board showing whose turn it is. If it is the
logged-in user's turn, make it prominent (e.g., green). If it is another player's
turn, show a waiting message with the other player's name.

**Move Submission:**
Wire the `Board` component's `onCellClick` callback to call
`socketService.sendMove(gameId, row, col)`. The actual board update comes back via
the `board-update` socket event, not from the click handler itself. This ensures the
displayed board is always the server-authorised state.

**`board-update` handler:**
When the event fires, update `boardState` and `currentPlayerId` in component state.
React will re-render the board automatically.

**`game-over` handler:**
When the event fires, set `gameStatus` to `won` or `draw` and show the Game-Over
Overlay.

**Game-Over Overlay:**
A modal or full-screen overlay that:
- Announces the winner by name, or "It's a draw!".
- Shows a "Return to Dashboard" button.
- Optionally shows a "Play Again" button that calls `createGame` with the same
  player count.
- Blocks further interaction with the board.

**On unmount:**
Disconnect from the socket room (emit a `leave-game` event or call
`socketService.disconnect()`) to free server-side resources.

### 3.8 Mobile Screens (`MOBILE/src/screens/`)

Mobile screens follow identical logic to the Web pages but are built with React
Native primitives (`View`, `Text`, `TextInput`, `TouchableOpacity`, `FlatList`)
instead of HTML and Bootstrap.

Key adaptation notes:
- Use `StyleSheet.create()` or a styling library (e.g., NativeWind) for layouts.
- The Board component renders as a `View` with nested `View` rows. Use the
  `Dimensions` API to compute cell size dynamically based on screen width so the
  board fits any device.
- Use `AsyncStorage` instead of `localStorage` for JWT persistence.
- Use `react-navigation` for screen routing instead of `react-router-dom`.
- The socket service and API service modules can be shared directly if the
  project uses a monorepo or symlinked shared package; otherwise, copy and maintain
  them in both places.

---

## 4. Integration Steps

### 4.1 Connect Frontend to REST APIs

The API service module (Section 3.2) is the integration point. To finalise the
REST connection:

1. Set the base URL to an environment variable (e.g., `REACT_APP_API_URL` for CRA
   or `VITE_API_URL` for Vite). During development, point this at
   `http://localhost:4000/api`. In production, point it at the deployed backend URL.
2. Ensure CORS is configured on the backend to allow the frontend's origin
   (`http://localhost:3000` during development).
3. Test each REST endpoint manually using a tool like Postman or curl before wiring
   the frontend, confirming the correct request shape and response structure.
4. Handle token expiry on the frontend: if any API call returns a 401 response, call
   `AuthContext.logout()` and redirect the user to the Login page.

### 4.2 Connect Frontend to Socket.IO for Live Turns

1. In the socket service, set the `transports` option to `['websocket']` to avoid
   the polling fallback, which requires a sticky-session load balancer in production.
2. Pass the JWT in the socket constructor's `auth` object. The backend middleware
   reads it from `socket.handshake.auth.token`.
3. Verify the connection is established before emitting `join-game`. Use the
   `socket.on('connect')` event to trigger the join.
4. Add a `socket.on('connect_error')` handler on the client to surface connection
   issues (e.g., expired JWT) to the user in a readable way.
5. During development, confirm that moves made in one browser tab are reflected in
   another tab (simulating two players) before moving to the full multi-device setup.

### 4.3 Connect Express to SQLite

1. The `db/database.js` module opens the SQLite database file using `better-sqlite3`.
   This is a synchronous connection — the file is created if it does not exist.
2. Export the database instance as a singleton so all modules that import it share
   the same connection.
3. Run migrations on startup (before the HTTP server starts listening). This keeps the
   schema in sync with the code across deploys.
4. In every route handler and game module that needs data, import `db` from
   `db/database.js` and use it directly. There is no ORM — write SQL statements
   as strings. Keep all SQL in `db/` or in service files, not in route handlers.
5. Wrap multi-step database operations (e.g., saving a move AND updating a score)
   in a SQLite transaction. `better-sqlite3` supports synchronous transactions with a
   `db.transaction(() => { ... })()` pattern.

---

## 5. Validation Rules

### 5.1 Login Validation

**Client-side (before sending the request):**
- Username must not be empty.
- Password must not be empty.
- Both fields should have minimum length requirements (e.g., 3 characters for
  username, 6 for password).
- Show inline field errors before submitting.

**Server-side (always validate again, even if the client validated):**
- Reject missing or empty username / password with a 400 Bad Request.
- Reject usernames shorter than 3 characters or longer than 30 characters.
- Reject passwords shorter than 6 characters.
- On login, return a generic "Invalid credentials" message for any mismatch — do not
  distinguish between wrong username and wrong password.

### 5.2 Player Count and Board Size Validation

**Client-side:**
- The player count input must be a whole number.
- Minimum value is 2. Show an inline error if a value lower than 2 is entered.
- Set a reasonable maximum (e.g., 8 players) to prevent extremely large boards.

**Server-side (`POST /api/games`):**
- Reject any `playerCount` value that is not a positive integer.
- Reject values below 2 or above the configured maximum with a 400 response and a
  descriptive error message.
- Compute the board size from the player count on the server. Never trust a
  client-supplied board size.

### 5.3 Turn-Order and Move-Legality Checks

These checks all happen on the server inside the Socket.IO `move` event handler.
The client never enforces these — it only disables the UI as a convenience.

1. **Active game check** — Verify the game exists in the database and has status
   `active`. Reject moves on finished games.
2. **Participant check** — Verify the socket's authenticated user ID is in the game's
   player list. Reject moves from non-participants.
3. **Turn check** — Verify the socket's user ID matches `getCurrentPlayer(gameState)`.
   If it is not the player's turn, emit an `error` event back to that socket only
   (not the whole room) with message "Not your turn".
4. **Bounds check** — Verify `row` and `col` are integers within `[0, boardSize - 1]`.
   Reject out-of-bounds coordinates.
5. **Empty cell check** — Verify the cell at `(row, col)` in the current board array
   is `null` (empty). Reject moves on already-occupied cells with "Cell already
   taken".

All server-side rejections send an error event back to the offending socket only,
so other players in the room are not affected.

---

## 6. Testing

### 6.1 Unit Tests — Win/Draw Logic and Board Generation

Unit tests cover the pure functions in `BACKEND/src/game/`. These tests have no
network, database, or socket dependencies and run entirely in memory.

Install a test runner (Jest is the standard choice for Node.js and React projects).

**Board generation tests:**
- Verify that 2 players produces a 3×3 board with win length 2.
- Verify that 3 players produces a 4×4 board with win length 3.
- Verify that 5 players produces a 6×6 board with win length 5.
- Verify that every cell in the initial board is empty.
- Verify that the player symbol map has exactly N entries.

**Win detector tests:**
- Set up a board manually with a horizontal win scenario. Confirm the detector
  returns `{ result: 'win', winner: <playerId> }`.
- Set up a vertical win scenario. Confirm the correct result.
- Set up a diagonal win scenario. Confirm the correct result.
- Set up a board with no winner and no empty cells. Confirm the detector returns
  `{ result: 'draw' }`.
- Set up a board mid-game with no winner and empty cells. Confirm the detector
  returns `{ result: 'continue' }`.
- Test edge cases: a board where the last cell is filled and creates a win (should
  return win, not draw).

**Turn manager tests:**
- Confirm `getCurrentPlayer` returns the first player at index 0.
- Confirm `advanceTurn` wraps from the last player back to the first.
- Confirm `isPlayerTurn` returns false for a player who is not current.

### 6.2 Integration Tests — Auth and Sockets

Integration tests exercise the full stack (Express + SQLite + Socket.IO) against a
real test database.

**Setup:** Before the test suite runs, open a fresh in-memory SQLite database, run
migrations, and start the Express/Socket.IO server on a test port. After the suite,
shut it down.

**Auth integration tests:**
- Register a user and confirm a 201 response and the user exists in the database.
- Register the same username twice and confirm a 409 Conflict response.
- Log in with correct credentials and confirm a JWT is returned.
- Log in with wrong password and confirm a 401 response.
- Call a protected route without a token and confirm a 401 response.
- Call a protected route with an expired token and confirm a 401 response.

**Socket integration tests:**
- Connect a socket with a valid JWT and confirm the `connect` event fires.
- Connect with an invalid JWT and confirm the socket is immediately disconnected.
- Simulate a two-player game: connect two sockets, have each join the game room, and
  have Player 1 emit a move. Confirm both sockets receive `board-update` with the
  correct new board state and next player set to Player 2.
- Simulate a winning sequence of moves and confirm both sockets receive `game-over`
  with the correct winner.
- Have Player 2 emit a move on Player 1's turn and confirm only Player 2's socket
  receives an error event.

### 6.3 Manual Testing Checklist — Web + Mobile

Run through this checklist in a browser and on a device/emulator after each major
feature is complete.

**Authentication:**
- [ ] Register a new account and confirm a success message.
- [ ] Attempt to register with an already-taken username and confirm an error.
- [ ] Log in with the registered credentials and land on the Dashboard.
- [ ] Refresh the page and confirm the session is restored (JWT from storage).
- [ ] Click logout and confirm redirection to the Login page and token removal.

**Game Creation:**
- [ ] Click "New Game", enter player count 2, and confirm a 3×3 board renders.
- [ ] Enter player count 3 and confirm a 4×4 board renders.
- [ ] Enter player count 1 and confirm a validation error appears.

**Gameplay:**
- [ ] Open two browser tabs logged in as different users, both joined to the same
  game. Confirm moves in Tab 1 appear in Tab 2 in real time.
- [ ] Attempt to place a move when it is not your turn and confirm the board is
  disabled.
- [ ] Attempt to click an already-filled cell and confirm nothing happens.
- [ ] Play to a win condition and confirm the game-over overlay appears with the
  correct winner.
- [ ] Play to a draw (fill all cells with no winner) and confirm the draw overlay.

**Dashboard:**
- [ ] Confirm active games appear on the dashboard after creating them.
- [ ] Confirm the scoreboard updates after a game ends.
- [ ] Resume an active game from the dashboard and confirm the correct board state
  is shown.

**Mobile (additional):**
- [ ] Confirm the board is touch-responsive and cells are large enough to tap.
- [ ] Rotate the device and confirm the board resizes without layout breakage.

---

## 7. Deployment

### 7.1 Run Locally

**Backend:**
1. Navigate to `BACKEND/`, ensure `.env` is populated with `PORT` and `JWT_SECRET`.
2. Run `npm run dev` (which uses nodemon) or `node server.js`.
3. The server starts on `http://localhost:<PORT>`. Confirm in a browser or with
   curl that `GET /` returns a response.

**Web Frontend:**
1. Navigate to `WEB/`, ensure the `VITE_API_URL` (or equivalent) environment
   variable points to `http://localhost:<PORT>`.
2. Run `npm run dev` (Vite) or `npm start` (CRA).
3. Open `http://localhost:3000` in a browser.

**Mobile (Expo):**
1. Navigate to `MOBILE/` and run `npx expo start`.
2. Scan the QR code with the Expo Go app on a physical device, or press `a` to
   open an Android emulator or `i` for an iOS simulator.
3. Confirm the app connects to the backend URL (use the local machine's LAN IP
   address, e.g., `http://192.168.x.x:<PORT>`, not `localhost`, since the device
   is on a different network interface than the development machine).

**Mobile (Capacitor):**
1. Build the web app: navigate to `WEB/` and run `npm run build`.
2. Run `npx cap sync` to copy the built assets into the native shell.
3. Run `npx cap open android` or `npx cap open ios` to open the project in Android
   Studio or Xcode and run from there.

### 7.2 Production Considerations

**Socket.IO and horizontal scaling:**
Socket.IO maintains persistent WebSocket connections. If the backend is scaled to
multiple server instances (e.g., behind a load balancer), all instances must share
connection state. This is done by adding a **Socket.IO adapter** such as
`@socket.io/redis-adapter`, which uses Redis as a shared message bus between
instances. For the MVP with a single server process, this is not needed.

**Session store:**
JWTs are stateless, so no server-side session store is required. If a deny-list for
logged-out tokens becomes necessary, store revoked JWTs in a fast store (Redis or
an in-memory cache) and check against it in the JWT middleware.

**SQLite to a larger database:**
SQLite runs as a file on the same machine as the server. This is ideal for the MVP.
When the application needs to scale to multiple server replicas with shared database
access, migrate to PostgreSQL or MySQL. Because all SQL is isolated in `BACKEND/db/`,
the migration surface is small — only the database driver and query syntax need to
change.

**HTTPS / WSS:**
In production, always serve the backend over HTTPS and the WebSocket connection
over WSS. Use a reverse proxy (nginx or Caddy) in front of the Node.js server to
terminate TLS. Set Express's `trust proxy` option when running behind a proxy.

**Environment variables in production:**
Never commit `.env` files. Use the hosting platform's secrets manager or environment
variable configuration (e.g., Railway variables, AWS Secrets Manager, Render env)
to inject `JWT_SECRET`, `PORT`, and the database path at runtime.

**Build and serve the web frontend:**
Run `npm run build` in `WEB/` to produce a static bundle in `dist/` (Vite) or
`build/` (CRA). Serve this folder as static files either from the Express server
itself (using `express.static`) or from a CDN / static hosting service (Netlify,
Vercel, Cloudflare Pages). The latter is preferred because it offloads asset serving
from the backend process.

---

*End of Step-by-Step Implementation Guide*
