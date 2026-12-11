import { AppError } from '@tbs/shared';

export interface ReservedEvent {
  code: string;
  name: string;
  venue: string;
  startsAt: string;
  price: number;
}

/** The booking service's view of the event service. */
export interface Inventory {
  reserve(eventId: string, reservationId: string, tickets: number): Promise<ReservedEvent>;
  release(eventId: string, reservationId: string): Promise<void>;
}

export function httpInventory(baseUrl: string, internalKey: string): Inventory {
  async function call(eventId: string, action: 'reserve' | 'release', body: object) {
    const response = await fetch(`${baseUrl}/internal/events/${encodeURIComponent(eventId)}/${action}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-internal-key': internalKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      const { error } = (await response.json()) as { error: { code: string; message: string } };
      throw new AppError(response.status, error.code, error.message);
    }
    return response;
  }

  return {
    async reserve(eventId, reservationId, tickets) {
      return (await (await call(eventId, 'reserve', { reservationId, tickets })).json()) as ReservedEvent;
    },
    async release(eventId, reservationId) {
      await call(eventId, 'release', { reservationId });
    },
  };
}
