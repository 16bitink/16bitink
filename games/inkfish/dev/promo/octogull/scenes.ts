import { lerp, ramp, VIDEO } from '../short';
import { type Art, drawGrab, GRAB_WATER_ROW, GULL_WATER_ROW, RISE_TIP } from './art/sprites';
import { drawAbove, drawBelow, drawBubbles, drawDrops, drawFoam, drawRings, drawSplash, drawSurface, drawThroughSurface } from './art/water';
import { AT, type Cam, camAt, CUTS, darkAt, LOOP_S, riseAt, shotAt, sinkAt, splashAt, struggleAt, wrap } from './story';

/**
 * The waterline set (frame 1, the floating gull, the arm from below, the
 * pull under, the rings): world px equal screen px at the base camera.
 */

/** The sea's surface, world y. */
export const WATER = 940;
/** grab.png on the set: px per art px and its left edge; the fight is centred on the gull's body. */
export const GRAB_K = 1.22;
export const GRAB_X = 22;
const FIGHT = { x: 700, y: WATER } as const;
/** gull.png on the set: the same size of gull as in the grab, its bill where the grab's is. */
export const GULL_K = 0.92;
const GULL_X = 228;
/** rise.png on the set. */
const RISE_K = 1.05;
/** Where the raised arm's tip ends up: just under the floating gull's belly. */
const TIP_AT = { x: 690, y: WATER + 40 } as const;
const RISE_DEPTH = 620;

const toScreenY = (cam: Cam, y: number): number => (y - cam.cy) * cam.zoom + VIDEO.height / 2;
const toScreenX = (cam: Cam, x: number): number => (x - cam.cx) * cam.zoom + VIDEO.width / 2;

function camera(c: CanvasRenderingContext2D, cam: Cam): void {
  c.setTransform(cam.zoom, 0, 0, cam.zoom, VIDEO.width / 2 - cam.cx * cam.zoom, VIDEO.height / 2 - cam.cy * cam.zoom);
}

/** The grab (octopus round the gull) at the surface, fighting with `strength`, sunk by `sink` px. */
function paintGrab(c: CanvasRenderingContext2D, art: Art, t: number, strength: number, sink: number): void {
  const s = struggleAt(t, strength);
  c.save();
  c.translate(FIGHT.x + s.dx, FIGHT.y + s.dy + sink);
  c.rotate(s.rot);
  c.translate(-FIGHT.x, -FIGHT.y);
  drawGrab(c, art.grab, GRAB_X, WATER - GRAB_WATER_ROW * GRAB_K, GRAB_K, s.flap);
  c.restore();
}

/** A bob on the swell, seamless over the loop. */
const bob = (t: number): number => 6 * Math.sin((2 * Math.PI * 8 * t) / LOOP_S);

function paintFloat(c: CanvasRenderingContext2D, art: Art, t: number): void {
  const g = art.gull;
  const y = WATER - GULL_WATER_ROW * GULL_K + bob(t);
  c.save();
  c.translate(GULL_X + 400 * GULL_K, WATER);
  c.rotate(0.012 * Math.sin((2 * Math.PI * 6 * t) / LOOP_S));
  c.translate(-(GULL_X + 400 * GULL_K), -WATER);
  c.drawImage(g, GULL_X, y, g.width * GULL_K, g.height * GULL_K);
  c.restore();
}

function paintRise(c: CanvasRenderingContext2D, art: Art, u: number, t: number): void {
  const r = art.rise;
  const deep = (1 - u) * RISE_DEPTH;
  const sway = 10 * Math.sin((2 * Math.PI * 5 * t) / LOOP_S);
  c.drawImage(r, TIP_AT.x - RISE_TIP.x * RISE_K + sway, TIP_AT.y - RISE_TIP.y * RISE_K + deep, r.width * RISE_K, r.height * RISE_K);
}

function vignette(ctx: CanvasRenderingContext2D, edge: number): void {
  const W = VIDEO.width;
  const H = VIDEO.height;
  const v = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.28, W / 2, H * 0.45, H * 0.78);
  v.addColorStop(0, 'rgba(8,16,22,0)');
  v.addColorStop(1, `rgba(8,16,22,${edge})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

/** The hook, also drawn into the print at the end: `t` may be negative (seconds before the loop point). */
export function drawHook(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  drawWaterSet(ctx, art, t, { zoom: 1, cx: 540, cy: 960 }, 'hook');
}

/** One frame of the waterline set for the shot `name` at loop time t. */
export function drawWaterSet(ctx: CanvasRenderingContext2D, art: Art, t: number, cam: Cam, name: 'hook' | 'float' | 'arm' | 'grab' | 'gone'): void {
  const u = name === 'hook' ? t : wrap(t);
  const water = toScreenY(cam, WATER);
  const dark = name === 'hook' ? 0 : darkAt(u);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawAbove(ctx, art.harbour, water, Math.pow(cam.zoom, 0.3));
  drawBelow(ctx, water, u, { dark });
  const sink = name === 'grab' ? sinkAt(u) : 0;
  drawThroughSurface(ctx, water, dark, (c) => {
    camera(c, cam);
    if (name === 'hook') paintGrab(c, art, u, 1, 0);
    if (name === 'grab') paintGrab(c, art, u, lerp(0.7, 1.15, ramp(u, CUTS.grab, AT.wrapped)), sink);
    if (name === 'arm') paintRise(c, art, riseAt(u), u);
    if (name === 'float' || name === 'arm') paintFloat(c, art, u);
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawSurface(ctx, water, u);
  const fx0 = toScreenX(cam, 590);
  const fx1 = toScreenX(cam, 960);
  if (name === 'hook' || (name === 'grab' && sink < 260)) {
    const s = name === 'hook' ? 1 : 1 - sink / 260;
    drawFoam(ctx, water, fx0, fx1, u, s);
    drawDrops(ctx, water, fx0, fx1, u, s);
  }
  if (name === 'float' || name === 'arm') drawFoam(ctx, water, toScreenX(cam, 300), toScreenX(cam, 900), u, 0.35);
  if (name === 'grab') {
    drawSplash(ctx, water, toScreenX(cam, 760), splashAt(u));
    if (sink > 0) drawBubbles(ctx, water, toScreenX(cam, 740), u, Math.min(1, sink / 200), 30);
  }
  if (name === 'gone') drawRings(ctx, water, toScreenX(cam, 740), shotAt(u).s, u);
  vignette(ctx, name === 'hook' ? 0.42 : name === 'float' ? 0.22 : name === 'arm' ? 0.35 + 0.35 * dark : 0.5);
  ctx.restore();
}

export { camAt };
