import { type Pt } from '../../../../src/art/pen';
import { smoothLoop } from '../../seal/art/paint';
import { VIDEO } from '../../short';
import { hair, hatch, INK, inkFor, type Ink, line, outline, PAPER_FILL, quad, shadeIn, stream, wash } from './ink';

/**
 * The world round the birds and Ben Franklin, all in the game's pen and wash (ink.ts), like the InkFish
 * promos: a paper sky under a flat blue wash with pen-outlined clouds, a lake (a flat wash, ripple strokes,
 * a far shore of hatched pines), a splash of ink-edged jets, speed lines for the chase, Franklin's panelled
 * study and its window, the letter, the gold rosette, the sunburst and the banner for the 2024 beat.
 * Everything here is in screen px.
 */

const W = VIDEO.width;
const H = VIDEO.height;
export const PAGE = '#f4eddc';
const SKY = '#94c2e6';
const rect = (x: number, y: number, w: number, h: number): Pt[] => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];

// ---------------------------------------------------------------- sky

interface Cloud {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly seed: number;
}

const CLOUDS: readonly Cloud[] = [
  { x: 120, y: 360, w: 420, seed: 1 }, { x: 760, y: 260, w: 340, seed: 2 }, { x: 520, y: 760, w: 300, seed: 3 },
  { x: 40, y: 1080, w: 380, seed: 4 }, { x: 820, y: 1000, w: 460, seed: 5 }, { x: 420, y: 1560, w: 420, seed: 6 }, { x: 980, y: 1760, w: 360, seed: 7 },
];

/** A loose pen cloud (after the game's ../../../../src/art/skyArt.ts): round puffs on a flat base, shaded under. */
function cloud(k: Ink, c: Cloud): void {
  const rng = stream(c.seed * 97);
  const count = 4 + Math.floor(rng() * 3);
  const puffs = [...Array(count).keys()].map((i) => {
    const mid = Math.sin(((i + 0.5) / count) * Math.PI);
    return { cx: c.x + (c.w * (i + 0.5)) / count, r: (c.w / count) * (0.62 + 0.6 * mid) * (0.85 + rng() * 0.3) };
  });
  const height = (x: number): number => Math.max(0, ...puffs.map((p) => (Math.abs(x - p.cx) < p.r ? Math.sqrt(p.r * p.r - (x - p.cx) ** 2) : 0)));
  const left = Math.min(...puffs.map((p) => p.cx - p.r));
  const right = Math.max(...puffs.map((p) => p.cx + p.r));
  const edge: Pt[] = [];
  for (let x = left; x <= right + 0.001; x += 6) edge.push({ x, y: c.y - height(x) * 0.95 });
  const shape = [...edge, { x: right, y: c.y }, { x: left, y: c.y }];
  k.pen.fill(shape, PAPER_FILL, 0.92);
  shadeIn(k, shape, rect(left - 10, c.y - 26, right - left + 20, 40), 6, -0.25, 1, 0.3, '#3a5878');
  line(k, edge, 2.2, INK, 0.75);
  hair(k, [{ x: left + 16, y: c.y }, { x: right - 16, y: c.y }], 1.1, INK, 0.35);
}

/** The paper sky: a flat blue wash, a band of hatching at the top, drifting pen clouds. */
export function drawSky(ctx: CanvasRenderingContext2D, drift: number, boil: number): void {
  ctx.save();
  ctx.fillStyle = PAGE;
  ctx.fillRect(-80, -80, W + 160, H + 160);
  const k = inkFor(ctx, 11 + boil * 7);
  wash(k, rect(-80, -80, W + 160, H + 160), SKY, 0.5, false);
  hatch(k, rect(-20, -20, W + 40, 260), 9, -0.12, 1, 0.16, '#2c4f86');
  for (const c of CLOUDS) {
    const span = W + 700;
    const x = ((((c.x - drift * (0.6 + c.seed * 0.08)) % span) + span) % span) - 450;
    cloud(k, { ...c, x });
  }
  ctx.restore();
}

// ---------------------------------------------------------------- lake

