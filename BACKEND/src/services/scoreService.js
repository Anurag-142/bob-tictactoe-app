'use strict';
const db = require('../../db/database');

/**
 * Return wins/losses/draws for a user.
 */
function getScores(userId) {
  const row = db
    .prepare('SELECT wins, losses, draws FROM scores WHERE user_id = ?')
    .get(userId);
  return row || { wins: 0, losses: 0, draws: 0 };
}

/**
 * After a game ends, update scores for all participants.
 * - winnerId null → draw → everyone gets +1 draw
 * - winnerId set  → winner gets +1 win, everyone else +1 loss
 */
function updateScores(gameId, winnerId) {
  const players = db
    .prepare('SELECT user_id FROM game_players WHERE game_id = ?')
    .all(gameId);

  db.transaction(() => {
    for (const { user_id } of players) {
      db.prepare('INSERT OR IGNORE INTO scores (user_id) VALUES (?)').run(user_id);

      if (winnerId === null) {
        db.prepare('UPDATE scores SET draws = draws + 1 WHERE user_id = ?').run(user_id);
      } else if (user_id === winnerId) {
        db.prepare('UPDATE scores SET wins = wins + 1 WHERE user_id = ?').run(user_id);
      } else {
        db.prepare('UPDATE scores SET losses = losses + 1 WHERE user_id = ?').run(user_id);
      }
    }
  })();
}

/**
 * Return scores for all players in a game (used in game-over broadcast).
 */
function getGameScores(gameId) {
  return db
    .prepare(
      `SELECT u.id AS user_id, u.username, s.wins, s.losses, s.draws
       FROM game_players gp
       JOIN users u ON u.id = gp.user_id
       LEFT JOIN scores s ON s.user_id = u.id
       WHERE gp.game_id = ?`
    )
    .all(gameId);
}

module.exports = { getScores, updateScores, getGameScores };
