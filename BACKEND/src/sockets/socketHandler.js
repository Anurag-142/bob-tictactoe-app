'use strict';
const jwt = require('jsonwebtoken');
const db = require('../../db/database');
const { getGameState, joinGame } = require('../services/gameService');
const { detectResult } = require('../game/winDetector');
const { advanceTurn, isPlayerTurn } = require('../game/turnManager');
const { updateScores, getGameScores } = require('../services/scoreService');

/**
 * Register all Socket.IO event handlers on the given `io` instance.
 * @param {import('socket.io').Server} io
 */
function registerSocketHandlers(io) {
  // ── JWT authentication middleware ──────────────────────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication error'));

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      socket.data.user = { userId: payload.userId, username: payload.username };
      next();
    } catch {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const { userId, username } = socket.data.user;
    console.log(`[Socket] Connected: ${username} (${socket.id})`);

    // ── join-game ────────────────────────────────────────────────────────────
    socket.on('join-game', ({ gameId }) => {
      if (!gameId) return;

      // Add to game_players if a slot is available
      const playerIndex = joinGame(gameId, userId);
      if (playerIndex === null) {
        return socket.emit('error', { message: 'Unable to join game — game is full or not found' });
      }

      socket.join('game:' + gameId);

      const state = getGameState(gameId);
      socket.emit('game-state', state);
      console.log(`[Socket] ${username} joined game ${gameId} as player ${playerIndex}`);
    });

    // ── move ─────────────────────────────────────────────────────────────────
    socket.on('move', ({ gameId, row, col }) => {
      // 1 — Load game
      const game = db.prepare('SELECT * FROM games WHERE id = ?').get(gameId);
      if (!game) return socket.emit('error', { message: 'Game not found' });
      if (game.status !== 'active') return socket.emit('error', { message: 'Game is not active' });

      // 2 — Find player in this game
      const playerRow = db
        .prepare('SELECT player_index, symbol FROM game_players WHERE game_id = ? AND user_id = ?')
        .get(gameId, userId);
      if (!playerRow) return socket.emit('error', { message: 'You are not a participant in this game' });

      // 3 — Turn check
      const gameState = { turnIndex: game.turn_index, playerCount: game.player_count };
      if (!isPlayerTurn(gameState, playerRow.player_index)) {
        return socket.emit('error', { message: 'Not your turn' });
      }

      // 4 — Bounds check
      const size = game.board_size;
      const r = parseInt(row, 10);
      const c = parseInt(col, 10);
      if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= size || c < 0 || c >= size) {
        return socket.emit('error', { message: 'Invalid cell coordinates' });
      }

      // 5 — Parse board and check cell is empty
      const board = JSON.parse(game.board_state);
      if (board[r][c] !== null) {
        return socket.emit('error', { message: 'Cell already taken' });
      }

      // 6 — Place mark
      board[r][c] = playerRow.symbol;

      // 7 — Detect result
      const { result } = detectResult(board, r, c, game.win_length, playerRow.symbol);

      if (result === 'continue') {
        // Advance turn and persist
        const newState = advanceTurn(gameState);
        db.transaction(() => {
          db.prepare('UPDATE games SET board_state = ?, turn_index = ? WHERE id = ?')
            .run(JSON.stringify(board), newState.turnIndex, gameId);
          db.prepare('INSERT INTO moves (game_id, user_id, row, col) VALUES (?, ?, ?, ?)')
            .run(gameId, userId, r, c);
        })();

        // Find next player info
        const nextPlayer = db
          .prepare(
            'SELECT gp.user_id, u.username FROM game_players gp JOIN users u ON u.id = gp.user_id WHERE gp.game_id = ? AND gp.player_index = ?'
          )
          .get(gameId, newState.turnIndex);

        io.to('game:' + gameId).emit('board-update', {
          board,
          turnIndex: newState.turnIndex,
          nextPlayerId: nextPlayer ? nextPlayer.user_id : null,
          nextPlayerUsername: nextPlayer ? nextPlayer.username : null,
        });

      } else {
        // Game over — win or draw
        const winnerId = result === 'win' ? userId : null;

        db.transaction(() => {
          db.prepare('UPDATE games SET board_state = ?, status = ?, winner_id = ? WHERE id = ?')
            .run(JSON.stringify(board), 'finished', winnerId, gameId);
          db.prepare('INSERT INTO moves (game_id, user_id, row, col) VALUES (?, ?, ?, ?)')
            .run(gameId, userId, r, c);
          updateScores(gameId, winnerId);
        })();

        const updatedScores = getGameScores(gameId);

        io.to('game:' + gameId).emit('game-over', {
          result,
          winnerId,
          winnerUsername: result === 'win' ? username : null,
          board,
          updatedScores,
        });
      }
    });

    // ── leave-game ───────────────────────────────────────────────────────────
    socket.on('leave-game', ({ gameId }) => {
      socket.leave('game:' + gameId);
    });

    // ── disconnect ───────────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`[Socket] Disconnected: ${username} (${socket.id})`);
    });
  });
}

module.exports = registerSocketHandlers;
