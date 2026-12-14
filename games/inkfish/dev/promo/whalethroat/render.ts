import { BOIL_FRAMES } from '../../../src/art/textures';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { creditAt, PAPER_ON_DARK } from '../credit';
import { VIDEO, type Short } from '../short';
import { type Art, drawCut, drawLowerJawOver, drawLunge, enterPose, loadArt, pick } from './art';
import { renderWhaleThroatAudio } from './audio';
import { createWhaleThroatKit } from './kit';
import {
  BALANCE, drawBalance, drawEquals, drawKrillDot, drawMarks, drawMood, drawRays, drawRing, drawSpecks, drawStars, drawTag, drawThroatHole, drawWaterBall,
  GOLD, INK_BG, makeWater, PAPER_ON_INK, SWARM,
} from './scene';
import { captionAt, CREDIT, KEY_WORDS, TAG, TEXT } from './script';
import {
  balanceDropAt, beamAt, boilAt, bobAt, bonkAt, CROWD, cycles, equalsAt, fingerAt, handAt, holeAt, LOOP_S, LUNGE, lungePoseAt, moodAt, type Pose, pouchAt,
  ringAt, sceneAt, spermAt, swallowAt, tagAt, wrap, YOU,
} from './story';

/** Draws "A blue whale could never swallow you" (story.ts has the choreography). */

const CAPTION_MAX_W = 980;
const KEY: TextInk = { fill: GOLD, halo: INK_BG };

/** A soft dark glow and a thick dark outline behind a word, for the caption over the pale belly pleats. */
function drawWordBacking(ctx: CanvasRenderingContext2D, word: string, x: number, size: number): void {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  ctx.strokeStyle = INK_BG;
  ctx.fillStyle = INK_BG;
  ctx.shadowColor = 'rgba(6, 14, 28, 0.9)';
  ctx.shadowBlur = size * 0.45;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = size * 0.34;
  ctx.strokeText(word, x, TEXT.caption.y);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  ctx.lineWidth = size * 0.22;
  ctx.strokeText(word, x, TEXT.caption.y);
  ctx.restore();
}

/** The spoken phrase, every word at full strength from the moment it appears; key words in gold. */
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
  const left = VIDEO.width / 2 - (total * k) / 2;
  const centres = natural.map((_, i) => left + (natural.slice(0, i).reduce((s, w) => s + w + space, 0) + natural[i]! / 2) * k);
  const scene = sceneAt(t);
  if (scene === 'hook' || scene === 'pray') words.forEach((w, i) => drawWordBacking(ctx, w, centres[i]!, size * k));
  words.forEach((w, i) => drawTextLine(ctx, w, centres[i]!, TEXT.caption.y, size * k, 700, 1, KEY_WORDS.has(w) ? KEY : PAPER_ON_INK));
}

/** The game and where to play it, small under the caption, from 40% of the loop until just before the loop point. */
function drawCredit(ctx: CanvasRenderingContext2D, t: number): void {
  const alpha = creditAt(t, LOOP_S);
  if (alpha > 0) drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, CREDIT.y, CREDIT.size, 700, alpha, PAPER_ON_DARK);
}

/** An image point on screen through a pose. */
function onScreen(p: Pose, x: number, y: number): { x: number; y: number } {
  const dx = (x - p.at.x) * p.k;
  const dy = (y - p.at.y) * p.k;
  return { x: p.sx + dx * Math.cos(p.rot) - dy * Math.sin(p.rot), y: p.sy + dx * Math.sin(p.rot) + dy * Math.cos(p.rot) };
}

/** The crowd floating in the open mouth, each bobbing on its own (image px, inside the pose). */
function drawCrowd(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  for (const s of CROWD) {
    const b = bobAt(s, t);
    drawCut(ctx, pick(art, s.key), s.x + b.dx, s.y + b.dy, s.len, (s.tilt ?? 0) + b.turn, s.flip ?? false);
  }
}

