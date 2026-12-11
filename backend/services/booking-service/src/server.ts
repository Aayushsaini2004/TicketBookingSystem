import { connectDatabase, PORTS, requiredEnv, serviceUrl } from '@tbs/shared';
import { createBookingApp } from './app.ts';
import { httpInventory } from './inventory.ts';

const db = await connectDatabase('tbs_bookings');
createBookingApp({
  db,
  jwtSecret: requiredEnv('JWT_SECRET'),
  inventory: httpInventory(serviceUrl('events'), requiredEnv('INTERNAL_API_KEY')),
}).listen(PORTS.bookings, () => console.log(`bookings :${PORTS.bookings}`));
