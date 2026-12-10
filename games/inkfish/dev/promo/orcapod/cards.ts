import { T } from './timeline';
import { big, BOY, ease, GIRL, GREEN, ink, LEVEL_COLOURS, paper, stamp, stampWidth, type Verdict, YELLOW } from './ui';

/**
 * The rank cards (script.md, one per level): a paper card sliding in from
 * the right with the level's number and name in its colour, then one row per
 * number (US first, metric in brackets) with its stamp thumping on in turn,
 * then the UNLOCKED / NEW DUTY lines. Rows with `at` appear on their word;
 * "NO SOURCE" is said plainly, never a made-up figure.
 */

type Kind = 'plain' | 'unlock' | 'duty' | 'note' | 'ghost' | 'girl' | 'boy' | 'locked';

export interface Row {
  readonly text: string;
  readonly v?: Verdict;
  readonly kind?: Kind;
  /** When the row appears (defaults to with the card). */
  readonly at?: number;
  /** A replacement text from a later moment (the locked line unlocking). */
  readonly then?: { readonly at: number; readonly text: string };
}

export interface RankCard {
  readonly level: number;
  readonly name: string;
  readonly path?: 'BOY PATH' | 'GIRL PATH';
  readonly rows: readonly Row[];
}

export const CARDS: readonly RankCard[] = [
  {
    level: 1, name: 'NEWBORN', rows: [
      { text: 'AGE: 0' },
      { text: 'LENGTH: ~6.5–8 FT (2–2.4 M) = 1.1–1.4 YOU', v: 'REPORTED' },
      { text: 'WEIGHT: ~265–400 LB (120–181 KG)', v: 'REPORTED' },
      { text: '(sources disagree on both)', kind: 'note' },
      { text: 'PREGNANCY: ~17 MONTHS (15–18), CAPTIVE', v: 'MEASURED' },
      { text: "UNLOCKED: MOM'S MILK (1 YEAR+)", kind: 'unlock', at: T.milk },
      { text: 'NEW DUTY: BREATHE', kind: 'duty', at: T.breathe },
    ],
  },
  {
    level: 2, name: 'LEARNER', rows: [
      { text: 'AGE: ~2–12 (OUR RANGE)' },
      { text: 'LENGTH: NO SOURCE' },
      { text: 'WEIGHT: NO SOURCE' },
      { text: "UNLOCKED: YOUR FAMILY'S DIALECT", kind: 'unlock', at: T.dialect },
      { text: 'UNLOCKED: SHARED SALMON', kind: 'unlock', at: T.dialect + 0.8 },
    ],
  },
  {
    level: 3, name: 'TEEN', rows: [
      { text: 'BOY: GROWTH SPURT AT ~13 (9–18)', v: 'MEASURED', kind: 'boy' },
      { text: 'BOY: FIN GROWS FOR ~5.5 YEARS (3–7)', v: 'MEASURED', kind: 'boy', at: T.keeps6 },
      { text: 'LENGTH: NO SOURCE' },
      { text: 'UNLOCKED: GROWTH SPURT', kind: 'unlock', at: T.grow6 },
      { text: 'NICKNAME: "SPROUTER" · WHALE WATCHERS\' TERM', v: 'UNVERIFIED', kind: 'plain', at: T.sprouter },
      { text: 'GIRL: SKIP TO LEVEL 4 →', kind: 'girl' },
    ],
  },
  {
    level: 4, name: 'MOTHER', path: 'GIRL PATH', rows: [
      { text: 'FIRST CALF: ~14–15 (RANGE 10–21)', v: 'MEASURED' },
      { text: 'LENGTH: ~21 FT (6.4 M) = 3.7 YOU', v: 'REPORTED' },
      { text: 'WEIGHT: NO SOURCE' },
      { text: 'FIN: UP TO ~3 FT (0.9 M), CURVED', v: 'MEASURED' },
      { text: 'NEW DUTY: A CALF ABOUT EVERY 5 YEARS', v: 'MEASURED', kind: 'duty', at: T.every5 },
      { text: 'NEW DUTY: SHARE YOUR SALMON', kind: 'duty', at: T.every5 + 0.8 },
    ],
  },
  {
    level: 5, name: 'BULL', path: 'BOY PATH', rows: [
      { text: 'FULLY GROWN: ~18.5', v: 'MEASURED' },
      { text: 'LENGTH: ~24 FT (7.3 M) = 4.2 YOU', v: 'REPORTED' },
      { text: 'WEIGHT: NO SOURCE' },
      { text: 'ALL ORCAS, RECORD: 32 FT (9.8 M) · 11 TONS', kind: 'ghost' },
      { text: 'FIN: ~5 FT (1.5 M), TALL AND STRAIGHT', v: 'MEASURED' },
      { text: 'UNLOCKED: THE TALLEST FIN', kind: 'unlock' },
      { text: 'NEW DUTY: STAY WITH MOM. FOREVER.', kind: 'duty', at: T.grown10 + 2.2 },
    ],
  },
  {
    level: 6, name: 'MATRIARCH', path: 'GIRL PATH', rows: [
      { text: 'CALVES STOP: ~50% BY 38 · NONE AFTER 46', v: 'MEASURED' },
      { text: 'LENGTH: ~21 FT (6.4 M) = 3.7 YOU', v: 'REPORTED' },
      { text: 'WEIGHT: NO SOURCE' },
      { text: 'FIN: UP TO ~3 FT (0.9 M), NICKED AND SCARRED', v: 'MEASURED' },
      { text: 'LIFESPAN: UP TO 90+ (NOAA)', v: 'REPORTED' },
      { text: 'UNLOCKED: NO MORE CALVES', kind: 'unlock', at: T.stop13 },
      { text: 'UNLOCKED: ???', kind: 'locked', then: { at: T.lead, text: 'UNLOCKED: THE LEAD' } },
    ],
  },
];

