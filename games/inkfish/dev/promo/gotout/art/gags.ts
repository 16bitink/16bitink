import type { Pt } from '../../../../src/art/pen';
import { cubic, fillShape, inkLine, seeded, unitPx } from '../../pelican/art/ink';
import { dab, mix, smoothLoop, softLine, taper } from '../../seal/art/paint';
import { big, capHalf } from '../../orcapod/ui';
import { H, W } from '../contract';
import { hatch, oval, rod, washed } from './wash';

/** Props of scenes 4, 5 and 7: the clock, flasks, the little flag, napkins, the notebook, gloved hands, bursts. */

export const YELLOW = '#ffcf33';
export const CREAM = '#fff6dc';

/** 0 → 1 from `at` over `d` s with a little overshoot. */
export const popIn = (t: number, at: number, d = 0.26): number => {
  const u = (t - at) / d;
  return u <= 0 ? 0 : u >= 1 ? 1 : 0.5 + 0.5 * u + 0.35 * Math.sin(Math.PI * u);
};

/** Big lettering popping on at `at` and off at `until`. */
export function shout(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, t: number, at: number, until = 1e9, fill = YELLOW, rot = -0.03, maxWidth = 1450): void {
  const k = popIn(t, at) * (1 - Math.max(0, Math.min(1, (t - until) / 0.18)));
  if (k > 0) big(ctx, text, x, y, size, fill, Math.min(1, k * 1.6), rot, maxWidth, k);
}

/** A brass-rimmed clock whose hands stand at `minutes`, with the time in words under it. */
export function clock(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, minutes: number, text: string, boil: number, scale = 1): void {
  if (scale <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  for (const s of [-1, 1]) washed(ctx, oval(s * r * 0.55, -r * 1.02, r * 0.3, r * 0.22, s * 0.5), [[0, '#ffe09a'], [1, '#a8702a']], 3.5, boil);
  washed(ctx, oval(0, 0, r * 1.12, r * 1.12, 0, 44), [[0, '#ffe39c'], [0.5, '#d89c3c'], [1, '#8a5a20']], 4.5, boil);
  washed(ctx, oval(0, 0, r * 0.94, r * 0.94, 0, 44), [[0, '#fffdf2'], [1, '#eadfbe']], 3, boil);
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    inkLine(ctx, [{ x: Math.cos(a) * r * (long ? 0.74 : 0.82), y: Math.sin(a) * r * (long ? 0.74 : 0.82) }, { x: Math.cos(a) * r * 0.88, y: Math.sin(a) * r * 0.88 }], long ? 5 : 2, 0.85, 0);
  }
  const m = -Math.PI / 2 + (minutes / 60) * Math.PI * 2;
  const h = -Math.PI / 2 + (minutes / 720) * Math.PI * 2;
  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = '#e23a2c';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r * 0.72, -Math.PI / 2, minutes >= 60 ? -Math.PI / 2 + Math.PI * 2 : m);
  ctx.fill();
  ctx.restore();
  taper(ctx, [{ x: 0, y: 0 }, { x: Math.cos(h) * r * 0.46, y: Math.sin(h) * r * 0.46 }], r * 0.1, r * 0.06, '#1b1a1f', 1);
  taper(ctx, [{ x: -Math.cos(m) * r * 0.14, y: -Math.sin(m) * r * 0.14 }, { x: Math.cos(m) * r * 0.76, y: Math.sin(m) * r * 0.76 }], r * 0.075, r * 0.03, '#d42a22', 1);
  fillShape(ctx, oval(0, 0, r * 0.075, r * 0.075), '#1b1a1f');
  softLine(ctx, cubic({ x: -r * 0.7, y: -r * 0.3 }, { x: -r * 0.55, y: -r * 0.66 }, { x: -r * 0.2, y: -r * 0.8 }, { x: r * 0.1, y: -r * 0.8 }), r * 0.1, '#ffffff', 0.8, 3);
  if (text) big(ctx, text, 0, r * 1.5, r * 0.5, YELLOW, 1, 0, r * 4.2);
  ctx.restore();
}

/** Rays bursting from a point behind a hero. */
export function rays(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, a: string, b: string, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = b;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = a;
  for (let i = 0; i < 18; i++) {
    const g = (i / 18) * Math.PI * 2 + t * 0.12;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(g) * 2400, y + Math.sin(g) * 2400);
    ctx.lineTo(x + Math.cos(g + 0.17) * 2400, y + Math.sin(g + 0.17) * 2400);
    ctx.fill();
  }
  dab(ctx, x, y, 700, '255,250,220', 0.75);
  hatch(ctx, [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }], 0.5, 22, 0.1, 5, '#6a2a08');
  ctx.restore();
}

