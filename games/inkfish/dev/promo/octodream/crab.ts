import { ellipse, INK, Pen, type Pt } from '../../../src/art/pen';
import { BOIL_FRAMES } from '../../../src/art/textures';

/** A happy orange-red crab, front on: wide round shell, two big raised claws, eye stalks, short legs, a smile. */

const SHELL = '#e2562f';
const SHELL_DARK = '#8f2a14';
const SHELL_LIGHT = '#f59a6a';
const PAPER_FILL = '#fffaf0';

function part(pen: Pen, pts: readonly Pt[], line = 4): void {
  pen.fill(pts, PAPER_FILL, 1);
  pen.fill(pts, SHELL, 0.97);
  pen.clipped(pts, () => pen.hatch(pts, 9, 0.8, 1.2, { color: SHELL_DARK, alpha: 0.3, onlyBelow: (Math.min(...pts.map((p) => p.y)) + Math.max(...pts.map((p) => p.y))) / 2 }));
  pen.closed(pts, line, INK);
}

/** Draws the crab centred on (cx, cy), `k` the size (1 ≈ 520 px wide); `wave` raises and snaps the claws. */
export function drawHappyCrab(ctx: CanvasRenderingContext2D, cx: number, cy: number, k: number, wave: number, boil: number): void {
  const pen = new Pen(ctx, 9900 + (boil % BOIL_FRAMES) * 977, 1.1);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(k, k);
  // Short legs, three a side.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = 40 + i * 34;
      const leg: Pt[] = [{ x: s * 150, y }, { x: s * (215 + i * 10), y: y + 20 }, { x: s * (250 + i * 8), y: y + 85 }];
      pen.stroke(leg, 17, INK, 1, false);
      pen.stroke(leg, 11, SHELL, 1, false);
    }
  }
  // Arms and the big claws, raised and waving.
  for (const s of [-1, 1]) {
    const lift = 25 * wave * (s > 0 ? 1 : -1) * Math.sin(1);
    const arm: Pt[] = [{ x: s * 130, y: 0 }, { x: s * 215, y: -50 }, { x: s * 235, y: -120 + lift }];
    pen.stroke(arm, 30, INK, 1, false);
    pen.stroke(arm, 22, SHELL, 1, false);
    const cxl = s * 245;
    const cyl = -185 + lift;
    const palm = ellipse(cxl, cyl, 78, 70, 28).map((p) => ({ x: p.x, y: p.y }));
    part(pen, palm, 4.5);
    // The open pincer: a notch cut into the top, the two tips apart.
    const gap = 26 + 16 * wave;
    const notch: Pt[] = [{ x: cxl - gap * 0.5, y: cyl - 70 }, { x: cxl, y: cyl - 18 }, { x: cxl + gap * 0.5, y: cyl - 70 }];
    pen.fill(notch, '#fffaf0', 1);
    pen.stroke([...notch], 4.5, INK, 1, false);
    pen.fill(ellipse(cxl - s * 18, cyl + 8, 22, 14, 10), SHELL_LIGHT, 0.7);
  }
  // The shell.
  const shell = ellipse(0, 60, 175, 120, 40);
  part(pen, shell, 5);
  pen.clipped(shell, () => {
    pen.fill(ellipse(-50, 20, 80, 40, 20), SHELL_LIGHT, 0.55);
    for (const [x, y] of [[-90, 110], [70, 120], [20, 135], [110, 90]] as const) pen.dot(x, y, 7, SHELL_DARK, 0.6);
  });
  // Eye stalks and big eyes.
  for (const s of [-1, 1]) {
    pen.stroke([{ x: s * 48, y: -30 }, { x: s * 52, y: -90 }], 12, INK, 1, false);
    pen.stroke([{ x: s * 48, y: -30 }, { x: s * 52, y: -90 }], 6, SHELL, 1, false);
    const eye = ellipse(s * 52, -112, 30, 30, 20);
    pen.fill(eye, PAPER_FILL, 1);
    pen.closed(eye, 4, INK);
    pen.dot(s * 52 + 4, -108, 13, INK, 1);
    pen.dot(s * 52 + 9, -114, 4.5, PAPER_FILL, 1);
  }
  // A big smile and rosy cheeks.
  pen.stroke([{ x: -62, y: 70 }, { x: -30, y: 108 }, { x: 0, y: 118 }, { x: 30, y: 108 }, { x: 62, y: 70 }], 6, INK, 1, false);
  for (const s of [-1, 1]) pen.fill(ellipse(s * 98, 84, 22, 13, 14), '#ff9aa8', 0.8);
  ctx.restore();
}
