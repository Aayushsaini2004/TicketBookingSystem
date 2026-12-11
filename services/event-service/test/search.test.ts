import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestDb, type TestDb } from '../../../packages/shared/test/db.ts';
import { asAdmin, asAlice, inDays, INTERNAL_KEY, JWT_SECRET, sampleEvent } from '../../../packages/shared/test/helpers.ts';
import { createEventApp } from '../src/app.ts';

let db: TestDb;
let app: ReturnType<typeof createEventApp>;

beforeAll(async () => {
  db = await startTestDb();
  app = createEventApp({ db: db.connection, jwtSecret: JWT_SECRET, internalKey: INTERNAL_KEY });
  await db.syncIndexes();
  const events = [
    { code: 'A', name: 'Indie Nights', venue: 'Phoenix Arena, Pune', category: 'concert', price: 799, startsAt: inDays(5) },
    { code: 'B', name: 'DevScale Summit', venue: 'Expo Hall, Bengaluru', category: 'conference', price: 2499, startsAt: inDays(15) },
    { code: 'C', name: 'City Derby (Final)', venue: 'Riverside, Mumbai', category: 'sports', price: 1200, startsAt: inDays(30) },
  ];
  for (const event of events) {
    await request(app).post('/api/events').set('Authorization', asAdmin()).send(sampleEvent(event));
  }
});
afterAll(() => db.stop());

const codes = async (query: Record<string, string | number>) => {
  const res = await request(app).get('/api/events/search').query(query).set('Authorization', asAlice());
  expect(res.status).toBe(200);
  return res.body.map((e: { code: string }) => e.code);
};

describe('GET /api/events/search', () => {
  it.each([
    ['name', { name: 'indie' }, ['A']],
    ['venue', { venue: 'mumbai' }, ['C']],
    ['category', { category: 'conference' }, ['B']],
    ['price range', { minPrice: 800, maxPrice: 1500 }, ['C']],
    ['no filters', {}, ['A', 'B', 'C']],
    ['combined filters', { category: 'concert', maxPrice: 100 }, []],
  ])('filters by %s', async (_label, query, expected) => {
    expect(await codes(query)).toEqual(expected);
  });

  it('filters by date range, including the whole last day', async () => {
    const day = (days: number) => inDays(days).slice(0, 10);

    expect(await codes({ dateFrom: day(10), dateTo: day(15) })).toEqual(['B']);
  });

  it('treats special characters as plain text', async () => {
    expect(await codes({ name: '(final)' })).toEqual(['C']);
    expect(await codes({ name: '.*' })).toEqual([]);
  });
});
