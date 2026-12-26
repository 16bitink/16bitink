import type { Pt } from '../../../../src/art/pen';
import { fillShape, inkLine, seeded, within } from '../../pelican/art/ink';
import { dab, mix, softLine, taper } from '../../seal/art/paint';
import { bake, fillFrame, hatch, mixN, vertical } from './brushes';

/** Painted country for scenes 8 and 9: skies, wooded ridges, reeds and mist. */

/** A rolling skyline from x0 to x1 around `y`. */
export function ridge(seed: number, y: number, amp: number, x0 = -60, x1 = 1980, step = 20): Pt[] {
  const rng = seeded(seed);
  const waves = Array.from({ length: 5 }, (_, i) => ({ f: (0.0011 + 0.0016 * i) * (0.8 + 0.5 * rng()), p: rng() * 7, a: amp / (i + 1.3) }));
  return Array.from({ length: Math.ceil((x1 - x0) / step) + 1 }, (_, i) => {
    const x = x0 + i * step;
    return { x, y: y + waves.reduce((s, w) => s + Math.sin(x * w.f + w.p) * w.a, 0) };
  });
}

export interface HillLook { readonly top: string; readonly foot: string; readonly depth: number; readonly trees: number; readonly size: number; readonly seed: number; readonly ink: number }