/** Comic impact lines round a point, gone by u = 1. */
export function impact(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, u: number, colour = CREAM): void {
  if (u <= 0 || u >= 1) return;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2;
    const [d0, d1] = [r * (0.5 + 0.7 * u), r * (0.8 + 0.9 * u + (i % 2) * 0.2)];
    const pts = [{ x: x + Math.cos(a) * d0, y: y + Math.sin(a) * d0 }, { x: x + Math.cos(a) * d1, y: y + Math.sin(a) * d1 }];
    taper(ctx, pts, 16 * (1 - u) + 5, 3, '#1b1a1f', 1 - u);
    taper(ctx, pts, 11 * (1 - u) + 1, 1, colour, 1 - u);
  }
}

/** A round flask of bright liquid with a letter on it. */
export function flask(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, juice: string, label: string, t: number, boil: number, tilt = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  const s = smoothLoop([{ x: -r * 0.28, y: -r * 1.7 }, { x: r * 0.28, y: -r * 1.7 }, { x: r * 0.3, y: -r * 0.95 }, { x: r, y: -r * 0.2 }, { x: r * 0.85, y: r * 0.65 }, { x: 0, y: r }, { x: -r * 0.85, y: r * 0.65 }, { x: -r, y: -r * 0.2 }, { x: -r * 0.3, y: -r * 0.95 }], 6);
  washed(ctx, s, [[0, '#f2fbff'], [0.5, '#d2eaf0'], [0.52, mix(juice, '#ffffff', 0.35)], [1, juice]], 3.6, boil, () => {
    for (let i = 0; i < 7; i++) {
      const u = (t * 0.8 + i / 7) % 1;
      fillShape(ctx, oval(Math.sin(i * 2.4) * r * 0.55, r * 0.8 - u * r * 0.85, r * 0.08, r * 0.08, 0, 10), '#ffffff', 0.7 * (1 - u));
    }
    softLine(ctx, [{ x: -r * 0.66, y: -r * 0.1 }, { x: -r * 0.6, y: r * 0.4 }], r * 0.16, '#ffffff', 0.85, 2);
  });
  big(ctx, label, 0, r * 0.3, r * 0.8, CREAM);
  ctx.restore();
}

/** A tiny flag with a frog's face on it; `droop` 0 flying .. 1 hanging. */
export function frogFlag(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, droop: number, t: number, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  rod(ctx, [{ x: 0, y: 0 }, { x: 0, y: -330 }], 11, '#b88a54', 2);
  fillShape(ctx, oval(0, -336, 11, 11), '#e8b83c');
  inkLine(ctx, oval(0, -336, 11, 11), 2.6, 0.9, boil, true);
  const at = (u: number, v: number): Pt => {
    const fly = { x: 6 + u * 210, y: -318 + v * 130 + Math.sin(u * 5 - t * 6) * 10 * u };
    const hang = { x: 6 + u * 46 + Math.sin(v * 5 + u * 7) * 8, y: -318 + v * 96 + u * 120 };
    return { x: fly.x + (hang.x - fly.x) * droop, y: fly.y + (hang.y - fly.y) * droop };
  };
  const line = (v: number): Pt[] => Array.from({ length: 13 }, (_, i) => at(i / 12, v));
  const side = Array.from({ length: 5 }, (_, i) => at(1, i / 4));
  const cloth = [...line(0), ...side.slice(1, -1), ...line(1).reverse()];
  washed(ctx, cloth, [[0, '#8fce5a'], [1, '#4c8a34']], 3.4, boil, () => {
    for (const u of [0.3, 0.62, 0.85]) softLine(ctx, [at(u, 0), at(u, 1)], 16, '#2c5a20', 0.35, 3);
  });
  const face = (u: number, v: number, r: number, c: string): void => {
    const p = at(u, v);
    const w = 1 - 0.6 * droop;
    fillShape(ctx, oval(p.x, p.y, r * w, r, 0, 18), c);
    inkLine(ctx, oval(p.x, p.y, r * w, r, 0, 18), 2.4, 0.9, boil, true);
  };
  face(0.38, 0.28, 17, CREAM);
  face(0.62, 0.28, 17, CREAM);
  for (const u of [0.38, 0.62]) {
    if (droop < 0.5) { const p = at(u, 0.3); fillShape(ctx, oval(p.x, p.y, 9, 7), '#1b1a1f'); } else {
      const p = at(u, 0.28);
      for (const d of [-1, 1]) inkLine(ctx, [{ x: p.x - 5, y: p.y - 9 * d }, { x: p.x + 5, y: p.y + 9 * d }], 4, 1, 0);
    }
  }
  inkLine(ctx, [at(0.3, 0.68), at(0.42, 0.78 - 0.16 * droop), at(0.58, 0.78 - 0.16 * droop), at(0.7, 0.68)], 4.5, 0.95, boil);
  ctx.restore();
}