/** The pointing hand sliding in from the left to pick out "you" (screen px). */
function drawHand(ctx: CanvasRenderingContext2D, art: Art, pose: Pose, t: number): void {
  const u = handAt(t);
  if (u <= 0.005) return;
  const you = CROWD.find((s) => s.key === YOU)!;
  const b = bobAt(you, t);
  const target = onScreen(pose, you.x + b.dx - 30, you.y + b.dy - 4);
  const hand = pick(art, 'hand');
  const len = 470;
  const k = len / hand.width;
  // The fingertip is at the image's right edge, near its top.
  const tip = { x: hand.width - 4, y: hand.height * 0.1 };
  const wag = 0.04 * Math.sin(t * 14) * (u >= 1 ? 1 : 0);
  ctx.save();
  ctx.translate(target.x - (1 - u) * 900, target.y + 10);
  ctx.rotate(0.08 + wag);
  ctx.scale(k, k);
  ctx.drawImage(hand, -tip.x, -tip.y);
  ctx.restore();
}

/** The blue whale's shots: frame 1 and the prayer (with the crowd), the gulp (with the krill and the tag), the throat. */
function drawLungeShot(ctx: CanvasRenderingContext2D, art: Art, water: HTMLCanvasElement, t: number, boil: number): void {
  const scene = sceneAt(t);
  const pose = lungePoseAt(t);
  const lunge = pick(art, 'lunge');
  ctx.drawImage(water, 0, 0);
  drawRays(ctx, t, scene === 'throat' ? 0.5 : 1);
  drawSpecks(ctx, t);
  ctx.save();
  enterPose(ctx, pose);
  drawLunge(ctx, lunge, pouchAt(t));
  if (scene === 'hook' || scene === 'pray') {
    drawCrowd(ctx, art, t);
    drawLowerJawOver(ctx, lunge);
  }
  if (scene === 'gulp') {
    const p = swallowAt(t);
    for (const [i, k] of SWARM.entries()) {
      const v = Math.min(1, Math.max(0, (p - k.delay * 0.7) / 0.35));
      const e = v * v;
      const x = k.x + (LUNGE.gulpAt.x - k.x) * e + 10 * Math.sin(cycles(5, t) + k.phase);
      const y = k.y + (LUNGE.gulpAt.y - k.y) * e + 8 * Math.cos(cycles(4, t) + k.phase);
      drawKrillDot(ctx, x, y, e > 0 ? Math.atan2(LUNGE.gulpAt.y - k.y, LUNGE.gulpAt.x - k.x) + Math.PI : k.a, k.s * 2.4, (1 - ramp01(v, 0.85, 1)) * (i % 7 === 0 ? 0.7 : 0.95));
    }
  }
  if (scene === 'throat') {
    drawThroatHole(ctx, LUNGE.throat.x, LUNGE.throat.y, holeAt(t));
    const bonk = bonkAt(t);
    if (bonk.shown) {
      // The stuck diver, flipped to face the hole, his face (the image's right end, now its left) at the hole.
      const diver = pick(art, 'stuck');
      const len = 150;
      const faceOffset = len * 0.36;
      drawCut(ctx, diver, LUNGE.throat.x + 6 + bonk.x + faceOffset, LUNGE.throat.y + 4, len, 0.1, true, 1 - 0.18 * bonk.squash);
    }
  }
  ctx.restore();
  if (scene === 'hook') drawHand(ctx, art, pose, t);
  if (scene === 'throat') {
    const c = onScreen(pose, LUNGE.throat.x, LUNGE.throat.y);
    drawRing(ctx, c.x, c.y, 17 * pose.k, 13 * pose.k, ringAt(t), boil);
    const bonk = bonkAt(t);
    const head = onScreen(pose, LUNGE.throat.x + 14 + bonk.x, LUNGE.throat.y - 18);
    drawStars(ctx, head.x, head.y, 70, t, bonk.stars);
  }
  if (scene === 'gulp') {
    const tag = tagAt(t);
    drawTag(ctx, TAG.main, TAG.sub, TEXT.tag.y, TEXT.tag.size, TEXT.tagSub.y, TEXT.tagSub.size, tag.alpha, tag.scale);
  }
}

const ramp01 = (v: number, a: number, b: number): number => Math.min(1, Math.max(0, (v - a) / (b - a)));

