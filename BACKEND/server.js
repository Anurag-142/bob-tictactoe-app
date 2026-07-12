'use strict';
require('dotenv').config();

const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const app = express();

// ── Global middleware ────────────────────────────────────────────────────────
app.use(cors({ origin: '*' })); // tightened per-env in production
app.use(express.json());

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/', (_req, res) => res.json({ status: 'ok' }));

// ── HTTP + Socket.IO server ───────────────────────────────────────────────────
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' },
  transports: ['websocket'],
});

// ── Database (runs migrations on boot) ───────────────────────────────────────
require('./db/database'); // side-effect: opens DB and applies migrations

// ── Routes (mounted after DB so services can import db safely) ────────────────
app.use('/api/auth', require('./src/routes/authRoutes'));
app.use('/api/games', require('./src/routes/gameRoutes'));
app.use('/api/scores', require('./src/routes/scoreRoutes'));

// ── Socket handlers ───────────────────────────────────────────────────────────
require('./src/sockets/socketHandler')(io);

// ── Global error handler ──────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => console.log(`Backend listening on port ${PORT}`));

module.exports = { app, httpServer, io }; // exported for tests
