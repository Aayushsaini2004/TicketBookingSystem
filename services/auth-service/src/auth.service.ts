import bcrypt from 'bcryptjs';
import { AppError, signToken } from '@tbs/shared';
import type { User, UserRepository } from './user.repository.ts';

const HASH_ROUNDS = 10;

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly jwtSecret: string,
  ) {}

  async register(input: { name: string; email: string; password: string }) {
    const user = await this.users.create({
      name: input.name,
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, HASH_ROUNDS),
      role: 'user',
    });
    if (!user) throw new AppError(409, 'EMAIL_TAKEN', 'That email is already registered');
    return this.session(user);
  }

  async login(email: string, password: string) {
    const user = await this.users.findByEmail(email);
    // One message for both cases, so the response does not reveal which emails exist.
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new AppError(401, 'BAD_CREDENTIALS', 'Invalid email or password');
    }
    return this.session(user);
  }

  private session({ id, name, email, role }: User) {
    return { token: signToken({ id, role }, this.jwtSecret), user: { id, name, email, role } };
  }
}
