import type { Pt } from '../../../../src/art/pen';
import { cubic, fillShape, inkLine, seeded, within } from '../../pelican/art/ink';
import { columnWash, dab, edgeAt, smoothLoop, softLine, taper } from '../../seal/art/paint';

/** The common carp (Cyprinus carpio): its golden eggs, the just-hatched larva with its yolk sac, and the grown fish. */

/** One soft amber egg, `r` px; `eyed` shows the curled larva's two dark eyes; `light` 0 dim .. 1 glowing. */
export function drawEgg(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, light = 1, eyed = true, seed = 0): void {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  const a = 0.25 + 0.75 * light;
  g.addColorStop(0, `rgba(255,250,214,${a})`);
  g.addColorStop(0.45, `rgba(255,206,92,${a})`);
  g.addColorStop(0.85, `rgba(232,146,38,${a})`);
  g.addColorStop(1, `rgba(150,78,16,${a})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (eyed && r > 5) {
    const t = seed * 2.4;
    const arc = Array.from({ length: 9 }, (_, i) => ({ x: x + Math.cos(t + i * 0.5) * r * 0.5, y: y + Math.sin(t + i * 0.5) * r * 0.5 }));
    softLine(ctx, arc, r * 0.24, '#8a4a16', 0.55 * a, 2);
    ctx.fillStyle = `rgba(26,14,10,${0.9 * a})`;
    for (const o of [-0.28, 0.28]) {
      ctx.beginPath();
      ctx.arc(x + Math.cos(t + o) * r * 0.5, y + Math.sin(t + o) * r * 0.5, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = `rgba(70,32,8,${0.75 * a})`;
  ctx.lineWidth = Math.max(1, r * 0.07);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = `rgba(255,255,255,${0.9 * a})`;
  ctx.beginPath();
  ctx.ellipse(x - r * 0.38, y - r * 0.44, r * 0.2, r * 0.12, -0.7, 0, Math.PI * 2);
  ctx.fill();
}

/** Water weed: a wavy stem with fine side leaves, eggs stuck along it. */
export function drawWeed(ctx: CanvasRenderingContext2D, root: Pt, height: number, sway: number, eggs: number, seed: number, r = 13): void {
  const rng = seeded(seed * 97 + 5);
  const top = { x: root.x + sway * height * 0.2 + (rng() - 0.5) * 60, y: root.y - height };
  const stem = cubic(root, { x: root.x - 24, y: root.y - height * 0.35 }, { x: top.x + 40 * sway + 20, y: root.y - height * 0.7 }, top, 26);
  taper(ctx, stem, 9, 3, '#2f6b34', 1);
  stem.forEach((p, i) => {
    if (i < 1) return;
    const l = (46 - i) * (0.8 + 0.4 * rng());
    for (const s of [-1, 1]) {
      const tip = { x: p.x + s * l, y: p.y - 16 - 12 * rng() + sway * 6 };
      taper(ctx, [p, { x: p.x + s * l * 0.5, y: p.y - 4 }, tip], 6, 1, (i + s) % 3 ? '#4c9440' : '#83bf54', 1);
    }
  });
  taper(ctx, stem.map((p) => ({ x: p.x - 1.5, y: p.y })), 2.4, 1, '#c3e682', 0.8);
  for (let i = 0; i < eggs; i++) {
    const p = stem[2 + Math.floor(rng() * 22)]!;
    drawEgg(ctx, p.x + (rng() - 0.5) * 58, p.y - 6 + (rng() - 0.5) * 22, r * (0.85 + 0.3 * rng()), 1, true, i + seed);
  }
}

/** A larva fresh from the egg: glassy body, big eye, yolk sac. `len` px long, wriggling with `t`. */
export function drawLarva(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, face: 1 | -1, t: number, rot = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((face * len) / 100, len / 100);
  ctx.rotate(rot);
  const spine = Array.from({ length: 22 }, (_, i) => ({ x: 40 - i * 4.2, y: Math.sin(t * 13 - i * 0.42) * (0.4 + i * 0.36) }));
  const half = (i: number): number => (i < 3 ? 5 + i * 1.6 : Math.max(1.4, 9 - (i - 3) * 0.42));
  const fin = [...spine.map((p, i) => ({ x: p.x, y: p.y - half(i) - (i > 7 ? 4.5 : 0) })), ...spine.map((p, i) => ({ x: p.x, y: p.y + half(i) + (i > 9 ? 4.5 : 0) })).reverse()];
  fillShape(ctx, fin, 'rgba(255,244,206,0.5)');
  const body = [...spine.map((p, i) => ({ x: p.x, y: p.y - half(i) })), ...spine.map((p, i) => ({ x: p.x, y: p.y + half(i) })).reverse()];
  const g = ctx.createLinearGradient(0, -10, 0, 12);
  g.addColorStop(0, '#c9a24e');
  g.addColorStop(0.5, '#f4dfa4');
  g.addColorStop(1, '#fdf4d8');
  const yolk = smoothLoop([{ x: 30, y: 5 }, { x: 22, y: 17 }, { x: 4, y: 18 }, { x: -12, y: 8 }, { x: 4, y: 2 }], 5);
  fillShape(ctx, yolk, '#ffb52e');
  dab(ctx, 12, 9, 8, '255,244,190', 0.8);
  inkLine(ctx, yolk, 1.6, 0.8, 0, true);
  fillShape(ctx, body, g);
  for (let i = 5; i < 20; i++) softLine(ctx, [{ x: spine[i]!.x + 2, y: spine[i]!.y - half(i) }, { x: spine[i]!.x - 1, y: spine[i]!.y }, { x: spine[i]!.x + 2, y: spine[i]!.y + half(i) }], 0.8, '#93692a', 0.5, 1);
  for (let i = 3; i < 20; i += 2) dab(ctx, spine[i]!.x, spine[i]!.y - half(i) * 0.5, 2.4, '70,42,16', 0.8);
  inkLine(ctx, body, 1.8, 0.88, 0, true);
  ctx.fillStyle = '#fff8e0';
  ctx.beginPath();
  ctx.arc(32, spine[2]!.y - 2, 6.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#15100c';
  ctx.beginPath();
  ctx.arc(33, spine[2]!.y - 2, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(34.8, spine[2]!.y - 3.8, 1.6, 0, Math.PI * 2);
  ctx.fill();
  softLine(ctx, [{ x: 41, y: spine[0]!.y + 2 }, { x: 38, y: spine[0]!.y + 4.4 }, { x: 34, y: spine[0]!.y + 4 }], 1.2, '#5a3514', 0.9, 1);
  ctx.restore();
}

const TOP: readonly Pt[] = [{ x: 120, y: 2 }, { x: 98, y: -18 }, { x: 66, y: -36 }, { x: 24, y: -46 }, { x: -20, y: -40 }, { x: -64, y: -22 }, { x: -92, y: -12 }];
const LOW: readonly Pt[] = [{ x: -92, y: 12 }, { x: -60, y: 22 }, { x: -16, y: 36 }, { x: 34, y: 40 }, { x: 78, y: 32 }, { x: 108, y: 16 }];
const BODY = smoothLoop([...TOP, ...LOW], 6);

/** A grown carp in profile, about 250 own units long, facing +x; `len` px. */
export function drawCarp(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, face: 1 | -1, t: number, boil: number, rot = 0): void {
  const swing = Math.sin(t * 3.4);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((face * len) / 250, len / 250);
  ctx.rotate(rot);
  const fin = (pts: readonly Pt[], n: number, root: Pt): void => {
    const s = smoothLoop(pts, 5);
    const g = ctx.createLinearGradient(root.x, root.y, pts[1]!.x, pts[1]!.y);
    g.addColorStop(0, '#8a5a22');
    g.addColorStop(1, '#d98a3a');
    fillShape(ctx, s, g);
    within(ctx, s, () => {
      for (let i = 0; i < n; i++) {
        const q = s[Math.floor((i / n) * s.length)]!;
        softLine(ctx, [root, q], 1.4, i % 2 ? '#5a3210' : '#ffd28a', 0.55, 1);
      }
    });
    inkLine(ctx, s, 1.8, 0.85, boil, true);
  };
  const k = 0.75 + 0.25 * swing;
  fin([{ x: -86, y: -10 }, { x: -128 - 8 * k, y: -44 * k }, { x: -146, y: -48 * k }, { x: -126, y: 0 }, { x: -144, y: 50 * k }, { x: -122, y: 42 * k }, { x: -86, y: 12 }], 26, { x: -86, y: 0 });
  fin([{ x: 38, y: -42 }, { x: 22, y: -74 }, { x: -10, y: -64 }, { x: -58, y: -44 }, { x: -62, y: -22 }, { x: -10, y: -38 }], 20, { x: -10, y: -20 });
  fin([{ x: -28, y: 30 }, { x: -50, y: 58 }, { x: -64, y: 52 }, { x: -56, y: 22 }], 10, { x: -36, y: 20 });
  fin([{ x: 24, y: 34 }, { x: 2, y: 62 }, { x: -8, y: 54 }, { x: 4, y: 34 }], 10, { x: 18, y: 28 });
  within(ctx, BODY, () => {
    columnWash(ctx, -96, 122, 3, (u) => edgeAt(TOP, u), (u) => edgeAt(LOW, u), () => [[0, '#5b4a1e'], [0.28, '#a5812c'], [0.55, '#e0b24a'], [0.8, '#f6dc94'], [1, '#e8c77c']], 20);
    // Big scales in rows.
    for (let row = 0; row < 9; row++) {
      for (let i = 0; i < 14; i++) {
        const c = { x: 58 - i * 12 - (row % 2) * 6, y: -44 + row * 10 };
        if (c.x > 58) continue;
        const arc = Array.from({ length: 7 }, (_, j) => ({ x: c.x - Math.cos((j - 3) * 0.42) * 8, y: c.y + Math.sin((j - 3) * 0.42) * 8 }));
        softLine(ctx, arc, 1.5, '#4c3410', 0.62, 1);
        dab(ctx, c.x - 3, c.y - 2, 5, '255,240,176', 0.4);
      }
    }
    dab(ctx, 88, -4, 26, '214,160,66', 0.6);
    softLine(ctx, [{ x: 64, y: -34 }, { x: 54, y: -6 }, { x: 64, y: 34 }], 3, '#4c3410', 0.9, 2);
  });
  fin([{ x: 60, y: 22 }, { x: 34, y: 40 + 8 * swing }, { x: 28, y: 32 + 8 * swing }, { x: 48, y: 14 }], 10, { x: 58, y: 18 });
  inkLine(ctx, BODY, 2.3, 0.9, boil, true);
  // Mouth with its barbels, and the eye.
  softLine(ctx, [{ x: 119, y: 6 }, { x: 108, y: 11 }, { x: 100, y: 9 }], 2.4, '#4a2a10', 0.9, 1);
  taper(ctx, [{ x: 106, y: 12 }, { x: 108, y: 22 }, { x: 104, y: 27 }], 3, 1, '#b9762a', 1);
  taper(ctx, [{ x: 113, y: 3 }, { x: 122, y: 9 }], 2.4, 0.8, '#b9762a', 1);
  ctx.fillStyle = '#e8b63c';
  ctx.beginPath();
  ctx.arc(92, -8, 7, 0, Math.PI * 2);
  ctx.fill();
  inkLine(ctx, Array.from({ length: 16 }, (_, i) => ({ x: 92 + Math.cos((i * Math.PI) / 8) * 7, y: -8 + Math.sin((i * Math.PI) / 8) * 7 })), 1.6, 0.9, boil, true);
  ctx.fillStyle = '#120d0a';
  ctx.beginPath();
  ctx.arc(93, -8, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(94.6, -9.8, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
