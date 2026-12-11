import { useState } from 'react';
import { hasStarted } from '../lib/rules.ts';

interface Props {
  name: string;
  startsAt: string;
  seatsAvailable: number;
  onBook: (tickets: number) => void;
}

export function BookControl({ name, startsAt, seatsAvailable, onBook }: Props) {
  const [tickets, setTickets] = useState('1');
  const blocked = seatsAvailable < 1 ? 'Sold out' : hasStarted(startsAt) ? 'Started' : null;

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onBook(Number(tickets));
      }}
    >
      {!blocked && (
        <input
          className="input !w-20"
          type="number"
          min={1}
          max={seatsAvailable}
          step={1}
          required
          aria-label={`Tickets for ${name}`}
          value={tickets}
          onChange={(e) => setTickets(e.target.value)}
        />
      )}
      <button className="btn-dark" disabled={blocked !== null}>
        {blocked ?? 'Book'}
      </button>
    </form>
  );
}
