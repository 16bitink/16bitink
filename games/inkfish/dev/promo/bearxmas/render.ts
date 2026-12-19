import { BOIL_FPS, BOIL_FRAMES } from '../../../src/art/textures';
import { INK, PAPER } from '../../../src/art/pen';
import type { Short } from '../short';
import { clamp01, smooth } from '../short';
import { drawBubble } from '../bearfish/bubble';
import type { BubbleNow as BearfishBubble } from '../bearfish/story';
import { drawTextLine } from '../captions';
import { drawBear, drawPaws } from '../bearanim/bear';
import { drawGoldfish } from '../bearanim/goldfish';
import { fishToWorld, MOUTH_AT, type FishFace } from '../bearanim/fishFace';
import { add, pt, rotate, type Pt } from '../bearanim/geom';
import { bearSkins } from '../bearanim/meshes';
import { loadParts } from '../bearanim/partsLoad';
import { armJoints, headCentre, headFrame, solveBear } from '../bearanim/skeleton';
import { blinkAt, blinkTimes, mouthWorld } from '../bearanim/pose';
import type { BearPose, Side } from '../bearanim/channels';
import { drawSkinned } from '../rig/render';
import { renderBearXmasAudio } from './audio';
import { fishFaceAt } from './fishface';
import { drawHeapFall, drawPoofs, drawShakeOff, drawSnowBehind, drawSnowFront } from './fx';
import { speakerEnvelope, speakerWords } from './lines';
import { drawOrnament } from './ornament';
import { levelAt, poseAt, talkAt, toWorld, type Speech } from './pose';
import { drawGift, drawHat, drawHeadSnow, drawLid, drawLump, drawSocks, drawTree, type Lid } from './props';
import { drawClouds, drawRiverLines, drawRipples, makeScenery, makeWaterFront } from './scenery';
import {
  BEAR_BASE, BEAR_X, bubbleAt, CREDIT, creditAt, FISH_T, fishAt, GIFT, H, LOOP_S, ORNAMENT, RIG_TIME, shakeAt, snowedAt,
  ornamentSpot, spotToWorld, TREE, treeScaleAt, W, type FishSpot, WATERLINE, wrap,
} from './story';

/**
 * "The bear and the golden fish: Christmas" (the sequel to #174): the same cut-out rig of painted parts (bearanim's
 * bear and golden fish, its skeleton, skins, faces and lip sync; bearfish's speech bubbles), the river in winter, and
 * every Christmas thing drawn in code in pen and ink (props.ts, ornament.ts, fx.ts, scenery.ts). The story is in
 * story.ts, the acting in pose.ts, the sound in audio.ts.
 */

const BEAR: Speech = { words: speakerWords('bear'), envelope: speakerEnvelope('bear', LOOP_S) };
const FISH: Speech = { words: speakerWords('fish'), envelope: speakerEnvelope('fish', LOOP_S) };

const fishTalk = (t: number): number => {
  const m = talkAt(FISH, t);
  return m ? Math.min(1, m[0] * 1.1 + 0.1 * levelAt(FISH.envelope, t)) : 0;
};

interface Stage {
  readonly scenery: HTMLCanvasElement;
  readonly front: HTMLCanvasElement;
  readonly layer: CanvasRenderingContext2D;
  readonly frost: CanvasRenderingContext2D;
}

const canvas2d = (): CanvasRenderingContext2D => {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return c.getContext('2d')!;
};

/** In bear space (translated to his base), with `paint` given the context. */
function inBearSpace(ctx: CanvasRenderingContext2D, paint: () => void): void {
  ctx.save();
  ctx.translate(BEAR_X, BEAR_BASE);
  paint();
  ctx.restore();
}

/** In his head's frame (origin at the head's centre). */
function inHeadFrame(ctx: CanvasRenderingContext2D, pose: BearPose, paint: () => void): void {
  const m = headFrame(pose);
  inBearSpace(ctx, () => {
    ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    paint();
  });
}

/**
 * Paints `paint` (in bear space) frosted white as much as the heap has him covered: whiter on top, where snow lies,
 * and his face left clear (`face`, screen) so he can still act and talk.
 */
/** How much of the fur's light and shade shows in grey through the snow. */
const FROST_SHADE = 0.2;

