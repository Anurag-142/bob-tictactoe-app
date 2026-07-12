'use strict';
/**
 * Migration 003 — game_players table
 */
module.exports = function (db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS game_players (
      game_id      TEXT    NOT NULL REFERENCES games(id),
      user_id      INTEGER NOT NULL REFERENCES users(id),
      player_index INTEGER NOT NULL,
      symbol       TEXT    NOT NULL,
      PRIMARY KEY (game_id, user_id)
    )
  `);
};
