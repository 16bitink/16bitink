import { CATALOGUE, MIRROR_MIN_GAP, type Effects } from '../../design/catalogue';
import { wrapAngle } from '../../design/geometry';
import { stats, type CellStats } from '../../design/stats';
import type { BodyShape, BodySize, CellDesign, EyeLook, InkName, PartKind, Pattern, PlacedPart, Tier, Trim, Unlocked } from '../../design/types';
import { BODY_SIZE_FROM } from '../../design/bodySize';
import { upgradeTier } from '../../app/unlocks';
import { overlapsAt, slotAllows, validate, type Cosmetics } from '../../design/validate';

/**
 * The editor's rules, without the DOM: every change is checked with
 * src/design's validate, parts snap to the nearest angle where they fit,
 * the bank pays the difference between the new design's cost and the one
 * the editor opened with (removing a part refunds it), and every change can
 * be undone. Immutable: each edit returns a new EditorState.
 */
export interface EditorState {
  readonly design: CellDesign;
  /** The design the editor opened with (its cost is already paid). */
  readonly original: CellDesign;
  /** DNA in the bank when the editor opened. */
  readonly bank: number;
  readonly unlocked: Unlocked;
  /** Inks and patterns the player may use (missing = all). */
  readonly cosmetics: Cosmetics;
  readonly history: readonly CellDesign[];
}

export type EditResult =
  | { readonly ok: true; readonly state: EditorState }
  | { readonly ok: false; readonly reason: string };

/** How far (rad) a dropped part may slide to find a place it fits: all the way round, nearest first. */
const SNAP_REACH = Math.PI;
const SNAP_STEP = 0.02;
const HISTORY_MAX = 60;

export function openEditor(design: CellDesign, bank: number, unlocked: Unlocked, cosmetics: Cosmetics = {}): EditorState {
  return { design, original: design, bank, unlocked, cosmetics, history: [] };
}

export const costOf = (d: CellDesign): number => stats(d).cost;

/** DNA left to spend with the current design. */
export const available = (s: EditorState): number => s.bank + costOf(s.original) - costOf(s.design);

/** The bank after Done. */
export const bankAfter = (s: EditorState): number => available(s);

export const statsOf = (s: EditorState): CellStats => stats(s.design);

/** Whether a pair (mirror) makes sense at this angle: the two copies must not land on each other. */
export const canMirror = (angle: number): boolean => Math.abs(Math.sin(angle)) * 2 >= MIRROR_MIN_GAP;

function commit(s: EditorState, design: CellDesign): EditResult {
  const v = validate(design, s.unlocked, s.cosmetics);
  if (!v.ok) return { ok: false, reason: reasonOf(v.errors) };
  const next = { ...s, design: v.design, history: [...s.history, s.design].slice(-HISTORY_MAX) };
  if (available(next) < 0 && costOf(v.design) > costOf(s.design)) return { ok: false, reason: 'Not enough protein' };
  return { ok: true, state: next };
}

function reasonOf(errors: readonly string[]): string {
  const e = errors[0] ?? '';
  if (e.includes('must sit at the front')) return 'Mouths and feelers go at the front';
  if (e.includes('must sit at the back')) return 'That part goes at the back';
  if (e.includes('too many parts')) return 'No room for more parts';
  if (e.includes('too many')) return 'You have the most of that part';
  if (e.includes('overlap')) return 'No room there';
  if (e.includes('ink ') && e.includes('locked')) return 'That ink is earned in a later level';
  if (e.includes('pattern ') && e.includes('locked')) return 'That pattern is earned in a later level';
  if (e.includes('eye look') && e.includes('locked')) return 'That look is earned in a later level';
  if (e.includes('trim') && e.includes('locked')) return 'That trim is earned in a later level';
  if (e.includes('locked')) return 'Find its mutation first';
  return 'That does not fit';
}

const withParts = (d: CellDesign, parts: readonly PlacedPart[]): CellDesign => ({ ...d, parts });

