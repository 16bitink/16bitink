import { makeDraw, pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { drawCobra, headBackOf, headBaseOf, LOW, mixCobra, REARED, STRIKE, type CobraPose } from './cobraArt';
import { CROUCH, DODGE, drawHead, drawMongoose, LUNGE, mixPose, type MonPose, mouthOf, posed, RUN, WARY } from './mongooseArt';
import { groundShadow } from './paint';
import {
  backOffAt, CUT, dashAt, dodgeAt, jawAt, lowAt, lungeAt, punchAt, standoffAt, strikeAt, winkAt, wrap,
} from './story';

/** The painted grounds, baked once (render.ts). */
export interface Grounds {
  readonly day: HTMLCanvasElement;
  readonly cool: HTMLCanvasElement;
  readonly gold: HTMLCanvasElement;
}

const MON_SEED = 5;
const drawOf = (ctx: CanvasRenderingContext2D, boil: number): ReturnType<typeof makeDraw> => makeDraw(ctx, 100 + boil, boil, 0);

/** Draws `paint` at (x, y), `s` times its own size; a negative `s` mirrors it (faces left). */
function at(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, paint: () => void): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, Math.abs(s));
  paint();
  ctx.restore();
}

function zoomAbout(ctx: CanvasRenderingContext2D, c: Pt, k: number): void {
  ctx.translate(c.x, c.y);
  ctx.scale(k, k);
  ctx.translate(-c.x, -c.y);
}

/** A local point of an animal drawn at (x, y) × s, on screen. */
const onScreen = (x: number, y: number, s: number, p: Pt): Pt => pt(x + s * p.x, y + Math.abs(s) * p.y);

// ---------------------------------------------------------------- the standoff (frame 1 and the bets)

export const STANDOFF = { cobra: pt(210, 1300), cobraScale: 1.35, mongoose: pt(772, 1300), mongooseScale: -1.35 } as const;

export function drawStandoff(ctx: CanvasRenderingContext2D, g: Grounds, t: number, boil: number): void {
  const s = standoffAt(t);
  const d = drawOf(ctx, boil);
  ctx.save();
  zoomAbout(ctx, pt(540, 1060), s.zoom);
  ctx.drawImage(g.day, 0, 0);
  groundShadow(ctx, STANDOFF.cobra.x + 10, STANDOFF.cobra.y - 4, 250, 38, 0.4);
  groundShadow(ctx, STANDOFF.mongoose.x - 40, STANDOFF.mongoose.y - 2, 170, 18, 0.4);
  const cobra: CobraPose = { ...REARED, hood: pt(REARED.hood.x + s.sway, REARED.hood.y + s.bob), lean: REARED.lean + s.sway * 0.004, spread: s.spread, tongue: s.tongue };
  at(ctx, STANDOFF.cobra.x, STANDOFF.cobra.y, STANDOFF.cobraScale, () => drawCobra(d, cobra));
  const mon = posed(CROUCH, { head: pt(CROUCH.head.x + 3 * s.weave, CROUCH.head.y - 4 * Math.abs(s.weave)), tilt: CROUCH.tilt + 0.04 * s.weave, fluff: CROUCH.fluff + s.fluff });
  at(ctx, STANDOFF.mongoose.x, STANDOFF.mongoose.y, STANDOFF.mongooseScale, () => drawMongoose(d, mon, MON_SEED));
  ctx.restore();
}

// ---------------------------------------------------------------- the fight

const FIGHT = { cobra: pt(210, 1300), cobraScale: 1.35, mongoose: pt(820, 1300), mongooseScale: -1.15 } as const;
/** Strikes come down and forward at where the mongoose's head was. */
const FIGHT_STRIKE: CobraPose = { ...STRIKE, hood: pt(219, -332), lean: 0.5, nod: 0.8, spread: 0.55 };
const FIGHT_LOW: CobraPose = { ...LOW, hood: pt(184, -310), lean: 0.4, nod: 0.35, spread: 0.6 };
const BITE: MonPose = posed(LUNGE, { jaw: 0.42 });

function cobraInFight(t: number): CobraPose {
  const u = wrap(t);
  const sway: CobraPose = { ...REARED, hood: pt(REARED.hood.x + 8 * Math.sin(u * 2.4), REARED.hood.y + 4 * Math.sin(u * 4.8)) };
  return mixCobra(mixCobra(sway, FIGHT_STRIKE, strikeAt(t)), FIGHT_LOW, lowAt(t));
}

/** Where the mongoose's root must be for its mouth to close on the low cobra's head. */
function biteRoot(): Pt {
  const hb = onScreen(FIGHT.cobra.x, FIGHT.cobra.y, FIGHT.cobraScale, headBackOf(FIGHT_LOW));
  const m = mouthOf(BITE);
  return pt(hb.x - FIGHT.mongooseScale * m.x, hb.y - Math.abs(FIGHT.mongooseScale) * m.y);
}

