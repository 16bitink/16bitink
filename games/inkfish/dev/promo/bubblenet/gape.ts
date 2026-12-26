import { INK, Pen, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { resample, spline } from '../kraken/whale';

/**
 * A lunging humpback seen from straight above its open mouth: the narrow,
 * knobbly upper jaw with a curtain of baleen down each side, the huge bowl of
 * the lower jaw, the pleated throat ballooned out round it, and the dark
 * throat in the middle. Same pen, washes and colours as the side-on whale
 * (foodchain/art/humpback.ts). Local units: the lips about 1,100 across.
 */

const mirror = (pts: readonly Pt[]): Pt[] => [...pts, ...[...pts].reverse().slice(1).map((p) => ({ x: -p.x, y: p.y }))];
const curve = (pts: readonly Pt[], n: number): Pt[] => resample(spline(pts, 14), n);
/** Left hinge over the middle to the right hinge. */
const arc = (half: readonly Pt[], n = 81): Pt[] => curve(mirror(half), n);

const ROSTRUM = arc([{ x: -500, y: 10 }, { x: -455, y: -240 }, { x: -330, y: -480 }, { x: -150, y: -640 }, { x: 0, y: -680 }]);
const UPPER_LIP = arc([{ x: -425, y: 10 }, { x: -385, y: -215 }, { x: -272, y: -425 }, { x: -115, y: -560 }, { x: 0, y: -592 }]);
const CHIN = arc([{ x: -500, y: 10 }, { x: -585, y: 190 }, { x: -550, y: 410 }, { x: -390, y: 600 }, { x: -170, y: 700 }, { x: 0, y: 722 }]);
const LOWER_LIP = arc([{ x: -425, y: 10 }, { x: -508, y: 190 }, { x: -478, y: 380 }, { x: -338, y: 540 }, { x: -145, y: 628 }, { x: 0, y: 646 }]);
const POUCH = arc([{ x: -480, y: -20 }, { x: -730, y: 90 }, { x: -845, y: 400 }, { x: -700, y: 760 }, { x: -340, y: 985 }, { x: 0, y: 1040 }]);
const CAVITY: readonly Pt[] = [...UPPER_LIP, ...[...LOWER_LIP].reverse()];
const GULLET: Pt = { x: 0, y: 70 };

const lerpPt = (a: Pt, b: Pt, u: number): Pt => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });

function knob(pen: Pen, x: number, y: number, r: number): void {
  const { ctx } = pen;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.1);
  g.addColorStop(0, '#a9bccb');
  g.addColorStop(0.45, '#506174');
  g.addColorStop(1, '#16202c');
  ctx.fillStyle = 'rgba(6,12,20,0.5)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + r * 0.7, r * 1.1, r * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  pen.dot(x, y, r * 0.15, '#05080d', 0.9);
}

function paintPouch(pen: Pen): void {
  const { ctx } = pen;
  const shape = [...POUCH, ...[...CHIN].reverse()];
  pen.fill(shape, '#fffaf0', 1);
  const g = ctx.createRadialGradient(0, 260, 420, 0, 300, 900);
  g.addColorStop(0, '#dfe7ea');
  g.addColorStop(0.45, '#aebcc7');
  g.addColorStop(0.8, '#5d7286');
  g.addColorStop(1, '#22344a');
  ctx.save();
  ctx.fillStyle = g;
  pen.clipped(shape, () => {
    ctx.fillRect(-900, -100, 1800, 1200);
    for (let i = 1; i < 80; i += 2) {
      const a = CHIN[i]!;
      const b = POUCH[i]!;
      const bow = lerpPt(a, b, 0.5);
      pen.stroke([a, { x: bow.x * 1.015, y: bow.y * 1.01 }, b], 7, '#152230', 0.75, false);
      pen.hair([lerpPt(CHIN[i + 1]!, POUCH[i + 1]!, 0.04), lerpPt(CHIN[i + 1]!, POUCH[i + 1]!, 0.72)], 7, '#f2f7fa', 0.4);
    }
    pen.stipple(shape, 900, (x, y) => 0.1 + 0.5 * Math.min(1, Math.hypot(x, y - 260) / 900), 2.2, INK);
  });
  ctx.restore();
  pen.stroke(POUCH, 11, INK, 1, true);
}

