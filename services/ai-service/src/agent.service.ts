import { isValidObjectId, type InferSchemaType } from 'mongoose';
import { AppError } from '@tbs/shared';
import type { Catalog } from './catalog.ts';
import type { Extractor } from './extractor.ts';
import type { preferenceModel, proposalModel } from './models.ts';
import { rank } from './ranking.ts';

const PROPOSAL_LIFETIME_MS = 5 * 60_000;
type Proposals = ReturnType<typeof proposalModel>;
type Proposal = InferSchemaType<Proposals['schema']> & { _id: unknown };

export const today = () => new Date().toISOString().slice(0, 10);

const toView = (p: Proposal) => ({
  id: String(p._id),
  eventId: p.eventId,
  eventName: p.eventName,
  venue: p.venue,
  startsAt: p.startsAt,
  tickets: p.tickets,
  price: p.price,
  total: p.price * p.tickets,
  status: p.status,
  expiresAt: p.expiresAt.toISOString(),
  bookingId: p.bookingId ?? undefined,
});

export class AgentService {
  constructor(
    private readonly extractor: Extractor,
    private readonly catalog: Catalog,
    private readonly preferences: ReturnType<typeof preferenceModel>,
    private readonly proposals: Proposals,
  ) {}

  async recommendations(userId: string, authorization: string) {
    const preference = await this.preferences.findOne({ userId }).lean();
    if (!preference?.consent) return [];
    const events = await this.catalog.search(authorization, {});
    return rank(events, preference).filter((r) => r.score > 0).slice(0, 5);
  }

  /** Searches and prepares an offer. This method can never create a booking. */
  async propose(userId: string, authorization: string, message: string) {
    const { tickets = 1, ...query } = await this.extractor.request(message, today());
    if (!Number.isInteger(tickets) || tickets < 1) {
      return { reply: 'Tell me a whole number of tickets, at least 1.', proposal: null };
    }
    const matches = (await this.catalog.search(authorization, query)).filter((e) => e.seatsAvailable >= tickets);
    const preference = await this.preferences.findOne({ userId }).lean();
    const best = rank(matches, preference?.consent ? preference : { categories: [], cities: [] })[0];
    if (!best) return { reply: 'I found no matching event with enough seats.', proposal: null };

    const proposal = await this.proposals.create({
      userId,
      eventId: best.event.id,
      eventName: best.event.name,
      venue: best.event.venue,
      startsAt: best.event.startsAt,
      tickets,
      price: best.event.price,
      expiresAt: new Date(Date.now() + PROPOSAL_LIFETIME_MS),
    });
    const others = matches.length > 1 ? ` I found ${matches.length} matches and picked the best fit.` : '';
    return {
      reply: `I prepared ${tickets} ticket(s) for ${best.event.name}.${others} Nothing is booked until you approve.`,
      proposal: toView(proposal),
    };
  }

  /** The only path from a proposal to a booking, and only its owner can take it. */
  async approve(userId: string, authorization: string, id: string) {
    const proposal = await this.claim(userId, id, 'approving');
    try {
      const event = await this.catalog.get(authorization, proposal.eventId);
      if (event.price !== proposal.price) {
        throw new AppError(409, 'PRICE_CHANGED', 'The price changed since I quoted it. Ask me again.');
      }
      const booking = await this.catalog.book(authorization, proposal.eventId, proposal.tickets);
      proposal.set({ status: 'approved', bookingId: booking.id });
      await proposal.save();
      return toView(proposal);
    } catch (error) {
      proposal.set({ status: 'failed' });
      await proposal.save();
      throw error;
    }
  }

  async reject(userId: string, id: string) {
    return toView(await this.claim(userId, id, 'rejected'));
  }

  async history(userId: string) {
    return (await this.proposals.find({ userId }).sort({ createdAt: -1 }).limit(20)).map(toView);
  }

  /** Moves a live, pending proposal to its next state exactly once. */
  private async claim(userId: string, id: string, status: 'approving' | 'rejected') {
    const claimed = isValidObjectId(id)
      ? await this.proposals.findOneAndUpdate(
          { _id: id, userId, status: 'pending', expiresAt: { $gt: new Date() } },
          { status },
          { returnDocument: 'after' },
        )
      : null;
    if (!claimed) throw new AppError(409, 'PROPOSAL_UNAVAILABLE', 'This proposal has expired or was already answered');
    return claimed;
  }
}