/** The lake from `horizon` down: a far shore of hatched pines, a flat wash, ripple strokes sliding with `drift`. */
export function drawLake(ctx: CanvasRenderingContext2D, horizon: number, drift: number, boil: number): void {
  const k = inkFor(ctx, 23 + boil * 7);
  const water = rect(-20, horizon, W + 40, H - horizon + 20);
  wash(k, water, '#6f9cc0', 0.55);
  // The far shore: a row of pen pines.
  const rng = stream(41);
  const ridge: Pt[] = [{ x: -20, y: horizon + 2 }];
  for (let x = -20; x <= W + 20; x += 26) {
    const tall = 26 + rng() * 40 + 10 * Math.sin(x * 0.01);
    ridge.push({ x: x + 6, y: horizon - tall * 0.3 }, { x: x + 13, y: horizon - tall }, { x: x + 20, y: horizon - tall * 0.3 });
  }
  ridge.push({ x: W + 20, y: horizon + 2 });
  wash(k, ridge, '#56704e', 0.6);
  hatch(k, ridge, 4, -1.5, 1, 0.45);
  outline(k, ridge, 1.8, INK, 0.85);
  // Ripples: short strokes, denser and shorter toward the far shore.
  const r2 = stream(77);
  for (let i = 0; i < 90; i++) {
    const depth = r2() ** 1.6;
    const y = horizon + 14 + depth * (H - horizon);
    const span = W + 240;
    const x = ((((r2() * span + drift * (0.4 + depth)) % span) + span) % span) - 120;
    const len = 18 + depth * 90;
    hair(k, quad({ x, y }, { x: x + len / 2, y: y - 2 - depth * 4 }, { x: x + len, y }, 4), 1 + depth, INK, 0.35 + 0.25 * depth);
  }
  shadeIn(k, water, rect(-20, horizon + (H - horizon) * 0.55, W + 40, H), 7, 0.08, 1, 0.22, '#1f3b5c');
  line(k, [{ x: -20, y: horizon + 1 }, { x: W + 20, y: horizon + 1 }], 2.2, INK, 0.9);
}

/** A splash at `at` (the water line), 0 .. 1 through its life: ink-edged jets thrown up and falling, rings. */
export function drawSplash(ctx: CanvasRenderingContext2D, at: Pt, size: number, u: number, boil: number): void {
  if (u <= 0 || u >= 1) return;
  const k = inkFor(ctx, 31 + boil * 7);
  const fade = 1 - u;
  const rise = Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5);
  ctx.save();
  ctx.globalAlpha = fade;
  for (const r of [0.6, 1]) {
    const rx = size * (0.5 + u) * r;
    const ring = [...Array(28).keys()].map((i) => ({ x: at.x + Math.cos((i / 28) * Math.PI * 2) * rx, y: at.y + Math.sin((i / 28) * Math.PI * 2) * rx * 0.16 }));
    outline(k, ring, 1.6, INK, 0.6);
  }
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (0.18 + 0.64 * (i / 8));
    const len = size * (0.45 + 0.45 * Math.sin(i * 2.3) ** 2) * rise;
    const tip = { x: at.x + Math.cos(a) * len * 0.9, y: at.y + Math.sin(a) * len + size * 0.5 * u * u };
    const base = { x: at.x + Math.cos(a) * size * 0.12, y: at.y };
    const n = { x: -Math.sin(a), y: Math.cos(a) };
    const wb = size * 0.05;
    const jet = smoothLoop([{ x: base.x + n.x * wb, y: base.y }, { x: (base.x + tip.x) / 2 + n.x * wb * 0.7, y: (base.y + tip.y) / 2 }, tip, { x: (base.x + tip.x) / 2 - n.x * wb * 0.7, y: (base.y + tip.y) / 2 }, { x: base.x - n.x * wb, y: base.y }], 4);
    wash(k, jet, '#9cc3e0', 0.25);
    outline(k, jet, 1.8);
    const drop = { x: tip.x + Math.cos(a) * size * 0.08, y: tip.y + Math.sin(a) * size * 0.06 };
    k.pen.dot(drop.x, drop.y, size * 0.022 + 2, INK, 0.9);
    k.pen.dot(drop.x, drop.y, size * 0.022, PAPER_FILL, 1);
  }
  ctx.restore();
}

