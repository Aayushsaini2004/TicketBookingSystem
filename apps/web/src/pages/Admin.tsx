import { useState, type FormEvent } from 'react';
import { Buddy } from '../components/Buddy.tsx';
import { Field, Notice, Page } from '../components/ui.tsx';
import { api, type Event } from '../lib/api.ts';
import { CATEGORIES, money, when } from '../lib/rules.ts';
import { useLoad } from '../lib/useLoad.ts';

const EMPTY = { code: '', name: '', venue: '', category: 'concert', date: '', time: '', price: '', seatsAvailable: '' };
type Form = typeof EMPTY;

const local = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString();
};

export function Admin() {
  const events = useLoad<Event[]>('/events', []);
  const [form, setForm] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [filled, setFilled] = useState<{ yes: string[]; no: string[] }>({ yes: [], no: [] });
  const [message, setMessage] = useState({ error: '', success: '' });

  const reset = () => { setForm(EMPTY); setEditing(null); setFilled({ yes: [], no: [] }); };

  async function run(action: () => Promise<unknown>, success: string) {
    try {
      await action();
      setMessage({ error: '', success });
      await events.reload();
      return true;
    } catch (e) {
      setMessage({ error: (e as Error).message, success: '' });
      return false;
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { date, time, price, seatsAvailable, ...rest } = form;
    const body = { ...rest, startsAt: new Date(`${date}T${time}`).toISOString(), price: Number(price), seatsAvailable: Number(seatsAvailable) };
    const ok = await run(() => api(editing ? `/events/${editing}` : '/events', editing ? 'PUT' : 'POST', body), editing ? 'Event updated.' : 'Event created.');
    if (ok) reset();
  }

  async function askBuddy(text: string) {
    const { fields, missing } = await api<{ fields: Record<string, unknown>; missing: string[] }>('/ai/fill', 'POST', { form: 'event', text });
    const values = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, String(v)]));
    setForm((current) => ({ ...current, ...values }));
    setFilled({ yes: Object.keys(values), no: missing });
    return missing.length
      ? `I filled ${Object.keys(values).length} fields. Please add: ${missing.join(', ')}.`
      : 'I filled every field. Check them, then press the button yourself.';
  }

  function edit(event: Event) {
    const [date, time] = local(event.startsAt).split('T');
    setForm({ code: event.code, name: event.name, venue: event.venue, category: event.category, date: date!, time: time!.slice(0, 5), price: String(event.price), seatsAvailable: String(event.seatsAvailable) });
    setEditing(event.id);
    setFilled({ yes: [], no: [] });
  }

  function addSeats(event: Event) {
    const answer = prompt(`Seats to add to ${event.name}`, '50');
    if (answer !== null) void run(() => api(`/events/${event.id}/add-seats`, 'POST', { seats: Number(answer) }), 'Seats added.');
  }

  function remove(event: Event) {
    if (confirm(`Delete ${event.name}?`)) void run(() => api(`/events/${event.id}`, 'DELETE'), 'Event deleted.');
  }

  const field = (key: keyof Form, label: string, props: object = {}) => (
    <Field label={label} required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      highlight={filled.yes.includes(key) ? 'filled' : filled.no.includes(key) && !form[key] ? 'missing' : undefined} {...props} />
  );

  return (
    <Page title={editing ? 'Edit event' : 'Create an event'} subtitle="Admin" stats={[['Upcoming', events.data.length]]}>
      <Notice {...message} />
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <form onSubmit={submit} className="card grid gap-4 sm:grid-cols-2">
          {field('name', 'Event name')}
          {field('code', 'Event code')}
          {field('venue', 'Venue')}
          <label>
            <span className="label">Category</span>
            <select className="input capitalize" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          {field('date', 'Date', { type: 'date' })}
          {field('time', 'Time', { type: 'time' })}
          {field('price', 'Ticket price (₹)', { type: 'number', min: 0, step: '0.01' })}
          {field('seatsAvailable', 'Seats available', { type: 'number', min: 0, step: 1 })}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-light" onClick={reset}>Clear</button>
            <button className="btn-dark">{editing ? 'Save changes' : 'Create event'}</button>
          </div>
        </form>
        <Buddy placeholder="Jazz Night, 20 Jan 7pm, at …" onSend={askBuddy} />
      </div>
      <ul className="mt-5 flex flex-col gap-3">
        {events.data.map((event) => (
          <li key={event.id} className="card flex flex-wrap items-center gap-3">
            <div className="mr-auto">
              <p className="font-semibold">{event.name} <span className="text-xs text-gray-500">{event.code}</span></p>
              <p className="text-sm text-gray-600">{when(event.startsAt)} · {money(event.price)} · {event.seatsAvailable} seats</p>
            </div>
            <button className="btn-light" onClick={() => edit(event)}>Edit</button>
            <button className="btn-light" onClick={() => addSeats(event)}>Add seats</button>
            <button className="btn-danger" onClick={() => remove(event)}>Delete</button>
          </li>
        ))}
      </ul>
    </Page>
  );
}
