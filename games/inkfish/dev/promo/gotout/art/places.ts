import type { Pt } from '../../../../src/art/pen';
import { cubic, fillShape, inkLine, seeded } from '../../pelican/art/ink';
import { dab, mix, smoothLoop, softLine, taper } from '../../seal/art/paint';
import { H, W } from '../contract';
import { baked, hatch, oval, washed } from './wash';

/**
 * Where scenes 4, 5 and 7 happen, outdoors and in: a warm Japanese woodland
 * floor (the toad's), a green pond margin (the frogs') and a 1960s lab. Each
 * is painted once, bigger than the frame, and slid about by the camera.
 */

const BW = 2500;
const BH = 1360;
export interface Pan { readonly x: number; readonly y: number; readonly z: number }
export const HOME: Pan = { x: 0, y: 0, z: 1 };

/** Draws a baked backdrop behind a camera: `depth` 1 moves with the world, 0 stays put. */
function lay(ctx: CanvasRenderingContext2D, c: HTMLCanvasElement, cam: Pan, depth: number, blur = 0): void {
  const z = 1 + (cam.z - 1) * depth;
  ctx.save();
  ctx.translate(W / 2 - cam.x * depth * z, H / 2 - cam.y * depth * z);
  ctx.scale(z, z);
  if (blur) ctx.globalAlpha *= 1 - blur;
  ctx.drawImage(c, -BW / 2, -BH / 2);
  ctx.restore();
}

/** Runs `paint` in world units (the frame's own pixels at HOME) seen through the camera. */
export function through(ctx: CanvasRenderingContext2D, cam: Pan, paint: () => void): void {
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.x - W / 2, -cam.y - H / 2);
  paint();
  ctx.restore();
}

/** The camera that puts world point (x, y) at the middle of the picture right of the gauge. */
export const lookAt = (x: number, y: number, z: number): Pan => ({ x: x - W / 2 - 150 / z, y: y - H / 2, z });
export const mixPan = (a: Pan, b: Pan, u: number): Pan => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z * (b.z / a.z) ** u });

function sky(ctx: CanvasRenderingContext2D, stops: readonly (readonly [number, string])[]): void {
  const g = ctx.createLinearGradient(0, 0, 0, BH);
  for (const [at, c] of stops) g.addColorStop(at, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, BW, BH);
}

function leafBlade(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, lean: number, w: number, dark: string, lit: string, ink = 0.6): void {
  const pts = cubic({ x, y }, { x: x + lean * 0.2, y: y - len * 0.5 }, { x: x + lean * 0.6, y: y - len * 0.85 }, { x: x + lean, y: y - len }, 14);
  taper(ctx, pts, w + 3, 2, '#1b1a1f', ink);
  taper(ctx, pts, w, 1, dark, 1);
  taper(ctx, pts.map((p) => ({ x: p.x - w * 0.16, y: p.y })), w * 0.4, 0.6, lit, 0.8);
}

function fern(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, lean: number, dark: string, lit: string): void {
  const stem = cubic({ x, y }, { x: x + lean * 0.2, y: y - len * 0.7 }, { x: x + lean * 0.6, y: y - len }, { x: x + lean, y: y - len * 0.86 }, 26);
  stem.forEach((p, i) => {
    if (i < 3 || i > 24) return;
    const s = Math.sin((i / 26) * Math.PI) * len * 0.2 + 4;
    for (const d of [-1, 1]) {
      const tip = { x: p.x + Math.sign(lean) * s * 0.35, y: p.y + d * s };
      const mid = { x: (p.x + tip.x) / 2 + Math.sign(lean) * 5, y: (p.y + tip.y) / 2 };
      taper(ctx, [p, mid, tip], 12, 1.4, '#1b1a1f', 0.5);
      taper(ctx, [p, mid, tip], 9.5, 1, d < 0 ? lit : dark, 1);
    }
  });
  inkLine(ctx, stem, 2.6, 0.8, 0);
}

