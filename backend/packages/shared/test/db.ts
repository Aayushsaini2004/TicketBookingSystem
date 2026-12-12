import mongoose, { type Connection } from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

export interface TestDb {
  connection: Connection;
  /** Builds the unique indexes before a test relies on them. */
  syncIndexes(): Promise<void>;
  clear(): Promise<void>;
  stop(): Promise<void>;
}

/** A throwaway MongoDB for one test file. */
export async function startTestDb(): Promise<TestDb> {
  const server = await MongoMemoryServer.create({
    binary: { version: '6.0.14' },
  });
  const connection = await mongoose.createConnection(server.getUri(), { dbName: 'test' }).asPromise();

  return {
    connection,
    async syncIndexes() {
      await Promise.all(Object.values(connection.models).map((model) => model.init()));
    },
    async clear() {
      await Promise.all(Object.values(connection.models).map((model) => model.deleteMany({})));
    },
    async stop() {
      await connection.close();
      await server.stop();
    },
  };
}
