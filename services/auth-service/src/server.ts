import { connectDatabase, PORTS, requiredEnv } from '@tbs/shared';
import { createAuthApp } from './app.ts';

const db = await connectDatabase('tbs_auth');
createAuthApp({ db, jwtSecret: requiredEnv('JWT_SECRET') }).listen(PORTS.auth, () => console.log(`auth :${PORTS.auth}`));