const forestBack = (): HTMLCanvasElement => baked('forestBack', BW, BH, (ctx) => {
  sky(ctx, [[0, '#4f6a3c'], [0.3, '#a9b25a'], [0.52, '#f0d488'], [0.68, '#c79a55'], [1, '#6b4a2a']]);
  const rng = seeded(12);
  dab(ctx, 1500, 560, 760, '255,240,180', 0.75);
  for (let i = 0; i < 26; i++) {
    const x = rng() * BW;
    const w = 16 + rng() * 60;
    const far = rng();
    const col = mix('#5f5a34', '#c3ab68', far * 0.8);
    softLine(ctx, [{ x, y: -20 }, { x: x + (rng() - 0.5) * 40, y: 500 }, { x: x + (rng() - 0.5) * 30, y: 880 }], w * (1.2 - far * 0.7), col, 0.85, 3);
  }
  for (let i = 0; i < 6; i++) {
    const x = 1100 + i * 190;
    const beam = ctx.createLinearGradient(0, 0, 0, 860);
    beam.addColorStop(0, 'rgba(255,243,192,0.42)');
    beam.addColorStop(1, 'rgba(255,243,192,0)');
    fillShape(ctx, [{ x, y: -10 }, { x: x + 90, y: -10 }, { x: x - 240, y: 900 }, { x: x - 460, y: 900 }], beam);
  }
  for (let i = 0; i < 60; i++) dab(ctx, rng() * BW, rng() * 420, 40 + rng() * 90, rng() < 0.5 ? '64,92,40' : '150,170,70', 0.4);
});

const forestFloor = (): HTMLCanvasElement => baked('forestFloor', BW, BH, (ctx) => {
  const rng = seeded(33);
  const [gy, ink] = [900, 0.5];
  for (let i = 0; i < 15; i++) fern(ctx, 40 + i * 172 + rng() * 60, gy + 30, 200 + rng() * 210, (rng() < 0.5 ? -1 : 1) * (90 + rng() * 130), mix('#2f4a22', '#5c7a34', rng()), mix('#6d8f3a', '#a8b84e', rng()));
  const edge = Array.from({ length: 52 }, (_, i) => ({ x: i * 50, y: gy + 12 * Math.sin(i * 0.7) + 8 * Math.sin(i * 1.9) }));
  const ground = [...edge, { x: BW + 60, y: BH }, { x: 0, y: BH }];
  washed(ctx, ground, [[0, '#8f8a3e'], [0.12, '#6e5a2c'], [0.5, '#4a3219'], [1, '#22150b']], 3, 0, () => {
    for (let i = 0; i < 170; i++) dab(ctx, rng() * BW, gy + 20 + rng() * 440, 14 + rng() * 44, rng() < 0.55 ? '150,150,60' : '30,18,8', 0.3);
    hatch(ctx, ground, 0.1, 13, 0.3, 4, '#1e1208');
  });
  for (let i = 0; i < 90; i++) {
    const [x, y, s, a] = [rng() * BW, gy + 34 + rng() * 380, 16 + rng() * 26, rng() * Math.PI];
    const c = ['#c8742c', '#e0a03a', '#9c4a22', '#b98d40'][Math.floor(rng() * 4)]!;
    const [co, si] = [Math.cos(a), Math.sin(a) * 0.5];
    const leaf = smoothLoop([[-1, 0], [-0.4, -0.42], [0.3, -0.36], [1, 0], [0.3, 0.36], [-0.4, 0.42]].map(([u, v]) => ({ x: x + s * (u! * co - v! * si * 1.6), y: y + s * (u! * si + v! * co * 0.6) })), 4);
    washed(ctx, leaf, [[0, mix(c, '#ffe0a0', 0.35)], [1, c]], 1.8, 0);
    inkLine(ctx, [{ x: x - s * co, y: y - s * si }, { x: x + s * co, y: y + s * si }], 1.4, ink, 0);
  }
  for (let i = 0; i < 80; i++) {
    const x = rng() * BW;
    leafBlade(ctx, x, gy + 16 + rng() * 22, 26 + rng() * 54, (rng() - 0.5) * 50, 7, '#5a7030', '#a6b450', 0.4);
  }
});

/** The toad's woodland; its ground line is at world y 790. `dusk` 0 .. 1 dims it. */
export function forest(ctx: CanvasRenderingContext2D, cam: Pan, dusk = 0): void {
  lay(ctx, forestBack(), cam, 0.35);
  lay(ctx, forestFloor(), cam, 1);
  tintAll(ctx, dusk);
}