/** Speed lines trailing a strike, straight back from the head along the way it came. */
function strikeArcs(d: ReturnType<typeof makeDraw>, k: number): void {
  if (k < 0.3) return;
  const rest = onScreen(FIGHT.cobra.x, FIGHT.cobra.y, FIGHT.cobraScale, headBaseOf(REARED));
  const now = onScreen(FIGHT.cobra.x, FIGHT.cobra.y, FIGHT.cobraScale, headBaseOf(mixCobra(REARED, FIGHT_STRIKE, k)));
  const len = Math.hypot(now.x - rest.x, now.y - rest.y) || 1;
  const dir = pt((now.x - rest.x) / len, (now.y - rest.y) / len);
  const n = pt(-dir.y, dir.x);
  for (let i = 0; i < 4; i++) {
    const off = (i - 1.5) * 34;
    const a = pt(now.x - dir.x * 10 + n.x * off, now.y - dir.y * 10 + n.y * off + 40);
    const b = pt(a.x - dir.x * (70 + 30 * (i % 2)), a.y - dir.y * (70 + 30 * (i % 2)));
    d.pen.stroke([a, pt((a.x + b.x) / 2, (a.y + b.y) / 2), b], 6, '#2a1d10', 0.65 * k);
  }
}

/** Arcs over the mongoose's back as it springs away. */
function dodgeArcs(d: ReturnType<typeof makeDraw>, root: Pt, k: number): void {
  if (k < 0.2) return;
  for (let i = 0; i < 3; i++) {
    const r = 150 + i * 34;
    const c = pt(root.x - 60, root.y - 60);
    const arc = Array.from({ length: 9 }, (_, j) => {
      const a = Math.PI * (1.05 + 0.32 * (j / 8)) + i * 0.06;
      return pt(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.8);
    });
    d.pen.stroke(arc, 4 - i, '#2a1d10', 0.5 * k);
  }
}

/** The bite landing: short ink strokes bursting round it, no blood. */
function impact(d: ReturnType<typeof makeDraw>, c: Pt, k: number): void {
  if (k <= 0) return;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const r0 = 60 + 10 * (i % 2);
    const r1 = r0 + 40 + 30 * k;
    d.pen.stroke([pt(c.x + Math.cos(a) * r0, c.y + Math.sin(a) * r0), pt(c.x + Math.cos(a) * r1, c.y + Math.sin(a) * r1)], 4, '#1d150c', 0.8 * k);
  }
}

export function drawFight(ctx: CanvasRenderingContext2D, g: Grounds, t: number, boil: number): void {
  const u = wrap(t);
  const d = drawOf(ctx, boil);
  const cobra = cobraInFight(t);
  const dodge = dodgeAt(t);
  const lunge = lungeAt(t);
  const home = pt(FIGHT.mongoose.x + 14 * Math.sin(u * 2.2), FIGHT.mongoose.y);
  const shift = (dodge.i === 1 ? 120 : 150) * dodge.k;
  const hop = pt(home.x + shift, home.y);
  const bite = biteRoot();
  const arc = Math.sin(lunge * Math.PI) * 80;
  const root = lunge > 0 ? pt(hop.x + (bite.x - hop.x) * lunge, hop.y + (bite.y - hop.y) * lunge - arc) : hop;
  const crouch = posed(CROUCH, { fluff: 1.45, head: pt(CROUCH.head.x + 4 * Math.sin(u * 3), CROUCH.head.y) });
  let mon = mixPose(crouch, DODGE, dodge.k);
  if (lunge > 0) mon = posed(mixPose(crouch, LUNGE, Math.min(1, lunge * 1.4)), { jaw: jawAt(t) * Math.min(1, lunge * 3) });
  const punch = punchAt(t);
  const target = onScreen(FIGHT.cobra.x, FIGHT.cobra.y, FIGHT.cobraScale, headBackOf(FIGHT_LOW));
  ctx.save();
  zoomAbout(ctx, target, 1 + 0.2 * punch);
  ctx.drawImage(g.day, 0, 0);
  // The camera follows the dodge a little, so the mongoose stays in frame.
  ctx.translate(-0.6 * shift, 0);
  groundShadow(ctx, FIGHT.cobra.x + 10, FIGHT.cobra.y - 4, 250, 38, 0.4);
  groundShadow(ctx, root.x - 40, FIGHT.mongoose.y - 2, 170 - 40 * Math.max(dodge.k, lunge), 18, 0.4 - 0.2 * Math.max(dodge.k, lunge));
  strikeArcs(d, strikeAt(t));
  dodgeArcs(d, root, dodge.k);
  const ms = FIGHT.mongooseScale;
  if (lunge >= 0.999) {
    // The bite: the mongoose's body and lower jaw behind the cobra's head, its skull and upper jaw over it.
    const outer = ctx.getTransform();
    const under = (): void => {
      ctx.save();
      ctx.setTransform(outer);
      at(ctx, root.x, root.y, ms, () => drawMongoose(d, mon, MON_SEED, 'under'));
      ctx.restore();
    };
    at(ctx, FIGHT.cobra.x, FIGHT.cobra.y, FIGHT.cobraScale, () => drawCobra(d, cobra, under));
    at(ctx, root.x, root.y, ms, () => drawHead(d, mon, MON_SEED + 51, 'upper'));
    impact(d, target, punch);
  } else {
    at(ctx, FIGHT.cobra.x, FIGHT.cobra.y, FIGHT.cobraScale, () => drawCobra(d, cobra));
    at(ctx, root.x, root.y, ms, () => drawMongoose(d, mon, MON_SEED));
  }
  ctx.restore();
}

