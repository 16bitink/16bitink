import { partSpan, sizeOf } from './bodySize';
import { BACK_ARC, CATALOGUE, FRONT_ARC, MAX_PARTS, MIRROR_MIN_GAP, type Slot } from './catalogue';
import { partInstances, wrapAngle } from './geometry';
import {
  BODY_LIMITS, BODY_SIZES, EYE_LOOKS, FREE_EYE_LOOKS, INKS, PART_KINDS, PATTERNS, TIERS, TRIMS,
  type BodySize, type CellDesign, type EyeLook, type InkName, type PartInstance, type Pattern, type PlacedPart, type Trim, type Unlocked,
} from './types';

export type ValidationResult =
  | { readonly ok: true; readonly design: CellDesign }
  | { readonly ok: false; readonly errors: readonly string[] };

/** The inks and patterns a player has earned; a missing list means no limit (NPC species, tests). */
export interface Cosmetics {
  readonly inks?: readonly InkName[];
  readonly patterns?: readonly Pattern[];
  /** Earned eye looks beyond FREE_EYE_LOOKS (missing = no limit). */
  readonly eyes?: readonly EyeLook[];
  /** Earned membrane trims beyond 'none' (missing = no limit). */
  readonly trims?: readonly Trim[];
  /** Largest body size unlocked (missing = no limit). */
  readonly bodySize?: BodySize;
}

/** Every kind at tier 3: for NPC species and tests. */
export const ALL_UNLOCKED: Unlocked = Object.fromEntries(PART_KINDS.map((k) => [k, 3]));

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === 'string' && (list as readonly string[]).includes(v);
const inRange = (v: unknown, lim: { readonly min: number; readonly max: number }): v is number => isNum(v) && v >= lim.min && v <= lim.max;

/** True when membrane angle `a` is allowed for a part with this slot. */
export function slotAllows(slot: Slot, a: number): boolean {
  const w = Math.abs(wrapAngle(a));
  if (slot === 'front') return w <= FRONT_ARC;
  if (slot === 'back') return w >= Math.PI - BACK_ARC;
  return true;
}

function parsePart(raw: unknown, i: number, unlocked: Unlocked, errors: string[]): PlacedPart | null {
  if (!isObj(raw)) return (errors.push(`part ${i}: not an object`), null);
  const { kind, tier, angle, mirror } = raw;
  if (!oneOf(PART_KINDS, kind)) return (errors.push(`part ${i}: unknown kind`), null);
  if (!TIERS.includes(tier as never)) return (errors.push(`part ${i}: bad tier`), null);
  if (!isNum(angle) || Math.abs(angle) > Math.PI * 2) return (errors.push(`part ${i}: bad angle`), null);
  if (mirror !== undefined && typeof mirror !== 'boolean') return (errors.push(`part ${i}: bad mirror`), null);
  const t = tier as PlacedPart['tier'];
  const top = unlocked[kind] ?? 0;
  if (t > top) errors.push(`part ${i}: ${kind} tier ${t} is locked`);
  if (!slotAllows(CATALOGUE[kind].slot, angle)) errors.push(`part ${i}: ${kind} must sit at the ${CATALOGUE[kind].slot}`);
  if (mirror && Math.abs(Math.sin(angle)) * 2 < MIRROR_MIN_GAP) errors.push(`part ${i}: mirrored copy lands on itself`);
  return mirror ? { kind, tier: t, angle, mirror } : { kind, tier: t, angle };
}

/** True when two copies on a body of this size share membrane (same layer, footprints touching). */
export function overlaps(a: PartInstance, b: PartInstance, size: BodySize = 1): boolean {
  if (CATALOGUE[a.kind].layer !== CATALOGUE[b.kind].layer) return false;
  const gap = Math.abs(wrapAngle(a.angle - b.angle));
  return gap < partSpan(a.kind, a.tier, size) + partSpan(b.kind, b.tier, size);
}

