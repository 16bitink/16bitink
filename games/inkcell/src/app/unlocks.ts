import type { BodySize, EyeLook, InkName, PartKind, Pattern, Tier, Trim, Unlocked } from '../design/types';
import { EYE_LOOKS, FREE_EYE_LOOKS, INKS, PART_KINDS, PATTERNS, TIERS, TRIMS } from '../design/types';
import type { CellDesign } from '../design/types';
import type { RewardDef } from '../level/types';

/**
 * What the player owns for the editor, beyond the DNA bank: the highest tier
 * per part, the inks and the patterns earned, and which of those the player
 * has already looked at (the "new" marks). Pure functions, no DOM.
 */
export const START_UNLOCKED: Unlocked = { filter: 1, cilia: 1, eyespot: 1 };
export const START_INKS: readonly InkName[] = ['teal'];
export const START_PATTERNS: readonly Pattern[] = ['plain'];
/** Eye looks and trims that must be earned (the four old looks and 'none' are free). */
export const EARNABLE_EYES: readonly EyeLook[] = EYE_LOOKS.filter((e) => !FREE_EYE_LOOKS.includes(e));
export const EARNABLE_TRIMS: readonly Trim[] = TRIMS.filter((t) => t !== 'none');
export const START_EYES: readonly EyeLook[] = [];
export const START_TRIMS: readonly Trim[] = [];

/** Chapter 5's colony: sisters that stay after a divide (0-3), copying your look, sharing your parts. */
export const COLONY_PARTS = ['none', 'tier1', 'full'] as const;
export interface Colony {
  readonly size: number;
  readonly look: boolean;
  readonly parts: (typeof COLONY_PARTS)[number];
}
export const START_COLONY: Colony = { size: 0, look: false, parts: 'none' };

/** One owned thing, as a key in the seen set: part:whip:2, ink:moss, pattern:stipple. */
export const partKey = (kind: PartKind, tier: Tier): string => `part:${kind}:${tier}`;
export const inkKey = (ink: InkName): string => `ink:${ink}`;
export const patternKey = (p: Pattern): string => `pattern:${p}`;
export const eyeKey = (e: EyeLook): string => `eye:${e}`;
export const trimKey = (t: Trim): string => `trim:${t}`;
export const colonySizeKey = (n: number): string => `colony:size:${n}`;
export const COLONY_LOOK_KEY = 'colony:look';
export const colonyPartsKey = (p: string): string => `colony:parts:${p}`;

export interface Owned {
  readonly unlocked: Unlocked;
  readonly inks: readonly InkName[];
  readonly patterns: readonly Pattern[];
  /** Earned eye looks beyond the free four, earned trims, and the colony. */
  readonly eyes: readonly EyeLook[];
  readonly trims: readonly Trim[];
  readonly colony: Colony;
  /** Largest body size unlocked (1-3). */
  readonly bodySize: BodySize;
}

/** Keys of the colony's rewards owned. */
export function colonyKeys(c: Colony): string[] {
  return [...(c.size > 0 ? [colonySizeKey(c.size)] : []), ...(c.look ? [COLONY_LOOK_KEY] : []), ...(c.parts !== 'none' ? [colonyPartsKey(c.parts)] : [])];
}

/** Every key owned (a part counts at its highest tier). */
export function ownedKeys(o: Owned): string[] {
  const keys: string[] = [];
  for (const k of PART_KINDS) {
    const t = o.unlocked[k];
    if (t) keys.push(partKey(k, t));
  }
  return [...keys, ...o.inks.map(inkKey), ...o.patterns.map(patternKey), ...o.eyes.map(eyeKey), ...o.trims.map(trimKey), ...colonyKeys(o.colony)];
}

export const START_SEEN: readonly string[] = ownedKeys({ unlocked: START_UNLOCKED, inks: START_INKS, patterns: START_PATTERNS, eyes: START_EYES, trims: START_TRIMS, colony: START_COLONY, bodySize: 1 });

/** Owned things the player has not looked at yet. */
export const unseenKeys = (o: Owned, seen: readonly string[]): string[] => ownedKeys(o).filter((k) => !seen.includes(k));

const union = <T>(a: readonly T[], b: readonly T[], order: readonly T[]): T[] => order.filter((x) => a.includes(x) || b.includes(x));

export function unionInks(a: readonly InkName[], b: readonly InkName[]): InkName[] {
  return union(a, b, INKS);
}
export function unionPatterns(a: readonly Pattern[], b: readonly Pattern[]): Pattern[] {
  return union(a, b, PATTERNS);
}
export function unionEyes(a: readonly EyeLook[], b: readonly EyeLook[]): EyeLook[] {
  return union(a, b, EARNABLE_EYES);
}
export function unionTrims(a: readonly Trim[], b: readonly Trim[]): Trim[] {
  return union(a, b, EARNABLE_TRIMS);
}
/** The bigger colony: most sisters, either copies the look, the fuller parts. */
export function unionColony(a: Colony, b: Colony): Colony {
  return { size: Math.max(a.size, b.size), look: a.look || b.look, parts: COLONY_PARTS[Math.max(COLONY_PARTS.indexOf(a.parts), COLONY_PARTS.indexOf(b.parts))]! };
}
export function unionUnlocked(a: Unlocked, b: Unlocked): Unlocked {
  const out: Partial<Record<PartKind, Tier>> = {};
  for (const k of PART_KINDS) {
    const t = Math.max(a[k] ?? 0, b[k] ?? 0);
    if (t) out[k] = t as Tier;
  }
  return out;
}

