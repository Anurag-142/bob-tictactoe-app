'use strict';
const { Router } = require('express');
const { registerUser, loginUser } = require('../auth/authService');

const router = Router();

// ── POST /api/auth/register ───────────────────────────────────────────────────
router.post('/register', (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || typeof username !== 'string' || username.trim().length < 3 || username.trim().length > 30) {
      return res.status(400).json({ error: 'Username must be 3–30 characters' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const { userId } = registerUser(username.trim(), password);
    return res.status(201).json({ message: 'Account created', userId });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post('/login', (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const token = loginUser(username.trim(), password);
    if (!token) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    return res.status(200).json({ token });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