/** Pairs of design.parts indices whose copies overlap at body size `size` (what a smaller body would not fit). */
export function overlapsAt(design: CellDesign, size: BodySize): [number, number][] {
  const copies = partInstances(design);
  const out: [number, number][] = [];
  copies.forEach((a, i) =>
    copies.slice(i + 1).forEach((b) => {
      if (overlaps(a, b, size) && !out.some(([x, y]) => x === a.source && y === b.source)) out.push([a.source, b.source]);
    }),
  );
  return out;
}

function checkLayout(design: CellDesign, errors: string[]): void {
  const copies = partInstances(design);
  const size = sizeOf(design);
  if (copies.length > MAX_PARTS) errors.push(`too many parts (${copies.length} > ${MAX_PARTS})`);
  for (const kind of PART_KINDS) {
    const n = copies.filter((p) => p.kind === kind).length;
    if (n > CATALOGUE[kind].max) errors.push(`too many ${kind} (${n} > ${CATALOGUE[kind].max})`);
  }
  copies.forEach((a, i) =>
    copies.slice(i + 1).forEach((b) => {
      if (overlaps(a, b, size)) errors.push(`parts ${a.source} and ${b.source} overlap`);
    }),
  );
}

/**
 * Checks an untrusted design (a save, a level file, the editor's output)
 * against the rules and the player's unlocked parts. Returns a clean copy
 * with only known fields, or every problem found.
 */
export function validate(raw: unknown, unlocked: Unlocked, cosmetics: Cosmetics = {}): ValidationResult {
  const errors: string[] = [];
  if (!isObj(raw)) return { ok: false, errors: ['design is not an object'] };
  const { body, ink, pattern, parts, eyes, trim, size } = raw;
  if (!isObj(body) || !inRange(body.aspect, BODY_LIMITS.aspect) || !inRange(body.bulge, BODY_LIMITS.bulge)) errors.push('bad body');
  if (!oneOf(INKS, ink)) errors.push('unknown ink');
  else if (cosmetics.inks && !cosmetics.inks.includes(ink)) errors.push(`ink ${ink} is locked`);
  if (!oneOf(PATTERNS, pattern)) errors.push('unknown pattern');
  else if (cosmetics.patterns && !cosmetics.patterns.includes(pattern)) errors.push(`pattern ${pattern} is locked`);
  if (eyes !== undefined && !oneOf(EYE_LOOKS, eyes)) errors.push('unknown eye look');
  else if (eyes !== undefined && cosmetics.eyes && !FREE_EYE_LOOKS.includes(eyes) && !cosmetics.eyes.includes(eyes)) errors.push(`eye look ${eyes} is locked`);
  if (trim !== undefined && !oneOf(TRIMS, trim)) errors.push('unknown trim');
  else if (trim !== undefined && trim !== 'none' && cosmetics.trims && !cosmetics.trims.includes(trim)) errors.push(`trim ${trim} is locked`);
  if (size !== undefined && !BODY_SIZES.includes(size as never)) errors.push('bad body size');
  else if (size !== undefined && cosmetics.bodySize !== undefined && (size as number) > cosmetics.bodySize) errors.push(`body size ${size} is locked`);
  if (!Array.isArray(parts) || parts.length > MAX_PARTS) return { ok: false, errors: [...errors, 'bad parts list'] };
  const placed = parts.map((p, i) => parsePart(p, i, unlocked, errors));
  if (errors.length > 0) return { ok: false, errors };
  const b = body as { aspect: number; bulge: number };
  const design: CellDesign = {
    body: { aspect: b.aspect, bulge: b.bulge },
    ink: ink as CellDesign['ink'],
    pattern: pattern as CellDesign['pattern'],
    parts: placed.filter((p): p is PlacedPart => p !== null),
    ...(eyes !== undefined ? { eyes: eyes as CellDesign['eyes'] } : {}),
    ...(trim !== undefined && trim !== 'none' ? { trim: trim as Trim } : {}),
    ...(size !== undefined && size !== 1 ? { size: size as BodySize } : {}),
  };
  checkLayout(design, errors);
  return errors.length > 0 ? { ok: false, errors } : { ok: true, design };
}