function tintAll(ctx: CanvasRenderingContext2D, dusk: number): void {
  if (dusk <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = dusk;
  ctx.fillStyle = '#4a5a96';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

const pondBack = (): HTMLCanvasElement => baked('pondBack', BW, BH, (ctx) => {
  sky(ctx, [[0, '#8fc6c0'], [0.3, '#cfe6bf'], [0.42, '#f4efc0'], [0.46, '#7fae7a'], [0.7, '#3f7f72'], [1, '#1d4a48']]);
  const rng = seeded(71);
  dab(ctx, 1700, 380, 700, '255,250,205', 0.8);
  for (let i = 0; i < 46; i++) dab(ctx, rng() * BW, 520 + rng() * 110, 60 + rng() * 80, rng() < 0.5 ? '70,120,62' : '120,158,72', 0.75);
  for (let i = 0; i < 90; i++) {
    const [x, y] = [rng() * BW, 650 + rng() * 330];
    softLine(ctx, [{ x, y }, { x: x + 50 + rng() * 170, y: y + 2 }], 5, rng() < 0.6 ? '#e2f4d0' : '#24605a', 0.4, 2);
  }
  for (let i = 0; i < 11; i++) {
    const [x, y, r] = [rng() * BW, 700 + rng() * 170, 60 + rng() * 80];
    const pad = [{ x, y }, ...oval(x, y, r, r * 0.24, 0, 30).slice(1, -1)];
    washed(ctx, pad, [[0, '#a8cc5c'], [1, '#4e8038']], 2.4, 0);
  }
});

const pondBank = (): HTMLCanvasElement => baked('pondBank', BW, BH, (ctx) => {
  const rng = seeded(83);
  const gy = 910;
  for (let i = 0; i < 74; i++) leafBlade(ctx, rng() * BW, gy + 30, 260 + rng() * 520, (rng() - 0.5) * 240, 16 + rng() * 16, mix('#2f5a2a', '#4f8034', rng()), mix('#7fae44', '#bcd466', rng()));
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 290 + rng() * 80;
    const top = 330 + rng() * 170;
    softLine(ctx, [{ x, y: gy }, { x: x + 14, y: top }], 9, '#4a6a2a', 1, 1);
    washed(ctx, oval(x + 14, top, 17, 72, 0.04), [[0, '#a4683a'], [1, '#5a3218']], 2.6, 0, () => softLine(ctx, [{ x: x + 8, y: top - 50 }, { x: x + 9, y: top + 46 }], 8, '#e0a870', 0.6, 3));
  }
  const edge = Array.from({ length: 52 }, (_, i) => ({ x: i * 50, y: gy + 9 * Math.sin(i * 0.6) + 7 * Math.sin(i * 1.7) }));
  const ground = [...edge, { x: BW + 60, y: BH }, { x: 0, y: BH }];
  washed(ctx, ground, [[0, '#a2b04a'], [0.1, '#6f8a34'], [0.45, '#4a5a26'], [1, '#1c2810']], 3, 0, () => {
    for (let i = 0; i < 180; i++) dab(ctx, rng() * BW, gy + 14 + rng() * 440, 14 + rng() * 46, rng() < 0.5 ? '176,190,80' : '26,38,12', 0.3);
    hatch(ctx, ground, 0.08, 12, 0.28, 9, '#18220c');
  });
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [rng() * BW, gy + 50 + rng() * 330, 12 + rng() * 30];
    washed(ctx, oval(x, y, r * 1.3, r * 0.75, rng() - 0.5), [[0, '#d2cdb4'], [1, '#7a7660']], 2, 0);
  }
  for (let i = 0; i < 150; i++) leafBlade(ctx, rng() * BW, gy + 14 + rng() * 26, 26 + rng() * 56, (rng() - 0.5) * 46, 7, '#54783a', '#a9c858', 0.4);
});

/** The frogs' pond margin; its ground line is at world y 800. */
export function pond(ctx: CanvasRenderingContext2D, cam: Pan, dusk = 0): void {
  lay(ctx, pondBack(), cam, 0.35);
  lay(ctx, pondBank(), cam, 1);
  tintAll(ctx, dusk);
}

