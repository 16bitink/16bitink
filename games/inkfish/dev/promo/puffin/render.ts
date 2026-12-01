import { INK, PAPER } from '../../../src/art/pen';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { PAPER_ON_DARK } from '../credit';
import { inkLine } from '../pelican/art/ink';
import { dab } from '../seal/art/paint';
import { VIDEO, type Short } from '../short';
import { drawEel } from './art/fish';
import { type ArmArt, drawPaintedArm, loadArms } from './art/paintedArms';
import { drawDrop, drawTray, BERRY, COLA, LEMON, ORANGE } from './art/props';
import { drawPuffin, headMatrix, type PuffinPose } from './art/puffin';
import { paintBubble, paintCafe, paintCliff, paintSeaGlints, paintSky, paintWater } from './art/scenery';
import { renderPuffinAudio } from './audio';
import { diagramPoint, drawDiagram, SPINE_POINT, TONGUE_TIP } from './diagram';
import { fringeHooks, type FringeState, rocklingMiddle } from './fringe';
import { createPuffinKit } from './kit';
import { captionAt, CREDIT, KEY_WORDS, TEXT } from './script';
import {
  boilAt, type Cam, camAt, cliffPuffinAt, countAt, diveAt, drinksAt, hookClock, moodAt, ringAt, sceneAt, shineAt, spinesAt, tagAt, varietyAt, wrap, LOOP_S,
} from './story';

/** Draws the "this puffin carried 62 fish in its beak" short (story.ts has the choreography). */

export const RED = '#ff4a36';
const DARK = '#1a1410';
const CAPTION_INK: TextInk = { fill: PAPER, halo: DARK };
const KEY: TextInk = { fill: RED, halo: DARK };
const LABEL: TextInk = { fill: RED, halo: PAPER };
const CAPTION_MAX_W = 980;
const BOIL_FRAMES = 3;

/** The spoken phrase; its key words in red, words not yet said a little faded. */
function drawCaption(ctx: CanvasRenderingContext2D, t: number): void {
  const now = captionAt(t);
  if (!now) return;
  const size = TEXT.caption.size;
  const words = now.line.words.map((w) => w.text);
  ctx.save();
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const space = ctx.measureText(' ').width;
  const natural = words.map((w) => ctx.measureText(w).width);
  ctx.restore();
  const total = natural.reduce((s, w) => s + w, 0) + space * (words.length - 1);
  const k = Math.min(1, CAPTION_MAX_W / total);
  let x = VIDEO.width / 2 - (total * k) / 2;
  words.forEach((w, i) => {
    drawTextLine(ctx, w, x + (natural[i]! * k) / 2, TEXT.caption.y, size * k, 700, i <= now.word ? 1 : 0.6, KEY_WORDS.has(w) ? KEY : CAPTION_INK);
    x += (natural[i]! + space) * k;
  });
}

/** The game and where to play it, small under the caption in every frame, on a soft dark cloud. */
function drawCredit(ctx: CanvasRenderingContext2D): void {
  for (const [r, a] of [[230, 0.34], [150, 0.3]] as const) {
    ctx.save();
    ctx.translate(VIDEO.width / 2, CREDIT.y - 14);
    ctx.scale(1, 0.24);
    dab(ctx, 0, 0, r, '5,9,26', a);
    ctx.restore();
  }
  drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, CREDIT.y, CREDIT.size, 700, CREDIT.alpha, PAPER_ON_DARK);
}

const toScreen = (cam: Cam, p: { readonly x: number; readonly y: number }): { x: number; y: number } => ({
  x: (p.x - cam.cx) * cam.zoom + VIDEO.width / 2,
  y: (p.y - cam.cy) * cam.zoom + VIDEO.height / 2,
});

function cliffFringe(t: number, pose: PuffinPose): FringeState {
  return { count: countAt(t), turn: pose.turn + pose.head.a, gape: pose.look.gape, t: hookClock(t), drag: 0, shine: shineAt(t) };
}