/** The part of `r` the player does not own yet, as "new" items for the win card. */
export interface NewItems {
  readonly parts: readonly { kind: PartKind; tier: Tier }[];
  readonly inks: readonly InkName[];
  readonly patterns: readonly Pattern[];
  readonly eyes: readonly EyeLook[];
  readonly trims: readonly Trim[];
  /** Only what the colony gains (a bigger size, the look, fuller parts); null when nothing is new. */
  readonly colony: Partial<Colony> | null;
}

export const NO_NEW: NewItems = { parts: [], inks: [], patterns: [], eyes: [], trims: [], colony: null };

export const noneNew = (n: NewItems): boolean => !n.parts.length && !n.inks.length && !n.patterns.length && !n.eyes.length && !n.trims.length && n.colony === null;

/** What `r` adds to colony `c`, or null. */
export function colonyGain(c: Colony, r: RewardDef['colony']): Partial<Colony> | null {
  if (!r) return null;
  const size = Math.max(0, Math.min(3, Math.floor(r.size ?? 0)));
  const rank = (p: Colony['parts']): number => COLONY_PARTS.indexOf(p);
  const gain: { size?: number; look?: boolean; parts?: Colony['parts'] } = {
    ...(size > c.size ? { size } : {}),
    ...(r.look && !c.look ? { look: true } : {}),
    ...(r.parts && rank(r.parts) > rank(c.parts) ? { parts: r.parts } : {}),
  };
  return Object.keys(gain).length ? gain : null;
}

export function newFromReward(o: Owned, r: RewardDef | undefined): NewItems {
  return {
    parts: (r?.parts ?? []).filter((p) => TIERS.includes(p.tier) && (o.unlocked[p.kind] ?? 0) < p.tier),
    inks: (r?.inks ?? []).filter((i) => !o.inks.includes(i)),
    patterns: (r?.patterns ?? []).filter((p) => !o.patterns.includes(p)),
    eyes: (r?.eyes ?? []).filter((e) => EARNABLE_EYES.includes(e) && !o.eyes.includes(e)),
    trims: (r?.trims ?? []).filter((t) => EARNABLE_TRIMS.includes(t) && !o.trims.includes(t)),
    colony: colonyGain(o.colony, r?.colony),
  };
}

/**
 * The win card's "New" list: the level's reward and the rings taken in play, minus what the player owned before
 * the level began (`before`). Each part is listed once, at its highest tier.
 */
export function winNew(before: Owned, r: RewardDef | undefined, ringsTaken: readonly { kind: PartKind; tier: Tier }[]): NewItems {
  const found = newFromReward(before, r);
  const best = new Map<PartKind, Tier>();
  for (const p of [...ringsTaken, ...found.parts]) if ((before.unlocked[p.kind] ?? 0) < p.tier && p.tier > (best.get(p.kind) ?? 0)) best.set(p.kind, p.tier);
  return { ...found, parts: [...best].map(([kind, tier]) => ({ kind, tier })) };
}

/** `o` plus everything in `r`. */
export function grant(o: Owned, r: RewardDef | undefined): Owned {
  if (!r) return o;
  return {
    unlocked: unionUnlocked(o.unlocked, Object.fromEntries((r.parts ?? []).map((p) => [p.kind, p.tier]))),
    inks: unionInks(o.inks, r.inks ?? []),
    patterns: unionPatterns(o.patterns, r.patterns ?? []),
    eyes: unionEyes(o.eyes, r.eyes ?? []),
    trims: unionTrims(o.trims, r.trims ?? []),
    colony: r.colony ? unionColony(o.colony, { size: Math.max(0, Math.min(3, Math.floor(r.colony.size ?? 0))), look: r.colony.look === true, parts: r.colony.parts ?? 'none' }) : o.colony,
    bodySize: Math.max(o.bodySize, Math.min(3, Math.floor(r.bodySize ?? 1))) as BodySize,
  };
}

/** The keys of what a design already wears (a migrated save has seen those). */
export function designKeys(d: CellDesign): string[] {
  return [...d.parts.map((p) => partKey(p.kind, p.tier)), inkKey(d.ink), patternKey(d.pattern), ...(d.eyes && !FREE_EYE_LOOKS.includes(d.eyes) ? [eyeKey(d.eyes)] : []), ...(d.trim && d.trim !== 'none' ? [trimKey(d.trim)] : [])];
}

/** The highest unlocked tier a worn part could be swapped to, or null when it already wears it. */
export function upgradeTier(p: { readonly kind: PartKind; readonly tier: Tier }, unlocked: Unlocked): Tier | null {
  const top = unlocked[p.kind] ?? 0;
  return top > p.tier ? (Math.min(3, top) as Tier) : null;
}

/** Indices of the worn parts that have a higher tier unlocked. */
export const upgradableParts = (d: CellDesign, unlocked: Unlocked): number[] =>
  d.parts.flatMap((p, i) => (upgradeTier(p, unlocked) ? [i] : []));
