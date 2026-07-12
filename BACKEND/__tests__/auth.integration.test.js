'use strict';
const request = require('supertest');

let baseUrl;

// Reset require cache between test files to get a clean DB each run
jest.resetModules();
const helper = require('./testHelper');

beforeAll(async () => {
  await helper.start();
  baseUrl = helper.getBaseUrl();
});

afterAll(async () => {
  await helper.stop();
});

// ── Register ─────────────────────────────────────────────────────────────────
describe('POST /api/auth/register', () => {
  test('creates a new user (201)', async () => {
    const res = await request(baseUrl)
      .post('/api/auth/register')
      .send({ username: 'alice', password: 'password1' });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('userId');
  });

  test('duplicate username returns 409', async () => {
    await request(baseUrl).post('/api/auth/register').send({ username: 'bob', password: 'password1' });
    const res = await request(baseUrl).post('/api/auth/register').send({ username: 'bob', password: 'other123' });
    expect(res.status).toBe(409);
  });

  test('short username returns 400', async () => {
    const res = await request(baseUrl).post('/api/auth/register').send({ username: 'ab', password: 'password1' });
    expect(res.status).toBe(400);
  });

  test('short password returns 400', async () => {
    const res = await request(baseUrl).post('/api/auth/register').send({ username: 'charlie', password: '12' });
    expect(res.status).toBe(400);
  });
});

// ── Login ─────────────────────────────────────────────────────────────────────
describe('POST /api/auth/login', () => {
  beforeAll(async () => {
    await request(baseUrl).post('/api/auth/register').send({ username: 'dave', password: 'password1' });
  });

  test('valid credentials return token (200)', async () => {
    const res = await request(baseUrl).post('/api/auth/login').send({ username: 'dave', password: 'password1' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
  });

  test('wrong password returns 401', async () => {
    const res = await request(baseUrl).post('/api/auth/login').send({ username: 'dave', password: 'wrong!' });
    expect(res.status).toBe(401);
  });

  test('non-existent user returns 401', async () => {
    const res = await request(baseUrl).post('/api/auth/login').send({ username: 'nobody', password: 'password1' });
    expect(res.status).toBe(401);
  });
});

// ── Protected routes ──────────────────────────────────────────────────────────
describe('Protected routes', () => {
  test('missing token returns 401', async () => {
    const res = await request(baseUrl).get('/api/scores');
    expect(res.status).toBe(401);
  });

  test('invalid token returns 401', async () => {
    const res = await request(baseUrl)
      .get('/api/scores')
      .set('Authorization', 'Bearer not.a.real.token');
    expect(res.status).toBe(401);
  });

  test('valid token allows access', async () => {
    // Register + login to get a real token
    await request(baseUrl).post('/api/auth/register').send({ username: 'eve', password: 'password1' });
    const loginRes = await request(baseUrl).post('/api/auth/login').send({ username: 'eve', password: 'password1' });
    const { token } = loginRes.body;

    const res = await request(baseUrl).get('/api/scores').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('wins');
  });
});
