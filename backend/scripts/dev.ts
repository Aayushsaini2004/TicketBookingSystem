/** Starts every service. Without MONGO_URI it also runs a local MongoDB that saves to .data/. */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET ??= 'local-development-secret';
process.env.INTERNAL_API_KEY ??= 'local-internal-key';

if (!process.env.MONGO_URI) {
  mkdirSync('.data/mongo', { recursive: true });
  const mongo = await MongoMemoryServer.create({
    instance: { port: 27018, dbPath: '.data/mongo', storageEngine: 'wiredTiger' },
  });
  process.env.MONGO_URI = mongo.getUri();
  console.log(`MongoDB (data kept in .data/mongo): ${process.env.MONGO_URI}`);
}

for (const service of ['auth-service', 'event-service', 'booking-service', 'ai-service', 'gateway']) {
  spawn('npx', ['tsx', `backend/services/${service}/src/server.ts`], { stdio: 'inherit', env: process.env });
}
