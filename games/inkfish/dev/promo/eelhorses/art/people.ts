import type { Pt } from '../../../../src/art/pen';
import { boiled } from '../../alvin/art/draw';
import type { Person } from '../../monkseal/art/researcher';
import { face, stroke } from '../../monkseal/art/researcherHead';
import { smoothPath } from '../../monkseal/paths';
import { dab, mix, path, smoothLoop, softLine, taper } from '../../seal/art/paint';

/**
 * The people: the explorer of 1800 (from the hips up, a dark tailcoat over a
 * buff waistcoat, a high white collar and cravat, a top hat, a notebook held
 * open, the researcher's painted face from ../../monkseal), and the
 * fishermen on the far bank as dusk silhouettes, straw hats, long reeds.
 * The explorer's own units: the head 100 tall at 0,0.
 */

export interface Explorer {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  /** -1 looking left .. 1 looking right. */
  readonly turn: number;
  readonly mood: Person['mood'];
  readonly blink: number;
  /** 0 .. 1: the pencil's scribble. */
  readonly write: number;
  readonly boil: number;
  /** 0 .. 1 darkened for the dusk. */
  readonly dim?: number;
}

const COAT = '#2c3550';
const WAISTCOAT = '#cdb184';
const SKIN = '#e2b08c';
const HAIR = '#5a3a22';

