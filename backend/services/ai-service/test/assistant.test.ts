import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startTestDb, type TestDb } from '../../../packages/shared/test/db.ts';
import { asAdmin, asAlice, asBob, INTERNAL_KEY, JWT_SECRET, sampleEvent } from '../../../packages/shared/test/helpers.ts';
import { createBookingApp } from '../../booking-service/src/app.ts';
import { httpInventory } from '../../booking-service/src/inventory.ts';
import { createEventApp } from '../../event-service/src/app.ts';
import { createAiApp } from '../src/app.ts';
import { httpCatalog } from '../src/catalog.ts';
import { rulesExtractor } from '../src/extractor.ts';

let db: TestDb;
let events: Express;
let app: Express;
const servers: Server[] = [];
const listen = (service: Express) => {
  const server = service.listen(0);
  servers.push(server);
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
};

beforeAll(async () => {
  db = await startTestDb();
  events = createEventApp({ db: db.connection, jwtSecret: JWT_SECRET, internalKey: INTERNAL_KEY });
  const eventsUrl = listen(events);
  const bookingsUrl = listen(createBookingApp({ db: db.connection, jwtSecret: JWT_SECRET, inventory: httpInventory(eventsUrl, INTERNAL_KEY) }));
  app = createAiApp({ db: db.connection, jwtSecret: JWT_SECRET, extractor: rulesExtractor(), catalog: httpCatalog(eventsUrl, bookingsUrl) });
  await db.syncIndexes();
});
afterAll(async () => {
  servers.forEach((s) => s.close());
  await db.stop();
});
beforeEach(() => db.clear());

const createEvent = async (override = {}) =>
  (await request(events).post('/api/events').set('Authorization', asAdmin()).send(sampleEvent(override))).body.id as string;
const post = (path: string, body: object = {}, who = asAlice()) => request(app).post(path).set('Authorization', who).send(body);
const ask = (message: string) => post('/api/ai/agent', { message });
const bookingCount = () => db.connection.collection('bookings').countDocuments();

describe('form filling', () => {
  it('returns fields and lists what is still missing', async () => {
    const res = await post('/api/ai/fill', { form: 'event', text: 'Jazz Night, ₹799, 200 seats' }, asAdmin());

    expect(res.body.fields).toMatchObject({ name: 'Jazz Night', price: 799, seatsAvailable: 200 });
    expect(res.body.missing).toEqual(expect.arrayContaining(['code', 'venue', 'date', 'time']));
  });

  it('only lets an admin fill the event form', async () => {
    expect((await post('/api/ai/fill', { form: 'event', text: 'x' })).status).toBe(403);
  });
});

describe('interests', () => {
  it('recommends nothing without consent', async () => {
    await createEvent();

    const res = await request(app).get('/api/ai/recommendations').set('Authorization', asAlice());

    expect(res.body).toEqual([]);
  });

  it('ranks events that match my interests first', async () => {
    await createEvent({ code: 'S', name: 'Derby', category: 'sports', venue: 'Mumbai' });
    await createEvent({ code: 'C', name: 'Gig', category: 'concert', venue: 'Pune' });
    await request(app).put('/api/ai/preferences').set('Authorization', asAlice())
      .send({ categories: ['concert'], cities: ['Pune'], maxPrice: 1000, consent: true });

    const res = await request(app).get('/api/ai/recommendations').set('Authorization', asAlice());

    expect(res.body[0].event.code).toBe('C');
    expect(res.body[0].reason).toContain('concert');
  });
});

describe('booking agent', () => {
  it('only proposes; nothing is booked until the user approves', async () => {
    await createEvent();

    const res = await ask('Book 2 tickets for a concert');

    expect(res.body.proposal).toMatchObject({ tickets: 2, total: 1598, status: 'pending' });
    expect(await bookingCount()).toBe(0);
  });

  it('books once after approval', async () => {
    await createEvent();
    const { body } = await ask('Book 2 tickets for a concert');

    const approved = await post(`/api/ai/proposals/${body.proposal.id}/approve`);
    const again = await post(`/api/ai/proposals/${body.proposal.id}/approve`);

    expect(approved.body.status).toBe('approved');
    expect(again.status).toBe(409);
    expect(await bookingCount()).toBe(1);
  });

  it.each([
    ['another user', async () => {}, asBob()],
    ['an expired proposal', async () => void (await db.connection.collection('proposals').updateMany({}, { $set: { expiresAt: new Date(0) } })), asAlice()],
  ])('refuses approval by %s', async (_case, arrange, who) => {
    await createEvent();
    const { body } = await ask('Book 1 concert ticket');
    await arrange();

    expect((await post(`/api/ai/proposals/${body.proposal.id}/approve`, {}, who)).status).toBe(409);
    expect(await bookingCount()).toBe(0);
  });

  it('asks again if the price changed', async () => {
    const id = await createEvent();
    const { body } = await ask('Book 1 concert ticket');
    await request(events).put(`/api/events/${id}`).set('Authorization', asAdmin()).send({ price: 999 });

    const res = await post(`/api/ai/proposals/${body.proposal.id}/approve`);

    expect(res.body.error.code).toBe('PRICE_CHANGED');
    expect(await bookingCount()).toBe(0);
  });

  it('can be declined', async () => {
    await createEvent();
    const { body } = await ask('Book 1 concert ticket');

    expect((await post(`/api/ai/proposals/${body.proposal.id}/reject`)).body.status).toBe('rejected');
    expect((await post(`/api/ai/proposals/${body.proposal.id}/approve`)).status).toBe(409);
  });

  it('says so when nothing matches', async () => {
    const res = await ask('Book a theatre ticket');

    expect(res.body.proposal).toBeNull();
    expect(res.body.reply).toMatch(/no matching/i);
  });
});