function bottle(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, juice: string): void {
  const s = smoothLoop([{ x: x - w * 0.18, y: y - h }, { x: x + w * 0.18, y: y - h }, { x: x + w * 0.2, y: y - h * 0.66 }, { x: x + w * 0.5, y: y - h * 0.4 }, { x: x + w * 0.5, y }, { x: x - w * 0.5, y }, { x: x - w * 0.5, y: y - h * 0.4 }, { x: x - w * 0.2, y: y - h * 0.66 }], 4);
  washed(ctx, s, [[0, '#dff0ea'], [0.52, '#c2ddd6'], [0.54, juice], [1, mix(juice, '#1a2030', 0.35)]], 2.6, 0, () => softLine(ctx, [{ x: x - w * 0.34, y: y - h * 0.36 }, { x: x - w * 0.34, y: y - 8 }], w * 0.12, '#ffffff', 0.7, 2));
  fillShape(ctx, [{ x: x - w * 0.24, y: y - h - 12 }, { x: x + w * 0.24, y: y - h - 12 }, { x: x + w * 0.2, y: y - h + 8 }, { x: x - w * 0.2, y: y - h + 8 }], '#7a5230');
}

const labBack = (): HTMLCanvasElement => baked('labBack', BW, BH, (ctx) => {
  sky(ctx, [[0, '#6f8f86'], [0.55, '#a9c0a8'], [0.7, '#c8cfae'], [1, '#8a7a58']]);
  const rng = seeded(5);
  for (let x = 0; x < BW; x += 104) for (let y = 480; y < 960; y += 62) {
    ctx.fillStyle = mix('#a8c4b4', '#c4d8c2', rng());
    ctx.fillRect(x + 2 + ((y / 62) % 2 < 1 ? 52 : 0), y, 100, 58);
  }
  // The window, and its light.
  const win: Pt[] = [{ x: 1560, y: 170 }, { x: 2130, y: 170 }, { x: 2130, y: 690 }, { x: 1560, y: 690 }];
  washed(ctx, win, [[0, '#cfeaf2'], [1, '#fff6cf']], 5, 0, () => {
    for (let i = 0; i < 14; i++) dab(ctx, 1560 + rng() * 570, 560 + rng() * 130, 50 + rng() * 50, '120,160,90', 0.7);
  });
  for (const [a, b] of [[{ x: 1845, y: 170 }, { x: 1845, y: 690 }], [{ x: 1560, y: 430 }, { x: 2130, y: 430 }]] as const) softLine(ctx, [a, b], 20, '#f0ead6', 1, 1);
  inkLine(ctx, win, 14, 0.9, 0, true, '#e8e0c8');
  dab(ctx, 1840, 430, 640, '255,248,210', 0.4);
  // Shelves of bottles.
  for (const y of [380, 640]) {
    for (let i = 0; i < 11; i++) bottle(ctx, 210 + i * 116 + rng() * 20, y, 64 + rng() * 26, 104 + rng() * 70, ['#d8783a', '#5aa07a', '#c9a040', '#7a6ab0', '#4e8ab0'][Math.floor(rng() * 5)]!);
    washed(ctx, [{ x: 130, y }, { x: 1450, y }, { x: 1450, y: y + 26 }, { x: 130, y: y + 26 }], [[0, '#b88a54'], [1, '#6e4a26']], 3, 0);
  }
  hatch(ctx, [{ x: 0, y: 0 }, { x: 1500, y: 0 }, { x: 1500, y: 900 }, { x: 0, y: 900 }], 0.7, 26, 0.1, 6, '#20342c');
});

const labTable = (): HTMLCanvasElement => baked('labTable', BW, BH, (ctx) => {
  const gy = 900;
  const top = [{ x: 0, y: gy }, { x: BW, y: gy }, { x: BW, y: BH }, { x: 0, y: BH }];
  washed(ctx, top, [[0, '#d8a868'], [0.08, '#b27c42'], [1, '#5c3818']], 4, 0, () => {
    const rng = seeded(44);
    for (let i = 0; i < 70; i++) {
      const [x, y] = [rng() * BW, gy + 14 + rng() * 440];
      softLine(ctx, cubic({ x, y }, { x: x + 120, y: y - 6 }, { x: x + 260, y: y + 8 }, { x: x + 420, y }), 5, rng() < 0.5 ? '#7a4c22' : '#e8bc7c', 0.4, 2);
    }
    softLine(ctx, [{ x: 0, y: gy + 6 }, { x: BW, y: gy + 6 }], 9, '#ffe0a8', 0.7, 3);
  });
});

/** The 1960s lab; the table's back edge is at world y 760. */
export function lab(ctx: CanvasRenderingContext2D, cam: Pan, dusk = 0): void {
  lay(ctx, labBack(), cam, 0.4);
  lay(ctx, labTable(), cam, 1);
  tintAll(ctx, dusk);
}
