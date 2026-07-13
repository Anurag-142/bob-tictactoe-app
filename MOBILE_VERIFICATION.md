# Mobile Verification Report

> **App**: Tic-Tac-Toe · **Platform**: React Native (Expo SDK 57) · **Date**: 2025

---

## 1. Local Run Instructions

### Prerequisites

| Requirement | Version | Install |
|---|---|---|
| Node.js | ≥ 18 LTS | https://nodejs.org |
| npm | ≥ 9 | Bundled with Node |
| Expo CLI | latest | `npm i -g expo-cli` (optional — `npx expo` works without global install) |
| Expo Go app | latest | iOS App Store / Google Play |
| Backend server | running on port 4000 | See `BACKEND/` README |

### Step 1 — Start the backend

```bash
cd BACKEND
npm install
npm start          # starts Express + Socket.IO on http://localhost:4000
```

### Step 2 — Install mobile dependencies

```bash
cd Prog-Files/MOBILE
npm install
```

### Step 3 — Configure the backend URL

Open [`Prog-Files/MOBILE/src/config.js`](Prog-Files/MOBILE/src/config.js) and set the correct
addresses for your environment:

| Target | `API_URL` | `SOCKET_URL` |
|---|---|---|
| iOS Simulator (macOS) | `http://localhost:4000/api` | `http://localhost:4000` |
| Android Emulator | `http://10.0.2.2:4000/api` | `http://10.0.2.2:4000` |
| Physical device (same LAN) | `http://<YOUR_LAN_IP>:4000/api` | `http://<YOUR_LAN_IP>:4000` |

**Alternative — use a `.env` file** (Expo inlines `EXPO_PUBLIC_*` variables automatically):

```dotenv
# Prog-Files/MOBILE/.env
EXPO_PUBLIC_API_URL=http://192.168.1.42:4000/api
EXPO_PUBLIC_SOCKET_URL=http://192.168.1.42:4000
```

Find your LAN IP with `ipconfig` (Windows) / `ifconfig` (macOS/Linux).

### Step 4 — Start the Expo dev server

```bash
cd Prog-Files/MOBILE
npx expo start          # opens Metro bundler + QR code in terminal
```

| Flag | Purpose |
|---|---|
| `--android` | Opens Android Emulator directly |
| `--ios` | Opens iOS Simulator (macOS only) |
| `--web` | Opens the app in a browser tab (limited native APIs) |
| `--clear` | Clears Metro bundler cache (use when changing config) |

### Step 5 — Load on device / simulator

- **Expo Go (physical device)**: scan the QR code shown in the terminal with the Expo Go
  app. Both the phone and dev machine must be on the same Wi-Fi network.
- **Android Emulator**: press `a` in the Metro terminal (AVD must be running).
- **iOS Simulator**: press `i` in the Metro terminal (Xcode must be installed, macOS only).

### Step 6 — Run a full local game

1. Register two accounts (use two browser tabs on the web, or two simulators).
2. Log in on mobile as Player 1.
3. Player 1 creates a game → note the game ID.
4. Player 2 joins via web or a second mobile instance.
5. Verify turn-by-turn play, win detection, and the game-over modal.

---

## 2. Feature Verification Checklist

### 2.1 Authentication

| Feature | Web behaviour | Mobile equivalent | Status |
|---|---|---|---|
| Register | `/register` page with username + password | `RegisterScreen` — same validation (3–30 chars, 6+ char password) | ✅ Parity |
| Login | `/login` page, JWT stored in `localStorage` | `LoginScreen`, JWT stored in `AsyncStorage` | ✅ Parity |
| Logout | Clears `localStorage`, navigates to `/login` | Clears `AsyncStorage`, socket disconnected, navigator resets via `AuthContext` | ✅ Parity |
| Session restore | On page reload, reads token from `localStorage` | On app launch, reads token from `AsyncStorage`; expired tokens auto-cleared | ✅ Parity |
| Expired token | `auth:logout` event forces redirect | `decodeToken()` checks `exp`; stale tokens removed on startup | ✅ Parity |

### 2.2 Dashboard

