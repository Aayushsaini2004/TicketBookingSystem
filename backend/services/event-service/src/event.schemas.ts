import { z } from 'zod';
import { CATEGORIES } from './event.model.ts';

const text = (label: string) => z.string().trim().min(1, `${label} is required`).max(120);
const price = z.number().min(0).max(10_000_000);
const wholeNumber = z.number().int('Must be a whole number');

export const eventSchema = z.object({
  code: text('Event code').toUpperCase(),
  name: text('Name'),
  venue: text('Venue'),
  category: z.enum(CATEGORIES),
  startsAt: z.iso.datetime({ offset: true, message: 'Use an ISO date and time' }),
  price,
  seatsAvailable: wholeNumber.min(0),
});
export const eventUpdateSchema = eventSchema.partial();
export const addSeatsSchema = z.object({ seats: wholeNumber.min(1).max(1_000_000) });
export const reserveSchema = z.object({ reservationId: z.string().min(1), tickets: wholeNumber.min(1) });
export const releaseSchema = z.object({ reservationId: z.string().min(1) });

const optionalPrice = z.coerce.number().min(0).optional();
export const searchSchema = z.object({
  name: z.string().optional(),
  venue: z.string().optional(),
  category: z.enum(CATEGORIES).optional(),
  dateFrom: z.iso.date().optional(),
  dateTo: z.iso.date().optional(),
  minPrice: optionalPrice,
  maxPrice: optionalPrice,
});

export type EventInput = z.infer<typeof eventSchema>;
export type SearchQuery = z.infer<typeof searchSchema>;
