import { Router } from 'express';
import type { Connection } from 'mongoose';
import { z } from 'zod';
import { AppError, createServiceApp, parse, requireAuth, type AuthUser } from '@tbs/shared';
import { AgentService, today } from './agent.service.ts';
import type { Catalog } from './catalog.ts';
import type { Extractor } from './extractor.ts';
import { preferenceModel, proposalModel } from './models.ts';

const fillSchema = z.object({ form: z.enum(['event', 'search']), text: z.string().trim().min(1).max(500) });
const messageSchema = z.object({ message: z.string().trim().min(1).max(500) });
const preferencesSchema = z.object({
  categories: z.array(z.enum(['concert', 'conference', 'sports', 'theatre', 'other'])).max(5),
  cities: z.array(z.string().trim().min(1).max(40)).max(5),
  maxPrice: z.number().positive().nullable().optional(),
  consent: z.boolean(),
});

const EVENT_FIELDS = ['code', 'name', 'venue', 'category', 'date', 'time', 'price', 'seatsAvailable'];

interface Options {
  db: Connection;
  jwtSecret: string;
  extractor: Extractor;
  catalog: Catalog;
}

export function createAiApp({ db, jwtSecret, extractor, catalog }: Options) {
  const preferences = preferenceModel(db);
  const agent = new AgentService(extractor, catalog, preferences, proposalModel(db));
  const auth = requireAuth(jwtSecret);
  const user = (locals: Record<string, unknown>) => locals.user as AuthUser;
  const router = Router();

  router.post('/api/ai/fill', auth, async (req, res) => {
    const { form, text } = parse(fillSchema, req.body);
    if (form === 'event' && user(res.locals).role !== 'admin') {
      throw new AppError(403, 'FORBIDDEN', 'Admin access required');
    }
    // The assistant only suggests values. The person reviews and submits the form.
    const fields: object = form === 'event' ? await extractor.eventForm(text, today()) : await extractor.request(text, today());
    const missing = form === 'event' ? EVENT_FIELDS.filter((name) => !(name in fields)) : [];
    res.json({ fields, missing, source: extractor.source });
  });

  router.get('/api/ai/preferences', auth, async (_req, res) => {
    const found = await preferences.findOne({ userId: user(res.locals).id }).lean();
    res.json({
      categories: found?.categories ?? [],
      cities: found?.cities ?? [],
      maxPrice: found?.maxPrice ?? null,
      consent: found?.consent ?? false,
    });
  });
  router.put('/api/ai/preferences', auth, async (req, res) => {
    const values = parse(preferencesSchema, req.body);
    await preferences.updateOne({ userId: user(res.locals).id }, values, { upsert: true });
    res.json(values);
  });

  router.get('/api/ai/recommendations', auth, async (req, res) => {
    res.json(await agent.recommendations(user(res.locals).id, req.headers.authorization!));
  });
  router.post('/api/ai/agent', auth, async (req, res) => {
    const { message } = parse(messageSchema, req.body);
    res.json(await agent.propose(user(res.locals).id, req.headers.authorization!, message));
  });
  router.get('/api/ai/proposals', auth, async (_req, res) => void res.json(await agent.history(user(res.locals).id)));
  router.post('/api/ai/proposals/:id/approve', auth, async (req, res) => {
    res.json(await agent.approve(user(res.locals).id, req.headers.authorization!, String(req.params.id)));
  });
  router.post('/api/ai/proposals/:id/reject', auth, async (req, res) => {
    res.json(await agent.reject(user(res.locals).id, String(req.params.id)));
  });

  return createServiceApp(router);
}
