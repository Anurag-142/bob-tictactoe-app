'use strict';
const request = require('supertest');
const { io: ioClient } = require('socket.io-client');

jest.resetModules();
const helper = require('./testHelper');

let baseUrl;
let p1Token, p2Token;
let p1Id, p2Id;

async function createAndLoginUser(username) {
  await request(baseUrl).post('/api/auth/register').send({ username, password: 'password1' });
  const res = await request(baseUrl).post('/api/auth/login').send({ username, password: 'password1' });
  return res.body.token;
}

function makeSocket(token) {
  return ioClient(baseUrl, {
    auth: { token },
    transports: ['websocket'],
    forceNew: true,
  });
}

function waitFor(socket, event, timeout = 3000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout waiting for "${event}"`)), timeout);
    socket.once(event, (data) => { clearTimeout(timer); resolve(data); });
  });
}

beforeAll(async () => {
  await helper.start();
  baseUrl = helper.getBaseUrl();

  p1Token = await createAndLoginUser('p1_sock');
  p2Token = await createAndLoginUser('p2_sock');

  // Decode user IDs from tokens
  p1Id = JSON.parse(Buffer.from(p1Token.split('.')[1], 'base64').toString()).userId;
  p2Id = JSON.parse(Buffer.from(p2Token.split('.')[1], 'base64').toString()).userId;
});

afterAll(async () => {
  await helper.stop();
});

// ── Connection ────────────────────────────────────────────────────────────────
describe('Socket.IO connection', () => {
  test('valid JWT connects successfully', (done) => {
    const s = makeSocket(p1Token);
    s.on('connect', () => { s.disconnect(); done(); });
    s.on('connect_error', (err) => { s.disconnect(); done(err); });
  });

  test('invalid JWT is rejected', (done) => {
    const s = makeSocket('bad.token.here');
    s.on('connect_error', () => { s.disconnect(); done(); });
    s.on('connect', () => { s.disconnect(); done(new Error('Should not connect')); });
  });
});

// ── Game flow ─────────────────────────────────────────────────────────────────
describe('Socket.IO game flow', () => {
  let gameId;
  let s1, s2;

  beforeAll(async () => {
    // Create a 2-player game as p1
    const res = await request(baseUrl)
      .post('/api/games')
      .set('Authorization', `Bearer ${p1Token}`)
      .send({ playerCount: 2 });
    gameId = res.body.gameId;

    // Connect both sockets
    s1 = makeSocket(p1Token);
    s2 = makeSocket(p2Token);

    await Promise.all([
      waitFor(s1, 'connect'),
      waitFor(s2, 'connect'),
    ]);
  });

  afterAll(() => {
    s1.disconnect();
    s2.disconnect();
  });

  test('join-game emits game-state to the joining socket', async () => {
    s1.emit('join-game', { gameId });
    const state = await waitFor(s1, 'game-state');
    expect(state).toHaveProperty('id', gameId);
    expect(state).toHaveProperty('board');
  });

  test('second player joining also receives game-state', async () => {
    s2.emit('join-game', { gameId });
    const state = await waitFor(s2, 'game-state');
    expect(state).toHaveProperty('id', gameId);
  });

  test('valid move broadcasts board-update to both players', async () => {
    // P1 is at player_index 0, so it is their turn
    s1.emit('move', { gameId, row: 0, col: 0 });
    const [upd1, upd2] = await Promise.all([
      waitFor(s1, 'board-update'),
      waitFor(s2, 'board-update'),
    ]);
    expect(upd1.board[0][0]).toBe('X');
    expect(upd2.board[0][0]).toBe('X');
    expect(upd1.turnIndex).toBe(1); // now P2's turn
  });

  test('move out of turn sends error only to that socket', async () => {
    // It is now P2's turn; P1 tries to move again
    s1.emit('move', { gameId, row: 0, col: 1 });
    const err = await waitFor(s1, 'error');
    expect(err.message).toMatch(/not your turn/i);
  });

  test('win sequence triggers game-over on both sockets', async () => {
    // Current board: X at (0,0). P2 to move, then P1, etc.
    // winLength = 2 on a 3×3 board
    // P2 plays (1,0), P1 plays (0,1) → P1 wins horizontally (0,0)+(0,1)
    s2.emit('move', { gameId, row: 1, col: 0 }); // P2 turn → O at (1,0)
    await waitFor(s2, 'board-update');

    // P1 plays winning move
    s1.emit('move', { gameId, row: 0, col: 1 }); // X at (0,1) — horizontal win with (0,0)
    const [go1, go2] = await Promise.all([
      waitFor(s1, 'game-over'),
      waitFor(s2, 'game-over'),
    ]);
    expect(go1.result).toBe('win');
    expect(go1.winnerId).toBe(p1Id);
    expect(go2.result).toBe('win');
  });
});
