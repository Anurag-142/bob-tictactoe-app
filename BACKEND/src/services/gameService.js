'use strict';
const { randomUUID } = require('crypto');
const db = require('../../db/database');
const { createBoard } = require('../game/board');

/**
 * Create a new game session.
 * Only the creator is inserted into game_players here;
 * additional players join via the socket `join-game` event.
 */
function createGame(playerCount, creatorUserId) {
  const { board, boardSize, winLength, symbolMap } = createBoard(playerCount);
  const gameId = randomUUID();

  db.transaction(() => {
    db.prepare(
      `INSERT INTO games (id, player_count, board_size, win_length, board_state, turn_index, status)
       VALUES (?, ?, ?, ?, ?, 0, 'active')`
    ).run(gameId, playerCount, boardSize, winLength, JSON.stringify(board));

    db.prepare(
      `INSERT INTO game_players (game_id, user_id, player_index, symbol) VALUES (?, ?, ?, ?)`
    ).run(gameId, creatorUserId, 0, symbolMap[0]);

    // Ensure scores row exists
    db.prepare(
      'INSERT OR IGNORE INTO scores (user_id) VALUES (?)'
    ).run(creatorUserId);
  })();

  return {
    gameId,
    gameState: {
      id: gameId,
      playerCount,
      boardSize,
      winLength,
      board,
      symbolMap,
      turnIndex: 0,
      status: 'active',
    },
  };
}

/**
 * Return the current full state of a game.
 */
function getGameState(gameId) {
  const game = db.prepare('SELECT * FROM games WHERE id = ?').get(gameId);
  if (!game) return null;

  const players = db
    .prepare(
      `SELECT gp.player_index, gp.symbol, u.id AS user_id, u.username
       FROM game_players gp
       JOIN users u ON u.id = gp.user_id
       WHERE gp.game_id = ?
       ORDER BY gp.player_index`
    )
    .all(gameId);

  return {
    id: game.id,
    playerCount: game.player_count,
    boardSize: game.board_size,
    winLength: game.win_length,
    board: JSON.parse(game.board_state),
    turnIndex: game.turn_index,
    status: game.status,
    winnerId: game.winner_id,
    players,
    symbolMap: players.map((p) => p.symbol),
  };
}

/**
 * Return all active games the given user participates in.
 */
function getActiveGames(userId) {
  return db
    .prepare(
      `SELECT g.id, g.player_count, g.board_size, g.status, g.created_at
       FROM games g
       JOIN game_players gp ON gp.game_id = g.id
       WHERE gp.user_id = ? AND g.status = 'active'
       ORDER BY g.created_at DESC`
    )
    .all(userId);
}

/**
 * Add a player to an existing game (called from socket join-game).
 * Returns the player_index assigned, or null if the game is already full or
 * the player is already in it.
 */
function joinGame(gameId, userId) {
  const game = db.prepare('SELECT * FROM games WHERE id = ?').get(gameId);
  if (!game || game.status !== 'active') return null;

  const existing = db
    .prepare('SELECT player_index FROM game_players WHERE game_id = ? AND user_id = ?')
    .get(gameId, userId);
  if (existing) return existing.player_index;

  const currentPlayers = db
    .prepare('SELECT COUNT(*) as cnt FROM game_players WHERE game_id = ?')
    .get(gameId);

  if (currentPlayers.cnt >= game.player_count) return null; // game full

  const symbolMap = JSON.parse('["X","O","A","B","C","D","E","F"]');
  const playerIndex = currentPlayers.cnt;
  const symbol = playerIndex === 0 ? 'X' : playerIndex === 1 ? 'O' : symbolMap[playerIndex];

  // Recalculate symbol from board creation rules
  const { symbolMap: sm } = require('../game/board').createBoard(game.player_count);
  const assignedSymbol = sm[playerIndex];

  db.transaction(() => {
    db.prepare(
      'INSERT OR IGNORE INTO game_players (game_id, user_id, player_index, symbol) VALUES (?, ?, ?, ?)'
    ).run(gameId, userId, playerIndex, assignedSymbol);

    db.prepare('INSERT OR IGNORE INTO scores (user_id) VALUES (?)').run(userId);
  })();

  return playerIndex;
}

module.exports = { createGame, getGameState, getActiveGames, joinGame };
