'use strict';
/**
 * Migration 002 — games table
 */
module.exports = function (db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS games (
      id           TEXT    PRIMARY KEY,
      player_count INTEGER NOT NULL,
      board_size   INTEGER NOT NULL,
      win_length   INTEGER NOT NULL,
      board_state  TEXT    NOT NULL,
      turn_index   INTEGER NOT NULL DEFAULT 0,
      status       TEXT    NOT NULL DEFAULT 'active',
      winner_id    INTEGER REFERENCES users(id),
      created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);
};
