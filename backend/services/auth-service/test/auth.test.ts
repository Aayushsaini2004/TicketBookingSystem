import request from 'supertest';
import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startTestDb, type TestDb } from '../../../packages/shared/test/db.ts';
import { createAuthApp } from '../src/app.ts';

const JWT_SECRET = 'test-secret';
const alice = { name: 'Alice', email: 'alice@example.com', password: 'correct-horse' };

let db: TestDb;
let app: ReturnType<typeof createAuthApp>;

beforeAll(async () => {
  db = await startTestDb();
  app = createAuthApp({ db: db.connection, jwtSecret: JWT_SECRET });
  await db.syncIndexes();
});
afterAll(() => db.stop());
beforeEach(() => db.clear());

describe('POST /api/auth/register', () => {
  it('creates a normal user and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send(alice);

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Alice', email: alice.email, role: 'user' });
    expect(jwt.verify(res.body.token, JWT_SECRET)).toMatchObject({ sub: res.body.user.id, role: 'user' });
  });

  it('never returns or stores the plain password', async () => {
    const res = await request(app).post('/api/auth/register').send(alice);

    expect(JSON.stringify(res.body)).not.toContain(alice.password);
    const stored = await db.connection.collection('users').findOne({ email: alice.email });
    expect(JSON.stringify(stored)).not.toContain(alice.password);
  });

  it('ignores an attempt to register as admin', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...alice, role: 'admin' });

    expect(res.body.user.role).toBe('user');
  });

  it('rejects an email that is already registered, ignoring case', async () => {
    await request(app).post('/api/auth/register').send(alice);

    const res = await request(app).post('/api/auth/register').send({ ...alice, email: 'ALICE@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it.each([
    ['a missing name', { name: '' }],
    ['an invalid email', { email: 'not-an-email' }],
    ['a short password', { password: 'short' }],
  ])('rejects %s', async (_case, override) => {
    const res = await request(app).post('/api/auth/register').send({ ...alice, ...override });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => request(app).post('/api/auth/register').send(alice));

  it('returns a token for correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: alice.email, password: alice.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it.each([
    ['a wrong password', { email: alice.email, password: 'wrong-password' }],
    ['an unknown email', { email: 'nobody@example.com', password: alice.password }],
  ])('rejects %s with the same message', async (_case, credentials) => {
    const res = await request(app).post('/api/auth/login').send(credentials);

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });
});
