import { FLYING_FROG_ART } from '../../../src/art/chapters/rainforestCrittersFrog';
import { FLYING_GECKO_ART } from '../../../src/art/chapters/rainforestCrittersGecko';
import { HORNBILL_ART } from '../../../src/art/chapters/rainforestCrittersHornbill';
import { MONITOR_ART } from '../../../src/art/chapters/rainforestCrittersMonitor';
import { CROWN_LEAF, FERN_DEEP } from '../../../src/art/chapters/rainforestPlaceKit';
import { INK, PAPER, RED } from '../../../src/art/palette';
import { createRng } from '../../../src/logic/rng';
import { drawSpokenLine, drawTextLine, INK_ON_PAPER, PAPER_ON_DARK } from '../captions';
import { strokeLine } from '../cobra/lay';
import { type Short, VIDEO } from '../short';
import { bakeSprite, boilAt, drawSprite, type Pt, type Sprite } from '../sprites';
import { renderFlyingSnakeAudio } from './audio';
import { bakeCast, type Cast, drawSnake, layOf, type SnakePose } from './body';
import { bakeCanopy, bakeFloor, bakeLimb, BRANCH, type Limb, RES, TREE_A, TREE_B } from './jungle';
import {
  birdAt, camX, camZoom, captionAt, feetChip, floorAlpha, floorZoom, insetAlpha, insetLabel, LEAF_AT, LOOP_S, metersChip, PIVOT, poseAt, puzzledAt, ribbonness, ripplesAt, RULER, rulerAlpha,
  shadowAt, streaksAt, toScreen, walkersAt, wrap,
} from './story';

/** Draws "This snake just jumped out of a TREE!" (story.ts has the beats). */

const HOT = '#ffd23f';
const { width: W, height: H } = VIDEO;

interface World {
  readonly cast: Cast;
  readonly canopy: HTMLCanvasElement;
  readonly floor: HTMLCanvasElement;
  readonly limb: Limb;
  readonly wings: readonly [Sprite, Sprite];
  readonly monitor: readonly [Sprite, Sprite];
  readonly gecko: readonly [Sprite, Sprite];
  readonly frog: readonly [Sprite, Sprite];
}

const FLOOR_RES = 1.5;

function drawCanopy(ctx: CanvasRenderingContext2D, w: World, t: number): void {
  const z = camZoom(t);
  const sx = camX(t) + PIVOT.x - PIVOT.x / z;
  const sy = PIVOT.y - PIVOT.y / z;
  ctx.drawImage(w.canopy, sx * RES, sy * RES, (W / z) * RES, (H / z) * RES, 0, 0, W, H);
  // Far below: a veil of air between the camera and the crowns, and the limb in front of it.
  ctx.fillStyle = 'rgba(196,218,204,0.2)';
  ctx.fillRect(0, 0, W, H);
  const at = toScreen(t, { x: w.limb.x, y: w.limb.y });
  const k = z / 1.5;
  ctx.drawImage(w.limb.canvas, at.x, at.y, w.limb.canvas.width * k, w.limb.canvas.height * k);
}