const SIZE_ROMAN = ['I', 'II', 'III'] as const;

/**
 * Body size I-III: a bigger body gives every membrane part a smaller footprint (more room) but turns and swims
 * slower; going back down is allowed only while every part still fits ("No room at size I: remove the Jaws").
 */
export function setBodySize(s: EditorState, size: BodySize): EditResult {
  if (size === (s.design.size ?? 1)) return { ok: false, reason: `Already size ${SIZE_ROMAN[size - 1]}` };
  const top = s.cosmetics.bodySize;
  if (top !== undefined && size > top) return { ok: false, reason: `Beat ${BODY_SIZE_FROM[size]} for size ${SIZE_ROMAN[size - 1]}` };
  const { size: _old, ...rest } = s.design;
  const next: CellDesign = size > 1 ? { ...rest, size } : rest;
  const clash = overlapsAt(next, size)[0];
  if (clash) {
    const part = s.design.parts[clash[1]] ?? s.design.parts[clash[0]];
    return { ok: false, reason: `No room at size ${SIZE_ROMAN[size - 1]}: remove the ${part ? CATALOGUE[part.kind].name : 'extra part'}` };
  }
  return commit(s, next);
}

const partAt = (kind: PartKind, tier: Tier, angle: number, mirror: boolean): PlacedPart => {
  const a = wrapAngle(angle);
  return mirror && canMirror(a) ? { kind, tier, angle: a, mirror: true } : { kind, tier, angle: a };
};

/** Tries `angle` first, then ever further either side, until the part fits. */
function snap(s: EditorState, build: (angle: number) => CellDesign, angle: number, slot: Parameters<typeof slotAllows>[0]): { angle: number; design: CellDesign } | null {
  for (let d = 0; d <= SNAP_REACH; d += SNAP_STEP) {
    for (const a of d === 0 ? [angle] : [angle + d, angle - d]) {
      if (!slotAllows(slot, a)) continue;
      const design = build(a);
      if (validate(design, s.unlocked, s.cosmetics).ok) return { angle: wrapAngle(a), design };
    }
  }
  return null;
}

/** Where a new part would land near `angle`, or null where nothing fits (the red ghost). */
export function previewPlace(s: EditorState, kind: PartKind, tier: Tier, angle: number, mirror: boolean): number | null {
  if (mirror) {
    const pair = snap(s, (a) => withParts(s.design, [...s.design.parts, partAt(kind, tier, a, true)]), angle, CATALOGUE[kind].slot);
    if (pair) return pair.angle;
  }
  return snap(s, (a) => withParts(s.design, [...s.design.parts, partAt(kind, tier, a, false)]), angle, CATALOGUE[kind].slot)?.angle ?? null;
}

export function place(s: EditorState, kind: PartKind, tier: Tier, angle: number, mirror: boolean): EditResult {
  if ((s.unlocked[kind] ?? 0) < tier) return { ok: false, reason: 'Find its mutation first' };
  // A pair that has no room (or would pass the part's maximum) is placed as a single part instead.
  const slot = CATALOGUE[kind].slot;
  if (mirror && !snap(s, (a) => withParts(s.design, [...s.design.parts, partAt(kind, tier, a, true)]), angle, slot)) return place(s, kind, tier, angle, false);
  const hit = snap(s, (a) => withParts(s.design, [...s.design.parts, partAt(kind, tier, a, mirror)]), angle, CATALOGUE[kind].slot);
  if (!hit) {
    const plain = commit(s, withParts(s.design, [...s.design.parts, partAt(kind, tier, angle, mirror)]));
    return plain.ok ? plain : { ok: false, reason: plain.reason };
  }
  return commit(s, hit.design);
}

const replaceAt = (d: CellDesign, i: number, p: PlacedPart | null): CellDesign =>
  withParts(d, p ? d.parts.map((q, j) => (j === i ? p : q)) : d.parts.filter((_, j) => j !== i));

