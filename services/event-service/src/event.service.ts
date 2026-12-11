import { isValidObjectId } from 'mongoose';
import { AppError } from '@tbs/shared';
import type { EventDoc, EventModel } from './event.model.ts';
import type { EventInput, SearchQuery } from './event.schemas.ts';

type Stored = Pick<EventDoc, 'code' | 'name' | 'venue' | 'category' | 'startsAt' | 'pricePaise' | 'seatsAvailable'> & { _id: unknown };

const toView = (event: Stored) => ({
  id: String(event._id),
  code: event.code,
  name: event.name,
  venue: event.venue,
  category: event.category,
  startsAt: event.startsAt.toISOString(),
  price: event.pricePaise / 100,
  seatsAvailable: event.seatsAvailable,
});

const toFields = ({ price, startsAt, ...rest }: Partial<EventInput>) => ({
  ...rest,
  ...(price !== undefined && { pricePaise: Math.round(price * 100) }),
  ...(startsAt !== undefined && { startsAt: new Date(startsAt) }),
});

const containing = (value: string) => new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

const notFound = () => new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');

export class EventService {
  constructor(private readonly events: EventModel) {}

  async create(input: EventInput) {
    return this.rejectingDuplicates(async () => toView((await this.events.create(toFields(input))).toObject()));
  }

  async get(id: string) {
    return toView(await this.find(id));
  }

  async update(id: string, changes: Partial<EventInput>) {
    await this.find(id);
    return this.rejectingDuplicates(async () => {
      const updated = await this.events.findByIdAndUpdate(id, toFields(changes), { returnDocument: 'after' }).lean();
      if (!updated) throw notFound();
      return toView(updated);
    });
  }

  async remove(id: string) {
    await this.find(id);
    // The filter makes this safe even if someone books while we are deleting.
    const deleted = await this.events.findOneAndDelete({ _id: id, reservations: { $size: 0 } });
    if (!deleted) throw new AppError(409, 'HAS_BOOKINGS', 'This event has bookings and cannot be deleted');
  }

  /** Upcoming events matching every filter that was given. */
  async search({ name, venue, category, dateFrom, dateTo, minPrice, maxPrice }: SearchQuery) {
    const now = new Date();
    const from = dateFrom ? new Date(`${dateFrom}T00:00:00.000Z`) : now;
    const filter: Record<string, unknown> = {
      startsAt: {
        $gt: from > now ? from : now,
        ...(dateTo && { $lte: new Date(`${dateTo}T23:59:59.999Z`) }),
      },
      ...(name && { name: containing(name) }),
      ...(venue && { venue: containing(venue) }),
      ...(category && { category }),
      ...((minPrice !== undefined || maxPrice !== undefined) && {
        pricePaise: {
          ...(minPrice !== undefined && { $gte: Math.round(minPrice * 100) }),
          ...(maxPrice !== undefined && { $lte: Math.round(maxPrice * 100) }),
        },
      }),
    };
    return (await this.events.find(filter).sort({ startsAt: 1 }).lean()).map(toView);
  }

  async addSeats(id: string, seats: number) {
    const updated = await this.events.findOneAndUpdate(
      { _id: (await this.find(id))._id, startsAt: { $gt: new Date() } },
      { $inc: { seatsAvailable: seats } },
      { returnDocument: 'after' },
    );
    if (!updated) throw new AppError(409, 'EVENT_STARTED', 'This event has already started');
    return toView(updated.toObject());
  }

  /** Takes seats in a single conditional update, so two requests can never share a seat. */
  async reserve(id: string, reservationId: string, tickets: number) {
    await this.find(id);
    const updated = await this.events
      .findOneAndUpdate(
        { _id: id, startsAt: { $gt: new Date() }, seatsAvailable: { $gte: tickets }, 'reservations.id': { $ne: reservationId } },
        { $inc: { seatsAvailable: -tickets }, $push: { reservations: { id: reservationId, tickets } } },
        { returnDocument: 'after' },
      )
      .lean();
    if (updated) return toView(updated);

    const current = await this.find(id);
    if (current.reservations.some((r) => r.id === reservationId)) return toView(current);
    if (current.startsAt <= new Date()) throw new AppError(409, 'EVENT_STARTED', 'This event has already started');
    throw new AppError(409, 'NOT_ENOUGH_SEATS', `Only ${current.seatsAvailable} seats are available`);
  }

  /** Gives seats back. Safe to repeat: a reservation can only be released once. */
  async release(id: string, reservationId: string) {
    const current = await this.find(id);
    const reservation = current.reservations.find((r) => r.id === reservationId);
    if (!reservation) return;

    const result = await this.events.updateOne(
      { _id: id, startsAt: { $gt: new Date() }, 'reservations.id': reservationId },
      { $inc: { seatsAvailable: reservation.tickets! }, $pull: { reservations: { id: reservationId } } },
    );
    if (result.modifiedCount === 0 && current.startsAt <= new Date()) {
      throw new AppError(409, 'EVENT_STARTED', 'This event has already started');
    }
  }

  private async find(id: string) {
    const event = isValidObjectId(id) ? await this.events.findById(id).lean() : null;
    if (!event) throw notFound();
    return event;
  }

  private async rejectingDuplicates<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      throw new AppError(409, 'DUPLICATE_CODE', 'Another event already uses that event code');
    }
  }
}
