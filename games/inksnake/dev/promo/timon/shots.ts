import { pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import type { Art } from './art';
import { dust, mapCard } from './fx';
import { drawMeerkat, type MeerkatArt } from './meerkat';
import { groundShadow } from './paint';
import { breathe, drawHog, HOG_EYE, HOG_SNOUT, type HogPose, LYING, onBack, STANDING, TICK_FEET } from './paintedHog';
import { drawMon, feetForNose, headOf, type Mon, type MonKey, noseOf } from './paintedMongoose';
import {
  chewAt, CUT, dustAt, goldAt, groomAt, hogDrop, hogLie, hogWalk, hopA, hopB, lookAt, mapAt, meerkatLook, meerkatRise,
  climbPush, climbTwitch, PICK_OF, PICKS, pickJaw, sceneAt, sighAt, spaZoom, ticksAt, troopIn, troopZoom, climbZoom, wrap,
} from './story';

/** Everything baked or loaded once (render.ts). */
export interface Cast {
  readonly day: HTMLCanvasElement;
  readonly gold: HTMLCanvasElement;
  readonly far: HTMLCanvasElement;
  readonly meerkat: MeerkatArt;
  /** The painted warthog and banded mongooses (art.ts). */
  readonly art: Art;
}

/** The warthog's place in the world (the ground under its middle) and size (screen px per unit); mirrored, it faces left. */
export const HOG = { at: pt(510, 1215), s: -0.9 } as const;
/** The mongooses' size (screen px per cut-out px), facing left: a banded mongoose about a third of a warthog's length. */
const MON_S = -0.52;
/** The lookout's place on the warthog's neck (hog x). */
const B_X = 20;

/** A warthog-unit point on screen. */
const hogScreen = (q: Pt, x = HOG.at.x): Pt => pt(x + HOG.s * q.x, HOG.at.y + Math.abs(HOG.s) * q.y);

function at(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, paint: () => void): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, Math.abs(s));
  paint();
  ctx.restore();
}

function drawMonShadowed(ctx: CanvasRenderingContext2D, art: Art, m: Mon): void {
  const k = Math.abs(m.s) / 0.5;
  groundShadow(ctx, m.feet.x + m.s * -20, m.feet.y + 2, 120 * k, 13 * k, m.onHog ? 0.3 : 0.35);
  drawMon(ctx, art, m);
}

// ---------------------------------------------------------------- the grooming (frame 1, the climb, the close-ups)

/** A mongoose standing on the lying warthog's back at hog x, riding its breath; `nod` tips it about its feet, `lean` follows the back's slope less. */
function riding(hog: HogPose, key: MonKey, x: number, nod = 0, lean = 1): Mon {
  const { at: foot, slope } = onBack(x);
  return { key, feet: hogScreen(breathe(hog, foot)), s: MON_S, rot: lean * slope + nod, onHog: true };
}

/** Where the mongooses stand in the grooming picture: A nibbling at the back (frame 1's tick), B on the neck keeping a lookout. */
export function groomCast(t: number, hog: HogPose): { a: Mon; b: Mon } {
  const g = groomAt(t);
  const a = riding(hog, 'mon-pick', TICK_FEET[6]!, g.bob);
  const b = riding(hog, 'mon-stand', B_X, -0.05 * g.glance, 0.6);
  return { a, b };
}

/** The resting warthog, alive: breathing, an ear flicking, the tail swishing, twitching as a tick goes. */
function lyingHog(t: number): HogPose {
  const g = groomAt(t);
  const u = wrap(t);
  const twitch = climbTwitch(t);
  const swish = sceneAt(t) === 'groom' ? g.swish : 0.2 * Math.sin(u * 2.4 + 0.5) + 0.35 * twitch;
  const ear = sceneAt(t) === 'groom' ? g.ear : Math.max(twitch, 0.8 * Math.max(0, Math.sin(u * 1.7)) ** 12);
  return { ...LYING, breath: Math.sin(u * 2.2), ear, swish };
}

/** The ground, crossfading to the sunset's gold. */
function ground(ctx: CanvasRenderingContext2D, c: Cast, gold: number): void {
  ctx.drawImage(c.day, 0, 0);
  if (gold > 0) {
    ctx.save();
    ctx.globalAlpha = gold;
    ctx.drawImage(c.gold, 0, 0);
    ctx.restore();
  }
}

