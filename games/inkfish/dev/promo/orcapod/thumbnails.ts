import { arrow, caption, divider, FULL, water } from '../thumbnailKit';
import { aspect, drawOrca, featureAt, FEATURES, type OrcaId, prepareOrcas } from './art/sprites';
import { type Layout, RANKS, type Slot } from './lineup';
import { big, crown, GIRL, LEVEL_COLOURS } from './ui';

/**
 * The thumbnails for the thirteenth long-form video, "Your Life as Every Rank
 * in an Orca Pod" (script.md's Packaging: Test & Compare takes all three).
 * Captions in Luckiest Guy with a fat black outline, X not ×. Only the painted
 * PNGs are orcas; the crown, arrow and divider are the house UI.
 * - lineup: white page, one ground line, the six ranks growing left to right,
 *           the matriarch last, smaller than the bull, crowned; big coloured
 *           numbers 1–6 above, names below; "EVERY RANK" (black) "ORCA POD" (orange);
 * - boss:   bright blue water, the huge bull filling the left two-thirds, nose
 *           down toward the smaller crowned old female leading in front; "THE BOSS?";
 * - lvl:    a hard red divider; a tiny peach-orange newborn "LVL 1" on the left,
 *           the crowned, notch-finned matriarch at the head of a line of her
 *           family on the right "LVL 6"; the fat yellow arrow between.
 */
export const ORCAPOD_THUMBNAILS = ['lineup', 'boss', 'lvl'] as const;
export type OrcapodThumbnail = (typeof ORCAPOD_THUMBNAILS)[number];

const W = 1280;
const H = 720;
/** A still pose: no swim bob, the tail at rest. */
const T0 = 0;
const ORANGE = GIRL;
const GROUND = 530;
const NAMES = ['NEWBORN', 'LEARNER', 'TEEN', 'MOTHER', 'BULL', 'MATRIARCH'] as const;

interface Place {
  readonly id: OrcaId;
  readonly x: number;
  readonly y: number;
  readonly len: number;
  readonly face?: 1 | -1;
  readonly tilt?: number;
  readonly alpha?: number;
}

function orca(ctx: CanvasRenderingContext2D, p: Place): void {
  drawOrca(ctx, p.id, { x: p.x, y: p.y, len: p.len, t: T0, face: p.face, tilt: p.tilt, alpha: p.alpha, swim: 0, seed: 0 });
}

/** The gold crown on a placed orca's head (featureAt gives the painted head). */
function crownOn(ctx: CanvasRenderingContext2D, p: Place, size: number): void {
  const head = featureAt(p.id, { x: p.x, y: p.y, len: p.len, t: T0, face: p.face, swim: 0, seed: 0 }, FEATURES[p.id].head);
  crown(ctx, head.x - (p.face ?? 1) * p.len * 0.04, head.y + p.len * 0.01, size, 1, -0.18 * (p.face ?? 1), 0.6);
}

// ---------------------------------------------------------------- A · the line-up
/** The six on one ground line: an escalating ladder (not true scale) so even the newborn reads. */
const LADDER: readonly number[] = [150, 175, 200, 210, 260, 205];

function thumbLayout(x0: number, x1: number, ground: number): Layout {
  const total = LADDER.reduce((s, w) => s + w, 0);
  const gap = (x1 - x0 - total) / (LADDER.length - 1);
  let x = x0;
  const slots: Slot[] = RANKS.map((r, i) => {
    const len = LADDER[i]!;
    const h = len * aspect(r.id);
    const s: Slot = { id: r.id, x: x + len / 2, y: ground - h / 2 - 2, len, top: ground - h };
    x += len + gap;
    return s;
  });
  return { ground, k: 1, youX: x0, slots };
}

/** Plain solid Luckiest Guy (no outline): black reads cleanly on the white page. */
function solid(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string, maxWidth: number): number {
  ctx.save();
  ctx.font = `400 ${size}px "Luckiest Guy"`;
  const fitted = Math.floor(size * Math.min(1, maxWidth / ctx.measureText(text).width));
  ctx.font = `400 ${fitted}px "Luckiest Guy"`;
  const half = ctx.measureText(text).width / 2;
  const cx = Math.min(W - 12 - half, Math.max(12 + half, x));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(text, cx, y);
  ctx.restore();
  return fitted;
}

