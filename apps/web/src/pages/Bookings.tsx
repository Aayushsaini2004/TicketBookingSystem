import { useState } from 'react';
import { Notice, Page } from '../components/ui.tsx';
import { api, type Booking } from '../lib/api.ts';
import { canCancel, money, when } from '../lib/rules.ts';
import { useLoad } from '../lib/useLoad.ts';

export function Bookings() {
  const bookings = useLoad<Booking[]>('/bookings/me', []);
  const [error, setError] = useState('');
  const confirmed = bookings.data.filter((b) => b.status === 'confirmed');

  async function cancel(booking: Booking) {
    if (!confirm(`Cancel your booking for ${booking.event.name}?`)) return;
    try {
      await api(`/bookings/${booking.id}/cancel`, 'POST');
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
    await bookings.reload();
  }

  return (
    <Page title="My bookings" stats={[['Confirmed', confirmed.length], ['Total', money(confirmed.reduce((sum, b) => sum + b.totalPrice, 0))]]}>
      <Notice error={error || bookings.error} />
      {!bookings.loading && bookings.data.length === 0 && <p className="card text-gray-600">You have no bookings yet.</p>}
      <ul className="flex flex-col gap-3">
        {bookings.data.map((b) => (
          <li key={b.id} className="card flex flex-wrap items-center gap-4">
            <div className="mr-auto">
              <p className="font-semibold">{b.event.name}</p>
              <p className="text-sm text-gray-600">{when(b.event.startsAt)} · {b.event.venue}</p>
              <p className="text-xs text-gray-500">Booked {when(b.bookedAt)}</p>
            </div>
            <p className="text-sm">{b.tickets} ticket(s) · <strong>{money(b.totalPrice)}</strong></p>
            <span className={`chip capitalize ${b.status === 'cancelled' ? '!bg-red-50 !text-red-700' : '!bg-green-50 !text-green-800'}`}>{b.status}</span>
            {canCancel(b) && <button className="btn-danger" onClick={() => void cancel(b)}>Cancel</button>}
          </li>
        ))}
      </ul>
    </Page>
  );
}