/** Where part `i` would land if moved near `angle` (null = nowhere). */
export function previewMove(s: EditorState, i: number, angle: number): number | null {
  const p = s.design.parts[i];
  if (!p) return null;
  return snap(s, (a) => replaceAt(s.design, i, partAt(p.kind, p.tier, a, p.mirror === true)), angle, CATALOGUE[p.kind].slot)?.angle ?? null;
}

export function move(s: EditorState, i: number, angle: number): EditResult {
  const p = s.design.parts[i];
  if (!p) return { ok: false, reason: 'No such part' };
  const hit = snap(s, (a) => replaceAt(s.design, i, partAt(p.kind, p.tier, a, p.mirror === true)), angle, CATALOGUE[p.kind].slot);
  return hit ? commit(s, hit.design) : { ok: false, reason: 'No room there' };
}

export function remove(s: EditorState, i: number): EditResult {
  if (!s.design.parts[i]) return { ok: false, reason: 'No such part' };
  return commit(s, replaceAt(s.design, i, null));
}

export function setTier(s: EditorState, i: number, tier: Tier): EditResult {
  const p = s.design.parts[i];
  if (!p) return { ok: false, reason: 'No such part' };
  return commit(s, replaceAt(s.design, i, { ...p, tier }));
}

export function toggleMirror(s: EditorState, i: number): EditResult {
  const p = s.design.parts[i];
  if (!p) return { ok: false, reason: 'No such part' };
  if (!p.mirror && !canMirror(p.angle)) return { ok: false, reason: 'A pair needs room on both sides' };
  const next: PlacedPart = p.mirror ? { kind: p.kind, tier: p.tier, angle: p.angle } : { ...p, mirror: true };
  return commit(s, replaceAt(s.design, i, next));
}

export const setBody = (s: EditorState, body: BodyShape): EditResult => commit(s, { ...s.design, body });
export const setInk = (s: EditorState, ink: InkName): EditResult => commit(s, { ...s.design, ink });
export const setPattern = (s: EditorState, pattern: Pattern): EditResult => commit(s, { ...s.design, pattern });
export const setEyes = (s: EditorState, eyes: EyeLook): EditResult => commit(s, { ...s.design, eyes });
export function setTrim(s: EditorState, trim: Trim): EditResult {
  const { trim: _old, ...rest } = s.design;
  return commit(s, trim === 'none' ? rest : { ...rest, trim });
}

/**
 * A body change that would push parts out of place (a long body leaves no
 * room for side cilia) is refused by validate; while dragging a handle the
 * editor calls this to keep the last body that worked.
 */
export function tryBody(s: EditorState, body: BodyShape): EditorState {
  const r = setBody(s, body);
  return r.ok ? { ...r.state, history: s.history } : s;
}

export function undo(s: EditorState): EditorState {
  const prev = s.history[s.history.length - 1];
  return prev ? { ...s, design: prev, history: s.history.slice(0, -1) } : s;
}

/** Index of the placed part whose membrane angle (or its mirror's) is nearest `angle`, within `reach` rad. */
export function partNear(d: CellDesign, angle: number, reach: number): number {
  let best = -1;
  let bestGap = reach;
  d.parts.forEach((p, i) => {
    for (const a of p.mirror ? [p.angle, -p.angle] : [p.angle]) {
      const gap = Math.abs(wrapAngle(a - angle));
      if (gap < bestGap) {
        bestGap = gap;
        best = i;
      }
    }
  });
  return best;
}

/** Normalised gauges (0..1) for the stats panel. */
export interface Gauges {
  readonly speed: number;
  readonly turn: number;
  readonly hearts: number;
  readonly bite: number;
  readonly armor: number;
  readonly view: number;
}

const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

