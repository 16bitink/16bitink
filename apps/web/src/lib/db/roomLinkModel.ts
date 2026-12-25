import mongoose, { Schema, type Model } from 'mongoose';

/**
 * An invitation to a room of InkFish 2 (games/inkfish2/server/links.ts). The room itself lives in memory; this
 * outlives it, so a link opened hours later still works and its owner can be told. Gone at `keep`.
 */
export interface RoomLinkDoc {
  /** The room's code. */
  readonly _id: string;
  /** A hash of the owner's secret, never the secret. */
  readonly owner: string;
  readonly until: Date;
  readonly keep: Date;
  /** The browser's address for messages, only when its owner asked for them. */
  readonly push?: { readonly endpoint: string; readonly keys: { readonly p256dh: string; readonly auth: string } };
  readonly bells: number;
  readonly belled: Date;
}

const push = new Schema(
  { endpoint: { type: String, required: true }, keys: { p256dh: { type: String, required: true }, auth: { type: String, required: true } } },
  { _id: false },
);
const roomLinkSchema = new Schema<RoomLinkDoc>(
  {
    _id: { type: String, required: true },
    owner: { type: String, required: true },
    until: { type: Date, required: true },
    keep: { type: Date, required: true },
    push: { type: push },
    bells: { type: Number, required: true, default: 0 },
    belled: { type: Date, required: true, default: () => new Date(0) },
  },
  { collection: 'roomlinks', versionKey: false },
);
roomLinkSchema.index({ keep: 1 }, { expireAfterSeconds: 0 });

// Reused across dev-server reloads instead of redefined (which Mongoose rejects).
export const RoomLink: Model<RoomLinkDoc> =
  (mongoose.models.RoomLink as Model<RoomLinkDoc> | undefined) ?? mongoose.model<RoomLinkDoc>('RoomLink', roomLinkSchema);
