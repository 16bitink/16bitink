import { PAPER } from '../../../src/art/pen';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { dab } from '../seal/art/paint';
import { VIDEO, lerp, type Short } from '../short';
import { renderGullRabbitAudio } from './audio';
import { BLACK_BACK, drawGull, drawGullBill, eyeAt, type GullPose, HERRING } from './art/gull';
import { drawRabbit } from './art/rabbit';
import { drawHeadland, drawIsland, drawNearGrass, drawSkySea, drawTurf } from './art/scenery';
import { createGullRabbitKit } from './kit';
import { mealFor, REST_HEAD } from './poses';
import { captionAt, KEY_WORDS, TEXT } from './script';
import {
  askAt, boilAt, BURROWS, kickAt, camAt, castAt, colonyAt, COLONY_GULLS, flashAt, GONE_DEPTH, LOOP_S, moodAt, placeAt, puffAt, shotAt, wrap, type Cam,
} from './story';

/** Draws the "this seagull swallowed a whole rabbit" short (story.ts has the choreography). */

const DARK = '#14161c';
const SAID: TextInk = { fill: PAPER, halo: DARK };
const KEY: TextInk = { fill: '#ffd23e', halo: DARK };
const CREDIT_INK: TextInk = { fill: PAPER, halo: DARK };
const CAPTION_MAX_W = 1000;
/** The frame-1 captions sit right of the gull's throat. */
const CAPTION_RIGHT_EDGE = 1040;
const CAPTION_RIGHT_MAX_W = 640;
const BOIL_FRAMES = 3;
/** The sea's horizon in world units (the clifftop is at 0), and how much it follows the camera. */
const HORIZON_WORLD = -330;
const PARALLAX = 0.35;


/** The spoken phrase in one row or two: words come up as they are said, the key word in yellow. */
/** `right`: set flush against the right edge (the frame-1 swallow, where the throat is on the left). */
function drawCaption(ctx: CanvasRenderingContext2D, t: number, right = false): void {
  const now = captionAt(t);
  if (!now) return;
  const size = TEXT.caption.size;
  let index = 0;
  now.line.rows.forEach((row, r) => {
    const words = row.map((w) => w.text);
    ctx.save();
    ctx.font = `700 ${size}px ${CAPTION_FONT}`;
    const space = ctx.measureText(' ').width;
    const natural = words.map((w) => ctx.measureText(w).width);
    ctx.restore();
    const total = natural.reduce((s, w) => s + w, 0) + space * (words.length - 1);
    const k = Math.min(1, (right ? CAPTION_RIGHT_MAX_W : CAPTION_MAX_W) / total);
    let x = right ? CAPTION_RIGHT_EDGE - total * k : VIDEO.width / 2 - (total * k) / 2;
    const y = now.line.rows.length === 1 ? TEXT.caption2.y : r === 0 ? TEXT.caption.y : TEXT.caption2.y;
    for (const [i, w] of words.entries()) {
      const at = index++;
      const ink = KEY_WORDS.has(w) ? KEY : SAID;
      const grow = at === now.word ? 1.06 : 1;
      drawTextLine(ctx, w, x + (natural[i]! * k) / 2, y, size * k * grow, 700, at <= now.word ? 1 : 0.82, ink);
      x += (natural[i]! + space) * k;
    }
  });
}

const toScreen = (cam: Cam, p: { readonly x: number; readonly y: number }): { x: number; y: number } => ({
  x: (p.x - cam.cx) * cam.zoom + VIDEO.width / 2,
  y: (p.y - cam.cy) * cam.zoom + VIDEO.height / 2,
});

function drawLabels(ctx: CanvasRenderingContext2D, t: number, cam: Cam, gull: GullPose | null): void {
  const place = placeAt(t);
  if (place > 0) drawTextLine(ctx, 'Skomer Island, Wales', VIDEO.width / 2, TEXT.place.y, TEXT.place.size, 700, place, SAID);
  const ask = askAt(t);
  if (ask > 0 && gull) {
    const eye = toScreen(cam, eyeAt(gull));
    drawTextLine(ctx, '?', Math.min(980, eye.x + 150), Math.max(270 + TEXT.ask.size * 0.72, Math.min(1000, eye.y - 90)), TEXT.ask.size, 700, ask, KEY);
  }
}

/** The cold grade drains everything; the bill is painted back over it at part strength so it stays a gull's yellow. */
function regildBill(ctx: CanvasRenderingContext2D, t: number, cam: Cam, gull: GullPose): void {
  const cold = moodAt(t).cold;
  if (cold < 0.005) return;
  ctx.save();
  ctx.setTransform(cam.zoom, 0, 0, cam.zoom, VIDEO.width / 2 - cam.cx * cam.zoom, VIDEO.height / 2 - cam.cy * cam.zoom);
  ctx.globalAlpha = Math.min(1, cold / 0.6) * 0.72;
  drawGullBill(ctx, gull, boilAt(t) % BOIL_FRAMES);
  ctx.restore();
}

