import { CATALOGUE, tierSpec, type Button, type Effects } from './catalogue';
import { areaOf, outline, partInstances } from './geometry';
import type { CellDesign, PartKind } from './types';

/** Base numbers of a bare cell (radius 1). Speeds in radii/s, turn in rad/s. */
export const BASE = {
  speed: 1.6,
  turn: 2.2,
  hearts: 3,
  view: 1,
  /** Mass of one part copy (the body's own mass is area / π). */
  partMass: 0.04,
  /** A body at least this heavy gets one extra heart. */
  heartyMass: 1.3,
  /** Long bodies turn slower: turn ÷ (1 + LONG_TURN × (aspect − 1)). */
  longTurn: 0.45,
  /** Upper bound on the extra view from eyespots. */
  maxView: 0.45,
} as const;

export type DietKind = 'plant' | 'meat' | 'both' | 'none';

export interface CellStats {
  readonly topSpeed: number;
  readonly turnRate: number;
  readonly hearts: number;
  readonly mass: number;
  /** View multiplier (1 = base camera). */
  readonly view: number;
  /** Active-part buttons in key order (1–3). */
  readonly buttons: readonly Button[];
  readonly diet: DietKind;
  /** Summed effects of every part copy (raw, before body modifiers). */
  readonly totals: Required<Effects>;
  /** DNA price of the whole design. */
  readonly cost: number;
  /** Copies per kind. */
  readonly counts: Readonly<Partial<Record<PartKind, number>>>;
}

const ZERO: Required<Effects> = {
  speed: 0, turn: 0, eat: 0, bite: 0, drain: 0, sting: 0, armor: 0, view: 0, sense: 0, power: 0, hurt: 0, cooldown: 0,
};

const add = (a: Required<Effects>, b: Effects): Required<Effects> => {
  const keys = Object.keys(a) as (keyof Effects)[];
  return Object.fromEntries(keys.map((k) => [k, a[k] + (b[k] ?? 0)])) as Required<Effects>;
};

const BUTTON_ORDER: readonly Button[] = ['dash', 'toxin', 'shock'];

function dietOf(diets: ReadonlySet<string>): DietKind {
  const plant = diets.has('plant') || diets.has('both');
  const meat = diets.has('meat') || diets.has('both');
  if (plant && meat) return 'both';
  if (plant) return 'plant';
  return meat ? 'meat' : 'none';
}

/** Derived numbers of a design: what the sim plays and the editor shows. */
export function stats(design: CellDesign): CellStats {
  const parts = partInstances(design);
  const totals = parts.reduce((acc, p) => add(acc, tierSpec(p.kind, p.tier).effects), ZERO);
  const counts = parts.reduce<Partial<Record<PartKind, number>>>((acc, p) => ({ ...acc, [p.kind]: (acc[p.kind] ?? 0) + 1 }), {});
  const mass = areaOf(outline(design)) / Math.PI + parts.length * BASE.partMass;
  const buttons = BUTTON_ORDER.filter((b) => parts.some((p) => CATALOGUE[p.kind].button === b));
  const diets = new Set(parts.map((p) => CATALOGUE[p.kind].diet).filter((d): d is NonNullable<typeof d> => !!d));
  const cost = design.parts.reduce((sum, p) => sum + tierSpec(p.kind, p.tier).cost * (p.mirror ? 2 : 1), 0);
  return {
    topSpeed: (BASE.speed + totals.speed) / Math.sqrt(mass),
    turnRate: (BASE.turn + totals.turn) / (1 + BASE.longTurn * (design.body.aspect - 1)),
    hearts: BASE.hearts + (mass >= BASE.heartyMass ? 1 : 0),
    mass,
    view: BASE.view + Math.min(BASE.maxView, totals.view),
    buttons,
    diet: dietOf(diets),
    totals,
    cost,
    counts,
  };
}