/** The cliff: sky and far sea, the cliff top, the puffin with its load. */
function drawCliffScene(ctx: CanvasRenderingContext2D, t: number, cam: Cam, boil: number): void {
  const horizon = (990 - cam.cy) * cam.zoom + VIDEO.height / 2;
  paintSky(ctx, horizon, VIDEO.width, VIDEO.height);
  const pose = cliffPuffinAt(t);
  const fringe = cliffFringe(t, pose);
  ctx.save();
  ctx.setTransform(cam.zoom, 0, 0, cam.zoom, VIDEO.width / 2 - cam.cx * cam.zoom, VIDEO.height / 2 - cam.cy * cam.zoom);
  paintSeaGlints(ctx, hookClock(t));
  paintCliff(ctx, hookClock(t), boil);
  // A soft shadow under the bird.
  ctx.save();
  ctx.translate(pose.x + 40, pose.y + 6);
  ctx.scale(1, 0.18);
  dab(ctx, 0, 0, 200, '30,34,20', 0.45);
  ctx.restore();
  drawPuffin(ctx, pose, boil, fringeHooks(fringe, boil));
  ctx.restore();
}

/** The "10" tag, then the counter rolling to 62 with the record's rosette. */
function drawTag(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  const tag = tagAt(t);
  if (tag.alpha <= 0.005) return;
  const size = TEXT.tag.size * tag.scale;
  const text = String(tag.value);
  ctx.save();
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const w = ctx.measureText(text).width;
  ctx.restore();
  const cx = VIDEO.width / 2 + (tag.medal > 0 ? 50 * tag.medal : 0);
  const y = TEXT.tag.y;
  // The tag's card behind the number.
  ctx.save();
  ctx.globalAlpha = tag.alpha;
  const pad = 26;
  const box = new Path2D();
  box.roundRect(cx - w / 2 - pad, y - size * 0.78, w + pad * 2, size * 0.98, 26);
  ctx.fillStyle = PAPER;
  ctx.fill(box);
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke(box);
  ctx.restore();
  drawTextLine(ctx, text, cx, y, size, 700, tag.alpha, { fill: tag.medal > 0.5 ? RED : INK, halo: PAPER });
  if (tag.medal > 0.005) {
    // The record's rosette: red, white and blue ribbons, a gold disc.
    const mx = cx - w / 2 - pad - 70;
    const my = y - size * 0.32;
    const r = 52 * tag.medal;
    ctx.save();
    ctx.globalAlpha = tag.medal;
    for (const [dx, colour] of [[-18, '#c8281e'], [18, '#1f3f8a']] as const) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(mx + dx * 0.4, my);
      ctx.lineTo(mx + dx * 1.8 - 14, my + r * 2.1);
      ctx.lineTo(mx + dx * 1.8, my + r * 1.8);
      ctx.lineTo(mx + dx * 1.8 + 14, my + r * 2.1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f4f4f4';
      ctx.fillRect(mx + dx * 1.1 - 4, my + r * 0.6, 8, r * 1.2);
    }
    const petals = Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      const rr = r * (i % 2 ? 0.86 : 1);
      return { x: mx + Math.cos(a) * rr, y: my + Math.sin(a) * rr };
    });
    ctx.fillStyle = '#1f3f8a';
    ctx.beginPath();
    petals.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.fill();
    const g = ctx.createRadialGradient(mx - r * 0.2, my - r * 0.2, 0, mx, my, r * 0.66);
    g.addColorStop(0, '#fff1a8');
    g.addColorStop(0.6, '#f0c040');
    g.addColorStop(1, '#b8861c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(mx, my, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    inkLine(ctx, petals, 2, 0.8 * tag.medal, boil, true);
  }
}

/** The red ring round the rockling, and "for variety" with a leader to it. */
function drawRing(ctx: CanvasRenderingContext2D, t: number, cam: Cam, boil: number): void {
  const ring = ringAt(t);
  if (ring <= 0.005) return;
  const pose = cliffPuffinAt(t);
  const m = headMatrix(pose);
  const mid = m.transformPoint(new DOMPoint(rocklingMiddle(cliffFringe(t, pose)).x, rocklingMiddle(cliffFringe(t, pose)).y));
  const c = toScreen(cam, mid);
  const rx = 150;
  const ry = 230;
  const n = Math.max(2, Math.round(40 * ring));
  const pts = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (i / 39) * Math.PI * 2.1;
    return { x: c.x + Math.cos(a) * rx * (1 + 0.04 * Math.sin(a * 3)), y: c.y + Math.sin(a) * ry };
  });
  inkLine(ctx, pts, 16, 0.85, boil, false, DARK);
  inkLine(ctx, pts, 9, 1, boil, false, RED);
  const v = varietyAt(t);
  if (v > 0.005) {
    const tx = Math.min(780, c.x + 140);
    drawTextLine(ctx, 'for variety', tx, TEXT.variety.y, TEXT.variety.size * (0.8 + 0.2 * v), 700, v, LABEL);
    inkLine(ctx, [{ x: tx - 60, y: TEXT.variety.y + 20 }, { x: c.x + 40, y: c.y - ry + 10 }], 5 * v, 0.9 * v, boil, false, RED);
  }
}

