import { INK, Pen, type Pt } from '../../../src/art/pen';
import { resample, spline } from '../kraken/whale';

/** The gags' props: woollen mittens, a landing net, the red cross, the foam bib, sound rings. */

const RED = '#d8402c';
export const GOLD = '#f5c84a';

const closedCurve = (pts: readonly Pt[], n: number): Pt[] => resample(spline([...pts, pts[0]!], 10), n);

/** A knitted woollen mitten, thumb out, `size` px tall; `mirror` for the other hand. */
export function drawMitten(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rot: number, mirror: boolean, boil: number): void {
  const pen = new Pen(ctx, 1501 + boil * 977, 1.4);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(((mirror ? -1 : 1) * size) / 300, size / 300);
  const hand = closedCurve([
    { x: -72, y: 62 }, { x: -84, y: -20 }, { x: -74, y: -108 }, { x: -20, y: -156 }, { x: 40, y: -138 }, { x: 72, y: -70 }, { x: 72, y: -26 },
    { x: 108, y: -62 }, { x: 140, y: -52 }, { x: 136, y: -10 }, { x: 88, y: 46 }, { x: 70, y: 62 },
  ], 80);
  pen.fill(hand, '#fffaf0', 1);
  pen.fill(hand, '#1f8a86', 0.95);
  pen.clipped(hand, () => {
    pen.fill([{ x: -120, y: -62 }, { x: 78, y: -62 }, { x: 78, y: -8 }, { x: -120, y: -8 }], '#f6e7c2', 1);
    pen.stroke(Array.from({ length: 13 }, (_, i) => ({ x: -100 + i * 15, y: i % 2 ? -20 : -50 })), 9, '#c8452c', 1, false);
    // Rows of knit stitches.
    for (let row = 0; row < 13; row++) {
      for (let col = 0; col < 15; col++) {
        const sx = -96 + col * 17;
        const sy = -160 + row * 18;
        pen.hair([{ x: sx, y: sy }, { x: sx + 8, y: sy + 11 }, { x: sx + 16, y: sy }], 2.4, INK, 0.34);
      }
    }
  });
  pen.stroke([...hand, hand[0]!], 8, INK, 1, true);
  const cuff = closedCurve([{ x: -82, y: 58 }, { x: 0, y: 52 }, { x: 80, y: 58 }, { x: 84, y: 112 }, { x: 0, y: 122 }, { x: -86, y: 112 }], 50);
  pen.fill(cuff, '#f6e7c2', 1);
  for (let k = -4; k <= 4; k++) pen.stroke([{ x: k * 18, y: 62 }, { x: k * 19, y: 112 }], 4, INK, 0.5, false);
  pen.stroke([...cuff, cuff[0]!], 8, INK, 1, true);
  ctx.restore();
}

/** A landing net: hoop, knotted bag, long handle. (x, y) is the middle of the hoop. */
export function drawLandingNet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, sway: number, boil: number): void {
  const pen = new Pen(ctx, 1701 + boil * 977, 1.6);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(r / 300, r / 300);
  const handle = [{ x: 292, y: -16 }, { x: 900, y: -20 }, { x: 900, y: 24 }, { x: 292, y: 18 }];
  pen.fill(handle, '#fffaf0', 1);
  pen.fill(handle, '#b27a3e', 0.95);
  for (let k = 0; k < 3; k++) pen.hair([{ x: 300, y: -6 + k * 8 }, { x: 890, y: -8 + k * 9 }], 2.4, INK, 0.45);
  pen.stroke([...handle, handle[0]!], 8, INK, 1, false);
  const bag = closedCurve([{ x: -300, y: 0 }, { x: -262, y: 220 }, { x: -120 + sway, y: 410 }, { x: 40 + sway, y: 440 }, { x: 180 + sway, y: 360 }, { x: 280, y: 180 }, { x: 300, y: 0 }], 90);
  pen.fill(bag, '#f6efdc', 0.22);
  pen.clipped(bag, () => {
    for (let k = -14; k <= 14; k++) {
      pen.hair([{ x: k * 52, y: -40 }, { x: k * 52 + 220 + sway, y: 460 }], 6.5, '#fffaf0', 0.95);
      pen.hair([{ x: k * 52, y: -40 }, { x: k * 52 - 220 + sway, y: 460 }], 6.5, '#fffaf0', 0.95);
      pen.hair([{ x: k * 52 + 4, y: -40 }, { x: k * 52 + 224 + sway, y: 460 }], 2, INK, 0.7);
      pen.hair([{ x: k * 52 + 4, y: -40 }, { x: k * 52 - 216 + sway, y: 460 }], 2, INK, 0.7);
    }
  });
  pen.stroke(bag, 7, INK, 1, true);
  const hoop = Array.from({ length: 49 }, (_, i) => ({ x: 300 * Math.cos((i / 48) * 6.283), y: 74 * Math.sin((i / 48) * 6.283) }));
  pen.stroke(hoop, 30, INK, 1, false);
  pen.stroke(hoop, 17, '#c9d3d8', 1, false);
  ctx.restore();
}

