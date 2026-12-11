import { Schema, type Connection, type InferSchemaType } from 'mongoose';

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'] as const;

const eventSchema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    venue: { type: String, required: true },
    category: { type: String, enum: CATEGORIES, required: true },
    startsAt: { type: Date, required: true, index: true },
    // Money is stored as a whole number of paise to avoid rounding errors.
    pricePaise: { type: Number, required: true },
    seatsAvailable: { type: Number, required: true, min: 0 },
    // Kept inside the event so that taking seats is one atomic document update.
    reservations: { type: [{ _id: false, id: String, tickets: Number }], default: [] },
  },
  { timestamps: true },
);

export type EventDoc = InferSchemaType<typeof eventSchema>;
export const eventModel = (db: Connection) => db.model('Event', eventSchema);
export type EventModel = ReturnType<typeof eventModel>;
