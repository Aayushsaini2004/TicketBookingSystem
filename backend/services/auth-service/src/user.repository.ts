import { Schema, type Connection } from 'mongoose';
import type { Role } from '@tbs/shared';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}
export type NewUser = Omit<User, 'id'>;

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  /** Resolves to null when the email is already taken. */
  create(user: NewUser): Promise<User | null>;
}

const userSchema = new Schema<NewUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
  },
  { timestamps: true },
);

export function mongoUserRepository(db: Connection): UserRepository {
  const Users = db.model<NewUser>('User', userSchema);
  const toUser = (doc: NewUser & { _id: unknown }): User => ({
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    passwordHash: doc.passwordHash,
    role: doc.role,
  });

  return {
    async findByEmail(email) {
      const doc = await Users.findOne({ email }).lean();
      return doc ? toUser(doc) : null;
    },
    async create(user) {
      try {
        return toUser(await Users.create(user));
      } catch (error) {
        // The unique index decides, so two simultaneous registrations cannot both win.
        if ((error as { code?: number }).code === 11000) return null;
        throw error;
      }
    },
  };
}
