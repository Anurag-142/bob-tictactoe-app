'use strict';
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../db/database');

const BCRYPT_ROUNDS = 12;

/**
 * Register a new user.
 * Returns { userId } on success, throws on duplicate username.
 */
function registerUser(username, password) {
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    const err = new Error('Username already taken');
    err.status = 409;
    throw err;
  }
  const passwordHash = bcrypt.hashSync(password, BCRYPT_ROUNDS);

  const result = db
    .prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)')
    .run(username, passwordHash);

  const userId = result.lastInsertRowid;

  // Initialise scores row
  db.prepare(
    'INSERT OR IGNORE INTO scores (user_id, wins, losses, draws) VALUES (?, 0, 0, 0)'
  ).run(userId);

  return { userId };
}

/**
 * Authenticate an existing user.
 * Returns a signed JWT string on success, null on bad credentials.
 */
function loginUser(username, password) {
  const user = db
    .prepare('SELECT id, username, password_hash FROM users WHERE username = ?')
    .get(username);

  if (!user) return null;

  const match = bcrypt.compareSync(password, user.password_hash);
  if (!match) return null;

  const token = jwt.sign(
    { userId: user.id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );

  return token;
}

module.exports = { registerUser, loginUser };
