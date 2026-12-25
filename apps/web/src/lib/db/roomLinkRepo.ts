import { BELL_GAP, BELL_MOST, LINK_KEPT, LINK_LIFE, type LinkDoc, type LinkStore } from '@16bitink/inkfish2/links';
import { RoomLink, type RoomLinkDoc } from './roomLinkModel';

const DUPLICATE_KEY = 11000;
const isDuplicateKey = (err: unknown): boolean => typeof err === 'object' && err !== null && (err as { code?: unknown }).code === DUPLICATE_KEY;

const toLink = (d: RoomLinkDoc): LinkDoc => ({
  code: d._id, owner: d.owner, until: d.until.getTime(), keep: d.keep.getTime(), push: d.push, bells: d.bells, belled: d.belled.getTime(),
});

/** Room links in the database. `ready` connects before each use, so a lost connection is tried again. */
export const roomLinks = (ready: () => Promise<void>): LinkStore => ({
  async create({ code, owner, until, keep, push, bells, belled }) {
    await ready();
    const doc = { _id: code, owner, until: new Date(until), keep: new Date(keep), bells, belled: new Date(belled), ...(push ? { push } : {}) };
    try {
      await RoomLink.create(doc);
      return true;
    } catch (err) {
      if (!isDuplicateKey(err)) throw err;
      return false;
    }
  },
  async find(code, now) {
    await ready();
    // The database clears old links about once a minute, so the time is checked here as well.
    const doc = await RoomLink.findOne({ _id: code, keep: { $gt: new Date(now) } }).lean<RoomLinkDoc>().exec();
    return doc ? toLink(doc) : undefined;
  },
  async renew(code, owner, now) {
    await ready();
    await RoomLink.updateOne({ _id: code, owner }, { $set: { until: new Date(now + LINK_LIFE), keep: new Date(now + LINK_KEPT), bells: 0 } }).exec();
  },
  async use(code, now) {
    await ready();
    await RoomLink.updateOne({ _id: code }, { $set: { keep: new Date(now + LINK_KEPT) } }).exec();
  },
  async bell(code, owner, push) {
    await ready();
    const fresh = { bells: 0, belled: new Date(0) };
    const res = await RoomLink.updateOne({ _id: code, owner }, push ? { $set: { ...fresh, push } } : { $set: fresh, $unset: { push: 1 } }).exec();
    return res.matchedCount === 1;
  },
  async ring(code, now) {
    await ready();
    // Found and counted in one step: two visitors at once send one message.
    const doc = await RoomLink.findOneAndUpdate(
      { _id: code, push: { $exists: true }, until: { $gte: new Date(now) }, belled: { $lte: new Date(now - BELL_GAP) }, bells: { $lt: BELL_MOST } },
      { $set: { belled: new Date(now) }, $inc: { bells: 1 } },
    ).lean<RoomLinkDoc>().exec();
    return doc?.push;
  },
  async mute(code, endpoint) {
    await ready();
    await RoomLink.updateOne({ _id: code, 'push.endpoint': endpoint }, { $unset: { push: 1 } }).exec();
  },
  async end(code, owner) {
    await ready();
    return (await RoomLink.deleteOne({ _id: code, owner }).exec()).deletedCount === 1;
  },
});