/** One range: a wash fading to its foot, tufts of trees, slanting hatching, an ink skyline. */
export function paintHill(ctx: CanvasRenderingContext2D, line: readonly Pt[], h: HillLook): void {
  const top = Math.min(...line.map((p) => p.y));
  const shape = [...line, { x: line[line.length - 1]!.x, y: top + h.depth }, { x: line[0]!.x, y: top + h.depth }];
  fillShape(ctx, shape, vertical(ctx, top, top + h.depth, [[0, h.top], [1, h.foot]]));
  hatch(ctx, shape, 1.05, 15, 1.4, 0.2 * h.ink, '#16302a', h.seed);
  const rng = seeded(h.seed * 31 + 7);
  const trees = Array.from({ length: h.trees }, () => {
    const p = line[Math.floor(rng() * line.length)]!;
    return { x: p.x + rng() * 20, y: p.y + rng() ** 1.6 * h.depth * 0.8, s: h.size * (0.6 + rng() * 0.8), v: rng() };
  }).sort((a, b) => a.y - b.y);
  for (const t of trees) {
    const deep = mix(h.top.startsWith('#') ? h.top : '#3c6b4a', '#0e2a20', 0.35 + 0.25 * t.v);
    const lit = mix(h.top.startsWith('#') ? h.top : '#3c6b4a', '#e9f0a0', 0.22 + 0.25 * t.v);
    const g = ctx.createRadialGradient(t.x - t.s * 0.3, t.y - t.s * 0.4, t.s * 0.1, t.x, t.y, t.s);
    g.addColorStop(0, lit);
    g.addColorStop(1, deep);
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      const r = t.s * (0.9 + 0.1 * Math.abs(Math.sin(a * 3.5 + t.v * 9)));
      if (i) ctx.lineTo(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r * 0.82);
      else ctx.moveTo(t.x + r, t.y);
    }
    ctx.fill();
    if (h.ink > 0.4) {
      ctx.strokeStyle = `rgba(14,32,24,${0.5 * h.ink})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  inkLine(ctx, line, 2, 0.5 * h.ink, 0);
}

/** A bank of cloud or mist, soft and flat-bottomed. */
export function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, rgb: string, alpha: number, seed = 1): void {
  const rng = seeded(seed * 53 + 11);
  for (let i = 0; i < 13; i++) {
    const u = i / 12 - 0.5;
    const r = w * (0.1 + 0.13 * (1 - Math.abs(u) * 1.6) + 0.05 * rng());
    dab(ctx, x + u * w, y - r * 0.55 + rng() * w * 0.03, r * 1.35, rgb, alpha * 0.62);
  }
  if (rgb !== '255,255,255') return;
  // White day clouds get a few pen strokes along their billows.
  for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) / 6;
    const r = w * (0.1 - 0.05 * Math.abs(u) * 2);
    const c = { x: x + u * w * 0.8, y: y - w * (0.1 - 0.1 * Math.abs(u)) };
    const arc = Array.from({ length: 12 }, (_, j) => ({ x: c.x + Math.cos(-2.7 + j * 0.2) * r, y: c.y + Math.sin(-2.7 + j * 0.2) * r * 0.7 }));
    inkLine(ctx, arc, 2, 0.3, 0, false, '#3d6790');
  }
}

/** Reeds and grass blades standing in front, dark and inky. */
export function reeds(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, h: number, n: number, seed: number, sway: number, dark = '#1c3a2a', light = '#5e8f48'): void {
  const rng = seeded(seed);
  for (let i = 0; i < n; i++) {
    const x = mixN(x0, x1, rng());
    const l = h * (0.5 + rng() * 0.6);
    const lean = (rng() - 0.5) * 0.5 + sway * (0.5 + rng() * 0.5);
    const pts = [{ x, y }, { x: x + lean * l * 0.25, y: y - l * 0.5 }, { x: x + lean * l * 0.7, y: y - l }];
    taper(ctx, pts, h * 0.032 + 3, 1, i % 3 ? dark : light, 1);
    if (i % 4 === 0) {
      const tip = pts[2]!;
      taper(ctx, [tip, { x: tip.x + 2, y: tip.y - h * 0.06 }, { x: tip.x + 4, y: tip.y - h * 0.17 }], h * 0.045, h * 0.03, '#6b4020', 1);
      softLine(ctx, [{ x: tip.x - 2, y: tip.y - 4 }, { x: tip.x + 1, y: tip.y - h * 0.15 }], 2.5, '#d49a5a', 0.7, 1);
    }
  }
}

/** Glints and ripple strokes on still water. */
export function ripples(ctx: CanvasRenderingContext2D, y0: number, y1: number, t: number, colour: string, n: number, seed: number, x0 = -40, x1 = 1960): void {
  const rng = seeded(seed);
  for (let i = 0; i < n; i++) {
    const u = rng() ** 1.3;
    const y = mixN(y0, y1, u);
    const l = mixN(26, 190, u) * (0.5 + rng());
    const x = mixN(x0, x1, rng()) + Math.sin(t * 0.6 + rng() * 6) * 16;
    softLine(ctx, [{ x: x - l / 2, y }, { x, y: y + 2 + 3 * u }, { x: x + l / 2, y }], mixN(1.5, 5, u), colour, 0.25 + 0.4 * rng(), 1);
  }
}

/** The dawn pond's far country: a peach sky, three ranges, mist; painted once. Water from y = 560. */
export function dawn(): HTMLCanvasElement {
  return bake('dawn', 1920, 1080, (ctx) => {
    fillFrame(ctx, vertical(ctx, 0, 600, [[0, '#5f8fcf'], [0.4, '#f0a892'], [0.75, '#ffcf82'], [1, '#ffe9ae']]));
    dab(ctx, 1330, 330, 560, '255,232,150', 0.75);
    dab(ctx, 1330, 330, 180, '255,250,220', 0.9);
    ctx.fillStyle = '#fffbe6';
    ctx.beginPath();
    ctx.arc(1330, 330, 74, 0, Math.PI * 2);
    ctx.fill();
    for (const [x, y, w, a] of [[380, 190, 600, 0.3], [960, 90, 460, 0.24], [1680, 200, 480, 0.26]] as const) cloud(ctx, x, y, w, '255,232,220', a, x);
    paintHill(ctx, ridge(5, 400, 90), { top: '#9db4cf', foot: '#e8d6cc', depth: 260, trees: 0, size: 10, seed: 5, ink: 0.5 });
    paintHill(ctx, ridge(12, 470, 60), { top: '#6f9aa0', foot: '#d9d8bd', depth: 190, trees: 150, size: 15, seed: 12, ink: 0.55 });
    cloud(ctx, 500, 560, 1500, '255,244,226', 0.13, 3);
    paintHill(ctx, ridge(23, 525, 34), { top: '#3f7a62', foot: '#7fa070', depth: 90, trees: 240, size: 22, seed: 23, ink: 0.8 });
    cloud(ctx, 1200, 600, 1700, '255,246,230', 0.13, 4);
  });
}

/** Its water, the country's mirror under a wash. */
export function dawnWater(ctx: CanvasRenderingContext2D, y: number, t: number): void {
  const sky = dawn();
  ctx.save();
  ctx.beginPath();
  ctx.rect(-40, y, 2000, 1200);
  ctx.clip();
  ctx.translate(0, 2 * y);
  ctx.scale(1, -1);
  ctx.drawImage(sky, 0, 0);
  ctx.restore();
  ctx.fillStyle = vertical(ctx, y, 1080, [[0, 'rgba(120,160,170,0.18)'], [0.5, 'rgba(46,104,124,0.5)'], [1, 'rgba(16,54,74,0.82)']]);
  ctx.fillRect(-40, y, 2000, 1200);
  ripples(ctx, y + 8, 1080, t, '#fff3d2', 80, 9);
  ripples(ctx, y + 20, 1080, t + 3, '#1d4a5c', 50, 19);
}

/** Trees and leaves out of focus: a deep green wood behind a close-up. */
export function wood(key: string, tones: readonly string[], light: string): HTMLCanvasElement {
  return bake(`wood-${key}`, 1920, 1080, (ctx) => {
    fillFrame(ctx, vertical(ctx, 0, 1080, [[0, tones[0]!], [0.6, tones[1]!], [1, tones[2]!]]));
    const rng = seeded(key.length * 41 + key.charCodeAt(0));
    for (let i = 0; i < 90; i++) dab(ctx, rng() * 1920, rng() * 1080, 60 + rng() * 170, i % 3 ? '30,86,48' : light, 0.14 + rng() * 0.2);
    for (let i = 0; i < 9; i++) {
      const x = rng() * 1920;
      softLine(ctx, [{ x, y: -20 }, { x: x + 40 * (rng() - 0.5), y: 540 }, { x: x + 60 * (rng() - 0.5), y: 1100 }], 30 + rng() * 50, '#22472f', 0.4, 6);
    }
    for (let i = 0; i < 46; i++) {
      const [x, y, r] = [rng() * 1920, rng() * 900, 12 + rng() * 44];
      ctx.fillStyle = `rgba(${light},${0.1 + rng() * 0.14})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const beam = ctx.createLinearGradient(300, 0, 1100, 1080);
    beam.addColorStop(0, `rgba(${light},0.45)`);
    beam.addColorStop(0.7, `rgba(${light},0)`);
    within(ctx, [{ x: 200, y: 0 }, { x: 900, y: 0 }, { x: 1700, y: 1080 }, { x: 600, y: 1080 }], () => fillFrame(ctx, beam));
  });
}
