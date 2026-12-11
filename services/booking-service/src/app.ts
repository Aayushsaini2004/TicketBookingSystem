import { Router } from 'express';
import type { Connection } from 'mongoose';
import { z } from 'zod';
import { createServiceApp, parse, requireAuth, type AuthUser } from '@tbs/shared';
import { bookingModel } from './booking.model.ts';
import { BookingService } from './booking.service.ts';
import type { Inventory } from './inventory.ts';

const bookSchema = z.object({ tickets: z.number().int('Must be a whole number').min(1, 'Book at least 1 ticket') });

export function createBookingApp({ db, jwtSecret, inventory }: { db: Connection; jwtSecret: string; inventory: Inventory }) {
  const service = new BookingService(bookingModel(db), inventory);
  const auth = requireAuth(jwtSecret);
  const router = Router();

  router.post('/api/events/:id/book', auth, async (req, res) => {
    const { tickets } = parse(bookSchema, req.body);
    res.status(201).json(await service.book((res.locals.user as AuthUser).id, String(req.params.id), tickets));
  });
  router.get('/api/bookings/me', auth, async (_req, res) => {
    res.json(await service.listFor((res.locals.user as AuthUser).id));
  });
  router.post('/api/bookings/:id/cancel', auth, async (req, res) => {
    res.json(await service.cancel((res.locals.user as AuthUser).id, String(req.params.id)));
  });

  return createServiceApp(router);
}