/** The diagram over a dimmed close-up of the cliff. */
function drawSpinesScene(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  const cam: Cam = { cx: 820, cy: 650, zoom: 1.9 };
  drawCliffScene(ctx, t, cam, boil);
  ctx.save();
  ctx.fillStyle = 'rgba(10,16,28,0.55)';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.restore();
  const s = spinesAt(t);
  drawDiagram(ctx, { open: s.open, press: s.press, glow: s.glow, t: hookClock(t) }, boil);
  const label = (text: string, at: { x: number; y: number }, target: { x: number; y: number }, alpha: number, size: number): void => {
    if (alpha <= 0.005) return;
    inkLine(ctx, [{ x: at.x, y: at.y + (at.y > target.y ? -70 : 18) }, target], 5, 0.9 * alpha, boil, false, RED);
    ctx.save();
    ctx.fillStyle = RED;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(target.x, target.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawTextLine(ctx, text, at.x, at.y, size, 700, alpha, LABEL);
  };
  label('tongue', { x: 300, y: TEXT.tongue.y }, diagramPoint(TONGUE_TIP), s.tongueLabel, TEXT.tongue.size);
  label('spines', { x: 780, y: TEXT.spines.y }, diagramPoint(SPINE_POINT), s.spinesLabel, TEXT.spines.size);
}

/** Under water: the puffin flying with its wings, the school ahead, the one it snaps. */
function drawDiveScene(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  const d = diveAt(t);
  paintWater(ctx, VIDEO.width, VIDEO.height, d.drift, boil);
  const u = wrap(t);
  // The school, ahead and a little below, fleeing (heads to the right), flickering as it turns.
  const half = 95;
  const fish = (mid: { x: number; y: number }, a: number, wig: number, shade: number): void => {
    const spineTo = (dir: number): { x: number; y: number }[] => Array.from({ length: 10 }, (_, j) => {
      const v = j / 9;
      return { x: mid.x + dir * Math.cos(a) * half * v, y: mid.y + dir * Math.sin(a) * half * v + 6 * Math.sin(wig + dir * v * 4) * v };
    });
    drawEel(ctx, spineTo(-1), 18, 'tail', { back: -1, shade }, boil);
    drawEel(ctx, spineTo(1), 18, 'head', { back: 1, shade }, boil);
  };
  for (let i = 0; i < 6; i++) {
    const mid = { x: 820 + ((i * 71) % 180) - 20 * d.drift + 14 * Math.sin(u * 3 + i), y: 850 + ((i * 53) % 240) + 10 * Math.sin(u * 2.4 + i * 1.3) };
    const a = 0.1 * Math.sin(u * 2 + i);
    if (i === 3) {
      if (d.target >= 1) continue;
      const m = headMatrix(d.pose);
      const tip = m.transformPoint(new DOMPoint(44, 6));
      const k = d.target * d.target;
      fish({ x: mid.x + (tip.x - mid.x) * k, y: mid.y + (tip.y - mid.y) * k }, a + 1.2 * k, u * 9 + i, 0);
      continue;
    }
    fish(mid, a, u * 9 + i, 0.15);
  }
  const fringe: FringeState = { count: d.count, turn: d.pose.turn + d.pose.head.a, gape: d.pose.look.gape, t: u, drag: -0.85, shine: 0, limit: d.count + 1 };
  drawPuffin(ctx, d.pose, boil, fringeHooks(fringe, boil));
  // Bubbles streaming off its back and wings.
  for (let i = 0; i < 12; i++) {
    const age = ((u * 0.9 + i * 0.137) % 1);
    const p = { x: d.pose.x - 220 - age * 260 + 20 * Math.sin(i * 2.3), y: d.pose.y - 300 - age * 220 + 30 * Math.sin(i) };
    paintBubble(ctx, p, 7 + (i % 4) * 4, boil);
  }
}

/** The arms' size and where the glasses' bottoms sit (screen px); how far below the frame they start their rise. */
const ARM_SCALE = 0.62;
const LEFT_GRIP = { x: 290, y: 880 };
const RIGHT_GRIP = { x: 790, y: 895 };
const ARM_RISE = 760;

/**
 * The gag: two painted arms rising in with four full glasses, wobbling a little from the elbows, drops flying,
 * the tray struck out. The painted drinks stay level in their glasses, so the sway is kept to a few degrees.
 */
function drawDrinksScene(ctx: CanvasRenderingContext2D, t: number, boil: number, arms: ArmArt): void {
  const d = drinksAt(t);
  paintCafe(ctx, VIDEO.width, VIDEO.height);
  const rise = (1 - d.cups) * ARM_RISE;
  const bob = 6 * d.wobble / 0.15;
  // Drops flung off the rims, behind the arms (they fly out past them; none lands on a hand).
  for (let i = 0; i < 10; i++) {
    const age = (d.drops * 1.1 + i * 0.173) % 1.2;
    if (age > 1) continue;
    const left = i % 2 === 0;
    const x0 = left ? 200 + (i % 3) * 60 : 720 + (i % 3) * 60;
    const p = { x: x0 + (left ? -1 : 1) * (30 + 200 * age), y: 470 - 260 * age + 700 * age * age };
    drawDrop(ctx, p, 16, [LEMON, COLA, BERRY, ORANGE][i % 4]!.drink, boil); // left hand lemon + berry, right cola + orange
  }
  drawPaintedArm(ctx, arms, { side: 'left', grip: { x: LEFT_GRIP.x, y: LEFT_GRIP.y + rise + bob }, scale: ARM_SCALE, sway: -0.02 + d.wobble * 0.35 });
  drawPaintedArm(ctx, arms, { side: 'right', grip: { x: RIGHT_GRIP.x, y: RIGHT_GRIP.y + rise * 1.1 - bob }, scale: ARM_SCALE, sway: 0.02 - d.wobble * 0.4 });
  if (d.tray > 0.005) {
    ctx.save();
    ctx.globalAlpha = d.tray;
    drawTray(ctx, { x: 540, y: 400 }, 140 * (0.8 + 0.2 * d.tray), d.strike, boil);
    ctx.restore();
  }
}

function drawMood(ctx: CanvasRenderingContext2D, t: number): void {
  const m = moodAt(t);
  const full = (): void => ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.save();
  if (m.warm > 0.005) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = m.warm;
    ctx.fillStyle = '#ffc070';
    full();
  }
  if (m.cool > 0.005) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = m.cool;
    ctx.fillStyle = '#6080c0';
    full();
  }
  ctx.globalCompositeOperation = 'source-over';
  const v = ctx.createRadialGradient(VIDEO.width / 2, VIDEO.height * 0.4, VIDEO.height * 0.32, VIDEO.width / 2, VIDEO.height * 0.4, VIDEO.height * 0.75);
  v.addColorStop(0, 'rgba(20,16,30,0)');
  v.addColorStop(1, 'rgba(20,16,30,0.25)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = v;
  full();
  if (m.flash > 0.005) {
    ctx.globalAlpha = m.flash;
    ctx.fillStyle = '#fffbea';
    full();
  }
  ctx.restore();
}

function createShort(ctx: CanvasRenderingContext2D, arms: ArmArt): Short {
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const boil = boilAt(t) % BOIL_FRAMES;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const scene = sceneAt(t);
    if (scene === 'cliff') {
      const cam = camAt(t);
      drawCliffScene(ctx, t, cam, boil);
      drawTag(ctx, t, boil);
      drawRing(ctx, t, cam, boil);
    } else if (scene === 'spines') drawSpinesScene(ctx, t, boil);
    else if (scene === 'dive') drawDiveScene(ctx, t, boil);
    else drawDrinksScene(ctx, t, boil, arms);
    drawMood(ctx, t);
    drawCaption(ctx, t);
    drawCredit(ctx);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderPuffinAudio };
}

export async function createPuffin(ctx: CanvasRenderingContext2D): Promise<Short> {
  const arms = await loadArms();
  if (new URLSearchParams(location.search).has('kit')) return createPuffinKit(ctx, arms);
  return createShort(ctx, arms);
}