| Feature | Web behaviour | Mobile equivalent | Status |
|---|---|---|---|
| Score display | Win / Loss / Draw counters | Same three counters in a card row | ✅ Parity |
| Live score update | `game-over` socket event refreshes scores | Same socket listener in `useEffect` | ✅ Parity |
| New game — player count | Number input 2–8 | `TextInput` with `keyboardType="number-pad"` | ✅ Parity |
| New game — mode selector | *(pending web implementation)* | `👥 vs Player` / `🤖 vs AI` toggle buttons | ✅ Mobile-first |
| AI mode lock | — | Player count field disabled (fixed at 2) when AI selected | ✅ |
| Active games list | Table with Resume button | Card list with `Resume →` | ✅ Parity |
| Board size hint | Label text | Hint text under section title | ✅ Parity |

### 2.3 Dynamic Board

| Feature | Web behaviour | Mobile equivalent | Status |
|---|---|---|---|
| NxN grid | CSS Grid `repeat(N, 1fr)` | `useWindowDimensions` → `Math.floor` cell size | ✅ Parity |
| Orientation reflow | CSS auto-reflows | `useWindowDimensions` re-renders on rotation | ✅ |
| Min cell touch target | N/A (mouse pointer) | `Math.max(cellSize, 44)` — Apple HIG / Material minimum | ✅ Mobile-specific |
| Cell colours | X=red, O=blue, others=green | Same hex values (`#dc3545`, `#0d6efd`, `#198754`) | ✅ Parity |
| Winning-cell highlight | *(pending web animation)* | Green background (`#198754`) + white symbol on `winnerCells` | ✅ Mobile-first |
| Disabled state | Cells not clickable when not your turn | `activeOpacity={1}` + no `onPress` handler | ✅ Parity |
| Accessibility labels | `aria-label` on cells | `accessibilityRole`, `accessibilityLabel`, `accessibilityState` | ✅ Mobile-specific |

### 2.4 Real-Time Turn Sync

| Feature | Web behaviour | Mobile equivalent | Status |
|---|---|---|---|
| `board-update` event | Updates board + turn index | Same listener in `GameScreen.useEffect` | ✅ Parity |
| `game-over` event | Shows overlay | Shows Modal; carries `winnerCells` | ✅ Parity |
| `error` event | Alert banner, 3 s timeout | `errorBanner` View, 3 s timeout | ✅ Parity |
| Turn indicator — my turn | Green `alert-success` | Green banner (`#d1e7dd`) | ✅ Parity |
| Turn indicator — waiting | Grey `alert-secondary` | Grey banner (`#e9ecef`) | ✅ Parity |
| AI thinking indicator | *(pending web implementation)* | Amber banner (`#fff3cd`) + `ActivityIndicator` spinner | ✅ Mobile-first |
| Board locked during AI turn | — | `disabled={aiThinking}` passed to `Board` | ✅ |
| Player badges | Bootstrap `badge` | Rounded `View` with active/inactive background | ✅ Parity |
| Socket reconnect | `reconnectionAttempts: 5` | Same setting in `socketService.js` | ✅ Parity |

---

## 3. Platform-Specific Adjustments

### 3.1 Touch Input

- **Minimum touch target** — every cell enforces `Math.max(cellSize, 44)` points (44 pt is
  Apple HIG / 48 dp Material Design minimum). On small boards the cell grows beyond the
  computed size to remain tappable.
- **`TouchableOpacity`** — `activeOpacity={0.6}` on tappable cells gives immediate visual
  feedback; non-clickable cells use `activeOpacity={1}` to suppress ripple/fade.
- **No hover state** — the web `hover-cell` CSS class has no mobile equivalent; instead the
  `clickable` style (`#f0f4ff` background + blue border) is always visible on eligible cells,
  making the interactive region immediately obvious without hover.
- **Keyboard submit** — `TextInput` fields use `returnKeyType` and `onSubmitEditing` so
  users can confirm forms without tapping a separate button.
- **`KeyboardAvoidingView`** — Login and Register screens wrap content in
  `KeyboardAvoidingView` with platform-specific `behavior` (`padding` on iOS, `height` on
  Android) to prevent the software keyboard from obscuring inputs.

### 3.2 Screen Size Breakpoints

React Native does not use CSS breakpoints; the layout adapts through:

| Mechanism | Where used |
|---|---|
| `useWindowDimensions()` | `Board.js` — recalculates `boardWidth` and `cellSize` on every render, including after rotation |
| `boardWidth = screenWidth * 0.9` | Leaves a 5 % margin on each side, works from 320 pt (iPhone SE) to 428 pt (iPhone Pro Max) and tablets |
| `maxWidth: 420` on auth cards | Login / Register cards cap their width so they don't stretch across tablet screens |
| `flexWrap: 'wrap'` on player badges | Badges wrap to a second row when many players are listed |
| `ScrollView` on all screens | Prevents content clipping on short screens (e.g. with a large keyboard open) |