/** Leaves tumbling past, closer to the camera than the canopy (their loop is exact: every speed repeats in LOOP_S). */
function drawFalling(ctx: CanvasRenderingContext2D, t: number): void {
  const alpha = 1 - floorAlpha(t);
  if (alpha <= 0) return;
  const rng = createRng(2203);
  const span = 1500;
  for (let i = 0; i < 7; i++) {
    const x0 = rng() * span;
    const y0 = rng() * span;
    const vx = (span * (5 + Math.floor(rng() * 5))) / LOOP_S;
    const vy = (span * (2 + Math.floor(rng() * 3))) / LOOP_S;
    const x = ((((x0 - t * vx) % span) + span) % span) - 200;
    const y = ((y0 + t * vy) % span) - 200;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(t * (1.5 + i * 0.3) + i);
    ctx.fillStyle = i % 2 ? CROWN_LEAF.lit : '#8fbf3e';
    ctx.strokeStyle = FERN_DEEP;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawFloor(ctx: CanvasRenderingContext2D, w: World, t: number, alpha: number): void {
  const z = floorZoom(t);
  const sx = PIVOT.x - PIVOT.x / z;
  const sy = PIVOT.y - PIVOT.y / z;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(w.floor, sx * FLOOR_RES, sy * FLOOR_RES, (W / z) * FLOOR_RES, (H / z) * FLOOR_RES, 0, 0, W, H);
  ctx.restore();
}

/** Thin streaks of air rushing back past the snake. */
function drawStreaks(ctx: CanvasRenderingContext2D, t: number, amount: number): void {
  if (amount <= 0) return;
  const rng = createRng(4401);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const len = 160 + rng() * 260;
    const speed = (1680 * (16 + Math.floor(rng() * 14))) / LOOP_S;
    const y = 300 + rng() * 840;
    const x0 = rng() * (W + 600);
    const x = ((((x0 - t * speed) % (W + 600)) + W + 600) % (W + 600)) - 300;
    ctx.strokeStyle = `rgba(245,240,225,${0.55 * amount})`;
    ctx.lineWidth = 3 + rng() * 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Ripples in the air riding the wave: short curved marks either side of the body that slide back as it swims. */
function drawRipples(ctx: CanvasRenderingContext2D, p: SnakePose, amount: number): void {
  if (amount <= 0) return;
  const l = layOf(p);
  for (let i = 6; i < l.spine.length - 10; i += 5) {
    const a = l.spine[i]!;
    const b = l.spine[i + 2]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const dx = (b.x - a.x) / len;
    const dy = (b.y - a.y) / len;
    const gap = l.widths[i]! / 2 + 24 + 14 * Math.sin(p.phase - i * 0.45);
    for (const side of [1, -1]) {
      const cx = a.x - dy * gap * side;
      const cy = a.y + dx * gap * side;
      strokeLine(ctx, [{ x: cx - dx * 26, y: cy - dy * 26 }, { x: cx, y: cy }, { x: cx + dx * 26, y: cy + dy * 26 }], 4, PAPER, 0.7 * amount);
    }
  }
}

/** Leaves the leap shakes off the limb. */
function drawLeaves(ctx: CanvasRenderingContext2D, t: number): void {
  const age = t - LEAF_AT;
  if (age < 0 || age > 2.4) return;
  const tip = toScreen(t, BRANCH.tip);
  const rng = createRng(77);
  for (let i = 0; i < 7; i++) {
    const vx = -120 - rng() * 260;
    const vy = -60 + rng() * 240;
    const spin = (rng() - 0.5) * 9;
    const x = tip.x + vx * age;
    const y = tip.y + vy * age + 90 * age * age;
    ctx.save();
    ctx.globalAlpha = 1 - Math.max(0, (age - 1.7) / 0.7);
    ctx.translate(x, y);
    ctx.rotate(spin * age + i);
    ctx.fillStyle = i % 2 ? CROWN_LEAF.lit : '#8fbf3e';
    ctx.strokeStyle = FERN_DEEP;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

/** The measuring ruler between the two crowns: end posts, a tick per metre, trunk dots up to the crowns. */
function drawRuler(ctx: CanvasRenderingContext2D, alpha: number): void {
  if (alpha <= 0) return;
  const { a, b } = RULER;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  const pass = (colour: string, grow: number): void => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 8 + grow;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    for (const x of [a.x, b.x]) {
      ctx.moveTo(x, a.y - 44);
      ctx.lineTo(x, a.y + 44);
    }
    ctx.lineWidth = 8 + grow;
    ctx.stroke();
    ctx.lineWidth = 4 + grow;
    ctx.beginPath();
    for (let i = 1; i < 10; i++) {
      const x = a.x + ((b.x - a.x) * i) / 10;
      ctx.moveTo(x, a.y - 16);
      ctx.lineTo(x, a.y + 16);
    }
    ctx.stroke();
  };
  pass(PAPER, 8);
  pass(INK, 0);
  ctx.setLineDash([4, 16]);
  for (const [c, x] of [[TREE_A, a.x], [TREE_B, b.x]] as const) {
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, c.y + 8);
    ctx.lineTo(x, a.y - 52);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const x of [a.x, b.x]) {
    ctx.fillStyle = '#6b5a42';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, TREE_A.y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function chip(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, alpha: number): void {
  if (alpha <= 0) return;
  const w = 62 * text.length * 0.62 + 70;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y - (1 - alpha) * 24);
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -64, w, 108, 26);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  drawTextLine(ctx, text, x, y + 14 - (1 - alpha) * 24, 96, 700, alpha, INK_ON_PAPER);
}

/** The cross-section bubble: a round body turning into a flat ribbon, belly drawn in, ribs spreading. */
function drawInset(ctx: CanvasRenderingContext2D, t: number): void {
  const a = insetAlpha(t);
  if (a <= 0) return;
  const c = ribbonness(t);
  const cx = 250;
  const cy = 930;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(245,240,225,0.94)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, 175, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const rx = 62 + 78 * c;
  const top = 62 - 30 * c;
  const bottom = 62 - 76 * c;
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const q = (i / 48) * Math.PI * 2;
    const s = Math.sin(q);
    const y = s > 0 ? -top * s : -bottom * s;
    const x = rx * Math.cos(q);
    if (i === 0) ctx.moveTo(cx + x, cy - 28 + y);
    else ctx.lineTo(cx + x, cy - 28 + y);
  }
  ctx.closePath();
  ctx.fillStyle = '#c9d94a';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#d4452a';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 28 - top * 0.45, 13 + 8 * c, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = `rgba(27,26,31,${0.15 + 0.7 * c})`;
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * rx * 0.42;
    ctx.beginPath();
    ctx.moveTo(cx + x, cy - 28 - top * 0.2);
    ctx.quadraticCurveTo(cx + x * 1.12, cy - 28 + 4 + 18 * c, cx + x * 1.2, cy - 28 - bottom * 0.1 + 10 * c);
    ctx.stroke();
  }
  ctx.restore();
  drawTextLine(ctx, insetLabel(t), cx, cy + 100, 78, 700, a, INK_ON_PAPER);
}

/** The critters on the forest floor, over it while it shows. */
function drawWalkers(ctx: CanvasRenderingContext2D, w: World, t: number, boil: number): void {
  const alpha = floorAlpha(t);
  if (alpha <= 0) return;
  const size = { monitor: 4.4, gecko: 5.6, frog: 6.2 } as const;
  for (const c of walkersAt(t)) {
    const pair = w[c.kind];
    drawSprite(ctx, pair[c.pose]!, boil, { x: c.x, y: c.y, scale: size[c.kind], rotation: c.turn, alpha, flip: c.turn > 3 ? -1 : 1 });
  }
}

function drawBird(ctx: CanvasRenderingContext2D, w: World, t: number, boil: number): void {
  const b = birdAt(t);
  if (!b) return;
  ctx.save();
  ctx.fillStyle = 'rgba(7,19,14,0.3)';
  ctx.beginPath();
  ctx.ellipse(b.x + 70, b.y + 120, 150, 54, b.tilt, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawSprite(ctx, (b.flap ? w.wings[1] : w.wings[0]), boil, { x: b.x, y: b.y, scale: 3.7, rotation: b.tilt });
  const puff = puzzledAt(t);
  if (puff > 0) drawTextLine(ctx, '?!', b.x + 20, b.y - 190, 170, 700, puff, { fill: RED, halo: PAPER });
}

function drawSnakeLayer(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const pose = poseAt(t);
  if (!pose) return;
  drawSnake(ctx, cast, boil, pose, shadowAt(t));
  drawRipples(ctx, pose, ripplesAt(t));
}

function drawWords(ctx: CanvasRenderingContext2D, t: number): void {
  const { line, word } = captionAt(t);
  drawSpokenLine(ctx, line.words.map((x) => x.text), word, PAPER_ON_DARK, HOT);
}

export async function createFlyingSnake(ctx: CanvasRenderingContext2D): Promise<Short> {
  const world: World = {
    cast: bakeCast(),
    canopy: bakeCanopy(),
    floor: bakeFloor(FLOOR_RES),
    limb: bakeLimb(),
    wings: [bakeSprite(HORNBILL_ART, 'fly0', 4, 910), bakeSprite(HORNBILL_ART, 'fly1', 4, 920)],
    monitor: [bakeSprite(MONITOR_ART, 'walk0', 3, 930), bakeSprite(MONITOR_ART, 'walk1', 3, 940)],
    gecko: [bakeSprite(FLYING_GECKO_ART, 'run0', 4, 950), bakeSprite(FLYING_GECKO_ART, 'run1', 4, 960)],
    frog: [bakeSprite(FLYING_FROG_ART, 'sit', 4, 970), bakeSprite(FLYING_FROG_ART, 'hop', 4, 980)],
  };
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const boil = boilAt(t);
    const floor = floorAlpha(t);
    ctx.save();
    ctx.fillStyle = '#0b1712';
    ctx.fillRect(0, 0, W, H);
    if (floor < 1) drawCanopy(ctx, world, t);
    drawFloor(ctx, world, t, floor);
    drawRuler(ctx, rulerAlpha(t));
    drawWalkers(ctx, world, t, boil);
    drawBird(ctx, world, t, boil);
    drawSnakeLayer(ctx, world.cast, t, boil);
    drawLeaves(ctx, t);
    drawFalling(ctx, t);
    drawStreaks(ctx, t, streaksAt(t));
    drawInset(ctx, t);
    chip(ctx, '30+ ft', 420, 930, feetChip(t));
    chip(ctx, '10 m', 770, 930, metersChip(t));
    drawWords(ctx, t);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderFlyingSnakeAudio };
}
