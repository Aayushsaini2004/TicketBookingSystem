import express, { type ErrorRequestHandler, type Express, type Router } from 'express';
import { z } from 'zod';
import { AppError } from './errors.ts';

/** Parses input against a schema, turning failures into a 400 with a readable message. */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  const message = result.error.issues
    .map((issue) => [issue.path.join('.'), issue.message].filter(Boolean).join(': '))
    .join('; ');
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

const handleErrors: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message } });
  } else if (error?.type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' } });
  } else {
    console.error(error);
    res.status(500).json({ error: { code: 'INTERNAL', message: 'Something went wrong' } });
  }
};

/** An Express app with JSON parsing and the common error format. */
export function createServiceApp(...routers: Router[]): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '20kb' }));
  app.use(...routers);
  app.use(() => {
    throw new AppError(404, 'NOT_FOUND', 'Route not found');
  });
  app.use(handleErrors);
  return app;
}