export function gauges(st: CellStats): Gauges {
  return {
    speed: clamp01(st.topSpeed / 5),
    turn: clamp01(st.turnRate / 6),
    hearts: clamp01(st.hearts / 6),
    bite: clamp01((st.totals.bite + st.totals.sting * 0.5 + st.totals.drain) / 5),
    armor: clamp01(st.totals.armor / 1.6),
    view: clamp01((st.view - 1) / 0.45),
  };
}

// Upgrades ----------------------------------------------------------------

/** The tier part `i` could be swapped to (the highest unlocked), or null. */
export function upgradeTarget(s: EditorState, i: number): Tier | null {
  const p = s.design.parts[i];
  return p ? upgradeTier(p, s.unlocked) : null;
}

/** Indices of every part that has a higher tier unlocked. */
export const upgradable = (s: EditorState): number[] => s.design.parts.flatMap((_, i) => (upgradeTarget(s, i) ? [i] : []));

/** Protein the swap of part `i` to `tier` costs (a pair pays for both copies). */
export function upgradeCost(s: EditorState, i: number, tier: Tier): number {
  const p = s.design.parts[i];
  return p ? costOf(replaceAt(s.design, i, { ...p, tier })) - costOf(s.design) : 0;
}

/** Total protein to upgrade every upgradable part. */
export const upgradeAllCost = (s: EditorState): number => costOf(withParts(s.design, s.design.parts.map((p) => ({ ...p, tier: upgradeTier(p, s.unlocked) ?? p.tier })))) - costOf(s.design);

/**
 * Swap part `i` to the highest unlocked tier in place: same angle, pair and
 * everything else. If the bigger one overlaps a neighbour it slides along
 * the membrane to the nearest place it fits; `moved` says it did.
 */
export function upgrade(s: EditorState, i: number): EditResult & { readonly moved?: boolean } {
  const p = s.design.parts[i];
  const to = upgradeTarget(s, i);
  if (!p || !to) return { ok: false, reason: 'Already the best tier' };
  if (upgradeCost(s, i, to) > available(s)) return { ok: false, reason: 'Not enough protein' };
  const hit = snap(s, (a) => replaceAt(s.design, i, { ...p, tier: to, angle: wrapAngle(a) }), p.angle, CATALOGUE[p.kind].slot);
  if (!hit) return { ok: false, reason: 'No room: move a neighbour' };
  const r = commit(s, hit.design);
  return r.ok ? { ...r, moved: Math.abs(wrapAngle(hit.angle - p.angle)) > 1e-6 } : r;
}

/** Upgrade every part that can be (in order, while protein lasts); one Undo reverts all. */
export function upgradeAll(s: EditorState): EditResult & { readonly count?: number } {
  let cur = s;
  let count = 0;
  let reason = 'Already the best tier';
  for (const i of upgradable(s)) {
    const r = upgrade(cur, i);
    if (r.ok) {
      cur = r.state;
      count++;
    } else reason = r.reason;
  }
  return count ? { ok: true, state: { ...cur, history: [...s.history, s.design].slice(-HISTORY_MAX) }, count } : { ok: false, reason };
}

// What a grade change does, in plain words --------------------------------

/** One line of a part card: "Speed +12%" (good = the player gains). */
export interface StatChange {
  readonly label: string;
  readonly text: string;
  readonly good: boolean;
}

type Pick = (st: CellStats, own: Required<Effects>) => number;
interface StatLine {
  readonly label: (kind: PartKind) => string;
  readonly pick: Pick;
  /** Lower is better (cooldowns). */
  readonly lower?: boolean;
  /** Show as a count ("+1"), not a percentage. */
  readonly count?: boolean;
}

const POWER: Readonly<Record<string, string>> = { dash: 'Dash speed', toxin: 'Cloud size', shock: 'Zap reach' };
const HURT: Readonly<Record<string, string>> = { toxin: 'Poison', shock: 'Zap damage', dash: 'Ram damage' };
const fixed = (label: string) => (): string => label;