/** Ink speed lines across the frame (the chase), sliding left. */
export function drawStreaks(ctx: CanvasRenderingContext2D, t: number, alpha: number, boil: number): void {
  if (alpha <= 0.01) return;
  const k = inkFor(ctx, 41 + boil * 7);
  const rng = stream(303);
  for (let i = 0; i < 22; i++) {
    const y = 200 + rng() * (H - 500);
    const len = 140 + rng() * 260;
    const speed = 1400 + rng() * 900;
    const span = W + len + 200;
    const x = W + 100 - ((((t * speed + rng() * span) % span) + span) % span);
    line(k, [{ x, y }, { x: x + len * 0.5, y: y + 1 }, { x: x + len, y }], 1.6 + rng() * 1.6, INK, 0.55 * alpha);
  }
}

// ---------------------------------------------------------------- the study

/** The study's window on the sky (screen px). */
export const WINDOW = { x: 600, y: 300, w: 380, h: 480 } as const;

/** Franklin's study: a panelled wall in a warm brown wash, plank lines, wainscot panels, shade hatched in. */
export function drawStudy(ctx: CanvasRenderingContext2D, boil: number): void {
  ctx.save();
  ctx.fillStyle = PAGE;
  ctx.fillRect(-80, -80, W + 160, H + 160);
  const k = inkFor(ctx, 51 + boil * 7);
  const wall = rect(-80, -80, W + 160, H + 160);
  wash(k, wall, '#a8784c', 0.5, false);
  for (let x = 90; x < W; x += 150) hair(k, [{ x, y: -10 }, { x: x + 2, y: 1210 }], 1.3, INK, 0.35);
  const rng = stream(9);
  for (let i = 0; i < 26; i++) {
    const x = rng() * W;
    const y = rng() * 1150;
    hair(k, quad({ x, y }, { x: x + 4, y: y + 40 }, { x: x - 2, y: y + 90 }, 5), 1, '#5a3a20', 0.4);
  }
  // Shade: the top of the wall and the far side.
  hatch(k, rect(-20, -20, W + 40, 200), 7, 0.75, 1, 0.3);
  hatch(k, rect(W - 220, -20, 260, H + 40), 7, 0.75, 1, 0.25);
  // The dado rail and the wainscot panels.
  const rail = rect(-20, 1205, W + 40, 30);
  wash(k, rail, '#7a5030', 0.7, false);
  outline(k, rail, 2.4);
  wash(k, rect(-20, 1235, W + 40, H), '#7a5030', 0.35, false);
  for (const [x, y, w, h] of [[60, 1280, 440, 560], [580, 1280, 440, 560]] as const) {
    outline(k, rect(x, y, w, h), 2.6);
    outline(k, rect(x + 18, y + 18, w - 36, h - 36), 1.6, INK, 0.8);
    hatch(k, rect(x + 18, y + 18, w - 36, 40), 5, 0.75, 1, 0.4);
  }
  ctx.restore();
}

/** The window's frame, glazing bars and sill over whatever was drawn in it. */
export function drawWindowFrame(ctx: CanvasRenderingContext2D, win: { readonly x: number; readonly y: number; readonly w: number; readonly h: number }, boil: number): void {
  const k = inkFor(ctx, 61 + boil * 7);
  const { x, y, w, h } = win;
  const f = 22;
  const CREAM = '#e9dcc0';
  for (const r of [rect(x - f, y - f, w + 2 * f, f), rect(x - f, y + h, w + 2 * f, f), rect(x - f, y, f, h), rect(x + w, y, f, h)]) {
    wash(k, r, CREAM, 0.6);
  }
  for (const r of [rect(x + w / 2 - 5, y, 10, h), rect(x, y + h / 2 - 5, w, 10)]) {
    wash(k, r, CREAM, 0.6);
    outline(k, r, 1.6);
  }
  outline(k, rect(x - f, y - f, w + 2 * f, h + 2 * f), 2.8);
  outline(k, rect(x, y, w, h), 2);
  hatch(k, rect(x + w, y, f, h + f), 4, 0.75, 1, 0.45);
  const sill = rect(x - 34, y + h + f - 4, w + 68, 28);
  wash(k, sill, '#d8c4a0', 0.8);
  hatch(k, rect(x - 34, y + h + f + 12, w + 68, 12), 4, 0.6, 1, 0.5);
  outline(k, sill, 2.6);
}

