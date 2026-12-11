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

const create = async (override = {}) =>
  (await request(app).post('/api/events').set('Authorization', asAdmin()).send(sampleEvent(override))).body.id as string;
const internal = (id: string, action: 'reserve' | 'release', body: object) =>
  request(app).post(`/internal/events/${id}/${action}`).set('x-internal-key', INTERNAL_KEY).send(body);
const seats = async (id: string) =>
  (await request(app).get(`/api/events/${id}`).set('Authorization', asAlice())).body.seatsAvailable;

describe('POST /api/events/:id/add-seats', () => {
  it('adds seats for an admin', async () => {
    const id = await create();

    const res = await request(app).post(`/api/events/${id}/add-seats`).set('Authorization', asAdmin()).send({ seats: 50 });

    expect(res.body.seatsAvailable).toBe(150);
  });

  it.each([0, -5, 1.5, 'ten'])('rejects %s seats', async (value) => {
    const id = await create();

    const res = await request(app).post(`/api/events/${id}/add-seats`).set('Authorization', asAdmin()).send({ seats: value });

    expect(res.status).toBe(400);
  });

  it('is forbidden for a normal user', async () => {
    const id = await create();

    const res = await request(app).post(`/api/events/${id}/add-seats`).set('Authorization', asAlice()).send({ seats: 5 });

    expect(res.status).toBe(403);
  });
});

describe('seat reservation (internal)', () => {
  it('takes seats and returns the current price', async () => {
    const id = await create({ seatsAvailable: 10 });

    const res = await internal(id, 'reserve', { reservationId: 'r1', tickets: 3 });

    expect(res.body).toMatchObject({ price: 799, name: 'Indie Nights Live' });
    expect(await seats(id)).toBe(7);
  });

  it('does not take seats twice when the same reservation is retried', async () => {
    const id = await create({ seatsAvailable: 10 });
    await internal(id, 'reserve', { reservationId: 'r1', tickets: 3 });

    expect((await internal(id, 'reserve', { reservationId: 'r1', tickets: 3 })).status).toBe(200);
    expect(await seats(id)).toBe(7);
  });

  it.each([0, -1, 1.5, '2', 11])('rejects %s tickets and leaves seats unchanged', async (tickets) => {
    const id = await create({ seatsAvailable: 10 });

    const res = await internal(id, 'reserve', { reservationId: 'r1', tickets });

    expect([400, 409]).toContain(res.status);
    expect(await seats(id)).toBe(10);
  });

  it('refuses an event that has already started', async () => {
    const id = await create({ startsAt: inDays(-1) });

    const res = await internal(id, 'reserve', { reservationId: 'r1', tickets: 1 });

    expect(res.body.error.code).toBe('EVENT_STARTED');
  });

  it('gives the last seat to exactly one of two simultaneous requests', async () => {
    const id = await create({ seatsAvailable: 1 });

    const results = await Promise.all(['r1', 'r2'].map((reservationId) => internal(id, 'reserve', { reservationId, tickets: 1 })));

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seats(id)).toBe(0);
  });

  it('returns released seats only once', async () => {
    const id = await create({ seatsAvailable: 10 });
    await internal(id, 'reserve', { reservationId: 'r1', tickets: 4 });

    await internal(id, 'release', { reservationId: 'r1' });
    await internal(id, 'release', { reservationId: 'r1' });

    expect(await seats(id)).toBe(10);
  });

  it('refuses to delete an event that has reservations', async () => {
    const id = await create();
    await internal(id, 'reserve', { reservationId: 'r1', tickets: 1 });

    const res = await request(app).delete(`/api/events/${id}`).set('Authorization', asAdmin());

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('HAS_BOOKINGS');
  });

  it('cannot be reached without the internal key', async () => {
    const id = await create();

    const res = await request(app).post(`/internal/events/${id}/reserve`).send({ reservationId: 'r1', tickets: 1 });

    expect(res.status).toBe(403);
  });
});
