'use strict';
/**
 * Migration 004 — moves and scores tables
 */
module.exports = function (db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS moves (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id    TEXT    NOT NULL REFERENCES games(id),
      user_id    INTEGER NOT NULL REFERENCES users(id),
      row        INTEGER NOT NULL,
      col        INTEGER NOT NULL,
      placed_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS scores (
      user_id INTEGER PRIMARY KEY REFERENCES users(id),
      wins    INTEGER NOT NULL DEFAULT 0,
      losses  INTEGER NOT NULL DEFAULT 0,
      draws   INTEGER NOT NULL DEFAULT 0
    );
  `);
};
