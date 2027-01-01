/** Who you are with friends: your name, fishes and colour. It travels with the account, and for each of them the last choice wins. */
import { cleanName, PAINTS } from './rules';

export interface Look { readonly name: string; /** Left out: the last one you won. */ readonly fish: string; readonly color: number }
export type Me = Partial<Look>;
const PARTS = ['name', 'fish', 'color'] as const;
type Part = (typeof PARTS)[number];
/** What you chose, and when (in milliseconds). A part with a time and no value does not count. */
export interface Identity { readonly me: Me; readonly at: Readonly<Partial<Record<Part, number>>> }

/** The name and colour the game gave you. Anything you decide wins over them. */
const GIVEN = 0;
/** Choices from before the times were kept. */
const LONG_AGO = 1;
export const NO_IDENTITY: Identity = { me: {}, at: {} };

const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const isFishName = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 30;
const READ: { readonly [K in Part]: (v: unknown) => Look[K] | undefined } = {
  name: (v) => (typeof v === 'string' ? cleanName(v) || undefined : undefined),
  fish: (v) => (isFishName(v) ? v : undefined),
  color: (v) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < PAINTS.length ? v : undefined),
};

/** Puts one together part by part, always in the same order. */
function build(part: (k: Part) => { readonly value: unknown; readonly at: number | undefined }): Identity {
  const all = PARTS.map((k) => [k, part(k)] as const).filter(([, p]) => p.at !== undefined);
  return {
    me: Object.fromEntries(all.filter(([, p]) => p.value !== undefined).map(([k, p]) => [k, p.value])),
    at: Object.fromEntries(all.map(([k, p]) => [k, p.at])),
  };
}

/** Reads what a device or an account kept: `{ name, fish, color, at }`. Anything malformed is dropped. Teams had a fish of their own before, `mate`: it counts for somebody who chose no other. */
export function readIdentity(from: unknown): Identity {
  if (typeof from !== 'object' || from === null) return NO_IDENTITY;
  const d = from as Record<string, unknown>;
  const times = (typeof d['at'] === 'object' && d['at'] !== null ? d['at'] : {}) as Record<string, unknown>;
  return build((k) => {
    const value = READ[k](d[k]) ?? (k === 'fish' ? READ.fish(d['mate']) : undefined);
    const at = times[k];
    return { value, at: isTime(at) ? at : value === undefined ? undefined : LONG_AGO };
  });
}
export const writeIdentity = ({ me, at }: Identity): Record<string, unknown> => ({ ...me, at });

/** The newer choice of each part. Where both are as old, `theirs` (the account's) counts, so all devices end up the same. */
export const mergeIdentity = (mine: Identity, theirs: Identity): Identity => build((k) => {
  const from = (theirs.at[k] ?? -1) >= (mine.at[k] ?? -1) ? theirs : mine;
  return { value: from.me[k], at: from.at[k] };
});

/** You chose something at `now`. */
export const decide = (had: Identity, change: { readonly [K in Part]?: Look[K] | undefined }, now: number): Identity => build((k) => (k in change ? { value: READ[k](change[k]), at: now } : { value: had.me[k], at: had.at[k] }));
/** What the game gives somebody who has not chosen yet. */
export const give = (had: Identity, gift: { readonly name: string; readonly color: number }): Identity => build((k) => (had.at[k] === undefined && k in gift ? { value: gift[k as keyof typeof gift], at: GIVEN } : { value: had.me[k], at: had.at[k] }));