**Orientation**: `app.json` sets `"orientation": "portrait"`. If landscape is enabled in
future, `useWindowDimensions` in `Board.js` will correctly recompute cell sizes without any
further change.

### 3.3 Notification / Session Handling

| Concern | Approach |
|---|---|
| **Background / foreground transitions** | Socket.IO `reconnection: true` with 5 attempts at 1.5 s intervals handles brief background suspensions. For long suspensions, the game state is re-fetched via `api.getGameState()` when the `GameScreen` mounts. |
| **Token expiry** | `AuthContext` checks `payload.exp` on both startup and login. An expired token is deleted from `AsyncStorage` so the next app launch lands on the login screen. No in-session expiry check is done (MVP scope). |
| **Push notifications** | Out of scope per `IMPLEMENTATION_PLAN.md`. A future integration would use `expo-notifications` + a server-side webhook that fires `POST /notify` after `game-over` to push "It's your turn" messages when the app is backgrounded. |
| **Deep links** | Not implemented (MVP). A deep link to `tictactoe://game/<id>` would allow resuming a game from a push notification. |
| **AsyncStorage vs SecureStore** | JWT is stored in `@react-native-async-storage/async-storage`. For higher security in a production build, switch to `expo-secure-store` which uses the device Keychain (iOS) / Keystore (Android). |

### 3.4 Platform-Specific `config.js` Values

See [`Prog-Files/MOBILE/src/config.js`](Prog-Files/MOBILE/src/config.js):

| Platform | `API_URL` | `SOCKET_URL` |
|---|---|---|
| iOS Simulator | `http://localhost:4000/api` | `http://localhost:4000` |
| Android Emulator | `http://10.0.2.2:4000/api` | `http://10.0.2.2:4000` |
| Physical device | `http://<LAN_IP>:4000/api` | `http://<LAN_IP>:4000` |
| Production / EAS Build | Set via `EXPO_PUBLIC_API_URL` env var | Set via `EXPO_PUBLIC_SOCKET_URL` env var |

---

## 4. Parity Gaps and Known Limitations

| Item | Web | Mobile | Notes |
|---|---|---|---|
| Cell mark animation | *(pending)* | None | Web will get CSS `@keyframes markIn`; mobile equivalent would use `Animated.spring` — deferred |
| Winning-line pulse | *(pending)* | Static green fill | Web will get CSS `@keyframes pulse`; mobile equivalent would use `Animated.loop` — deferred |
| Game mode selector UI | *(pending)* | ✅ Implemented | Mobile leads web here; web to be added in `DashboardPage.jsx` |
| `created_at` timestamp | Shown in active games table | Not shown (card view) | Minor; not a functional gap |
| `handleUnauthorized` 401 redirect | `auth:logout` event | Not wired | Low priority — token expiry on startup handles the common case |

---

## 5. Expo Build Packaging Notes

### Development (Expo Go)
No native build required. `npx expo start` serves a JavaScript bundle directly to the
Expo Go host app. This covers 100 % of the JS/React Native layer and is sufficient for
verifying all features in this project.

### Production build (EAS Build — optional)

```bash
npm install -g eas-cli
eas login                         # authenticate with your Expo account
eas build --platform android      # produces .apk / .aab
eas build --platform ios          # produces .ipa (requires Apple Developer account)
```

Create `eas.json` in `Prog-Files/MOBILE/`:

```json
{
  "build": {
    "development": { "developmentClient": true, "distribution": "internal" },
    "preview":     { "distribution": "internal" },
    "production":  {}
  }
}
```

Set `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_SOCKET_URL` in the EAS environment variable
dashboard (or in `eas.json` under `env`) before building for production.

### Android Emulator (no physical device)

1. Install Android Studio.
2. Open **AVD Manager** → create a Pixel device with API 33+.
3. Start the emulator, then run `npx expo start --android`.
4. Set `API_URL = 'http://10.0.2.2:4000/api'` in `config.js` (Android loopback).

### iOS Simulator (macOS only)

1. Install Xcode from the App Store.
2. Run `npx expo start --ios`.
3. `localhost` resolves correctly to the host machine — no config change needed.

---

*End of MOBILE_VERIFICATION.md*
