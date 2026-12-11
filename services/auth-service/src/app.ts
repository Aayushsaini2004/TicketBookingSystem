import { Router } from 'express';
import type { Connection } from 'mongoose';
import { z } from 'zod';
import { createServiceApp, parse } from '@tbs/shared';
import { AuthService } from './auth.service.ts';
import { mongoUserRepository } from './user.repository.ts';

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email'));
const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email,
  password: z.string().min(8, 'Use at least 8 characters').max(72),
});
const loginSchema = z.object({ email, password: z.string().min(1, 'Password is required') });

export function createAuthApp({ db, jwtSecret }: { db: Connection; jwtSecret: string }) {
  const service = new AuthService(mongoUserRepository(db), jwtSecret);
  const router = Router();

  router.post('/api/auth/register', async (req, res) => {
    res.status(201).json(await service.register(parse(registerSchema, req.body)));
  });
  router.post('/api/auth/login', async (req, res) => {
    const { email, password } = parse(loginSchema, req.body);
    res.json(await service.login(email, password));
  });

  return createServiceApp(router);
}
