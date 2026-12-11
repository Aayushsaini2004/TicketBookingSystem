import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startTestDb, type TestDb } from '../../../packages/shared/test/db.ts';
import { ALICE_ID, asAdmin, asAlice, asBob, inDays, INTERNAL_KEY, JWT_SECRET, sampleEvent } from '../../../packages/shared/test/helpers.ts';
import { createEventApp } from '../../event-service/src/app.ts';
import { createBookingApp } from '../src/app.ts';
import { httpInventory } from '../src/inventory.ts';

let db: TestDb;
let events: ReturnType<typeof createEventApp>;
let eventServer: Server;
let app: ReturnType<typeof createBookingApp>;

beforeAll(async () => {
  db = await startTestDb();
  events = createEventApp({ db: db.connection, jwtSecret: JWT_SECRET, internalKey: INTERNAL_KEY });
  eventServer = events.listen(0);
  const url = `http://127.0.0.1:${(eventServer.address() as AddressInfo).port}`;
  app = createBookingApp({ db: db.connection, jwtSecret: JWT_SECRET, inventory: httpInventory(url, INTERNAL_KEY) });
  await db.syncIndexes();
});
afterAll(async () => {
  eventServer.close();
  await db.stop();
});
beforeEach(() => db.clear());

const createEvent = async (override = {}) =>
  (await request(events).post('/api/events').set('Authorization', asAdmin()).send(sampleEvent(override))).body.id as string;
const seats = async (id: string) =>
  (await request(events).get(`/api/events/${id}`).set('Authorization', asAlice())).body.seatsAvailable;
const book = (id: string, tickets: unknown, who = asAlice()) =>
  request(app).post(`/api/events/${id}/book`).set('Authorization', who).send({ tickets });
const cancel = (id: string, who = asAlice()) => request(app).post(`/api/bookings/${id}/cancel`).set('Authorization', who);
const mine = (who = asAlice()) => request(app).get('/api/bookings/me').set('Authorization', who);
const startEvent = (id: string) =>
  db.connection.collection('events').updateOne({ code: 'CON-1' }, { $set: { startsAt: new Date(inDays(-1)) } }).then(() => id);

describe('POST /api/events/:id/book', () => {
  it('stores the booking and takes the seats', async () => {
    const id = await createEvent();

    const res = await book(id, 2);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ userId: ALICE_ID, eventId: id, tickets: 2, totalPrice: 1598, status: 'confirmed' });
    expect(new Date(res.body.bookedAt).getTime()).toBeLessThanOrEqual(Date.now());
    expect(await seats(id)).toBe(98);
  });

  it('keeps the price paid when the event price changes later', async () => {
    const id = await createEvent();
    await book(id, 1);
    await request(events).put(`/api/events/${id}`).set('Authorization', asAdmin()).send({ price: 999 });

    expect((await mine()).body[0].totalPrice).toBe(799);
  });

  it.each([0, -1, 1.5, '2', undefined])('rejects %s tickets without changing seats', async (tickets) => {
    const id = await createEvent();

    expect((await book(id, tickets)).status).toBe(400);
    expect(await seats(id)).toBe(100);
  });

  it('rejects more tickets than are available', async () => {
    const id = await createEvent({ seatsAvailable: 3 });

    const res = await book(id, 4);

    expect(res.body.error.code).toBe('NOT_ENOUGH_SEATS');
    expect(await seats(id)).toBe(3);
  });

  it('rejects a past event', async () => {
    const id = await createEvent({ startsAt: inDays(-1) });

    expect((await book(id, 1)).body.error.code).toBe('EVENT_STARTED');
  });

  it('answers 404 for an unknown event', async () => {
    expect((await book('b00000000000000000000009', 1)).status).toBe(404);
  });

  it('requires sign-in', async () => {
    expect((await request(app).post('/api/events/x/book').send({ tickets: 1 })).status).toBe(401);
  });
});

describe('GET /api/bookings/me', () => {
  it('lists only my bookings', async () => {
    const id = await createEvent();
    await book(id, 1);
    await book(id, 2, asBob());

    const res = await mine();

    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ tickets: 1, event: { name: 'Indie Nights Live', code: 'CON-1' } });
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels and returns the seats', async () => {
    const id = await createEvent();
    const { body } = await book(id, 3);

    const res = await cancel(body.id);

    expect(res.body.status).toBe('cancelled');
    expect(await seats(id)).toBe(100);
  });

  it('cannot be done twice', async () => {
    const id = await createEvent();
    const { body } = await book(id, 3);

    const results = await Promise.all([cancel(body.id), cancel(body.id)]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seats(id)).toBe(100);
  });

  it('is only allowed for the user who booked', async () => {
    const id = await createEvent();
    const { body } = await book(id, 1);

    expect((await cancel(body.id, asBob())).status).toBe(403);
    expect(await seats(id)).toBe(99);
  });

  it('is refused once the event has started', async () => {
    const id = await createEvent();
    const { body } = await book(id, 1);
    await startEvent(id);

    const res = await cancel(body.id);

    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect((await mine()).body[0].status).toBe('confirmed');
  });

  it('answers 404 for an unknown booking', async () => {
    expect((await cancel('b00000000000000000000009')).status).toBe(404);
  });
});
