import { AppError } from '@tbs/shared';

export interface CatalogEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

/** What the agent may do, always with the signed-in user's own token. */
export interface Catalog {
  search(authorization: string, query: Record<string, string | number | undefined>): Promise<CatalogEvent[]>;
  get(authorization: string, eventId: string): Promise<CatalogEvent>;
  book(authorization: string, eventId: string, tickets: number): Promise<{ id: string }>;
}

export function httpCatalog(eventsUrl: string, bookingsUrl: string): Catalog {
  async function call<T>(url: string, authorization: string, body?: object): Promise<T> {
    const response = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: { authorization, ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    const data = await response.json();
    if (!response.ok) {
      const { error } = data as { error: { code: string; message: string } };
      throw new AppError(response.status, error.code, error.message);
    }
    return data as T;
  }

  return {
    search(authorization, query) {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(query)) if (value !== undefined) params.set(key, String(value));
      return call(`${eventsUrl}/api/events/search?${params}`, authorization);
    },
    get: (authorization, id) => call(`${eventsUrl}/api/events/${encodeURIComponent(id)}`, authorization),
    book: (authorization, id, tickets) => call(`${bookingsUrl}/api/events/${encodeURIComponent(id)}/book`, authorization, { tickets }),
  };
}