/** A little wooden sign with a comic x on it. */
export function crossSign(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  rod(ctx, [{ x: 0, y: 0 }, { x: 0, y: -90 }], 13, '#9a6a38', 2);
  const b = [{ x: -62, y: -182 }, { x: 60, y: -188 }, { x: 64, y: -84 }, { x: -58, y: -80 }];
  washed(ctx, b, [[0, '#f0dcae'], [1, '#c0925a']], 3.4, boil, () => hatch(ctx, b, 0, 12, 0.3, 2, '#6a4420'));
  for (const d of [-1, 1]) taper(ctx, [{ x: -28, y: -134 - 30 * d }, { x: 30, y: -134 + 30 * d }], 15, 11, '#3a2418', 1);
  ctx.restore();
}

/** A gloved hand and white sleeve reaching in from the top right, holding whatever sits at its fingertips (0, 0). */
export function gloveHand(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, boil: number, rot = 0, flip = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * flip, k);
  ctx.rotate(rot);
  const rubber = [[0, '#ffb07a'], [0.5, '#ea7c48'], [1, '#b04e2c']] as const;
  const sleeve = [{ x: 150, y: -150 }, { x: 236, y: -62 }, { x: 900, y: -600 }, { x: 760, y: -760 }];
  washed(ctx, sleeve, [[0, '#ffffff'], [1, '#c8ccc4']], 4, boil, () => hatch(ctx, sleeve, -0.7, 16, 0.25, 3, '#4a5a5c'));
  const thumb = smoothLoop([{ x: 6, y: 16 }, { x: 34, y: 34 }, { x: 96, y: 18 }, { x: 142, y: -24 }, { x: 120, y: -52 }, { x: 70, y: -14 }, { x: 24, y: -4 }], 6);
  washed(ctx, thumb, rubber, 4, boil);
  for (let i = 3; i >= 0; i--) {
    const [dx, dy] = [i * 13, -i * 15];
    const f = smoothLoop([{ x: 4 + dx, y: -14 + dy }, { x: 26 + dx, y: -44 + dy }, { x: 84 + dx, y: -84 + dy }, { x: 150, y: -112 }, { x: 160, y: -76 }, { x: 88 + dx, y: -48 + dy }, { x: 40 + dx, y: -16 + dy }, { x: 16 + dx, y: 2 + dy }], 6);
    washed(ctx, f, rubber, 4, boil);
  }
  const back = smoothLoop([{ x: 92, y: -110 }, { x: 160, y: -172 }, { x: 232, y: -150 }, { x: 250, y: -74 }, { x: 178, y: -14 }, { x: 118, y: -22 }, { x: 96, y: -60 }], 6);
  washed(ctx, back, rubber, 4, boil, () => {
    softLine(ctx, [{ x: 120, y: -112 }, { x: 170, y: -150 }], 12, '#fff0dc', 0.7, 3);
    hatch(ctx, back, 0.7, 13, 0.3, 4, '#5a200c', 0.5, 1);
  });
  rod(ctx, [{ x: 164, y: -166 }, { x: 246, y: -78 }], 24, '#f0925c', 2.6);
  ctx.restore();
}

/** A folded cloth napkin tied round a neck (u = 0) or folded on the ground (u = 1). */
export function napkin(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, u: number, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  const a: readonly Pt[] = [{ x: -118, y: -18 }, { x: 0, y: -2 }, { x: 118, y: -18 }, { x: 84, y: 66 }, { x: 0, y: 136 }, { x: -84, y: 66 }];
  const b: readonly Pt[] = [{ x: -60, y: -18 }, { x: 0, y: -22 }, { x: 60, y: -18 }, { x: 60, y: 22 }, { x: 0, y: 26 }, { x: -60, y: 22 }];
  const s = smoothLoop(a.map((p, i) => ({ x: p.x + (b[i]!.x - p.x) * u, y: p.y + (b[i]!.y - p.y) * u })), 5);
  washed(ctx, s, [[0, '#ffffff'], [1, '#e8dcd0']], 3.6, boil, () => {
    for (let i = -8; i < 9; i++) softLine(ctx, [{ x: i * 26, y: -40 }, { x: i * 26, y: 150 }], 9, '#e8443a', 0.55, 1);
    for (let i = -2; i < 7; i++) softLine(ctx, [{ x: -140, y: i * 26 }, { x: 140, y: i * 26 }], 9, '#e8443a', 0.55, 1);
  });
  ctx.restore();
}