/** The gulp against the whale on a balance. */
function drawScaleShot(ctx: CanvasRenderingContext2D, art: Art, water: HTMLCanvasElement, t: number, boil: number): void {
  ctx.drawImage(water, 0, 0);
  drawRays(ctx, t, 1.1);
  drawSpecks(ctx, t);
  const drop = balanceDropAt(t) * -700;
  const pans = drawBalance(ctx, beamAt(t), drop, boil);
  drawWaterBall(ctx, pans.left.x, pans.left.y + 4, 132, t, boil);
  const whale = pick(art, 'blueShut');
  const len = 470;
  const h = (len / whale.width) * whale.height;
  drawCut(ctx, whale, pans.right.x + 10, pans.right.y + 4 - h / 2, len, 0);
  drawEquals(ctx, BALANCE.x, BALANCE.y + drop - 70, equalsAt(t));
}

/** The krill next to a pointing finger, the same length. */
function drawFingerShot(ctx: CanvasRenderingContext2D, art: Art, light: HTMLCanvasElement, t: number): void {
  ctx.drawImage(light, 0, 0);
  drawRays(ctx, t, 1.3);
  drawSpecks(ctx, t, 0.7);
  const f = fingerAt(t);
  const hand = pick(art, 'hand');
  const krill = pick(art, 'krill');
  const tipX = 930;
  const handK = 2.05;
  const fingerLen = 0.43 * hand.width * handK;
  // The finger: in from the left, its tip at tipX.
  ctx.save();
  ctx.translate(tipX - (1 - f.hand) * 1300, 600);
  ctx.scale(handK, handK);
  ctx.drawImage(hand, -hand.width, -hand.height * 0.1);
  ctx.restore();
  // The krill: its body (tail fan to head, ~68% of the painting's width) as long as the finger.
  const krillK = fingerLen / (0.68 * krill.width);
  ctx.save();
  ctx.globalAlpha = f.krill;
  ctx.translate(tipX - fingerLen, 1010 + 6 * f.wiggle);
  ctx.rotate(0.015 * f.wiggle);
  ctx.scale(krillK * (0.85 + 0.15 * f.krill), krillK * (0.85 + 0.15 * f.krill));
  ctx.drawImage(krill, 0, -krill.height / 2);
  ctx.restore();
  drawMarks(ctx, tipX - fingerLen, tipX, 560, 1080, f.marks);
}

/** The sperm whale looming out of the dark, mouth open, a diver beside it. */
function drawSpermShot(ctx: CanvasRenderingContext2D, art: Art, deep: HTMLCanvasElement, t: number, boil: number): void {
  const sp = spermAt(t);
  ctx.drawImage(deep, 0, 0);
  drawRays(ctx, t, 0.4 + 0.6 * sp.light);
  drawSpecks(ctx, t, 0.6);
  const pose: Pose = { at: { x: 1540, y: 370 }, sx: 470 + sp.cx, sy: 820 + sp.cy, rot: 0.05 + 0.01 * Math.sin(cycles(2, t)), k: sp.k };
  ctx.save();
  enterPose(ctx, pose);
  ctx.drawImage(pick(art, 'sperm'), 0, 0);
  drawCut(ctx, pick(art, 'snorkel2'), 1950, 470 + 8 * Math.sin(cycles(4, t)), 210, -0.05, false, 1, sp.diver);
  ctx.restore();
  const c = onScreen(pose, 1545, 372);
  drawRing(ctx, c.x, c.y, 80 * pose.k, 70 * pose.k, sp.ring, boil);
}

function createShort(ctx: CanvasRenderingContext2D, art: Art): Short {
  const water = makeWater();
  const light = makeWater('rgba(92,160,205,0.9)', 'rgba(20,60,110,0.95)');
  const deep = makeWater('rgba(18,46,84,0.95)', 'rgba(1,5,14,0.99)');
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const boil = boilAt(t) % BOIL_FRAMES;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const scene = sceneAt(t);
    if (scene === 'scale') drawScaleShot(ctx, art, water, t, boil);
    else if (scene === 'finger') drawFingerShot(ctx, art, light, t);
    else if (scene === 'sperm') drawSpermShot(ctx, art, deep, t, boil);
    else drawLungeShot(ctx, art, water, t, boil);
    drawMood(ctx, moodAt(t));
    drawCaption(ctx, t);
    drawCredit(ctx, t);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderWhaleThroatAudio };
}

export async function createWhaleThroat(ctx: CanvasRenderingContext2D): Promise<Short> {
  const art = await loadArt();
  if (new URLSearchParams(location.search).has('kit')) return createWhaleThroatKit(ctx, art);
  return createShort(ctx, art);
}

