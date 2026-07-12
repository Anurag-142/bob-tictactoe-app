'use strict';
const { Router } = require('express');
const authenticate = require('../middleware/authenticate');
const { getScores } = require('../services/scoreService');

const router = Router();
router.use(authenticate);

// ── GET /api/scores ───────────────────────────────────────────────────────────
router.get('/', (req, res, next) => {
  try {
    const scores = getScores(req.user.userId);
    return res.status(200).json(scores);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