function paintRim(pen: Pen, outer: readonly Pt[], inner: readonly Pt[], light: number): void {
  const { ctx } = pen;
  const shape = [...outer, ...[...inner].reverse()];
  pen.fill(shape, '#fffaf0', 1);
  pen.fill(shape, '#1b2632', 0.93);
  pen.clipped(shape, () => {
    const rng = createRng(4141);
    for (let i = 0; i < 90; i++) {
      const k = Math.floor(rng() * outer.length);
      const p = lerpPt(outer[k]!, inner[k]!, rng());
      ctx.fillStyle = rng() < 0.6 ? 'rgba(184,205,224,0.13)' : 'rgba(6,14,24,0.3)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 10 + rng() * 26, 6 + rng() * 12, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let r = 1; r <= 4; r++) pen.hair(outer.map((p, i) => lerpPt(p, inner[i]!, r * 0.07)), 4, '#dfeaf2', light * (1 - r * 0.2));
  });
  pen.stroke(outer, 10, INK, 1, true);
  pen.stroke(inner, 7, INK, 1, true);
  pen.hair(inner.map((p, i) => lerpPt(p, outer[i]!, 0.1)), 5, '#b9c8d1', 0.55);
}

function paintInside(pen: Pen): void {
  const { ctx } = pen;
  pen.clipped(CAVITY, () => {
    // The bowl of the lower jaw: rose lining in soft folds running down into the dark.
    const floor = ctx.createRadialGradient(GULLET.x, GULLET.y + 40, 60, 0, 200, 620);
    floor.addColorStop(0, '#1a0a12');
    floor.addColorStop(0.4, '#5d3140');
    floor.addColorStop(0.8, '#a5697a');
    floor.addColorStop(1, '#c58d97');
    ctx.fillStyle = floor;
    ctx.fillRect(-700, -700, 1400, 1500);
    for (let i = 2; i < 80; i += 3) {
      const p = LOWER_LIP[i]!;
      pen.stroke([p, { x: p.x * 0.6 + 8, y: GULLET.y + (p.y - GULLET.y) * 0.62 }, lerpPt(p, GULLET, 0.8)], 6, '#3a1822', 0.55, false);
      pen.hair([lerpPt(LOWER_LIP[i + 1]!, GULLET, 0.05), lerpPt(LOWER_LIP[i + 1]!, GULLET, 0.45)], 6, '#e7bcc0', 0.35);
    }
    // The tongue, a soft mound with a crease.
    const tongue = Array.from({ length: 40 }, (_, i) => ({ x: 215 * Math.cos((i / 40) * 6.283), y: 345 + 165 * Math.sin((i / 40) * 6.283) }));
    const tg = ctx.createRadialGradient(-50, 300, 20, 0, 345, 220);
    tg.addColorStop(0, '#d79aa4');
    tg.addColorStop(1, '#84485a');
    pen.clipped(tongue, () => {
      ctx.fillStyle = tg;
      ctx.fillRect(-240, 160, 480, 380);
      for (let r = 1; r <= 5; r++) pen.hair(tongue.slice(2, 19).map((p) => ({ x: p.x, y: p.y - r * 11 })), 3, '#2a0f18', 0.4 - r * 0.06);
    });
    pen.stroke([...tongue, tongue[0]!], 6, '#2a0f18', 0.8, false);
    pen.stroke([{ x: 0, y: 200 }, { x: 5, y: 320 }, { x: 0, y: 460 }], 6, '#4a2430', 0.7, false);
    // The palate: a ridged grey-rose vault with a keel.
    const palate = [...UPPER_LIP, { x: 210, y: 90 }, { x: -210, y: 90 }];
    const pg = ctx.createLinearGradient(0, -590, 0, 100);
    pg.addColorStop(0, '#b98f97');
    pg.addColorStop(0.55, '#7c4f5e');
    pg.addColorStop(1, '#1c0b13');
    pen.clipped(palate, () => {
      ctx.fillStyle = pg;
      ctx.fillRect(-520, -640, 1040, 760);
      for (let k = 0; k < 9; k++) {
        const y = -500 + k * 62;
        const w = 60 + k * 26;
        pen.hair([{ x: -w, y: y + 46 }, { x: 0, y }, { x: w, y: y + 46 }], 5, '#3a1822', 0.4);
      }
      pen.stroke([{ x: 0, y: -575 }, { x: 0, y: -300 }, { x: 0, y: 40 }], 16, '#e0bcc0', 0.5, false);
      pen.stroke([{ x: 9, y: -575 }, { x: 9, y: -300 }, { x: 8, y: 40 }], 5, '#3a1822', 0.6, false);
    });
    const dark = ctx.createRadialGradient(GULLET.x, GULLET.y, 30, GULLET.x, GULLET.y, 290);
    dark.addColorStop(0, 'rgba(5,2,5,1)');
    dark.addColorStop(0.45, 'rgba(10,4,8,0.93)');
    dark.addColorStop(1, 'rgba(14,5,10,0)');
    ctx.fillStyle = dark;
    ctx.fillRect(-400, -330, 800, 800);
  });
}

/** The two curtains of baleen, black plates with a frayed fringe, hanging in from the upper lip. */
function paintBaleen(pen: Pen): void {
  const plates = resample(UPPER_LIP, 170).map((root, i, all) => {
    const side = Math.abs(i / (all.length - 1) - 0.5) * 2;
    const len = 34 + 150 * Math.sin(Math.min(1, side * 1.15) * Math.PI * 0.62);
    const aim = { x: -root.x * 0.9, y: 150 - root.y * 0.55 };
    const n = Math.hypot(aim.x, aim.y);
    return { root, tip: { x: root.x + (aim.x / n) * len, y: root.y + (aim.y / n) * len } };
  });
  pen.fill([...plates.map((p) => p.root), ...[...plates].reverse().map((p) => p.tip)], '#0e0c0f', 0.97);
  for (const p of plates) {
    pen.hair([lerpPt(p.root, p.tip, 0.04), lerpPt(p.root, p.tip, 0.92)], 3.2, '#6d6c76', 0.35 + pen.rng() * 0.35);
    for (let b = 0; b < 3; b++) {
      const from = lerpPt(p.root, p.tip, 0.78 + pen.rng() * 0.2);
      const to = lerpPt(p.root, p.tip, 1.12 + pen.rng() * 0.16);
      pen.hair([from, { x: to.x + pen.jitter(9), y: to.y + pen.jitter(9) }], 2.2, '#a08e74', 0.75);
    }
  }
}

function paintFlipper(pen: Pen, side: 1 | -1, wave: number): void {
  const { ctx } = pen;
  ctx.save();
  ctx.scale(side, 1);
  ctx.translate(560, 430);
  ctx.rotate(0.42 + 0.08 * wave);
  const lead = Array.from({ length: 41 }, (_, i) => {
    const u = i / 40;
    return { x: 1080 * u, y: -92 * Math.sin(Math.PI * Math.min(1, u * 0.88 + 0.12)) - 22 * Math.abs(Math.sin(u * 28)) * (1 - u) - 130 * u * u };
  });
  const trail = Array.from({ length: 31 }, (_, i) => {
    const u = 1 - i / 30;
    return { x: 1080 * u, y: 85 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.15)) - 130 * u * u };
  });
  const shape = [...lead, ...trail];
  pen.fill(shape, '#fffaf0', 1);
  pen.clipped(shape, () => {
    const g = ctx.createLinearGradient(0, -120, 0, 220);
    g.addColorStop(0, '#f6f9fa');
    g.addColorStop(1, '#8fa5b5');
    ctx.fillStyle = g;
    ctx.fillRect(-20, -300, 1140, 620);
    for (let k = 1; k <= 7; k++) pen.hair(trail.map((p) => ({ x: p.x, y: p.y - k * 9 })), 3, INK, 0.34 - k * 0.035);
  });
  pen.stroke(shape, 9, INK, 1, true);
  ctx.restore();
}

/** The whale at (x, y), `k` px per local unit; `inside` draws what is in the mouth, in local units, before the baleen. */
export function drawGape(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, boil: number, wave: number, inside: () => void): void {
  const pen = new Pen(ctx, 9201 + (boil % 3) * 977, 2.2);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  paintFlipper(pen, 1, wave);
  paintFlipper(pen, -1, wave);
  paintPouch(pen);
  paintInside(pen);
  pen.clipped(CAVITY, inside);
  paintBaleen(pen);
  paintRim(pen, CHIN, LOWER_LIP, 0.3);
  paintRim(pen, ROSTRUM, UPPER_LIP, 0.4);
  const rng = createRng(6201);
  for (let i = 3; i < 78; i += 2) {
    const p = lerpPt(ROSTRUM[i]!, UPPER_LIP[i]!, 0.3 + 0.4 * rng());
    knob(pen, p.x, p.y, 13 + rng() * 9);
  }
  for (let i = 16; i < 66; i += 5) {
    const p = lerpPt(CHIN[i]!, LOWER_LIP[i]!, 0.35 + 0.3 * rng());
    knob(pen, p.x, p.y, 12 + rng() * 7);
  }
  ctx.restore();
}
