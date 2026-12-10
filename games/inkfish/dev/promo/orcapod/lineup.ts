import { aspect, drawOrca, featureAt, FEATURES, type OrcaId } from './art/sprites';
import { big, crown, LEVEL_COLOURS, PAPER, sparkle, you } from './ui';

/**
 * The line-up: all six ranks to scale on one ground line, left to right, a
 * big coloured number above each and the name below, the YOU swimmer at the
 * far left. The sixth, the MATRIARCH, is smaller than the bull: the twist in
 * one picture. Used in the cold open (the sixth a locked "?"), the payoff
 * (the crown lands) and the close; thumbnail A draws the same layout.
 */

export const RANKS: readonly { readonly id: OrcaId; readonly name: string; readonly ft: number }[] = [
  { id: 'newborn', name: 'NEWBORN', ft: 7 },
  { id: 'juvenile', name: 'LEARNER', ft: 12 },
  { id: 'sprouter', name: 'TEEN', ft: 17 },
  { id: 'mother', name: 'MOTHER', ft: 21 },
  { id: 'bull', name: 'BULL', ft: 24 },
  { id: 'grandma', name: 'MATRIARCH', ft: 21 },
];

export const YOU_FT = 5.75;
const GAP_FT = 1.7;

export interface Slot {
  readonly id: OrcaId;
  readonly x: number;
  readonly y: number;
  readonly len: number;
  /** Top of the painting (fin tip). */
  readonly top: number;
}

export interface Layout {
  readonly ground: number;
  /** Px per foot. */
  readonly k: number;
  readonly youX: number;
  readonly slots: readonly Slot[];
}

/** Lays the six out between x0 and x1 on `ground` (YOU first). */
export function layout(x0: number, x1: number, ground: number, withYou = true): Layout {
  const youW = withYou ? 3 : 0;
  const totalFt = youW + RANKS.reduce((s, r) => s + r.ft, 0) + GAP_FT * (RANKS.length - 1);
  const k = (x1 - x0) / totalFt;
  let x = x0 + youW * k;
  const slots = RANKS.map((r) => {
    const len = r.ft * k;
    const h = len * aspect(r.id);
    const s: Slot = { id: r.id, x: x + len / 2, y: ground - h / 2 - 2, len, top: ground - h };
    x += len + GAP_FT * k;
    return s;
  });
  return { ground, k, youX: x0 + 1.4 * k, slots };
}

export interface LineupLook {
  /** Pop-in 0..1 per slot (numbers and names follow). */
  readonly reveal: readonly number[];
  /** 1 = the sixth is a locked dark silhouette with "?" (fades to the painting as it drops to 0). */
  readonly locked: number;
  /** 0 = no crown, 0..1 = falling onto the matriarch's head, 1 = sitting there. */
  readonly crown: number;
  readonly glint: number;
  readonly youA: number;
  readonly labelsA: number;
  /** Ink for the names (dark on white for the thumbnail). */
  readonly nameInk?: string;
  readonly numberSize?: number;
  readonly nameSize?: number;
}

/** Where the crown sits on the matriarch. */
export function crownSpot(s: Slot, t: number): { readonly x: number; readonly y: number } {
  const head = featureAt(s.id, { x: s.x, y: s.y, len: s.len, t, swim: 0.7, seed: 5 }, FEATURES[s.id].head);
  return { x: head.x - s.len * 0.04, y: head.y + s.len * 0.01 };
}

export function drawLineup(ctx: CanvasRenderingContext2D, t: number, L: Layout, look: LineupLook): void {
  const numberSize = look.numberSize ?? 84;
  const nameSize = look.nameSize ?? 40;
  if (look.youA > 0) you(ctx, L.youX, L.ground, YOU_FT * L.k, t, look.youA, true);
  L.slots.forEach((s, i) => {
    const r = look.reveal[i] ?? 0;
    if (r <= 0) return;
    const scale = Math.min(1.15, r);
    const len = s.len * scale;
    const y = L.ground - (len * aspect(s.id)) / 2 - 2;
    const pose = { x: s.x, y, len, t, swim: 0.7, seed: i * 1.3 };
    const locked = i === 5 ? look.locked : 0;
    if (locked < 1) drawOrca(ctx, s.id, { ...pose, alpha: Math.min(1, r * 2) * (1 - locked) });
    if (locked > 0) drawOrca(ctx, s.id, { ...pose, alpha: Math.min(1, r * 2) * locked, flat: '#0b1a2e' });
    if (locked > 0.3) big(ctx, '?', s.x, s.y, 120, PAPER, Math.min(1, r * 2) * locked);
    const la = Math.min(1, r * 2) * look.labelsA;
    if (la > 0) {
      big(ctx, String(i + 1), s.x, s.top - numberSize * 0.6, numberSize, LEVEL_COLOURS[i]!, la, 0, 400, Math.min(1.2, 0.4 + r));
      const name = i === 5 && locked > 0.5 ? '???' : RANKS[i]!.name;
      // one row under the ground line, each name fitted to its own slot (the newborn's name shrinks, never staggers)
      big(ctx, name, s.x, L.ground + nameSize * 1.1, nameSize, look.nameInk ?? PAPER, la, 0, s.len + GAP_FT * L.k - 10);
    }
  });
  const m = L.slots[5]!;
  if (look.crown > 0 && (look.reveal[5] ?? 0) > 0) {
    const spot = crownSpot(m, t);
    const fall = 1 - look.crown;
    crown(ctx, spot.x, spot.y - fall * 420, m.len * 0.2, Math.min(1, look.crown * 3), -0.18 + fall * 0.6, look.glint);
  } else if (look.glint > 0) {
    const spot = crownSpot(m, t);
    sparkle(ctx, spot.x, spot.y - 20, 40 * look.glint, look.glint, '#ffd84a');
  }
}