function coat(ctx: CanvasRenderingContext2D, boil: number): void {
  const dark = mix(COAT, '#000000', 0.55);
  const body = smoothLoop([
    { x: -30, y: 66 }, { x: -86, y: 84 }, { x: -110, y: 116 }, { x: -100, y: 220 }, { x: -82, y: 310 }, { x: -96, y: 380 }, { x: -112, y: 432 }, { x: 0, y: 440 }, { x: 112, y: 432 }, { x: 96, y: 380 }, { x: 82, y: 310 }, { x: 100, y: 220 }, { x: 110, y: 116 }, { x: 86, y: 84 }, { x: 30, y: 66 }, { x: 0, y: 80 },
  ], 5);
  path(ctx, body);
  const g = ctx.createLinearGradient(-120, 60, 120, 360);
  g.addColorStop(0, mix(COAT, '#ffffff', 0.22));
  g.addColorStop(0.5, COAT);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // The buff waistcoat in the coat's opening, buttoned.
  const vest = [{ x: -40, y: 90 }, { x: 40, y: 90 }, { x: 34, y: 300 }, { x: 0, y: 320 }, { x: -34, y: 300 }];
  path(ctx, smoothLoop(vest, 3));
  const v = ctx.createLinearGradient(-40, 90, 40, 320);
  v.addColorStop(0, mix(WAISTCOAT, '#ffffff', 0.3));
  v.addColorStop(1, mix(WAISTCOAT, '#000000', 0.35));
  ctx.fillStyle = v;
  ctx.fill();
  stroke(ctx, 1.2);
  for (const y of [150, 190, 230, 270]) {
    ctx.beginPath();
    ctx.arc(2, y, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = '#6b5232';
    ctx.fill();
  }
  // The lapels, turned back.
  for (const s of [-1, 1]) {
    const lapel = smoothLoop([{ x: s * 30, y: 70 }, { x: s * 72, y: 92 }, { x: s * 62, y: 170 }, { x: s * 40, y: 300 }, { x: s * 34, y: 160 }], 4);
    path(ctx, lapel);
    ctx.fillStyle = mix(COAT, '#ffffff', s < 0 ? 0.16 : 0.05);
    ctx.fill();
    stroke(ctx, 1.4);
  }
  // Light from the upper left: a sheen on the near shoulder and chest, the far side and the waist in shade, folds where the coat pulls.
  dab(ctx, -70, 130, 60, '190,200,235', 0.28);
  dab(ctx, -40, 220, 50, '190,200,235', 0.12);
  dab(ctx, 85, 260, 110, '0,0,0', 0.45);
  softLine(ctx, [{ x: -100, y: 130 }, { x: -92, y: 240 }, { x: -78, y: 320 }], 18, '#05070e', 0.45, 6);
  softLine(ctx, [{ x: 100, y: 130 }, { x: 90, y: 240 }, { x: 78, y: 320 }], 26, '#05070e', 0.55, 6);
  for (const [x0, y0, x1, y1] of [[-80, 300, -40, 316], [44, 318, 84, 296], [-60, 100, -78, 150], [62, 100, 80, 150]] as const) softLine(ctx, [{ x: x0, y: y0 }, { x: x1, y: y1 }], 4, '#0a0d18', 0.6, 3);
  // The tails' split below the waist.
  softLine(ctx, [{ x: -6, y: 340 }, { x: 0, y: 440 }], 5, '#0a0d18', 0.8, 2);
  ctx.restore();
  path(ctx, boiled(body, boil, 0.6, 2));
  stroke(ctx, 1.8);
  // The high white collar and the cravat tied under the chin.
  const collar = smoothLoop([{ x: -34, y: 40 }, { x: 34, y: 40 }, { x: 40, y: 78 }, { x: 0, y: 92 }, { x: -40, y: 78 }], 4);
  path(ctx, collar);
  ctx.fillStyle = '#f3eee2';
  ctx.fill();
  stroke(ctx, 1.4);
  path(ctx, smoothLoop([{ x: -18, y: 76 }, { x: 18, y: 76 }, { x: 24, y: 112 }, { x: 0, y: 124 }, { x: -24, y: 112 }], 4));
  ctx.fillStyle = '#ebe4d4';
  ctx.fill();
  stroke(ctx, 1.2);
  softLine(ctx, [{ x: -10, y: 84 }, { x: 0, y: 110 }, { x: 10, y: 84 }], 3, '#b9ae98', 0.8, 2);
}

function hair(ctx: CanvasRenderingContext2D): void {
  // Brown hair, tousled forward over the temples, sideburns down the cheeks.
  for (const s of [-1, 1]) {
    path(ctx, smoothLoop([{ x: s * 34, y: -40 }, { x: s * 44, y: -16 }, { x: s * 40, y: 14 }, { x: s * 34, y: 18 }, { x: s * 33, y: -14 }], 4));
    ctx.fillStyle = HAIR;
    ctx.fill();
    for (let i = 0; i < 5; i++) taper(ctx, [{ x: s * (36 + i), y: -36 }, { x: s * (40 + i * 0.5), y: -10 + i * 4 }], 1.6, 0.4, mix(HAIR, '#000000', 0.4), 0.7);
  }
  const fringe = smoothLoop([{ x: -38, y: -40 }, { x: -20, y: -50 }, { x: 10, y: -50 }, { x: 38, y: -40 }, { x: 26, y: -28 }, { x: 8, y: -36 }, { x: -12, y: -28 }, { x: -30, y: -32 }], 4);
  path(ctx, fringe);
  ctx.fillStyle = HAIR;
  ctx.fill();
  stroke(ctx, 1.1);
}

function hat(ctx: CanvasRenderingContext2D, turn: number): void {
  const t = turn * 4;
  const crown = smoothLoop([{ x: -34 + t, y: -44 }, { x: -38 + t, y: -132 }, { x: 0 + t, y: -140 }, { x: 40 + t, y: -132 }, { x: 36 + t, y: -44 }], 3);
  path(ctx, crown);
  const g = ctx.createLinearGradient(-40, 0, 40, 0);
  g.addColorStop(0, '#4a4658');
  g.addColorStop(0.35, '#26232f');
  g.addColorStop(1, '#0d0c12');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  softLine(ctx, [{ x: -36 + t, y: -60 }, { x: 38 + t, y: -60 }], 12, '#6b5a3a', 0.8, 3);
  softLine(ctx, [{ x: -20 + t, y: -128 }, { x: -24 + t, y: -70 }], 6, '#8a87a0', 0.4, 4);
  ctx.restore();
  path(ctx, crown);
  stroke(ctx, 1.6);
  const brim = smoothLoop([{ x: -62 + t, y: -44 }, { x: -40 + t, y: -54 }, { x: 40 + t, y: -54 }, { x: 64 + t, y: -44 }, { x: 40 + t, y: -32 }, { x: -40 + t, y: -32 }], 5);
  path(ctx, brim);
  ctx.fillStyle = '#1a1820';
  ctx.fill();
  stroke(ctx, 1.6);
}

const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
const unit = (v: Pt): Pt => {
  const l = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / l, y: v.y / l };
};
const at = (p: Pt, d: Pt, k: number): Pt => ({ x: p.x + d.x * k, y: p.y + d.y * k });

/**
 * A tailcoat sleeve bent at the elbow: a full upper arm, a rounded elbow
 * on the outside, the crease on the inside, the forearm narrowing to a
 * white shirt cuff; lit from the upper left. Returns the wrist's direction.
 */
