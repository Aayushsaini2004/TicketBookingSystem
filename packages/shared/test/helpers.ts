import { signToken } from '../src/auth.ts';

export const JWT_SECRET = 'test-secret';
export const INTERNAL_KEY = 'test-internal-key';
export const ADMIN_ID = 'a00000000000000000000001';
export const ALICE_ID = 'b00000000000000000000001';
export const BOB_ID = 'b00000000000000000000002';

const bearer = (id: string, role: 'user' | 'admin') => `Bearer ${signToken({ id, role }, JWT_SECRET)}`;
export const asAdmin = () => bearer(ADMIN_ID, 'admin');
export const asAlice = () => bearer(ALICE_ID, 'user');
export const asBob = () => bearer(BOB_ID, 'user');

export const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

export const sampleEvent = (override: Record<string, unknown> = {}) => ({
  code: 'CON-1',
  name: 'Indie Nights Live',
  venue: 'Phoenix Arena, Pune',
  category: 'concert',
  startsAt: inDays(10),
  price: 799,
  seatsAvailable: 100,
  ...override,
});
