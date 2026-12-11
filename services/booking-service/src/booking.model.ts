import { Schema, type Connection } from 'mongoose';

const bookingSchema = new Schema({
  userId: { type: String, required: true, index: true },
  eventId: { type: String, required: true },
  // A copy of the event as it was booked, so history survives later edits.
  event: {
    code: { type: String, required: true },
    name: { type: String, required: true },
    venue: { type: String, required: true },
    startsAt: { type: Date, required: true },
  },
  tickets: { type: Number, required: true },
  totalPricePaise: { type: Number, required: true },
  bookedAt: { type: Date, required: true },
  status: { type: String, enum: ['confirmed', 'cancelled'], required: true },
});

export const bookingModel = (db: Connection) => db.model('Booking', bookingSchema);
export type BookingModel = ReturnType<typeof bookingModel>;
export type BookingDoc = InstanceType<BookingModel>;
