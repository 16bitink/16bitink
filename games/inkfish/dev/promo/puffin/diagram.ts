import type { Pt } from '../../../src/art/pen';
import { fillShape, inkLine, within } from '../pelican/art/ink';
import { dab, path, smoothLoop, softLine } from '../seal/art/paint';
import { paintHead } from './art/head';
import { drawFringeCutaway } from './fringe';

/**
 * The diagram inset for "It pins each fish with its tongue against tiny
 * SPINES in its mouth": the head, big, with the near side of the bill cut
 * away. Inside, the roof of the mouth carries a row of small spines pointing
 * back towards the throat; the tongue on the floor pushes a fish up against
 * them; the fish already held sit in a row along the roof, seen end-on (they
 * lie crosswise), and their tails hang out below the bill. Clean, no gore.
 */

export const PANEL = { x0: 60, x1: 1020, y0: 300, y1: 1120, r: 40 } as const;
/** The gape's place on screen and the diagram's scale (px per head unit). */
export const ORIGIN: Pt = { x: 540, y: 690 };
export const SCALE = 7;

/** The cut-away window in the bill (head frame). */
const WINDOW = smoothLoop([
  { x: 7, y: -32 }, { x: 22, y: -31 }, { x: 34, y: -24 }, { x: 44, y: -13 }, { x: 47, y: -2 }, { x: 44, y: 8 }, { x: 32, y: 15 }, { x: 18, y: 21 }, { x: 8, y: 24 },
], 4);
/** The roof of the mouth (palate) inside the window. */
const ROOF: readonly Pt[] = [{ x: 6, y: -24 }, { x: 20, y: -22 }, { x: 32, y: -16 }, { x: 43, y: -6 }];
/** Two staggered rows of small thorns along the roof. */
const SPINE_XS = Array.from({ length: 16 }, (_, i) => 8 + i * 2.2);
/** The fish held along the roof (end-on), and the one the tongue is pressing. */
const HELD = [12, 20, 38];
export const PRESSED_X = 29;
export const TONGUE_TIP: Pt = { x: 31, y: 4 };
export const SPINE_POINT: Pt = { x: 24, y: -18 };

const roofY = (x: number): number => {
  for (let i = 1; i < ROOF.length; i++) if (x <= ROOF[i]!.x) return ROOF[i - 1]!.y + ((ROOF[i]!.y - ROOF[i - 1]!.y) * (x - ROOF[i - 1]!.x)) / (ROOF[i]!.x - ROOF[i - 1]!.x);
  return ROOF[ROOF.length - 1]!.y;
};

/** A fish seen end-on: a silver oval, dark on top. */
function endOn(ctx: CanvasRenderingContext2D, c: Pt, boil: number): void {
  // A slim fish's section: a narrow upright oval (sand eels are flattened side to side), dark back, silver belly.
  const o = Array.from({ length: 17 }, (_, i) => ({ x: c.x + Math.cos((i / 16) * Math.PI * 2) * 2.3, y: c.y + Math.sin((i / 16) * Math.PI * 2) * 4.4 }));
  const g = ctx.createLinearGradient(c.x, c.y - 4.4, c.x, c.y + 4.4);
  g.addColorStop(0, '#1d3a44');
  g.addColorStop(0.35, '#3f6f7c');
  g.addColorStop(0.45, '#aebcc6');
  g.addColorStop(1, '#eef3f6');
  fillShape(ctx, o, g);
  inkLine(ctx, o, 1.2, 0.85, boil, true);
}

export interface DiagramState {
  readonly open: number;
  readonly press: number;
  readonly glow: number;
  readonly t: number;
}