/** Ink handwriting on the page, written on from left to right (`u`). */
export function writeLine(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, u: number, colour = '#2a2438', weight = 700): void {
  if (u <= 0) return;
  ctx.save();
  ctx.font = `${weight} ${size}px Caveat`;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.rect(x - 10, y - size, (ctx.measureText(text).width + 24) * Math.min(1, u), size * 2);
  ctx.clip();
  ctx.fillText(text, x, y + capHalf(ctx, ctx.font));
  ctx.restore();
}

/** A handwritten figure 1 with its flag and its foot, `h` tall, drawn on by `u`; its stem's foot at (x, y). */
export function writeOne(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, u: number, boil: number, colour = '#b8322c'): void {
  if (u <= 0) return;
  const w = h * 0.11 / unitPx(ctx);
  const stem = Math.min(1, u / 0.6);
  inkLine(ctx, [{ x: x - h * 0.32, y: y - h * 0.68 }, { x: x - h * 0.14, y: y - h * 0.84 }, { x, y: y - h }, { x, y: y - h * (1 - stem) }], w, 1, boil, false, colour);
  const foot = Math.max(0, (u - 0.6) / 0.4);
  if (foot > 0) inkLine(ctx, [{ x: x - h * 0.3, y }, { x: x - h * 0.3 + h * 0.6 * foot, y }], w, 1, boil, false, colour);
}

/** An open lab notebook, 1000 × 640 at k = 1, its top-left at (x, y). */
export function notebook(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, rot: number, boil: number, page: () => void): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(k, k);
  fillShape(ctx, [{ x: 14, y: 20 }, { x: 1022, y: 20 }, { x: 1022, y: 668 }, { x: 14, y: 668 }], '#000000', 0.3);
  const cover = [{ x: -16, y: -14 }, { x: 1016, y: -14 }, { x: 1016, y: 654 }, { x: -16, y: 654 }];
  washed(ctx, cover, [[0, '#2f6a62'], [1, '#173a38']], 4, boil);
  const sheet = [{ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 1000, y: 640 }, { x: 0, y: 640 }];
  washed(ctx, sheet, [[0, '#fffaea'], [1, '#efe2c2']], 2.6, boil, () => {
    for (let i = 1; i < 10; i++) inkLine(ctx, [{ x: 0, y: 90 + i * 58 }, { x: 1000, y: 90 + i * 58 }], 1.6, 0.4, 0, false, '#5a8ab0');
    inkLine(ctx, [{ x: 84, y: 0 }, { x: 84, y: 640 }], 2, 0.6, 0, false, '#d8484a');
    softLine(ctx, [{ x: 0, y: 0 }, { x: 0, y: 640 }], 60, '#a88a5a', 0.3, 4);
  });
  for (let i = 0; i < 11; i++) {
    fillShape(ctx, oval(28, 40 + i * 56, 8, 8), '#3a2c20');
    rod(ctx, cubic({ x: 28, y: 40 + i * 56 }, { x: 10, y: 18 + i * 56 }, { x: -34, y: 20 + i * 56 }, { x: -24, y: 44 + i * 56 }, 8), 5, '#c8ccd0', 1.4);
  }
  page();
  ctx.restore();
}

/** One small curled puff of dust: three lobes in ink, shaded and hatched underneath. */
function puff(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, alpha: number, flip: 1 | -1): void {
  const lobes = [[-0.62, 0.12, 0.5], [0, -0.3, 0.66], [0.66, 0.08, 0.52]] as const;
  const top = lobes.flatMap(([dx, dy, k]) => Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * (1.02 + (i / 8) * 0.96);
    return { x: x + flip * (dx + Math.cos(a) * k) * r, y: y + (dy + Math.sin(a) * k) * r };
  }));
  const cloud = [...top, { x: x + flip * r * 1.1, y: y + r * 0.38 }, { x: x - flip * r * 1.05, y: y + r * 0.4 }];
  ctx.save();
  ctx.globalAlpha *= alpha;
  washed(ctx, cloud, [[0, colour], [0.55, mix(colour, '#c0a26c', 0.3)], [1, mix(colour, '#8a6c40', 0.55)]], 2.8, 0, () => hatch(ctx, cloud, 0.8, 8, 0.4, 3, '#3a2814', 0.5));
  ctx.restore();
}

/** Dust kicked up along the ground: small inked puffs rolling out to both sides, low, thinning as they go. */
export function puffs(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, u: number, colour = '#ecd9ae', n = 9, seed = 1): void {
  if (u <= 0 || u >= 1) return;
  const rng = seeded(seed * 97);
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    const d = r * (0.55 + u * (0.5 + rng() * 1.1));
    const size = r * (0.17 + rng() * 0.13) * (0.8 + 0.7 * u);
    puff(ctx, x + side * d, y - rng() * r * 0.3 * (0.3 + u) - size * 0.3, size, colour, Math.min(1, 1.9 * (1 - u)), side);
  }
}