function drawMood(ctx: CanvasRenderingContext2D, t: number): void {
  const m = moodAt(t);
  const flash = flashAt(t);
  const W = VIDEO.width;
  const H = VIDEO.height;
  ctx.save();
  if (m.cold > 0.005) {
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = m.cold;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = m.cold * 0.55;
    ctx.fillStyle = '#9fb4d6';
    ctx.fillRect(0, 0, W, H);
  }
  if (m.warm > 0.005) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = m.warm;
    ctx.fillStyle = '#ffc070';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalCompositeOperation = 'source-over';
  const edge = 0.2 + 0.3 * m.drama + 0.25 * m.cold;
  const v = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H * 0.45, H * 0.75);
  v.addColorStop(0, 'rgba(20,20,30,0)');
  v.addColorStop(1, `rgba(20,20,30,${edge})`);
  ctx.globalAlpha = 1;
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  if (flash > 0.005) {
    ctx.globalAlpha = flash;
    ctx.fillStyle = '#fffbea';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

/** Grass bits and dust where the bill hits the turf. */
function drawPuff(ctx: CanvasRenderingContext2D, t: number): void {
  const u = puffAt(t);
  if (u <= 0) return;
  const fade = 1 - u;
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * (0.15 + 0.7 * (i / 6));
    const r = 30 + 90 * u;
    dab(ctx, 290 + Math.cos(a) * r, -20 + Math.sin(a) * r * 0.6, 34, '205,190,150', 0.45 * fade);
  }
  ctx.save();
  ctx.strokeStyle = '#6f9e40';
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.globalAlpha = fade;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (0.1 + 0.8 * (i / 8));
    const r = 20 + 140 * u * (0.7 + 0.3 * ((i * 7) % 3));
    const x = 290 + Math.cos(a) * r;
    const y = -20 + Math.sin(a) * r + 120 * u * u;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 8 * Math.cos(a + i), y + 8 * Math.sin(a + i));
    ctx.stroke();
  }
  ctx.restore();
}

function drawWorld(ctx: CanvasRenderingContext2D, t: number, cam: Cam, boil: number): GullPose | null {
  const cast = castAt(t);
  const half = VIDEO.width / 2 / cam.zoom;
  ctx.save();
  ctx.setTransform(cam.zoom, 0, 0, cam.zoom, VIDEO.width / 2 - cam.cx * cam.zoom, VIDEO.height / 2 - cam.cy * cam.zoom);
  drawTurf(ctx, cam.cx - half - 60, cam.cx + half + 60, boil, cast.colony ? BURROWS : []);
  if (cast.colony) {
    for (const g of COLONY_GULLS) drawGull(ctx, { x: g.x, y: g.y, k: g.k, face: g.face, lean: 0, head: REST_HEAD, depth: null, crop: 0, puff: 0 }, boil);
    for (const r of colonyAt(t)) drawRabbit(ctx, r, boil);
  }
  if (cast.herring) drawGull(ctx, cast.herring, boil, HERRING);
  if (cast.prey) drawRabbit(ctx, cast.prey, boil);
  const g = cast.gull;
  if (g) {
    const meal = g.depth !== null && g.depth < GONE_DEPTH - 1 ? mealFor(g.head, g.depth, boil, kickAt(t).near, kickAt(t).far) : undefined;
    drawGull(ctx, g, boil, BLACK_BACK, { meal });
  }
  drawPuff(ctx, t);
  ctx.restore();
  return g;
}

function createGullRabbitShort(ctx: CanvasRenderingContext2D): Short {
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const boil = boilAt(t) % BOIL_FRAMES;
    const cam = camAt(t);
    const shot = shotAt(t);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    let gull: GullPose | null = null;
    if (shot.name === 'island') {
      const horizon = 1060;
      drawSkySea(ctx, horizon, t);
      drawIsland(ctx, horizon, lerp(1.0, 1.12, shot.s / 1.9), t, boil);
    } else {
      const horizon = VIDEO.height / 2 + (HORIZON_WORLD - cam.cy) * cam.zoom * PARALLAX;
      drawSkySea(ctx, horizon, t);
      drawHeadland(ctx, horizon, boil);
      // Close on the gull the turf is out of frame: tall grass near the lens says clifftop.
      if (shot.name !== 'stare' && (-150 - cam.cy) * cam.zoom + VIDEO.height / 2 > VIDEO.height - 200) drawNearGrass(ctx, t, boil);
      gull = drawWorld(ctx, t, cam, boil);
    }
    drawMood(ctx, t);
    if (gull) regildBill(ctx, t, cam, gull);
    drawLabels(ctx, t, cam, gull);
    drawCaption(ctx, t, shot.name === 'hook');
    drawTextLine(ctx, 'InkFish · 16bit.ink', VIDEO.width / 2, TEXT.credit.y, TEXT.credit.size, 700, 0.8, CREDIT_INK);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderGullRabbitAudio };
}

export function createGullRabbit(ctx: CanvasRenderingContext2D): Short {
  if (new URLSearchParams(location.search).has('kit')) return createGullRabbitKit(ctx);
  return createGullRabbitShort(ctx);
}