function frosted(ctx: CanvasRenderingContext2D, stage: Stage, snowed: number, face: Pt | null, paint: (c: CanvasRenderingContext2D) => void): void {
  if (snowed <= 0.01) {
    inBearSpace(ctx, () => paint(ctx));
    return;
  }
  const { layer, frost } = stage;
  layer.clearRect(0, 0, W, H);
  inBearSpace(layer, () => paint(layer));
  ctx.drawImage(layer.canvas, 0, 0);
  frost.save();
  frost.clearRect(0, 0, W, H);
  frost.globalCompositeOperation = 'source-over';
  frost.drawImage(layer.canvas, 0, 0);
  frost.globalCompositeOperation = 'source-in';
  const g = frost.createLinearGradient(0, 640, 0, WATERLINE);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.5, '#f2f6fb');
  g.addColorStop(1, '#d3dfec');
  frost.fillStyle = g;
  frost.fillRect(0, 0, W, H);
  // the fur's own shading and ink lines show through in grey, so arms read against the white body
  frost.globalCompositeOperation = 'luminosity';
  frost.globalAlpha = FROST_SHADE;
  frost.drawImage(layer.canvas, 0, 0);
  frost.globalAlpha = 1;
  if (face) {
    frost.globalCompositeOperation = 'destination-out';
    const hole = frost.createRadialGradient(face.x, face.y, 150, face.x, face.y, 235);
    hole.addColorStop(0, 'rgba(0,0,0,1)');
    hole.addColorStop(1, 'rgba(0,0,0,0)');
    frost.fillStyle = hole;
    frost.fillRect(0, 0, W, H);
  }
  frost.restore();
  ctx.save();
  ctx.globalAlpha = 0.84 * snowed;
  ctx.drawImage(frost.canvas, 0, 0);
  ctx.restore();
}

const faceOf = (pose: BearPose): Pt => add(toWorld(headCentre(pose)), pt(14, 30));

/** Snow on his shoulders, sitting on the shoulder joints. */
function drawShoulderSnow(ctx: CanvasRenderingContext2D, pose: BearPose, boil: number, k: number): void {
  if (k <= 0.01) return;
  for (const side of ['l', 'r'] as const) {
    const s = toWorld(armJoints(pose, side).s);
    const out = side === 'l' ? -1 : 1;
    drawLump(ctx, add(s, pt(out * 18, -40)), 200, out * 0.22, boil, k, side === 'l' ? 1 : 4);
  }
}

/** Both arms again over what he hugs (their meshes and paws). */
function drawArms(c: CanvasRenderingContext2D, pose: BearPose, boil: number): void {
  for (const side of ['l', 'r'] as const) {
    const s = bearSkins().arm[side];
    drawSkinned(c, s.mesh, s.tex, solveBear(pose));
    drawPaws(c, pose, boil, 1, [side]);
  }
}

const pawAt = (pose: BearPose, side: Side): Pt => toWorld(armJoints(pose, side).p);