/** A red cross stamped over something, `u` 0 .. 1 slamming in. */
export function drawCross(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, u: number, boil: number): void {
  if (u <= 0) return;
  const pen = new Pen(ctx, 1901 + boil * 977, 3);
  const k = size * (1.9 - 0.9 * u);
  ctx.save();
  ctx.globalAlpha = Math.min(1, u * 2);
  ctx.translate(x, y);
  const bars = [[{ x: -k, y: -k }, { x: 0, y: 10 }, { x: k, y: k }], [{ x: k, y: -k }, { x: 0, y: -8 }, { x: -k, y: k }]];
  for (const [w, c] of [[0.42, '#fffaf0'], [0.28, RED]] as const) for (const b of bars) pen.stroke(b, w * size, c, 1, false);
  ctx.restore();
}

/** The foam bib, in the whale's own units: tied round the neck, hanging down over the throat, a scalloped edge. */
export function drawBib(pen: Pen): void {
  const hem: Pt[] = [];
  const scallops = 5;
  for (let i = 0; i < scallops; i++) {
    for (let k = 0; k <= 8; k++) {
      const u = (i + k / 8) / scallops;
      hem.push({ x: 350 - 60 * Math.sin(Math.PI * u) - 52 * Math.sin((Math.PI * k) / 8), y: -212 + 520 * u });
    }
  }
  const neck = Array.from({ length: 12 }, (_, i) => ({ x: 610 - 34 * Math.sin((Math.PI * i) / 11), y: 285 - 440 * (i / 11) }));
  const shape = [...hem, ...neck];
  pen.fill(shape, '#ffffff', 1);
  pen.clipped(shape, () => {
    const c = pen.ctx;
    const g = c.createLinearGradient(600, 0, 200, 80);
    g.addColorStop(0, 'rgba(176,212,228,0.75)');
    g.addColorStop(0.35, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(176,212,228,0.45)');
    c.fillStyle = g;
    c.fillRect(0, -300, 800, 800);
    for (let i = 0; i < 60; i++) {
      const x = 200 + pen.rng() * 480;
      const y = -150 + pen.rng() * 460;
      const r = 12 + pen.rng() * 26;
      pen.hair(Array.from({ length: 9 }, (_, k) => ({ x: x + r * Math.cos(k * 0.5 + 2.6), y: y + r * Math.sin(k * 0.5 + 2.6) })), 4, '#3f7690', 0.5);
    }
  });
  new Pen(pen.ctx, 57, 1).stroke([...shape, shape[0]!], 11, INK, 1, false);
}

/** The eye shut in a contented arc, over the painted one (the whale's own units). */
export function drawHappyEye(ctx: CanvasRenderingContext2D, boil: number): void {
  const pen = new Pen(ctx, 3301 + boil * 977, 0.8);
  const lid = Array.from({ length: 20 }, (_, i) => ({ x: 706 + 24 * Math.cos((i / 20) * 6.283), y: 61 + 20 * Math.sin((i / 20) * 6.283) }));
  pen.fill(lid, '#3f4955', 1);
  // Head up, "up" on screen is +x: the arc bows that way.
  const arc = Array.from({ length: 9 }, (_, i) => ({ x: 690 + 38 * Math.sin((i / 8) * Math.PI), y: 22 + 78 * (i / 8) }));
  pen.stroke(arc, 22, '#f4f8fa', 1, false);
  pen.stroke(arc, 12, INK, 1, false);
}

/** The call: rings of sound spreading from (x, y), each at its own age. */
export function drawSoundRings(ctx: CanvasRenderingContext2D, x: number, y: number, since: number, boil: number): void {
  const pen = new Pen(ctx, 2101 + boil * 977, 3);
  for (let i = 0; i < 14; i++) {
    const age = since - i * 0.17;
    if (age < 0 || age > 1.5) continue;
    const r = 60 + 900 * age;
    const fade = Math.max(0, 1 - age / 1.5);
    const arc = Array.from({ length: 34 }, (_, k) => {
      const a = -1.15 + (2.3 * k) / 33;
      const buzz = 1 + 0.018 * Math.sin(k * 2.6 + since * 40);
      return { x: x + r * buzz * Math.cos(a), y: y + r * buzz * Math.sin(a) };
    });
    pen.stroke(arc, 26 * (0.45 + 0.55 * fade), INK, 0.75 * fade, false);
    pen.stroke(arc, 15 * (0.45 + 0.55 * fade), i % 2 ? '#fffaf0' : GOLD, fade, false);
  }
}
