'use strict';
const { Router } = require('express');
const authenticate = require('../middleware/authenticate');
const { createGame, getGameState, getActiveGames } = require('../services/gameService');

const router = Router();
router.use(authenticate);

// ── POST /api/games — create a new game ──────────────────────────────────────
router.post('/', (req, res, next) => {
  try {
    const playerCount = parseInt(req.body.playerCount, 10);
    if (!Number.isInteger(playerCount) || playerCount < 2 || playerCount > 8) {
      return res.status(400).json({ error: 'playerCount must be an integer between 2 and 8' });
    }
    const result = createGame(playerCount, req.user.userId);
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// ── GET /api/games — active games for the authenticated user ─────────────────
router.get('/', (req, res, next) => {
  try {
    const games = getActiveGames(req.user.userId);
    return res.status(200).json(games);
  } catch (err) {
    next(err);
  }
});

// ── GET /api/games/:id — full game state ─────────────────────────────────────
router.get('/:id', (req, res, next) => {
  try {
    const state = getGameState(req.params.id);
    if (!state) return res.status(404).json({ error: 'Game not found' });
    return res.status(200).json(state);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
