export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'] as const;

export const hasStarted = (startsAt: string) => new Date(startsAt) <= new Date();

export const canCancel = (booking: { status: string; event: { startsAt: string } }) =>
  booking.status === 'confirmed' && !hasStarted(booking.event.startsAt);

export const money = (rupees: number) => `₹${rupees.toLocaleString('en-IN')}`;

export const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
