import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Buddy } from '../components/Buddy.tsx';
import { Notice, Page } from '../components/ui.tsx';
import { api, type Proposal } from '../lib/api.ts';
import { money, when } from '../lib/rules.ts';

export function Agent() {
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [error, setError] = useState('');

  async function ask(message: string) {
    const result = await api<{ reply: string; proposal: Proposal | null }>('/ai/agent', 'POST', { message });
    setProposal(result.proposal);
    setError('');
    return result.reply;
  }

  async function answer(decision: 'approve' | 'reject') {
    try {
      setProposal(await api<Proposal>(`/ai/proposals/${proposal!.id}/${decision}`, 'POST'));
      setError('');
    } catch (e) {
      setError((e as Error).message);
      setProposal(null);
    }
  }

  return (
    <Page title="Book with Buddy" subtitle="You stay in control">
      <Notice error={error} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Buddy placeholder="Book 2 tickets for a concert in Pune" onSend={ask} />
        {proposal?.status === 'pending' && (
          <section className="card self-start !border-blue-300">
            <h2 className="text-lg font-semibold">Booking waiting for your approval</h2>
            <p className="mb-3 text-sm text-gray-500">Expires at {new Date(proposal.expiresAt).toLocaleTimeString()}</p>
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-gray-500">Event</dt><dd className="text-right font-semibold">{proposal.eventName}</dd>
              <dt className="text-gray-500">When</dt><dd className="text-right font-semibold">{when(proposal.startsAt)}</dd>
              <dt className="text-gray-500">Venue</dt><dd className="text-right font-semibold">{proposal.venue}</dd>
              <dt className="text-gray-500">Tickets</dt><dd className="text-right font-semibold">{proposal.tickets} × {money(proposal.price)}</dd>
            </dl>
            <p className="my-4 flex justify-between text-xl font-bold"><span>Total</span><span>{money(proposal.total)}</span></p>
            <div className="flex gap-2">
              <button className="btn-dark flex-1" onClick={() => void answer('approve')}>Approve and book</button>
              <button className="btn-light" onClick={() => void answer('reject')}>Decline</button>
            </div>
          </section>
        )}
        {proposal?.status === 'approved' && (
          <section className="card self-start">
            <p className="font-semibold text-green-800">Booked.</p>
            <Link className="font-semibold text-blue-700" to="/bookings">See my bookings</Link>
          </section>
        )}
        {proposal?.status === 'rejected' && <p className="card self-start">Declined. Nothing was booked.</p>}
      </div>
    </Page>
  );
}
