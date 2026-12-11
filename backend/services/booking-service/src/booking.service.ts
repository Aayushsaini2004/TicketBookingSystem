import { isValidObjectId, Types } from 'mongoose';
import { AppError } from '@tbs/shared';
import type { BookingDoc, BookingModel } from './booking.model.ts';
import type { Inventory } from './inventory.ts';

const toView = (b: BookingDoc) => ({
  id: String(b._id),
  userId: b.userId,
  eventId: b.eventId,
  event: {
    code: b.event!.code,
    name: b.event!.name,
    venue: b.event!.venue,
    startsAt: b.event!.startsAt.toISOString(),
  },
  tickets: b.tickets,
  totalPrice: b.totalPricePaise / 100,
  bookedAt: b.bookedAt.toISOString(),
  status: b.status,
});

export class BookingService {
  constructor(
    private readonly bookings: BookingModel,
    private readonly inventory: Inventory,
  ) {}

  async book(userId: string, eventId: string, tickets: number) {
    const id = new Types.ObjectId();
    const event = await this.inventory.reserve(eventId, String(id), tickets);
    try {
      return toView(
        await this.bookings.create({
          _id: id,
          userId,
          eventId,
          event,
          tickets,
          totalPricePaise: Math.round(event.price * 100) * tickets,
          bookedAt: new Date(),
          status: 'confirmed',
        }),
      );
    } catch (error) {
      // Without a booking record the seats must go back.
      await this.inventory.release(eventId, String(id));
      throw error;
    }
  }

  async listFor(userId: string) {
    return (await this.bookings.find({ userId }).sort({ bookedAt: -1 })).map(toView);
  }

  async cancel(userId: string, bookingId: string) {
    const booking = isValidObjectId(bookingId) ? await this.bookings.findById(bookingId) : null;
    if (!booking) throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
    if (booking.userId !== userId) throw new AppError(403, 'FORBIDDEN', 'You can only cancel your own bookings');

    // Only one request can move a booking out of "confirmed".
    const cancelled = await this.bookings.findOneAndUpdate(
      { _id: booking._id, status: 'confirmed' },
      { status: 'cancelled' },
      { returnDocument: 'after' },
    );
    if (!cancelled) throw new AppError(409, 'ALREADY_CANCELLED', 'This booking is already cancelled');

    try {
      // The event service refuses this once the event has started.
      await this.inventory.release(booking.eventId, bookingId);
    } catch (error) {
      await this.bookings.updateOne({ _id: booking._id }, { status: 'confirmed' });
      throw error;
    }
    return toView(cancelled);
  }
}
