import { describe, expect, it } from 'vitest';
import { rulesExtractor, withFallback } from '../src/extractor.ts';

const today = '2026-12-11';
const rules = rulesExtractor();

describe('rule based extraction', () => {
  it('reads the details of an event', async () => {
    const fields = await rules.eventForm('Jazz Night, 20 Jan 7pm, at Phoenix Arena Pune, ₹799, 200 seats, concert', today);

    expect(fields).toEqual({
      name: 'Jazz Night',
      venue: 'Phoenix Arena Pune',
      category: 'concert',
      date: '2027-01-20',
      time: '19:00',
      price: 799,
      seatsAvailable: 200,
    });
  });

  it('never invents what was not said', async () => {
    expect(await rules.eventForm('Jazz Night', today)).toEqual({ name: 'Jazz Night' });
  });

  it('reads a booking request', async () => {
    const query = await rules.request('Book 2 tickets for a concert in Pune under 1000', today);

    expect(query).toMatchObject({ tickets: 2, category: 'concert', venue: 'Pune', maxPrice: 1000 });
  });

  it('falls back to rules when the model fails', async () => {
    const broken = { source: 'claude' as const, eventForm: () => Promise.reject(new Error('down')), request: () => Promise.reject(new Error('down')) };

    const result = await withFallback(broken, rules).request('2 sports tickets', today);

    expect(result).toMatchObject({ category: 'sports', tickets: 2 });
  });
});