function sleeve(ctx: CanvasRenderingContext2D, sh: Pt, el: Pt, wr: Pt, side: 1 | -1, boil: number): Pt {
  const u = unit(sub(el, sh));
  const f = unit(sub(wr, el));
  const nu = { x: -u.y, y: u.x };
  const nf = { x: -f.y, y: f.x };
  // Which normal points away from the body (outward round the bend).
  const out = (n: Pt): Pt => (n.x * side >= 0 ? n : { x: -n.x, y: -n.y });
  const [ou, of] = [out(nu), out(nf)];
  const bis = unit({ x: ou.x + of.x, y: ou.y + of.y });
  const outer = [at(sh, ou, 23), at(at(el, ou, 22), u, -14), at(el, bis, 23), at(at(el, of, 20), f, 14), at(wr, of, 17)];
  const inner = [at(wr, of, -17), at(at(el, of, -18), f, 22), at(el, bis, -12), at(at(el, ou, -19), u, -24), at(sh, ou, -20)];
  const shape = smoothLoop([...outer, ...inner], 5);
  path(ctx, shape);
  const g = ctx.createLinearGradient(el.x - 60, el.y - 80, el.x + 60, el.y + 60);
  g.addColorStop(0, mix(COAT, '#ffffff', 0.25));
  g.addColorStop(0.5, COAT);
  g.addColorStop(1, mix(COAT, '#000000', 0.6));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // The shade under the arm, a light along the top, folds at the crease.
  softLine(ctx, [at(sh, ou, -22), at(el, bis, -10), at(wr, of, -16)], 16, '#05070e', 0.55, 5);
  softLine(ctx, [at(sh, ou, 18), at(el, bis, 18), at(wr, of, 12)], 10, '#9aa4c8', 0.3, 5);
  for (const k of [-1, 0, 1]) softLine(ctx, [at(at(el, bis, -14), f, 8 + k * 9), at(at(el, bis, 6), f, 2 + k * 12)], 3, '#05070e', 0.55, 2);
  ctx.restore();
  path(ctx, boiled(shape, boil, 0.5, side * 7));
  stroke(ctx, 1.6);
  // The coat's turned-back cuff and the shirt's white cuff showing past it.
  const c0 = at(wr, f, -12);
  path(ctx, smoothLoop([at(c0, of, 19), at(at(c0, of, 19), f, 12), at(at(wr, of, -19), f, 0), at(c0, of, -19)], 3));
  ctx.fillStyle = mix(COAT, '#ffffff', 0.12);
  ctx.fill();
  stroke(ctx, 1.3);
  ctx.beginPath();
  ctx.ellipse(wr.x + f.x * 6, wr.y + f.y * 6, 10, 17, Math.atan2(f.y, f.x), 0, Math.PI * 2);
  ctx.fillStyle = '#f1ece0';
  ctx.fill();
  stroke(ctx, 1.1);
  return f;
}

/** A hand: the back of it, fingers curled round an edge, the thumb over it. */
function hand(ctx: CanvasRenderingContext2D, wr: Pt, f: Pt, side: 1 | -1, holding: 'book' | 'pencil'): void {
  const n = { x: -f.y * side, y: f.x * side };
  const base = at(wr, f, 14);
  const shape = smoothLoop([at(base, n, -16), at(at(base, n, -18), f, 22), at(at(base, n, -6), f, 36), at(at(base, n, 12), f, 32), at(at(base, n, 17), f, 12), at(base, n, 14)], 4);
  path(ctx, shape);
  const g = ctx.createRadialGradient(base.x - 6, base.y - 10, 2, base.x, base.y, 40);
  g.addColorStop(0, mix(SKIN, '#fff4e4', 0.35));
  g.addColorStop(1, mix(SKIN, '#4a2412', 0.4));
  ctx.fillStyle = g;
  ctx.fill();
  stroke(ctx, 1.3);
  // Knuckles.
  for (const k of [-8, 0, 8]) softLine(ctx, [at(at(base, n, k), f, 26), at(at(base, n, k + 2), f, 33)], 1.4, '#8a5a40', 0.8, 2);
  if (holding === 'pencil') taper(ctx, [at(at(base, n, -10), f, 20), at(at(base, n, -40), f, 52)], 5, 2, '#3a2a1a', 1);
  // The thumb.
  path(ctx, smoothLoop([at(at(base, n, -12), f, 8), at(at(base, n, -22), f, 26), at(at(base, n, -14), f, 30), at(at(base, n, -6), f, 12)], 3));
  ctx.fillStyle = SKIN;
  ctx.fill();
  stroke(ctx, 1.1);
}

