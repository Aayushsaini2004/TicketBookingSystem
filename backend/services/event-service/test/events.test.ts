import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startTestDb, type TestDb } from '../../../packages/shared/test/db.ts';
import { asAdmin, asAlice, inDays, INTERNAL_KEY, JWT_SECRET, sampleEvent } from '../../../packages/shared/test/helpers.ts';
import { createEventApp } from '../src/app.ts';

let db: TestDb;
let app: ReturnType<typeof createEventApp>;

beforeAll(async () => {
  db = await startTestDb();
  app = createEventApp({ db: db.connection, jwtSecret: JWT_SECRET, internalKey: INTERNAL_KEY });
  await db.syncIndexes();
});
afterAll(() => db.stop());
beforeEach(() => db.clear());

const create = (override = {}) => request(app).post('/api/events').set('Authorization', asAdmin()).send(sampleEvent(override));
const list = () => request(app).get('/api/events').set('Authorization', asAlice());

describe('access control', () => {
  it('requires a signed-in user to list events', async () => {
    expect((await request(app).get('/api/events')).status).toBe(401);
  });

  it.each([
    ['post', '/api/events'],
    ['put', '/api/events/b00000000000000000000009'],
    ['delete', '/api/events/b00000000000000000000009'],
  ] as const)('forbids a normal user to %s %s', async (method, path) => {
    const res = await request(app)[method](path).set('Authorization', asAlice()).send(sampleEvent());

    expect(res.status).toBe(403);
  });
});

describe('creating events', () => {
  it('stores an event with a unique id', async () => {
    const res = await create();

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: expect.any(String), code: 'CON-1', price: 799, seatsAvailable: 100 });
  });

  it('rejects a duplicate event code, ignoring case', async () => {
    await create();

    const res = await create({ code: 'con-1' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_CODE');
  });

  it.each([
    ['a missing name', { name: '' }],
    ['an unknown category', { category: 'party' }],
    ['a negative price', { price: -1 }],
    ['fractional seats', { seatsAvailable: 1.5 }],
    ['an unreadable date', { startsAt: 'tomorrow' }],
  ])('rejects %s', async (_case, override) => {
    expect((await create(override)).status).toBe(400);
  });
});

describe('listing, updating and deleting', () => {
  it('lists only upcoming events, soonest first', async () => {
    await create({ code: 'LATER', startsAt: inDays(20) });
    await create({ code: 'SOON', startsAt: inDays(2) });
    await create({ code: 'PAST', startsAt: inDays(-1) });

    const res = await list();

    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
  });

  it('updates the given details only', async () => {
    const { body } = await create();

    const res = await request(app).put(`/api/events/${body.id}`).set('Authorization', asAdmin()).send({ price: 899 });

    expect(res.body).toMatchObject({ price: 899, name: 'Indie Nights Live', seatsAvailable: 100 });
  });

  it('rejects an update that takes another event code', async () => {
    await create();
    const { body } = await create({ code: 'CON-2' });

    const res = await request(app).put(`/api/events/${body.id}`).set('Authorization', asAdmin()).send({ code: 'CON-1' });

    expect(res.status).toBe(409);
  });

  it('deletes an event', async () => {
    const { body } = await create();

    const res = await request(app).delete(`/api/events/${body.id}`).set('Authorization', asAdmin());

    expect(res.status).toBe(204);
    expect((await list()).body).toEqual([]);
  });

  it.each(['b00000000000000000000009', 'not-an-id'])('answers 404 for unknown event %s', async (id) => {
    const res = await request(app).put(`/api/events/${id}`).set('Authorization', asAdmin()).send({ price: 1 });

    expect(res.status).toBe(404);
  });
});
