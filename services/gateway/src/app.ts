import express from 'express';

export interface Upstreams {
  auth: string;
  events: string;
  bookings: string;
  ai: string;
}

const WINDOW_MS = 60_000;

/** A small in-memory limit per client, to slow password guessing and AI spend. */
function rateLimit(max: number): express.RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (req, res, next) => {
    const key = req.ip ?? '';
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.resetAt < now) hits.set(key, (entry = { count: 0, resetAt: now + WINDOW_MS }));
    if (++entry.count > max) {
      res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many requests, try again shortly' } });
      return;
    }
    next();
  };
}

function forwardTo(baseUrl: string): express.RequestHandler {
  return async (req, res) => {
    const headers: Record<string, string> = {};
    for (const name of ['authorization', 'content-type'] as const) {
      const value = req.headers[name];
      if (value) headers[name] = value;
    }
    try {
      const upstream = await fetch(baseUrl + req.originalUrl, {
        method: req.method,
        headers,
        body: Buffer.isBuffer(req.body) && req.body.length ? new Uint8Array(req.body) : undefined,
        signal: AbortSignal.timeout(60_000),
      });
      const type = upstream.headers.get('content-type');
      if (type) res.type(type);
      res.status(upstream.status).send(Buffer.from(await upstream.arrayBuffer()));
    } catch {
      res.status(502).json({ error: { code: 'SERVICE_UNAVAILABLE', message: 'That service is not available' } });
    }
  };
}

export function createGatewayApp(upstreams: Upstreams) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.raw({ type: () => true, limit: '20kb' }));

  app.use('/api/auth', rateLimit(30), forwardTo(upstreams.auth));
  app.use('/api/ai', rateLimit(30), forwardTo(upstreams.ai));
  app.post('/api/events/:id/book', forwardTo(upstreams.bookings));
  app.use('/api/bookings', forwardTo(upstreams.bookings));
  app.use('/api/events', forwardTo(upstreams.events));
  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
  });
  return app;
}
