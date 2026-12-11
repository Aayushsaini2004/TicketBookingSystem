export interface User { id: string; name: string; email: string; role: 'user' | 'admin' }
export interface Session { token: string; user: User }
export interface Event {
  id: string; code: string; name: string; venue: string; category: string;
  startsAt: string; price: number; seatsAvailable: number;
}
export interface Booking {
  id: string; event: { code: string; name: string; venue: string; startsAt: string };
  tickets: number; totalPrice: number; bookedAt: string; status: 'confirmed' | 'cancelled';
}
export interface Proposal {
  id: string; eventName: string; venue: string; startsAt: string; tickets: number; price: number; total: number;
  status: string; expiresAt: string;
}

const KEY = 'ticket-ops-session';
export const loadSession = (): Session | null => JSON.parse(localStorage.getItem(KEY) ?? 'null');
export const saveSession = (session: Session | null) =>
  session ? localStorage.setItem(KEY, JSON.stringify(session)) : localStorage.removeItem(KEY);

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = loadSession()?.token;
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(body !== undefined && { 'content-type': 'application/json' }),
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (response.status === 401 && token) {
    saveSession(null);
    location.assign('/login');
  }
  if (!response.ok) throw new Error(data?.error?.message ?? 'Something went wrong');
  return data as T;
}