// ---------------------------------------------------------------- wary

export function drawWary(ctx: CanvasRenderingContext2D, g: Grounds, t: number, boil: number): void {
  const u = wrap(t);
  const d = drawOf(ctx, boil);
  ctx.drawImage(g.cool, 0, 0);
  const cobra: CobraPose = { ...REARED, hood: pt(REARED.hood.x + 10 * Math.sin(u * 1.8), REARED.hood.y + 5 * Math.sin(u * 3.6)), tongue: u % 1.2 < 0.3 ? Math.sin(((u % 1.2) / 0.3) * Math.PI) : 0 };
  groundShadow(ctx, 150, 1296, 260, 40, 0.35);
  at(ctx, 150, 1300, 1.4, () => drawCobra(d, cobra));
  const x = 760 + 60 * backOffAt(t);
  groundShadow(ctx, x - 50, 1298, 180, 20, 0.35);
  const mon = posed(WARY, { head: pt(WARY.head.x - 12 * backOffAt(t), WARY.head.y + 2 * Math.sin(u * 3)) });
  at(ctx, x, 1300, -1.4, () => drawMongoose(d, mon, MON_SEED));
  // Cool, wary light.
  ctx.fillStyle = 'rgba(40, 60, 90, 0.12)';
  ctx.fillRect(0, 0, 1080, 1920);
}

// ---------------------------------------------------------------- speed, and a little cheating

const GATHER: MonPose = posed(RUN, { fore: pt(40, -8), foreFar: pt(20, -2), hind: pt(-70, -8), hindFar: pt(-92, -2), hip: pt(-116, -100), shoulder: pt(56, -100), arch: 22 });

export function drawCheat(ctx: CanvasRenderingContext2D, g: Grounds, t: number, boil: number): void {
  const u = wrap(t);
  const d = drawOf(ctx, boil);
  if (u < CUT.wink) {
    ctx.drawImage(g.gold, 0, 0);
    const k = dashAt(t);
    const x = -360 + 1800 * k;
    const stride = 0.5 + 0.5 * Math.sin(u * 2 * Math.PI * 7);
    const mon = mixPose(RUN, GATHER, stride);
    const y = 1290 - 14 * stride;
    for (let i = 0; i < 7; i++) {
      const ly = y - 30 - i * 30;
      const from = x - 240 - ((i * 97) % 5) * 60;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(94, 58, 18, 0.7)';
      ctx.lineWidth = 6 - (i % 3);
      ctx.beginPath();
      ctx.moveTo(from - 420, ly);
      ctx.lineTo(from, ly);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 242, 210, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(from - 300, ly + 9);
      ctx.lineTo(from - 40, ly + 9);
      ctx.stroke();
      ctx.restore();
    }
    groundShadow(ctx, x, 1292, 170, 16, 0.35);
    at(ctx, x, y, 1.3, () => drawMongoose(d, mon, MON_SEED));
    return;
  }
  // The wink, close: the ground behind soft and big.
  ctx.save();
  zoomAbout(ctx, pt(540, 1100), 1.5);
  ctx.drawImage(g.gold, 0, 0);
  ctx.restore();
  const wink = winkAt(t);
  const bob = Math.sin((u - CUT.wink) * 9) * 4 * Math.max(0, 1 - (u - CUT.wink) / 0.6);
  const mon = posed(CROUCH, { fluff: 1.2, tilt: -0.06 - 0.1 * wink, lid: wink, head: pt(CROUCH.head.x, CROUCH.head.y + bob) });
  groundShadow(ctx, 900, 1180, 380, 40, 0.3);
  at(ctx, 960, 1180, -3.1, () => drawMongoose(d, mon, MON_SEED));
  if (wink > 0.3) {
    // A little sparkle at the shut eye's corner: the wink.
    const eye = onScreen(960, 1180, -3.1, pt(mon.head.x + 20, mon.head.y - 9));
    const c = pt(eye.x - 70, eye.y - 70);
    const r = 34 * wink;
    ctx.save();
    ctx.fillStyle = '#fff6d8';
    ctx.strokeStyle = '#3a2a10';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.32;
      ctx.lineTo(c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