/** Cell-wide numbers come from stats(); a button part's power, damage and recharge are its own. */
const STAT_LINES: readonly StatLine[] = [
  { label: fixed('Speed'), pick: (st) => st.topSpeed },
  { label: fixed('Turn'), pick: (st) => st.turnRate },
  { label: fixed('Hearts'), pick: (st) => st.hearts, count: true },
  { label: fixed('Eating'), pick: (st) => st.totals.eat },
  { label: fixed('Bite'), pick: (st) => st.totals.bite },
  { label: fixed('Drain'), pick: (st) => st.totals.drain },
  { label: fixed('Sting'), pick: (st) => st.totals.sting },
  { label: fixed('Armor'), pick: (st) => st.totals.armor },
  { label: fixed('View'), pick: (st) => st.view },
  { label: fixed('Feel range'), pick: (st) => st.totals.sense },
  { label: (k) => POWER[CATALOGUE[k].button ?? ''] ?? 'Power', pick: (_, own) => own.power },
  { label: (k) => HURT[CATALOGUE[k].button ?? ''] ?? 'Damage', pick: (_, own) => own.hurt },
  { label: fixed('Recharge time'), pick: (_, own) => own.cooldown, lower: true },
];

const EFFECT_KEYS: readonly (keyof Effects)[] = ['speed', 'turn', 'eat', 'bite', 'drain', 'sting', 'armor', 'view', 'sense', 'power', 'hurt', 'cooldown'];
const ownEffects = (kind: PartKind, tier: Tier): Required<Effects> => {
  const e = CATALOGUE[kind].tiers[tier].effects;
  return Object.fromEntries(EFFECT_KEYS.map((k) => [k, e[k] ?? 0])) as Required<Effects>;
};

const signed = (n: number, unit: string): string => `${n > 0 ? '+' : '−'}${Math.abs(n)}${unit}`;

/**
 * What changes when part `i` goes to `tier`, as card lines ("Speed +12%",
 * "Recharge time −20%"), biggest gains first; unchanged numbers are left out.
 */
export function gradeChanges(s: EditorState, i: number, tier: Tier): StatChange[] {
  const p = s.design.parts[i];
  if (!p || p.tier === tier) return [];
  const before = stats(s.design);
  const after = stats(replaceAt(s.design, i, { ...p, tier }));
  const ownA = ownEffects(p.kind, p.tier);
  const ownB = ownEffects(p.kind, tier);
  const out: (StatChange & { readonly size: number })[] = [];
  for (const line of STAT_LINES) {
    const a = line.pick(before, ownA);
    const b = line.pick(after, ownB);
    if (Math.abs(b - a) < 1e-9) continue;
    const label = line.label(p.kind);
    const good = line.lower ? b < a : b > a;
    if (line.count || a === 0) {
      const n = Math.round((b - a) * 10) / 10;
      if (n) out.push({ label, text: signed(n, ''), good, size: 100 });
      continue;
    }
    const pct = Math.round(((b - a) / Math.abs(a)) * 100);
    if (pct) out.push({ label, text: signed(pct, '%'), good, size: Math.abs(pct) });
  }
  return out.sort((x, y) => Number(y.good) - Number(x.good) || y.size - x.size).map(({ label, text, good }) => ({ label, text, good }));
}

/** Protein still missing to upgrade part `i` (0 when it can be paid, or there is no upgrade). */
export function proteinShort(s: EditorState, i: number): number {
  const to = upgradeTarget(s, i);
  return to ? Math.max(0, upgradeCost(s, i, to) - available(s)) : 0;
}

/** Why part `i` can't be upgraded even with protein enough ("No room: move a neighbour"), or null. */
export function upgradeBlocked(s: EditorState, i: number): string | null {
  const to = upgradeTarget(s, i);
  if (!to) return null;
  const r = upgrade({ ...s, bank: s.bank + Math.max(0, upgradeCost(s, i, to)) }, i);
  return r.ok ? null : r.reason;
}