/** One line, two colours, as wide as fits the page. */
function captionLine(ctx: CanvasRenderingContext2D, y: number): void {
  const left = 'EVERY RANK';
  const right = 'ORCA POD';
  const size = 200;
  ctx.save();
  ctx.font = `400 ${size}px "Luckiest Guy"`;
  const space = ctx.measureText(' ').width;
  const wl = ctx.measureText(left).width;
  const wr = ctx.measureText(right).width;
  const k = Math.min(1, 1236 / (wl + space + wr));
  ctx.font = `400 ${Math.floor(size * k)}px "Luckiest Guy"`;
  const sp = ctx.measureText(' ').width;
  const l = ctx.measureText(left).width;
  const r = ctx.measureText(right).width;
  let x = (W - (l + sp + r)) / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#111111';
  ctx.fillText(left, x, y);
  x += l + sp;
  ctx.fillStyle = ORANGE;
  ctx.fillText(right, x, y);
  ctx.restore();
}

function drawLineupThumb(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  captionLine(ctx, 90);
  const L = thumbLayout(22, 1258, GROUND);
  ctx.save();
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(14, L.ground + 4);
  ctx.lineTo(W - 14, L.ground + 4);
  ctx.stroke();
  ctx.restore();
  L.slots.forEach((slot, i) => {
    const p: Place = { id: slot.id, x: slot.x, y: slot.y, len: slot.len };
    orca(ctx, p);
    big(ctx, String(i + 1), slot.x, slot.top - 52, 108, LEVEL_COLOURS[i]!);
    solid(ctx, NAMES[i]!, slot.x, L.ground + 36, 36, '#111111', 140);
    if (i === 5) crownOn(ctx, p, 64);
  });
}

// ---------------------------------------------------------------- B · the boss
function drawBossThumb(ctx: CanvasRenderingContext2D): void {
  water(ctx, FULL, { x: 980, y: 40 });
  const bull: Place = { id: 'bull', x: 430, y: 380, len: 880, tilt: 0.16 };
  const granny: Place = { id: 'grandma', x: 1000, y: 520, len: 390, tilt: 0.04 };
  orca(ctx, bull);
  orca(ctx, granny);
  crownOn(ctx, granny, 104);
  caption(ctx, 'THE BOSS?', 1000, 120, 150, 520, '#ffffff', 'cartoon');
}

// ---------------------------------------------------------------- C · LVL 1 → LVL 6
const SPLIT = 470;

function drawLvlThumb(ctx: CanvasRenderingContext2D): void {
  water(ctx, { x: 0, y: 0, width: SPLIT, height: H }, { x: 240, y: 60 });
  water(ctx, { x: SPLIT, y: 0, width: W - SPLIT, height: H }, { x: 1080, y: 60 });
  // Left: the newborn, small, right in the middle of its panel.
  orca(ctx, { id: 'newborn', x: 238, y: 440, len: 330, tilt: -0.05 });
  // Right: the family in a line behind the matriarch, farther = smaller and bluer.
  ctx.save();
  ctx.beginPath();
  ctx.rect(SPLIT, 0, W - SPLIT, H);
  ctx.clip();
  const behind: readonly Place[] = [
    { id: 'juvenile', x: 640, y: 300, len: 170 },
    { id: 'sprouter', x: 720, y: 330, len: 230 },
    { id: 'bull', x: 760, y: 370, len: 300 },
    { id: 'mother', x: 820, y: 420, len: 300 },
  ];
  behind.forEach((p) => orca(ctx, p));
  ctx.fillStyle = 'rgba(20,110,200,0.42)';
  ctx.fillRect(SPLIT, 0, W - SPLIT, H);
  const granny: Place = { id: 'grandma', x: 960, y: 490, len: 520 };
  orca(ctx, granny);
  crownOn(ctx, granny, 116);
  ctx.restore();
  divider(ctx, SPLIT);
  caption(ctx, 'LVL 1', SPLIT / 2, 112, 140, SPLIT - 50, '#ffffff', 'cartoon');
  caption(ctx, 'LVL 6', 900, 112, 150, 600, '#ffd21f', 'cartoon');
  arrow(ctx, SPLIT, 300, 150);
}

const DRAW: Readonly<Record<OrcapodThumbnail, (ctx: CanvasRenderingContext2D) => void>> = {
  lineup: drawLineupThumb,
  boss: drawBossThumb,
  lvl: drawLvlThumb,
};

export async function drawOrcapodThumbnail(ctx: CanvasRenderingContext2D, id: OrcapodThumbnail): Promise<void> {
  await prepareOrcas();
  ctx.clearRect(0, 0, W, H);
  DRAW[id](ctx);
}
