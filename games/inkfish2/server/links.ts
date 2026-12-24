/**
 * An invitation that outlives the room behind it. A link posted somewhere is opened hours later, when the one who
 * posted it has long gone: whoever comes then opens the room again, and the owner gets a message.
 */
export interface PushTo { readonly endpoint: string; readonly keys: { readonly p256dh: string; readonly auth: string } }
export interface LinkDoc {
  readonly code: string;
  /** A hash of the owner's secret, never the secret. */
  readonly owner: string;
  /** The owner hears of visitors until then. Opening the room again starts this anew. */
  readonly until: number;
  /** After this the code is forgotten: with `until` at first, much later once somebody came. */
  readonly keep: number;
  readonly push?: PushTo | undefined;
  /** Messages sent since the owner last opened the room, and when the last one went. */
  readonly bells: number;
  readonly belled: number;
}

/** X shows a post in its main feed for 48 hours at most. A third day is for profiles, reposts and other time zones. */
export const LINK_LIFE = 72 * 3600_000;
export const LINK_KEPT = 60 * 24 * 3600_000;
/** At most one message in this time, and this many until the owner comes back. */
export const BELL_GAP = 10 * 60_000;
export const BELL_MOST = 20;

export interface LinkStore {
  /** False when the code is taken. */
  create(link: LinkDoc): Promise<boolean>;
  find(code: string, now: number): Promise<LinkDoc | undefined>;
  /** The owner is back: the time starts anew. */
  renew(code: string, owner: string, now: number): Promise<void>;
  /** Somebody came through it: worth keeping. */
  use(code: string, now: number): Promise<void>;
  /** Where to send messages, or nowhere. False when this is not the owner. */
  bell(code: string, owner: string, push: PushTo | null): Promise<boolean>;
  /** Takes the next message to send, if one may go out now. Two visitors at once take it only once. */
  ring(code: string, now: number): Promise<PushTo | undefined>;
  /** That address does not exist any more. */
  mute(code: string, endpoint: string): Promise<void>;
  end(code: string, owner: string): Promise<boolean>;
}

/** Keeps links until the server stops: for the dev server and the tests. */
export function memoryLinks(): LinkStore {
  const all = new Map<string, LinkDoc>();
  const own = (code: string, owner: string): LinkDoc | undefined => {
    const l = all.get(code);
    return l?.owner === owner ? l : undefined;
  };
  return {
    async create(link) {
      if (all.has(link.code)) return false;
      all.set(link.code, link);
      return true;
    },
    async find(code, now) {
      const l = all.get(code);
      return l && l.keep > now ? l : undefined;
    },
    async renew(code, owner, now) {
      const l = own(code, owner);
      if (l) all.set(code, { ...l, until: now + LINK_LIFE, keep: now + LINK_KEPT, bells: 0 });
    },
    async use(code, now) {
      const l = all.get(code);
      if (l) all.set(code, { ...l, keep: now + LINK_KEPT });
    },
    async bell(code, owner, push) {
      const l = own(code, owner);
      if (l) all.set(code, { ...l, push: push ?? undefined, bells: 0, belled: 0 });
      return l !== undefined;
    },
    async ring(code, now) {
      const l = all.get(code);
      if (!l?.push || l.until < now || now - l.belled < BELL_GAP || l.bells >= BELL_MOST) return undefined;
      all.set(code, { ...l, bells: l.bells + 1, belled: now });
      return l.push;
    },
    async mute(code, endpoint) {
      const l = all.get(code);
      if (l?.push?.endpoint === endpoint) all.set(code, { ...l, push: undefined });
    },
    async end(code, owner) {
      return own(code, owner) !== undefined && all.delete(code);
    },
  };
}