/** The gift: falling into his paws, the lid popping, the box in his left paw, tossed away. */
function drawGiftNow(ctx: CanvasRenderingContext2D, t: number, pose: BearPose, tossFrom: { readonly l: Pt; readonly r: Pt }, boil: number): void {
  if (t < GIFT.appear || t >= GIFT.gone) return;
  const size = 132;
  const l = pawAt(pose, 'l');
  const r = pawAt(pose, 'r');
  const mid = pt((l.x + r.x) / 2, (l.y + r.y) / 2 - 34);
  let lid: Lid | null = { dx: 0, dy: 0, rot: 0 };
  let flyLid: { readonly x: number; readonly y: number; readonly rot: number; readonly a: number } | null = null;
  if (t >= GIFT.pop) {
    const u = t - GIFT.pop;
    lid = null;
    flyLid = { x: -320 * u, y: -520 * u + 1100 * u * u, rot: -5 * u, a: 1 - clamp01((u - 0.5) / 0.3) };
  }
  let at: Pt;
  let rot = 0;
  if (t < GIFT.land) {
    const u = (t - GIFT.appear) / (GIFT.land - GIFT.appear);
    at = pt(mid.x, mid.y - 340 * (1 - u * u));
    rot = 0.4 * (1 - u);
  } else if (t < GIFT.toss) {
    const settle = smooth((t - GIFT.pop) / 0.45);
    const onL = pt(l.x + 12, l.y - 34);
    at = pt(mid.x + (onL.x - mid.x) * settle, mid.y + (onL.y - mid.y) * settle);
    // a little bounce as it lands
    at = pt(at.x, at.y - 18 * Math.max(0, Math.sin((t - GIFT.land) * 18)) * Math.exp(-(t - GIFT.land) * 9));
  } else {
    const u = t - GIFT.toss;
    at = pt(tossFrom.l.x - 700 * u, tossFrom.l.y - 34 - 1300 * u + 1700 * u * u);
    rot = -6 * u;
  }
  drawGift(ctx, at.x, at.y, size, rot, lid, boil);
  if (flyLid && flyLid.a > 0.01) {
    ctx.save();
    ctx.globalAlpha = flyLid.a;
    const base = t < GIFT.toss ? at : pt(mid.x, mid.y);
    drawLid(ctx, base.x + flyLid.x, base.y - size * 0.8 + flyLid.y, size, flyLid.rot, boil);
    ctx.restore();
  }
  // the socks: out of the box in his right paw, held up, then tossed over his shoulder
  if (t >= GIFT.socks) {
    const from = t < GIFT.toss ? pawAt(pose, 'r') : tossFrom.r;
    const u = Math.max(0, t - GIFT.toss);
    const x = from.x + 760 * u;
    const y = from.y + SOCK_HANG - 1500 * u + 1800 * u * u;
    const swing = t < GIFT.toss ? 0.18 * Math.sin((t - GIFT.socks) * 7) * Math.exp(-(t - GIFT.socks) * 1.6) : 1.1 * u;
    // first they rise out of the open box into his paw, growing to full size, then he holds them up
    const rise = smooth(clamp01((t - GIFT.socks) / SOCK_RISE_S));
    if (rise < 1) {
      const from0 = pt(at.x, at.y - size * 0.55);
      drawSocks(ctx, from0.x + (x - from0.x) * rise, from0.y + (y - from0.y) * rise, SOCK_SIZE * (0.35 + 0.65 * rise), swing, boil);
      if (t < GIFT.toss) drawGift(ctx, at.x, at.y, size, rot, lid, boil);
    } else drawSocks(ctx, x, y, SOCK_SIZE, swing, boil);
  }
}

const ORNAMENT_BLINKS = blinkTimes(31, LOOP_S);

/** The ornament's face: cheerful on the tree (looking at the bear, talking), startled when he plucks it. */
/** The socks' leg length, and where their cuffs sit under his paw's centre (his fingers over them). */
const SOCK_SIZE = 165;
const SOCK_HANG = 52;
const SOCK_RISE_S = 0.32;

function ornamentFace(t: number, held: boolean): FishFace {
  const talk = fishTalk(t);
  const blink = held ? 0 : blinkAt(t, ORNAMENT_BLINKS);
  return {
    eyeOpen: held ? 1.25 : 1.1, lid: blink, wink: 0, closed: 0, lookX: held ? 0.7 : 0.45, lookY: held ? -0.4 : 0.2,
    brow: held ? 1 : 0.75, browTilt: held ? -0.6 : 0.2, mouth: Math.max(held ? 0.3 : 0, talk), round: talk > 0 ? 0.4 : 0.3,
    wavy: 0, smile: held ? -0.2 : 1, sparkle: 0.9,
  };
}

interface OrnamentNow {
  readonly spot: FishSpot;
  /** The branch its ribbon hangs from; null once he holds it. */
  readonly pivot: Pt | null;
  readonly held: boolean;
}

/** The ornament now: swinging on the tree, or held by its belly in his left paw. */
function ornamentAt(t: number, pose: BearPose, k: number): OrnamentNow | null {
  if (t < TREE.from || t >= FISH_T.back) return null;
  if (t < ORNAMENT.grabAt) {
    const since = t - TREE.from;
    const angle = 0.07 * Math.sin(2 * Math.PI * 0.8 * since) * (0.6 + 0.4 * Math.exp(-since));
    const pivot = pt(ORNAMENT.pivotX, ORNAMENT.pivotY);
    return { spot: ornamentSpot(pivot, angle, k), pivot, held: false };
  }
  const since = t - ORNAMENT.grabAt;
  const rot = 0.25 * Math.sin(since * 14) * Math.exp(-since * 4);
  const paw = add(pawAt(pose, 'l'), pt(0, -14));
  const grip = spotToWorld({ x: 0, y: 0, width: ORNAMENT.width, rot }, ORNAMENT.grab);
  return { spot: { x: paw.x - grip.x, y: paw.y - grip.y, width: ORNAMENT.width, rot }, pivot: null, held: true };
}