export const CARD_X = 1170;
export const CARD_Y = 112;
export const CARD_W = 720;
const ROW_H = 54;

/** The card's height for a level. */
export const cardHeight = (c: RankCard): number => 110 + c.rows.length * ROW_H + 10;

const KIND_FILL: Partial<Record<Kind, string>> = { unlock: '#1f8a3e', duty: '#b0551a', boy: '#1d5fc4', girl: '#c96a0c', ghost: '#7d7d7d', note: '#6a5a48', locked: '#555' };

/**
 * One rank card: `a` slides it (from the right), `from` is when it arrived
 * (stamps thump in turn after it), `x`/`y`/`w` place it.
 */
export function drawRankCard(ctx: CanvasRenderingContext2D, c: RankCard, a: number, t: number, from: number, x = CARD_X, y = CARD_Y, w = CARD_W): void {
  if (a <= 0) return;
  const slide = (1 - ease(a)) * (1920 - x + 40);
  const left = x + slide;
  const h = cardHeight(c);
  paper(ctx, left, y, w, h, Math.min(1, a * 1.5));
  const colour = LEVEL_COLOURS[c.level - 1]!;
  ctx.save();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(left + 18, y + 18, 92, 76, 14);
  ctx.fill();
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
  big(ctx, String(c.level), left + 64, y + 56, 64, '#ffffff', 1);
  big(ctx, `LEVEL ${c.level} · ${c.name}`, left + 130 + (w - 160) / 2, y + 44, 46, colour, 1, 0, w - 170);
  if (c.path) ink(ctx, c.path, left + 130 + (w - 160) / 2, y + 86, 28, 1, w - 170, 700, false, { fill: c.path === 'BOY PATH' ? BOY : GIRL, halo: '#fdf6e3' });
  const stampX = left + w - 26 - stampWidth('UNVERIFIED', 22) / 2;
  c.rows.forEach((r, k) => {
    const at = r.at ?? from + 0.3 + k * 0.12;
    const ra = ease((t - at) / 0.3);
    if (ra <= 0) return;
    const ry = y + 128 + k * ROW_H;
    const text = r.then && t >= r.then.at ? r.then.text : r.text;
    const kind: Kind = r.then && t >= r.then.at ? 'unlock' : (r.kind ?? 'plain');
    const maxW = r.v ? w - 70 - stampWidth(r.v, 22) - 20 : w - 60;
    const wob = kind === 'locked' ? 3 * Math.sin(t * 30) * win01(t, T.unlock13, T.unlock13 + 1.6) : 0;
    if (kind !== 'plain' && kind !== 'note' && kind !== 'ghost') {
      ctx.save();
      ctx.globalAlpha = ra * 0.16;
      ctx.fillStyle = KIND_FILL[kind]!;
      ctx.fillRect(left + 22, ry - 24, w - 44, 48);
      ctx.restore();
    }
    if (kind === 'ghost') {
      ctx.save();
      ctx.globalAlpha = ra;
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = '#8a8a8a';
      ctx.lineWidth = 3;
      ctx.strokeRect(left + 22, ry - 24, w - 44, 48);
      ctx.restore();
    }
    const fill = KIND_FILL[kind] ?? '#1a1410';
    ink(ctx, text, left + 34 + wob, ry, kind === 'note' ? 28 : 34, ra, maxW, kind === 'note' ? 500 : 700, true, { fill, halo: '#fdf6e3' });
    if (r.v) stamp(ctx, r.v, stampX, ry, t, at + 0.25, ra, 22, -0.05);
    if (kind === 'unlock' && t - at < 0.8) {
      ctx.save();
      ctx.globalAlpha = (1 - (t - at) / 0.8) * 0.5;
      ctx.fillStyle = r.then ? YELLOW : GREEN;
      ctx.fillRect(left + 22, ry - 24, w - 44, 48);
      ctx.restore();
    }
  });
}

const win01 = (t: number, a: number, b: number): number => (t < a || t > b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));
