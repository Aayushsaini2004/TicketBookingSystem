import mongoose from 'mongoose';

export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

/** Each service uses its own database on the same MongoDB server. */
export const connectDatabase = (dbName: string) => mongoose.createConnection(requiredEnv('MONGO_URI'), { dbName }).asPromise();

export const PORTS = { gateway: 4000, auth: 4001, events: 4002, bookings: 4003, ai: 4004 };
export const serviceUrl = (name: keyof typeof PORTS) => process.env[`${name.toUpperCase()}_URL`] ?? `http://127.0.0.1:${PORTS[name]}`;
