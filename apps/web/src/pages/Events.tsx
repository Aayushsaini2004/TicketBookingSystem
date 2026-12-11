import { useState, type FormEvent } from 'react';
import { BookControl } from '../components/BookControl.tsx';
import { Buddy } from '../components/Buddy.tsx';
import { Notice, Page } from '../components/ui.tsx';
import { api, type Event } from '../lib/api.ts';
import { CATEGORIES, money, when } from '../lib/rules.ts';
import { useLoad } from '../lib/useLoad.ts';

const NO_FILTERS = { name: '', venue: '', category: '', dateFrom: '', dateTo: '', minPrice: '', maxPrice: '' };
const LABELS: Record<keyof typeof NO_FILTERS, string> = {
  name: 'Name', venue: 'Venue', category: 'Category', dateFrom: 'From date', dateTo: 'To date', minPrice: 'Min price', maxPrice: 'Max price',
};

const query = (filters: typeof NO_FILTERS) => {
  const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
  return params.size ? `/events/search?${params}` : '/events';
};

export function Events() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [applied, setApplied] = useState(NO_FILTERS);
  const [message, setMessage] = useState({ error: '', success: '' });
  const events = useLoad<Event[]>(query(applied), []);
  const suggestions = useLoad<{ event: Event; reason: string }[]>('/ai/recommendations', []);

  async function book(event: Event, tickets: number) {
    try {
      await api(`/events/${event.id}/book`, 'POST', { tickets });
      setMessage({ error: '', success: `Booked ${tickets} ticket(s) for ${event.name}.` });
    } catch (e) {
      setMessage({ error: (e as Error).message, success: '' });
    }
    await events.reload();
  }

  async function askBuddy(text: string) {
    const { fields } = await api<{ fields: Record<string, unknown> }>('/ai/fill', 'POST', { form: 'search', text });
    const next = { ...NO_FILTERS };
    for (const key of Object.keys(next) as (keyof typeof next)[]) {
      if (fields[key] !== undefined) next[key] = String(fields[key]);
    }
    setFilters(next);
    setApplied(next);
    return 'I filled the search filters. Adjust them if I got anything wrong.';
  }

  const search = (e: FormEvent) => {
    e.preventDefault();
    setApplied(filters);
  };

  return (
    <Page title="Upcoming events" stats={[['Events', events.data.length]]}>
      <Notice {...message} />
      <Notice error={events.error} />
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <form onSubmit={search} className="card grid grid-cols-2 gap-3 md:grid-cols-4">
            {(Object.keys(NO_FILTERS) as (keyof typeof NO_FILTERS)[]).map((key) => (
              <label key={key}>
                <span className="label">{LABELS[key]}</span>
                {key === 'category' ? (
                  <select className="input capitalize" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
                    <option value="">All</option>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                ) : (
                  <input className="input" type={key.startsWith('date') ? 'date' : key.endsWith('Price') ? 'number' : 'text'} min={0}
                    value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })} />
                )}
              </label>
            ))}
            <div className="flex items-end gap-2">
              <button className="btn-dark">Search</button>
              <button type="button" className="btn-light" onClick={() => { setFilters(NO_FILTERS); setApplied(NO_FILTERS); }}>Reset</button>
            </div>
          </form>
          {events.loading ? <p>Loading…</p> : events.data.length === 0 && <p className="card text-gray-600">No events match.</p>}
          <ul className="flex flex-col gap-3">
            {events.data.map((event) => (
              <li key={event.id} className="card flex flex-wrap items-center gap-4">
                <div className="mr-auto">
                  <p className="font-semibold">{event.name}</p>
                  <p className="text-xs text-gray-500">{event.code} · <span className="capitalize">{event.category}</span></p>
                  <p className="text-sm text-gray-600">{when(event.startsAt)} · {event.venue}</p>
                </div>
                <p className="font-semibold">{money(event.price)}</p>
                <span className="chip">{event.seatsAvailable} seats</span>
                <BookControl name={event.name} startsAt={event.startsAt} seatsAvailable={event.seatsAvailable} onBook={(n) => void book(event, n)} />
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-4">
          <Buddy placeholder="Concerts in Pune under 1000" onSend={askBuddy} />
          {suggestions.data.length > 0 && (
            <section className="card">
              <h2 className="mb-2 font-semibold">For you</h2>
              {suggestions.data.map(({ event, reason }) => (
                <p key={event.id} className="border-t border-gray-100 py-2 text-sm">
                  <strong>{event.name}</strong> · {money(event.price)}
                  <br />
                  <span className="text-gray-600">Because {reason}.</span>
                </p>
              ))}
            </section>
          )}
        </div>
      </div>
    </Page>
  );
}
