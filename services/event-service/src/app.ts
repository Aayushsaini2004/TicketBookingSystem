import { Router } from 'express';
import type { Connection } from 'mongoose';
import { createServiceApp, parse, requireAdmin, requireAuth, requireInternalKey } from '@tbs/shared';
import { eventModel } from './event.model.ts';
import { addSeatsSchema, eventSchema, eventUpdateSchema, releaseSchema, reserveSchema, searchSchema } from './event.schemas.ts';
import { EventService } from './event.service.ts';

interface Options {
  db: Connection;
  jwtSecret: string;
  internalKey: string;
}

export function createEventApp({ db, jwtSecret, internalKey }: Options) {
  const service = new EventService(eventModel(db));
  const auth = requireAuth(jwtSecret);
  const admin = [auth, requireAdmin] as const;
  const internal = requireInternalKey(internalKey);
  const router = Router();

  router.get('/api/events', auth, async (_req, res) => void res.json(await service.search({})));
  router.get('/api/events/search', auth, async (req, res) => void res.json(await service.search(parse(searchSchema, req.query))));
  router.get('/api/events/:id', auth, async (req, res) => void res.json(await service.get(String(req.params.id))));
  router.post('/api/events', ...admin, async (req, res) => void res.status(201).json(await service.create(parse(eventSchema, req.body))));
  router.put('/api/events/:id', ...admin, async (req, res) => {
    res.json(await service.update(String(req.params.id), parse(eventUpdateSchema, req.body)));
  });
  router.delete('/api/events/:id', ...admin, async (req, res) => {
    await service.remove(String(req.params.id));
    res.status(204).end();
  });
  router.post('/api/events/:id/add-seats', ...admin, async (req, res) => {
    res.json(await service.addSeats(String(req.params.id), parse(addSeatsSchema, req.body).seats));
  });

  router.post('/internal/events/:id/reserve', internal, async (req, res) => {
    const { reservationId, tickets } = parse(reserveSchema, req.body);
    res.json(await service.reserve(String(req.params.id), reservationId, tickets));
  });
  router.post('/internal/events/:id/release', internal, async (req, res) => {
    await service.release(String(req.params.id), parse(releaseSchema, req.body).reservationId);
    res.status(204).end();
  });

  return createServiceApp(router);
}