// ---------------------------------------------------------------- the letter

/** A sheet of old paper, tilted, centred at `c`: a pale wash, an ink edge, a curled corner hatched. */
export function drawParchment(ctx: CanvasRenderingContext2D, c: Pt, w: number, h: number, tilt: number, boil: number): void {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(tilt);
  const k = inkFor(ctx, 71 + boil * 7);
  const edge = smoothLoop([
    { x: -w / 2, y: -h / 2 }, { x: 0, y: -h / 2 - 6 }, { x: w / 2, y: -h / 2 + 2 }, { x: w / 2 + 4, y: 0 }, { x: w / 2 - 6, y: h / 2 - 30 },
    { x: w / 2 - 34, y: h / 2 }, { x: 0, y: h / 2 + 5 }, { x: -w / 2, y: h / 2 - 2 }, { x: -w / 2 - 4, y: 0 },
  ], 3);
  // A hatched shadow under it, offset.
  const shadow = edge.map((p) => ({ x: p.x + 14, y: p.y + 16 }));
  hatch(k, shadow, 5, 0.8, 1.1, 0.5);
  wash(k, edge, '#e3cf95', 0.55);
  const rng = stream(12);
  k.pen.clipped(edge, () => {
    for (let i = 0; i < 14; i++) {
      const x = (rng() - 0.5) * w;
      const y = (rng() - 0.5) * h;
      hair(k, [{ x, y }, { x: x + 20 + rng() * 30, y: y + 2 }], 1, '#8a6a3a', 0.3);
    }
  });
  const curl = [{ x: w / 2 - 6, y: h / 2 - 30 }, { x: w / 2 - 34, y: h / 2 }, { x: w / 2 - 40, y: h / 2 - 34 }];
  wash(k, curl, '#c9b07a', 0.7);
  hatch(k, curl, 3.5, 0.8, 0.9, 0.5);
  outline(k, curl, 1.8);
  outline(k, edge, 2.6, '#3a2412');
  ctx.restore();
}

