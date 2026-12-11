import express from 'express';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createGatewayApp } from '../src/app.ts';

const servers: Server[] = [];
/** A stand-in service that reports which service received what. */
function fake(name: string) {
  const app = express();
  app.use(express.json(), (req, res) => {
    res.status(201).json({ name, method: req.method, url: req.originalUrl, auth: req.headers.authorization, body: req.body });
  });
  const server = app.listen(0);
  servers.push(server);
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

let app: ReturnType<typeof createGatewayApp>;
beforeAll(() => {
  app = createGatewayApp({ auth: fake('auth'), events: fake('events'), bookings: fake('bookings'), ai: fake('ai') });
});
afterAll(() => servers.forEach((s) => s.close()));

describe('gateway routing', () => {
  it.each([
    ['post', '/api/auth/login', 'auth'],
    ['get', '/api/events/search?name=a%20b', 'events'],
    ['post', '/api/events/1/add-seats', 'events'],
    ['post', '/api/events/1/book', 'bookings'],
    ['get', '/api/bookings/me', 'bookings'],
    ['post', '/api/ai/fill', 'ai'],
  ] as const)('sends %s %s to %s', async (method, path, service) => {
    const res = await request(app)[method](path).set('Authorization', 'Bearer t');

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: service, url: path, auth: 'Bearer t' });
  });

  it('forwards the request body', async () => {
    const res = await request(app).post('/api/events/1/book').send({ tickets: 2 });

    expect(res.body.body).toEqual({ tickets: 2 });
  });

  it('never exposes internal routes', async () => {
    expect((await request(app).post('/internal/events/1/reserve')).status).toBe(404);
  });
});
