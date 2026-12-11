import type { Request, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './errors.ts';

export type Role = 'user' | 'admin';
export interface AuthUser {
  id: string;
  role: Role;
}

export function signToken(user: AuthUser, secret: string): string {
  return jwt.sign({ role: user.role }, secret, { subject: user.id, expiresIn: '8h', algorithm: 'HS256' });
}

/** Rejects requests without a valid bearer token and records who is calling. */
export function requireAuth(secret: string): RequestHandler {
  return (req, res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new AppError(401, 'UNAUTHENTICATED', 'Please sign in');
    try {
      const payload = jwt.verify(token, secret, { algorithms: ['HS256'] }) as jwt.JwtPayload;
      res.locals.user = { id: String(payload.sub), role: payload.role as Role } satisfies AuthUser;
    } catch {
      throw new AppError(401, 'UNAUTHENTICATED', 'Your session is invalid or has expired');
    }
    next();
  };
}

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if ((res.locals.user as AuthUser).role !== 'admin') throw new AppError(403, 'FORBIDDEN', 'Admin access required');
  next();
};

/** Guards service-to-service routes that the gateway never exposes. */
export function requireInternalKey(key: string): RequestHandler {
  return (req: Request, _res, next) => {
    if (req.headers['x-internal-key'] !== key) throw new AppError(403, 'FORBIDDEN', 'Internal route');
    next();
  };
}