function drawScene(ctx: CanvasRenderingContext2D, stage: Stage, t: number, tossFrom: { readonly l: Pt; readonly r: Pt }): void {
  const boil = Math.floor(t * BOIL_FPS) % BOIL_FRAMES;
  const rigT = t * RIG_TIME;
  const pose = poseAt(t, BEAR);
  const fish = fishAt(t);
  const snowed = snowedAt(t);
  const shake = shakeAt(t);
  ctx.drawImage(stage.scenery, 0, 0);
  drawClouds(ctx, t);
  drawRiverLines(ctx, t);
  drawSnowBehind(ctx, t);
  const tree = treeScaleAt(t);
  drawTree(ctx, TREE.x, TREE.base, TREE.h, tree, boil, TREE.wide);
  const orn = ornamentAt(t, pose, tree);
  const oFace = ornamentFace(t, orn?.held ?? false);
  const glint = 0.5 + 0.5 * Math.sin(t * 5);
  if (orn && !orn.held) drawOrnament(ctx, stage.layer, orn.spot, orn.pivot, oFace, boil, glint);
  frosted(ctx, stage, snowed, faceOf(pose), (c) => drawBear(c, pose, boil));
  inHeadFrame(ctx, pose, () => {
    drawHat(ctx, boil, shake.k * shake.swing);
    drawHeadSnow(ctx, boil, snowed);
  });
  drawShoulderSnow(ctx, pose, boil, snowed);
  const face = fishFaceAt(t, fishTalk(t));
  const hugging = t >= FISH_T.hugged - 0.1 && t < FISH_T.ornament;
  if (fish.alpha > 0.01) {
    drawGoldfish(ctx, fish, face, rigT, boil);
    if (hugging) frosted(ctx, stage, snowed, null, (c) => drawArms(c, pose, boil));
    else if (fish.held) inBearSpace(ctx, () => drawPaws(ctx, pose, boil, 1, ['r']));
  }
  drawGiftNow(ctx, t, pose, tossFrom, boil);
  // his paw over the socks' cuffs while he holds them up (frosted like the rest of him)
  if (t >= GIFT.socks && t < GIFT.toss) frosted(ctx, stage, snowed, null, (c) => drawPaws(c, pose, boil, 1, ['r']));
  if (orn?.held) {
    drawOrnament(ctx, stage.layer, orn.spot, null, oFace, boil, glint);
    inBearSpace(ctx, () => drawPaws(ctx, pose, boil, 1, ['l']));
  }
  ctx.drawImage(stage.front, 0, WATERLINE - 16);
  drawRipples(ctx, t, BEAR_X + pose.rootX);
  drawHeapFall(ctx, t);
  drawShakeOff(ctx, t, toWorld(pt(0, -900)));
  drawPoofs(ctx, t);
  drawSnowFront(ctx, t);
  const now = bubbleAt(t);
  if (now) {
    const target = now.speaker === 'bear' ? mouthWorld(pose) : orn ? add(fishToWorld(orn.spot, MOUTH_AT), pt(-14, -56)) : add(fishToWorld(fish, MOUTH_AT), pt(20, -60));
    drawBubble(ctx, now as unknown as BearfishBubble, target);
  }
  const credit = creditAt(t);
  if (credit > 0) drawTextLine(ctx, CREDIT.text, CREDIT.x, CREDIT.y, CREDIT.size, 700, credit, { fill: PAPER, halo: INK });
}

export async function createBearXmas(ctx: CanvasRenderingContext2D): Promise<Short> {
  await loadParts();
  const scenery = makeScenery();
  const stage: Stage = { scenery, front: makeWaterFront(scenery), layer: canvas2d(), frost: canvas2d() };
  const tossPose = poseAt(GIFT.toss, BEAR);
  const tossFrom = { l: pawAt(tossPose, 'l'), r: pawAt(tossPose, 'r') };
  return {
    loopSeconds: LOOP_S,
    draw: (seconds: number) => drawScene(ctx, stage, wrap(seconds), tossFrom),
    audio: (start: number) => renderBearXmasAudio(start),
  };
}