function notebook(ctx: CanvasRenderingContext2D, write: number, boil: number): void {
  ctx.save();
  ctx.translate(-4, 262);
  ctx.rotate(-0.16);
  // The open notebook, two pages, tilted up to him.
  for (const s of [-1, 1]) {
    const page = [{ x: 0, y: -46 }, { x: s * 74, y: -54 }, { x: s * 78, y: 44 }, { x: 0, y: 50 }];
    path(ctx, page);
    ctx.fillStyle = s < 0 ? '#efe6cc' : '#e4d9b8';
    ctx.fill();
    stroke(ctx, 1.4);
    for (let r = 0; r < 6; r++) {
      const y = -34 + r * 12;
      const len = s < 0 || r < 3 ? 56 : r === 3 ? 56 * write : 0;
      if (len > 2) softLine(ctx, [{ x: s * 10, y }, { x: s * (10 + len * 0.5), y: y + 1.5 + Math.sin(r + boil) }, { x: s * (10 + len), y: y - 1 }], 1.4, '#5b4a3a', 0.7, 2);
    }
  }
  // A small sketch of a fish on the left page.
  ctx.beginPath();
  ctx.ellipse(-40, 30, 22, 6, -0.1, 0, Math.PI * 2);
  stroke(ctx, 1.1, '#5b4a3a');
  ctx.restore();
}

export function drawExplorer(ctx: CanvasRenderingContext2D, e: Explorer): void {
  const p: Person = { x: 0, y: 0, scale: 1, skin: SKIN, hair: HAIR, shirt: COAT, cap: COAT, style: 'ponytail', turn: e.turn, mood: e.mood, blink: e.blink, down: 0.7 };
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(e.scale, e.scale);
  // Leaning a little forward, towards the pool, from the hips.
  ctx.translate(0, 420);
  ctx.rotate(0.07);
  ctx.translate(0, -420);
  coat(ctx, e.boil);
  ctx.save();
  ctx.translate(e.turn * 6 + 4, 4);
  ctx.rotate(0.08);
  // The neck under the head.
  path(ctx, [{ x: -18, y: 30 }, { x: 18, y: 30 }, { x: 20, y: 60 }, { x: -20, y: 60 }]);
  ctx.fillStyle = mix(SKIN, '#4a2412', 0.35);
  ctx.fill();
  face(ctx, p);
  hair(ctx);
  hat(ctx, e.turn);
  ctx.restore();
  // His left arm (on our left) holds the notebook up from below; the right writes in it.
  const fl = sleeve(ctx, { x: -84, y: 120 }, { x: -112, y: 232 }, { x: -62, y: 286 }, -1, e.boil);
  notebook(ctx, e.write, e.boil);
  hand(ctx, { x: -62, y: 286 }, fl, -1, 'book');
  const scrib = Math.sin(e.write * 40) * 5;
  const wr = { x: 40 + scrib, y: 250 };
  const fr = sleeve(ctx, { x: 84, y: 120 }, { x: 116, y: 222 }, wr, 1, e.boil);
  hand(ctx, wr, fr, 1, 'pencil');
  if (e.dim) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(20,16,34,${e.dim})`;
    ctx.fillRect(-200, -200, 400, 700);
  }
  ctx.restore();
}

/** A fisherman on the far bank, a dusk silhouette in a straw hat, waving a long reed. `wave` in radians. */
export function drawFisherman(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, wave: number, face: 1 | -1, colour: string, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * face, s);
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Legs, wide apart, and the body.
  ctx.lineWidth = 11;
  for (const dx of [-12, 14]) {
    ctx.beginPath();
    ctx.moveTo(dx * 0.4, -70);
    ctx.lineTo(dx, 0);
    ctx.stroke();
  }
  path(ctx, smoothLoop([{ x: -16, y: -74 }, { x: -18, y: -128 }, { x: 0, y: -140 }, { x: 18, y: -128 }, { x: 16, y: -74 }], 3));
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -152, 11, 0, Math.PI * 2);
  ctx.fill();
  // The straw hat, wide and flat.
  path(ctx, smoothLoop([{ x: -26, y: -156 }, { x: -8, y: -170 }, { x: 8, y: -170 }, { x: 26, y: -156 }, { x: 0, y: -152 }], 3));
  ctx.fill();
  // Both hands on the reed, swung over the water.
  const hand = { x: -18, y: -118 };
  const tip = { x: hand.x - Math.cos(wave) * 150, y: hand.y - Math.sin(wave) * 150 };
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(10, -128);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  const reed = boiled([{ x: hand.x + Math.cos(wave) * 30, y: hand.y + Math.sin(wave) * 30 }, hand, { x: (hand.x + tip.x) / 2, y: (hand.y + tip.y) / 2 - 6 }, tip], boil, 1.2, 4);
  taper(ctx, reed, 5, 1.5, colour, 1);
  // A tuft at the reed's tip.
  for (const a of [-0.5, 0, 0.5]) taper(ctx, [tip, { x: tip.x - Math.cos(wave + a) * 22, y: tip.y - Math.sin(wave + a) * 22 }], 3, 0.5, colour, 1);
  ctx.restore();
}

