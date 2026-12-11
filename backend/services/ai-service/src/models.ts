import { Schema, type Connection } from 'mongoose';

const preferenceSchema = new Schema({
  userId: { type: String, required: true, unique: true },
  categories: [String],
  cities: [String],
  maxPrice: Number,
  consent: { type: Boolean, default: false },
});

const proposalSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    eventId: { type: String, required: true },
    eventName: { type: String, required: true },
    venue: { type: String, required: true },
    startsAt: { type: String, required: true },
    tickets: { type: Number, required: true },
    price: { type: Number, required: true },
    status: { type: String, enum: ['pending', 'approving', 'approved', 'rejected', 'expired', 'failed'], default: 'pending' },
    expiresAt: { type: Date, required: true },
    bookingId: String,
  },
  // The timestamps and final status form the audit trail of what the agent offered.
  { timestamps: true },
);

export const preferenceModel = (db: Connection) => db.model('Preference', preferenceSchema);
export const proposalModel = (db: Connection) => db.model('Proposal', proposalSchema);