/** Handwritten ink on the parchment (the caption font, a brown ink), revealed left to right by `u`. */
export function drawHandwriting(ctx: CanvasRenderingContext2D, font: string, text: string, c: Pt, size: number, tilt: number, u: number): void {
  if (u <= 0) return;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(tilt);
  ctx.font = `700 ${size}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const w = ctx.measureText(text).width;
  ctx.beginPath();
  ctx.rect(-w / 2 - 10, -size * 1.2, (w + 20) * Math.min(1, u), size * 1.8);
  ctx.clip();
  ctx.fillStyle = '#2e1c0e';
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

// ---------------------------------------------------------------- 2024

/** The gold rosette with two ribbon tails and a star, centred at `c`, radius `r`; `spin` turns its pleats. */
export function drawRosette(ctx: CanvasRenderingContext2D, c: Pt, r: number, spin: number, boil: number): void {
  ctx.save();
  ctx.translate(c.x, c.y);
  const k = inkFor(ctx, 81 + boil * 7);
  for (const s of [-1, 1]) {
    const tail = [{ x: s * r * 0.15, y: 0 }, { x: s * r * 0.75, y: r * 1.7 }, { x: s * r * 0.5, y: r * 1.55 }, { x: s * r * 0.32, y: r * 1.85 }, { x: -s * r * 0.15, y: r * 0.3 }];
    wash(k, tail, s < 0 ? '#2a4a9a' : '#b8222c', 0.85);
    hatch(k, tail, 4, 1.2, 1, 0.4);
    outline(k, tail, 2.2);
  }
  const n = 28;
  const ring: Pt[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = spin + (i / (n * 2)) * Math.PI * 2;
    const rr = i % 2 ? r : r * 0.86;
    ring.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr });
  }
  wash(k, ring, '#e8b22c', 0.85);
  for (let i = 0; i < n; i++) {
    const a = spin + (i / n) * Math.PI * 2;
    hair(k, [{ x: Math.cos(a) * r * 0.62, y: Math.sin(a) * r * 0.62 }, { x: Math.cos(a) * r * 0.9, y: Math.sin(a) * r * 0.9 }], 1, INK, 0.5);
  }
  shadeIn(k, ring, rect(-r, 0, 2 * r, r), 4, 0.8, 1, 0.45);
  outline(k, ring, 2.2);
  const disc = [...Array(24).keys()].map((i) => ({ x: Math.cos((i / 24) * Math.PI * 2) * r * 0.6, y: Math.sin((i / 24) * Math.PI * 2) * r * 0.6 }));
  wash(k, disc, '#f6d870', 0.7);
  outline(k, disc, 2);
  const star: Pt[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rr = i % 2 ? r * 0.18 : r * 0.42;
    star.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr });
  }
  wash(k, star, '#c8262e', 0.95, false);
  outline(k, star, 1.8);
  ctx.restore();
}

/** Rays turning slowly behind the 2024 beat: every other wedge washed gold, ink edges. */
export function drawSunburst(ctx: CanvasRenderingContext2D, c: Pt, turn: number, alpha: number, boil: number): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const k = inkFor(ctx, 91 + boil * 7);
  for (let i = 0; i < 18; i += 2) {
    const a0 = turn + (i / 18) * Math.PI * 2;
    const a1 = a0 + Math.PI / 9;
    const wedge = [c, { x: c.x + Math.cos(a0) * 1900, y: c.y + Math.sin(a0) * 1900 }, { x: c.x + Math.cos(a1) * 1900, y: c.y + Math.sin(a1) * 1900 }];
    wash(k, wedge, '#f3cf5a', 0.55, false);
    for (const a of [a0, a1]) hair(k, [{ x: c.x + Math.cos(a) * 140, y: c.y + Math.sin(a) * 140 }, { x: c.x + Math.cos(a) * 1900, y: c.y + Math.sin(a) * 1900 }], 1.4, INK, 0.3);
  }
  ctx.restore();
}

/** A red banner with its text, centred at `c`: a flat wash, folded ends hatched, an ink edge. */
export function drawBanner(ctx: CanvasRenderingContext2D, font: string, text: string, c: Pt, size: number, u: number, boil: number): void {
  if (u <= 0) return;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(0.6 + 0.4 * u, 0.6 + 0.4 * u);
  ctx.globalAlpha = Math.min(1, u * 1.5);
  ctx.font = `700 ${size}px ${font}`;
  const w = ctx.measureText(text).width + size * 1.2;
  const h = size * 1.3;
  const k = inkFor(ctx, 101 + boil * 7);
  for (const s of [-1, 1]) {
    const end = [{ x: s * (w / 2 - 10), y: -h * 0.3 }, { x: s * (w / 2 + h * 0.8), y: -h * 0.2 }, { x: s * (w / 2 + h * 0.5), y: h * 0.25 }, { x: s * (w / 2 + h * 0.8), y: h * 0.7 }, { x: s * (w / 2 - 10), y: h * 0.6 }];
    wash(k, end, '#9a1a22', 0.9);
    hatch(k, end, 4, 0.9, 1, 0.5);
    outline(k, end, 2.2);
  }
  const body = rect(-w / 2, -h / 2, w, h);
  wash(k, body, '#c8262e', 0.92);
  hatch(k, rect(-w / 2, h * 0.25, w, h * 0.25), 4, 0.9, 1, 0.35);
  outline(k, body, 3);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff4d8';
  ctx.fillText(text, 0, size * 0.05);
  ctx.restore();
}
