/** Creates an admin account and a few sample events. Needs the services to be running. */
import mongoose from 'mongoose';

const api = process.env.API_URL ?? 'http://127.0.0.1:4000';
const mongoUri = process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27018';
const email = process.env.ADMIN_EMAIL ?? 'admin@example.com';
const password = process.env.ADMIN_PASSWORD ?? 'admin-password';

async function post(path: string, body: object, token?: string) {
  const response = await fetch(api + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  });
  return { status: response.status, data: (await response.json()) as { token?: string } };
}

await post('/api/auth/register', { name: 'Admin', email, password });

// Admin rights are only ever granted directly in the database.
const db = await mongoose.createConnection(mongoUri, { dbName: 'tbs_auth' }).asPromise();
await db.collection('users').updateOne({ email }, { $set: { role: 'admin' } });
await db.close();

const { data } = await post('/api/auth/login', { email, password });
const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
const events = [
  ['CON-1042', 'Indie Nights Live', 'Phoenix Arena, Pune', 'concert', 8, 799, 214],
  ['CNF-2210', 'DevScale Summit', 'Expo Hall B, Bengaluru', 'conference', 11, 2499, 38],
  ['SPT-0087', 'City Derby Final', 'Riverside Stadium, Mumbai', 'sports', 16, 1200, 9],
  ['THR-0319', 'The Glass Orchard', 'Little Stage, Pune', 'theatre', 29, 450, 0],
] as const;
for (const [code, name, venue, category, days, price, seatsAvailable] of events) {
  await post('/api/events', { code, name, venue, category, startsAt: day(days), price, seatsAvailable }, data.token);
}
console.log(`Seeded. Sign in as ${email} (password from ADMIN_PASSWORD, or the default in scripts/seed.ts).`);
