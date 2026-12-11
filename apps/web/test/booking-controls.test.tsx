// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BookControl } from '../src/components/BookControl.tsx';
import { canCancel } from '../src/lib/rules.ts';

afterEach(cleanup);

const future = new Date(Date.now() + 86_400_000).toISOString();
const past = new Date(Date.now() - 86_400_000).toISOString();
const show = (event: { startsAt: string; seatsAvailable: number }, onBook = vi.fn()) => {
  render(<BookControl name="Gig" startsAt={event.startsAt} seatsAvailable={event.seatsAvailable} onBook={onBook} />);
  return { onBook, button: screen.getByRole<HTMLButtonElement>('button') };
};

describe('BookControl', () => {
  it('books the chosen number of tickets', () => {
    const { onBook, button } = show({ startsAt: future, seatsAvailable: 5 });

    fireEvent.change(screen.getByLabelText('Tickets for Gig'), { target: { value: '3' } });
    fireEvent.click(button);

    expect(onBook).toHaveBeenCalledWith(3);
  });

  it.each([
    ['Sold out', { startsAt: future, seatsAvailable: 0 }],
    ['Started', { startsAt: past, seatsAvailable: 5 }],
  ])('is disabled when %s', (label, event) => {
    const { button } = show(event);

    expect(button.disabled).toBe(true);
    expect(button.textContent).toBe(label);
  });
});

describe('canCancel', () => {
  it.each([
    ['confirmed', future, true],
    ['confirmed', past, false],
    ['cancelled', future, false],
  ] as const)('a %s booking for %s: %s', (status, startsAt, expected) => {
    expect(canCancel({ status, event: { startsAt } })).toBe(expected);
  });
});
