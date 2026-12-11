import { connectDatabase, PORTS, requiredEnv } from '@tbs/shared';
import { createEventApp } from './app.ts';

const db = await connectDatabase('tbs_events');
createEventApp({ db, jwtSecret: requiredEnv('JWT_SECRET'), internalKey: requiredEnv('INTERNAL_API_KEY') }).listen(
  PORTS.events,
  () => console.log(`events :${PORTS.events}`),
);