/** Warm late-afternoon light over everything (a contented glow), deepening to the sunset's gold. */
function sunset(ctx: CanvasRenderingContext2D, gold: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  const sun = ctx.createRadialGradient(160, 560, 40, 160, 560, 1500);
  sun.addColorStop(0, 'rgba(255,214,150,0.55)');
  sun.addColorStop(1, 'rgba(255,170,90,0.12)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.restore();
  if (gold <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.5 * gold;
  const g = ctx.createLinearGradient(0, 0, 0, 1920);
  g.addColorStop(0, '#ffb070');
  g.addColorStop(1, '#ffd2a0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.restore();
}

function zoomAbout(ctx: CanvasRenderingContext2D, c: Pt, k: number): void {
  ctx.translate(c.x, c.y);
  ctx.scale(k, k);
  ctx.translate(-c.x, -c.y);
}

/** Centres `c` on screen at zoom `k`. */
function centre(ctx: CanvasRenderingContext2D, c: Pt, k: number): void {
  ctx.translate(540, 960);
  ctx.scale(k, k);
  ctx.translate(-c.x, -c.y);
}

/** The warthog lying with its mongooses (those on it ride it; the rest stand on the ground). */
function drawGroomWorld(ctx: CanvasRenderingContext2D, c: Cast, t: number, hog: HogPose, mons: readonly Mon[]): void {
  // The body rests on the earth: a soft contact shadow under it.
  groundShadow(ctx, HOG.at.x, HOG.at.y + 4, 440, 46, 0.5);
  groundShadow(ctx, HOG.at.x, HOG.at.y - 2, 360, 20, 0.4);
  const ground = mons.filter((m) => !m.onHog);
  // Later ones over earlier: callers list the one in front (A) first, so it is drawn last.
  const top = mons.filter((m) => m.onHog).reverse();
  at(ctx, HOG.at.x, HOG.at.y, HOG.s, () => drawHog(ctx, c.art, hog, ticksAt(t)));
  for (const m of top) drawMonShadowed(ctx, c.art, m);
  for (const m of ground) drawMonShadowed(ctx, c.art, m);
}

export function drawGroom(ctx: CanvasRenderingContext2D, c: Cast, t: number): void {
  const g = groomAt(t);
  const gold = goldAt(t);
  const hog = lyingHog(t);
  const { a, b } = groomCast(t, hog);
  ctx.save();
  zoomAbout(ctx, pt(545, 1080), g.zoom);
  ground(ctx, c, gold);
  drawGroomWorld(ctx, c, t, hog, [a, b]);
  ctx.restore();
  sunset(ctx, gold);
  mapCard(ctx, 880, 690, 230, mapAt(t), 'Uganda');
}

// ---------------------------------------------------------------- the meerkat

export function drawMeerkatShot(ctx: CanvasRenderingContext2D, c: Cast, t: number, boil: number): void {
  const rise = meerkatRise(t);
  ctx.drawImage(c.far, 0, 0);
  groundShadow(ctx, 540, 1300, 140, 22, 0.4);
  ctx.save();
  zoomAbout(ctx, pt(540, 1300), 1 + 0.04 * ramp01(wrap(t) - CUT.meerkat, 1.5));
  drawMeerkat(ctx, c.meerkat, boil, 520, 1300 + 40 * (1 - rise), 2.5, false, -0.12 * meerkatLook(t));
  ctx.restore();
}

const ramp01 = (u: number, len: number): number => Math.max(0, Math.min(1, u / len));

// ---------------------------------------------------------------- the troop

const TROOP: readonly { readonly x: number; readonly y: number; readonly s: number; readonly lag: number; readonly seed: number }[] = [
  { x: 330, y: 960, s: 0.66, lag: 0.12, seed: 21 },
  { x: 800, y: 990, s: 0.7, lag: 0.25, seed: 23 },
  { x: 250, y: 1180, s: 0.9, lag: 0.05, seed: 25 },
  { x: 760, y: 1240, s: 0.98, lag: 0, seed: 27 },
];

export function drawTroop(ctx: CanvasRenderingContext2D, c: Cast, t: number): void {
  const u = wrap(t);
  const k = troopIn(t);
  ctx.save();
  zoomAbout(ctx, pt(540, 1120), troopZoom(t));
  ctx.drawImage(c.day, 0, 0);
  for (const m of TROOP) {
    const kk = Math.max(0, Math.min(1, (k - m.lag) / (1 - m.lag)));
    const ease = 1 - (1 - kk) ** 2;
    const x = m.x + 900 * (1 - ease) - 30 * (u - CUT.troop);
    const ph = u * 13 + m.seed;
    const moving = 1 - 0.6 * ease;
    // Two drawings stepping: the stride and the stance, swapped with each step, the body bobbing.
    const key: MonKey = moving > 0.5 && Math.sin(ph) > 0 ? 'mon-trot' : 'mon-stand';
    const feet = pt(x, m.y - 6 * Math.abs(Math.sin(ph)) * moving);
    const s = MON_S * (m.s / 0.8);
    groundShadow(ctx, x + 30 * m.s, m.y + 2, m.s * 150, m.s * 16, 0.35);
    drawMon(ctx, c.art, { key, feet, s, rot: 0.03 * Math.sin(ph) * moving });
  }
  ctx.restore();
  sunset(ctx, 0);
  mapCard(ctx, 880, 690, 230, mapAt(t), 'Uganda');
}

// ---------------------------------------------------------------- the warthog arrives and flops

/** The mongooses foraging on the ground where the warthog will lie down. */
const FORAGE: readonly Pt[] = [pt(820, 1300), pt(430, 1290)];
/** How far the warthog walks in (screen px) and how far it goes per radian of its gait (its units), so no hoof slides. */
const WALK_IN = 760;
const PER_RADIAN = 100;

export function drawArrive(ctx: CanvasRenderingContext2D, c: Cast, t: number): void {
  const u = wrap(t);
  const walk = hogWalk(t);
  const drop = hogDrop(t);
  const lie = hogLie(t);
  const x = HOG.at.x + WALK_IN * (1 - walk);
  // The gait follows the distance walked, slowing to a stop.
  const gait = (WALK_IN * walk) / Math.abs(HOG.s) / PER_RADIAN;
  const hog: HogPose = {
    ...STANDING, gait, stride: Math.min(1, 6 * (1 - walk)), drop, lie, tail: (1 - drop) * Math.min(1, 5 * (1 - walk)),
    breath: lie * Math.sin(u * 2.2), swish: 0.2 * lie * Math.sin(u * 2.4), ear: lie * 0.8 * Math.max(0, Math.sin(u * 1.7 - 0.6)) ** 12,
  };
  ctx.save();
  zoomAbout(ctx, pt(560, 1100), 1.02);
  ctx.drawImage(c.day, 0, 0);
  groundShadow(ctx, x, HOG.at.y + 4, 300 + 140 * lie, 36 + 10 * lie, 0.4);
  at(ctx, x, HOG.at.y, HOG.s, () => drawHog(ctx, c.art, hog, [1, 1, 1, 1, 1, 1]));
  dust(ctx, HOG.at.x, HOG.at.y + 10, 300, dustAt(t), 7);
  // The mongooses keep foraging, noses down, looking up as it comes close.
  FORAGE.forEach((feet, i) => {
    const look = Math.max(0, Math.min(1, (walk - 0.6) / 0.3)) * (1 - lie);
    const key: MonKey = look > 0.5 ? 'mon-stand' : 'mon-pick';
    const nod = key === 'mon-pick' ? 0.04 * Math.sin(u * 20 + i * 2) : 0;
    drawMonShadowed(ctx, c.art, { key, feet, s: MON_S, rot: nod, onHog: false });
  });
  ctx.restore();
  sunset(ctx, 0);
}

// ---------------------------------------------------------------- climbing on

/** A hop from `from` (on the ground) to `to` (on the warthog): an arc, stretched out in the air, tipped nose up. */
function hopping(from: Pt, to: Mon, k: number): Mon {
  const e = k * k * (3 - 2 * k);
  const air = Math.sin(Math.PI * k);
  const feet = pt(from.x + (to.feet.x - from.x) * e, from.y + (to.feet.y - from.y) * e - 55 * air);
  const key: MonKey = k <= 0.1 ? 'mon-stand' : k < 0.9 ? 'mon-trot' : to.key;
  return { ...to, key, feet, rot: to.rot * e - 0.35 * air, onHog: k > 0.5 };
}

/** The nibbling mongoose's feet (hog x) in the climb: at each tick in turn, a little step to the next once one is picked. */
function reachFor(t: number): { readonly x: number; readonly step: number } {
  const u = wrap(t);
  const order = PICK_OF.map((i) => TICK_FEET[i]!);
  const k = PICKS.findIndex((p) => u < p + 0.12);
  if (k === 0) return { x: order[0]!, step: 0 };
  if (k < 0) return { x: order[order.length - 1]!, step: 0 };
  const from = order[k - 1]!;
  const to = order[k]!;
  const e = Math.max(0, Math.min(1, (u - PICKS[k - 1]! - 0.12) / 0.2));
  return { x: from + (to - from) * e * e * (3 - 2 * e), step: Math.sin(Math.PI * e) };
}

export function drawClimb(ctx: CanvasRenderingContext2D, c: Cast, t: number): void {
  const hog = lyingHog(t);
  const spots = groomCast(t, hog);
  const reach = reachFor(t);
  const picking = riding(hog, 'mon-pick', reach.x, 1.5 * (pickJaw(t) - 0.02));
  const aTo: Mon = { ...picking, feet: pt(picking.feet.x, picking.feet.y - 10 * reach.step) };
  const a = hopping(FORAGE[0]!, aTo, hopA(t));
  const b = hopping(FORAGE[1]!, spots.b, hopB(t));
  const pick = climbPush(t);
  ctx.save();
  zoomAbout(ctx, pt(600, 1080), climbZoom(t));
  // Pushing in on A's mouth as the ticks go.
  if (pick > 0) {
    const m = noseOf(spots.a);
    ctx.translate((540 - m.x) * pick * 0.9, (1010 - m.y) * pick * 0.9);
    zoomAbout(ctx, m, 1 + 0.5 * pick);
  }
  ground(ctx, c, 0);
  drawGroomWorld(ctx, c, t, hog, [a, b]);
  ctx.restore();
  sunset(ctx, 0);
}

// ---------------------------------------------------------------- the close-ups

export function drawSpa(ctx: CanvasRenderingContext2D, c: Cast, t: number): void {
  const hog = lyingHog(t);
  const { a, b } = groomCast(t, hog);
  const eye = hogScreen(breathe(hog, HOG_EYE));
  const z = spaZoom(t);
  ctx.save();
  // The eye a little right of centre and above it, so the whole face and the snout fit above the credit.
  centre(ctx, pt(eye.x - 30 / z, eye.y + 110 / z), z);
  ground(ctx, c, 0);
  drawGroomWorld(ctx, c, t, hog, [a, b]);
  // A contented sigh: dust puffing from the snout along the ground.
  const snout = hogScreen(breathe(hog, HOG_SNOUT));
  dust(ctx, snout.x - 10, snout.y + 40, 70, sighAt(t), 11, Math.PI);
  ctx.restore();
  sunset(ctx, 0);
}

export function drawSnack(ctx: CanvasRenderingContext2D, c: Cast, t: number, look = 0): void {
  const hog = lyingHog(t);
  const spots = groomCast(t, hog);
  // Chewing: the mouth shut and just open, in turn; then the look at us.
  const key: MonKey = look > 0.3 ? 'mon-look' : chewAt(t) > 0.12 ? 'mon-chew-open' : 'mon-chew';
  const a: Mon = { ...spots.a, key, rot: spots.a.rot - 0.04 * look };
  const head = headOf(a);
  ctx.save();
  const z = look > 0 ? 2 + 0.1 * look : 2.2;
  // The head a little left of centre and above it.
  centre(ctx, pt(head.x + 60 / z, head.y + 80 / z), z);
  ground(ctx, c, goldAt(t));
  drawGroomWorld(ctx, c, t, hog, [a, spots.b]);
  ctx.restore();
  sunset(ctx, goldAt(t));
}

export function drawLook(ctx: CanvasRenderingContext2D, c: Cast, t: number): void {
  drawSnack(ctx, c, t, Math.max(0.01, lookAt(t)));
}

export const SHOTS = {
  groom: drawGroom, meerkat: drawMeerkatShot, troop: drawTroop, arrive: drawArrive, climb: drawClimb, spa: drawSpa,
  snack: (ctx: CanvasRenderingContext2D, c: Cast, t: number): void => drawSnack(ctx, c, t), look: drawLook,
} as const;

export const drawShot = (ctx: CanvasRenderingContext2D, c: Cast, t: number, boil: number): void => SHOTS[sceneAt(t)](ctx, c, t, boil);
