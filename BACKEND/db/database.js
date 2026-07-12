'use strict';
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const Database = require('better-sqlite3');

const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(__dirname, 'tictactoe.db');

// Ensure the directory exists
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);

// Performance: Write-Ahead Logging
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── Migration tracking table ──────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS migrations (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL UNIQUE,
    applied_at TEXT    NOT NULL DEFAULT (datetime('now'))
  )
`);

// ── Run pending migrations in order ──────────────────────────────────────────
const migrationsDir = path.join(__dirname, 'migrations');
const files = fs
  .readdirSync(migrationsDir)
  .filter((f) => f.endsWith('.js'))
  .sort();

for (const file of files) {
  const already = db
    .prepare('SELECT id FROM migrations WHERE name = ?')
    .get(file);
  if (!already) {
    const migration = require(path.join(migrationsDir, file));
    db.transaction(() => {
      migration(db);
      db.prepare('INSERT INTO migrations (name) VALUES (?)').run(file);
    })();
    console.log(`[DB] Applied migration: ${file}`);
  }
}

module.exports = db;