/** The mouth's inside, in the head frame, clipped to the window. */
function paintInside(ctx: CanvasRenderingContext2D, s: DiagramState, boil: number): void {
  within(ctx, WINDOW, () => {
    const g = ctx.createLinearGradient(0, -30, 0, 27);
    g.addColorStop(0, '#8a3a36');
    g.addColorStop(1, '#4e1a1c');
    fillShape(ctx, WINDOW, g);
    // The palate band, pink, along the roof.
    softLine(ctx, ROOF.map((p) => ({ x: p.x, y: p.y - 5 })), 12, '#e7a0a0', 1, 4);
    // The spines: rows of small, sharp, pale hooks along the roof, pointing back (towards -x, the throat).
    if (s.glow > 0) softLine(ctx, ROOF.map((p) => ({ x: p.x, y: p.y + 1 })), 4, '#fff3b0', 0.55 * s.glow, 3);
    const thorn = (x: number, y: number, k: number): void => {
      const hook = [
        { x: x + 0.8 * k, y: y - 0.4 * k }, { x: x - 0.2 * k, y: y + 1.3 * k }, { x: x - 1.4 * k, y: y + 2.2 * k }, { x: x - 2.5 * k, y: y + 2.4 * k },
        { x: x - 1.6 * k, y: y + 1.4 * k }, { x: x - 1 * k, y: y - 0.3 * k },
      ];
      fillShape(ctx, hook, '#f3ead2');
      inkLine(ctx, hook, 0.7, 0.85, boil, true);
    };
    for (const x of SPINE_XS) thorn(x + 1.1, roofY(x + 1.1) - 2.6, 0.75);
    for (const x of SPINE_XS) thorn(x, roofY(x), 1);
    // The tongue on the floor, its tip rising to press a fish up.
    const lift = 11.5 * s.press;
    const tongue = smoothLoop([
      { x: 6, y: 25 }, { x: 8, y: 14 }, { x: 16, y: 11 }, { x: 23, y: 11 - lift * 0.6 }, { x: PRESSED_X + 2, y: 8 - lift }, { x: 37, y: 10 - lift * 0.4 }, { x: 42, y: 12 }, { x: 40, y: 22 },
    ], 5);
    const tg = ctx.createLinearGradient(0, 8 - lift, 0, 24);
    tg.addColorStop(0, '#f4a6b0');
    tg.addColorStop(1, '#c0606e');
    fillShape(ctx, tongue, tg);
    softLine(ctx, [{ x: 12, y: 13 }, { x: PRESSED_X, y: 10 - lift }, { x: 38, y: 12 - lift * 0.4 }], 2, '#ffd6dc', 0.7, 2);
    inkLine(ctx, tongue, 1.3, 0.85, boil, true);
    // The fish: the ones held under the roof, and the one riding up on the tongue.
    for (const x of HELD) endOn(ctx, { x, y: roofY(x) + 7.5 }, boil);
    endOn(ctx, { x: PRESSED_X, y: Math.max(roofY(PRESSED_X) + 7.5, 8 - lift - 4.5) }, boil);
  });
  // A red arrow under the tongue: it pushes up.
  if (s.press > 0.05 && s.press < 0.999) {
    const y0 = 24;
    const y1 = 24 - 10 * s.press;
    inkLine(ctx, [{ x: PRESSED_X + 2, y: y0 + 6 }, { x: PRESSED_X + 2, y: y1 }], 5, 1, boil, false, '#ff4a36');
    inkLine(ctx, [{ x: PRESSED_X - 1, y: y1 + 3 }, { x: PRESSED_X + 2, y: y1 }, { x: PRESSED_X + 5, y: y1 + 3 }], 5, 1, boil, false, '#ff4a36');
  }
  // The cut edge: a cream rim with hatching, so it reads as a section.
  ctx.save();
  ctx.strokeStyle = '#f3e3c0';
  ctx.lineWidth = 2.6;
  path(ctx, WINDOW);
  ctx.stroke();
  ctx.restore();
  inkLine(ctx, WINDOW, 1.6, 0.95, boil, true);
}

/** The whole inset (screen space). `drawLabel` writes a label with a leader to a head-frame point. */
export function drawDiagram(ctx: CanvasRenderingContext2D, s: DiagramState, boil: number): void {
  if (s.open <= 0) return;
  const k = 0.92 + 0.08 * s.open;
  const cx = (PANEL.x0 + PANEL.x1) / 2;
  const cy = (PANEL.y0 + PANEL.y1) / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(k, k);
  ctx.translate(-cx, -cy);
  const box = new Path2D();
  box.roundRect(PANEL.x0, PANEL.y0, PANEL.x1 - PANEL.x0, PANEL.y1 - PANEL.y0, PANEL.r);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 40;
  ctx.fillStyle = '#f4eddc';
  ctx.fill(box);
  ctx.restore();
  ctx.save();
  ctx.clip(box);
  const g = ctx.createRadialGradient(cx, cy, 100, cx, cy, 700);
  g.addColorStop(0, '#f7f1e2');
  g.addColorStop(1, '#e4d9bf');
  ctx.fillStyle = g;
  ctx.fillRect(PANEL.x0, PANEL.y0, PANEL.x1 - PANEL.x0, PANEL.y1 - PANEL.y0);
  // A faint grid, like a drawing board.
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = '#5a4a30';
  ctx.lineWidth = 1;
  for (let x = PANEL.x0; x < PANEL.x1; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, PANEL.y0);
    ctx.lineTo(x, PANEL.y1);
    ctx.stroke();
  }
  for (let y = PANEL.y0; y < PANEL.y1; y += 60) {
    ctx.beginPath();
    ctx.moveTo(PANEL.x0, y);
    ctx.lineTo(PANEL.x1, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.translate(ORIGIN.x, ORIGIN.y);
  ctx.scale(SCALE, SCALE);
  ctx.rotate(-0.04);
  const fringe = { count: 10, turn: -0.04, gape: 0, t: s.t, drag: 0, shine: 0 };
  paintHead(ctx, { gape: 0, lid: 0 }, boil, { near: (c) => drawFringeCutaway(c, { ...fringe, limit: 10 }, boil) });
  paintInside(ctx, s, boil);
  ctx.restore();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1b1a1f';
  ctx.stroke(box);
  ctx.restore();
}

/** A head-frame point of the diagram on screen. */
export function diagramPoint(p: Pt): Pt {
  const a = -0.04;
  return { x: ORIGIN.x + SCALE * (p.x * Math.cos(a) - p.y * Math.sin(a)), y: ORIGIN.y + SCALE * (p.x * Math.sin(a) + p.y * Math.cos(a)) };
}
