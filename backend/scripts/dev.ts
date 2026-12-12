// /** Starts every service. Without MONGO_URI it also runs a local MongoDB that saves to .data/. */
// import { spawn } from 'node:child_process';
// import { mkdirSync } from 'node:fs';
// import { MongoMemoryServer } from 'mongodb-memory-server';

// process.env.JWT_SECRET ??= 'local-development-secret';
// process.env.INTERNAL_API_KEY ??= 'local-internal-key';

// if (!process.env.MONGO_URI) {
//   mkdirSync('.data/mongo', { recursive: true });
//   const mongo = await MongoMemoryServer.create({
//     instance: { port: 27018, dbPath: '.data/mongo', storageEngine: 'wiredTiger' },
//   });
//   process.env.MONGO_URI = mongo.getUri();
//   console.log(`MongoDB (data kept in .data/mongo): ${process.env.MONGO_URI}`);
// }

// for (const service of ['auth-service', 'event-service', 'booking-service', 'ai-service', 'gateway']) {
//   spawn('npx', ['tsx', `backend/services/${service}/src/server.ts`], { stdio: 'inherit', env: process.env });
// }



import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET ??= 'local-development-secret';
process.env.INTERNAL_API_KEY ??= 'local-internal-key';

if (!process.env.MONGO_URI) {
  mkdirSync('.data/mongo', { recursive: true });

  const mongo = await MongoMemoryServer.create({
    instance: {
      port: 27018,
      dbPath: '.data/mongo',
      storageEngine: 'wiredTiger',
    },
  });

  process.env.MONGO_URI = mongo.getUri();

  console.log(`MongoDB (data kept in .data/mongo): ${process.env.MONGO_URI}`);
}

const services = [
  'auth-service',
  'event-service',
  'booking-service',
  'ai-service',
  'gateway',
];

const children: ReturnType<typeof spawn>[] = [];

for (const service of services) {
  console.log(`Starting ${service}...`);

  const child = spawn(
    process.execPath,
    [
      'node_modules/tsx/dist/cli.mjs',
      `backend/services/${service}/src/server.ts`,
    ],
    {
      stdio: 'inherit',
      env: process.env,
      cwd: process.cwd(),
    }
  );

  child.on('error', (error) => {
    console.error(`Failed to start ${service}:`, error);
  });

  child.on('exit', (code) => {
    console.log(`${service} stopped with code: ${code}`);
  });

  children.push(child);
}

process.on('SIGINT', () => {
  console.log('\nStopping all services...');

  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGINT');
    }
  }

  process.exit(0);
});