'use strict';
/**
 * Integration test helper.
 * Creates a fresh in-memory SQLite database, runs all migrations,
 * and starts the Express+Socket.IO server on a free port.
 *
 * Usage:
 *   const { start, stop, app, db } = require('./testHelper');
 *   beforeAll(start);
 *   afterAll(stop);
 */

const http = require('http');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const express = require('express');
const { Server } = require('socket.io');

let _server;
let _db;

function buildDb() {
  const db = new Database(':memory:');
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // migrations tracking
  db.exec(`CREATE TABLE IF NOT EXISTS migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  const migrationsDir = path.join(__dirname, '../db/migrations');
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.js')).sort();
  for (const file of files) {
    const migration = require(path.join(migrationsDir, file));
    db.transaction(() => {
      migration(db);
      db.prepare('INSERT INTO migrations (name) VALUES (?)').run(file);
    })();
  }
  return db;
}

async function start() {
  // Patch the db module so all services use the in-memory DB
  _db = buildDb();
  const dbModule = require('../db/database');
  // Replace every property on the exported object with the in-memory db's methods
  // by reassigning require cache
  require.cache[require.resolve('../db/database')].exports = _db;

  const app = express();
  app.use(express.json());
  app.use(require('cors')());
  app.use('/api/auth', require('../src/routes/authRoutes'));
  app.use('/api/games', require('../src/routes/gameRoutes'));
  app.use('/api/scores', require('../src/routes/scoreRoutes'));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    res.status(err.status || 500).json({ error: err.message });
  });

  const httpServer = http.createServer(app);
  const io = new Server(httpServer, { cors: { origin: '*' }, transports: ['websocket'] });
  require('../src/sockets/socketHandler')(io);

  await new Promise((resolve) => httpServer.listen(0, resolve)); // 0 = random free port
  _server = httpServer;
  _server._io = io;
  _server._app = app;
}

async function stop() {
  await new Promise((resolve) => _server.close(resolve));
  _db.close();
}

function getBaseUrl() {
  return `http://localhost:${_server.address().port}`;
}

function getDb() {
  return _db;
}

module.exports = { start, stop, getBaseUrl, getDb };
