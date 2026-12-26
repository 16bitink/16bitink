import { INK, PAPER } from '../../../src/art/pen';
import { makePaper } from '../backdrop';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { PAPER_ON_DARK, withCredit } from '../credit';
import { glow } from '../inky/paint';
import { clamp01, lerp, ramp, type Short, VIDEO } from '../short';
import { renderMantisAudio } from './audio';
import { CLUB_R, type Side, clawAt, drawSide } from './body';
import { drawFace, drawPunchArm, type Face } from './face';
import { drawCracks, drawDrops, drawGush, drawHole, drawShards } from './glass';
import { GOLD, HALO } from './ink';
import { drawBoil, drawCrab, drawImpact, drawSnail } from './prey';
import { drawBoulder, drawBurrow, drawCanvas, drawPencil, drawPost, drawRubble } from './reef';
import {
  drawBam, drawChip, drawFrame, drawInside, drawPoster, drawRising, drawRoom, drawRopes, drawRuler, drawSpeed, drawSpot, drawTable, drawWater, type Frame, LABEL, MOODS, PANE,
} from './scene';
import { captionAt, KEY_WORDS, LABELS, TEXT } from './script';
import {
  AT, boilAt, boilingAt, crackedAge, cutOf, cycles, farStrikeAt, flashAt, gazeAt, LOOP_S, pop, punchAt, type Scene, sceneAt, shakeAt, smashAge, smashedAge, strikeAt, viewAt, wrap,
} from './story';

/** Draws "This shrimp punched a HOLE in his aquarium!" (story.ts has the beats). */

const CAPTION_MAX_W = 980;
const KEY: TextInk = { fill: GOLD, halo: HALO };
/** How much of the sketchbook paper's grain shows through the paint. */
const GRAIN = 0.2;
type Ctx = CanvasRenderingContext2D;

/** The spoken phrase, all of it at full strength, key words in gold. */
function drawCaption(ctx: Ctx, t: number): void {
  const line = captionAt(t);
  // "BAM!" is its own burst, in the caption's place.
  if (!line || line.words[0]!.text === 'BAM!') return;
  const { size, y } = TEXT.caption;
  const words = line.words.map((w) => w.text);
  ctx.save();
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const space = ctx.measureText(' ').width;
  const natural = words.map((w) => ctx.measureText(w).width);
  ctx.restore();
  const total = natural.reduce((s, w) => s + w, 0) + space * (words.length - 1);
  const k = Math.min(1, CAPTION_MAX_W / total);
  const left = VIDEO.width / 2 - (total * k) / 2;
  const centres = natural.map((_, i) => left + (natural.slice(0, i).reduce((s, w) => s + w + space, 0) + natural[i]! / 2) * k);
  words.forEach((w, i) => drawTextLine(ctx, w, centres[i]!, y, size * k, 700, 1, KEY_WORDS.has(w) ? KEY : LABEL));
}

// ---------------------------------------------------------------- from outside the tank

/** His face's middle in glass space. */
const FACE = { x: 540, y: 520 } as const;

function drawFront(ctx: Ctx, t: number, boil: number): void {
  const { scene, age } = sceneAt(t);
  const v = viewAt(t);
  const frame: Frame = scene === 'tough' ? 'steel' : 'plain';
  const broken = smashAge(t);
  const gaze = gazeAt(t);
  const face: Face = { l: gaze.l, r: gaze.r, angry: gaze.angry, punch: punchAt(t), sway: cycles(1, t) };
  ctx.save();
  // The room stays put as the new tank slides in.
  ctx.save();
  ctx.translate(540, v.y);
  ctx.scale(v.z, v.z);
  ctx.translate(-540, -700);
  drawRoom(ctx, frame, scene === 'england' ? pop(t, AT.year) : 0, t, boil);
  ctx.restore();
  ctx.translate(540 + v.x, v.y);
  ctx.scale(v.z, v.z);
  ctx.translate(-540, -700);
  ctx.save();
  ctx.beginPath();
  ctx.rect(PANE.x0, PANE.y0, PANE.x1 - PANE.x0, PANE.y1 - PANE.y0);
  ctx.clip();
  drawInside(ctx, t, boil);
  const rush = broken === null ? clamp01(face.punch) : Math.exp(-broken * 2.2);
  ctx.save();
  ctx.translate(FACE.x, FACE.y);
  drawFace(ctx, face, boil, broken !== null);
  ctx.restore();
  if (broken !== null) drawCracks(ctx, ramp(broken, 0.3, 1.4));
  ctx.restore();
  drawFrame(ctx, frame, scene === 'tough' ? pop(t, AT.tougher - 0.05) : 0, boil);
  if (broken !== null) {
    drawHole(ctx, boil);
    drawGush(ctx, broken, boil);
    ctx.save();
    ctx.translate(FACE.x, FACE.y);
    drawPunchArm(ctx, face, boil, true);
    ctx.restore();
    drawDrops(ctx, broken);
    drawShards(ctx, broken, boil);
  }
  drawSpeed(ctx, 550, 840, 0.55 * rush * (scene === 'england' || scene === 'tough' ? 1 : 0.55), 420, boil);
  ctx.restore();
  if (scene === 'bam') drawBam(ctx, 540, TEXT.bam.y, TEXT.bam.scale * lerp(1.7, 1, ramp(age, 0, 0.12)), boil);
}

// ---------------------------------------------------------------- beside him

const sideOf = (t: number, over: Partial<Side>): Side => ({ rear: 0, strike: strikeAt(t), farStrike: farStrikeAt(t), gaze: { x: 0.5, y: 0 }, angry: 0.5, sway: cycles(1, t), floor: 150, ...over });

function placed(ctx: Ctx, x: number, y: number, k: number, draw: () => void, flip = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * flip, k);
  draw();
  ctx.restore();
}

function drawName(ctx: Ctx, t: number, boil: number): void {
  const age = t - cutOf('name');
  const floor = 1560;
  drawWater(ctx, MOODS.ring, t, floor, boil, false);
  drawSpot(ctx, 540, 1);
  const twang = 9 * Math.sin(age * 34) * Math.exp(-((age % 1.1) * 4));
  drawRopes(ctx, 920, twang, boil);
  drawPost(ctx, 945, floor, Math.sin((t - AT.course) * 40) * (t < AT.course ? 0 : Math.exp(-(t - AT.course) * 3)), boil);
  drawCanvas(ctx, floor, boil);
  drawRising(ctx, t, 10);
  const drop = 1 - pop(t, cutOf('name') - 0.12, 0.42);
  drawPoster(ctx, 425, 535 - 900 * drop, 0.05 * Math.sin(age * 5) * Math.exp(-age * 0.9), pop(t, AT.tyson - 0.04), boil);
  const strike = Math.max(strikeAt(t), farStrikeAt(t));
  const hop = 16 * Math.abs(Math.sin(age * 6.5));
  const k = 1.12;
  glow(ctx, 470, floor + 34, 480, 46, [60, 24, 24], 0.55);
  placed(ctx, 540 + 18 * strike, floor + 26 - 404 * k - hop, k, () => drawSide(ctx, sideOf(t, { rear: 2, floor: 404 + hop / k, angry: 0.55 }), boil));
}

/** The measuring table is tipped, so he lies corner to corner. */
const TIP = -1.0;

function drawSize(ctx: Ctx, t: number, boil: number): void {
  drawTable(ctx, boil);
  drawPencil(ctx, 330, 1590, -0.2, boil);
  // He lies from the ruler's 0 to its 4: tail fan to face.
  const k = 1.17;
  const [tail, nose] = [-566, 474];
  const near = 1 + 0.05 * ramp(t, cutOf('size'), cutOf('punch'));
  ctx.save();
  ctx.translate(490, 900);
  ctx.rotate(TIP);
  ctx.scale(near, near);
  drawRuler(ctx, tail * k, 172, (nose - tail) * k, { inches: ramp(t, AT.four, AT.four + 0.5), cm: ramp(t, AT.ten, AT.ten + 0.55) }, boil);
  glow(ctx, -40, 168, 590, 46, [70, 40, 14], 0.5);
  placed(ctx, 0, 0, k, () => drawSide(ctx, sideOf(t, { gaze: { x: 0.3 + 0.5 * Math.sin(t * 2.2), y: 0.7 * Math.sin(t * 1.7) }, angry: 0.2 + 0.4 * ramp(t, AT.ten, AT.ten + 0.4) }), boil));
  ctx.restore();
  drawChip(ctx, LABELS.inches, 265, TEXT.inches.y, TEXT.inches.size, pop(t, AT.four + 0.05), '#ffe07a');
  drawChip(ctx, LABELS.cm, 265, TEXT.cm.y, TEXT.cm.size, pop(t, AT.ten + 0.05), '#ffe07a');
}

/** Slow motion, extreme close-up: the camera closes on the spot where the club meets the shell. */
function drawPunchShot(ctx: Ctx, t: number, boil: number): void {
  const push = ramp(t, cutOf('punch') + 0.2, AT.boils);
  const boilNow = boilingAt(t);
  const side = sideOf(t, { rear: 0, floor: 178, angry: 0.95, gaze: { x: 0.85, y: 0.15 } });
  const k = lerp(1.95, 2.75, push) + 0.12 * ramp(t, AT.boils, cutOf('snail'));
  const contact = { x: lerp(690, 575, push), y: 900 };
  const hit = clawAt(side, 1);
  const at = { x: contact.x - (hit.club.x + CLUB_R) * k, y: contact.y - hit.club.y * k };
  const snail = 0.98 * k;
  drawWater(ctx, MOODS.slow, t, contact.y + 215 * snail, boil);
  drawSpeed(ctx, contact.x, contact.y, 0.35 * ramp(t, AT.fast - 0.1, AT.fast + 0.2) * (1 - ramp(t, AT.boils + 0.3, AT.boils + 0.9)), 430, boil);
  // Its shell's near side is right where the club lands.
  placed(ctx, contact.x + 232 * snail, contact.y + 215 * snail, snail, () => drawSnail(ctx, -1, cycles(1, t), boil), -1);
  placed(ctx, at.x, at.y, k, () => drawSide(ctx, side, boil));
  drawRubble(ctx, 1520, 0, boil);
  glow(ctx, contact.x, contact.y, 800, 760, [255, 236, 170], Math.min(1, boilNow.flash), 'lighter');
  placed(ctx, contact.x, contact.y, 2.6, () => drawBoil(ctx, 0, 0, boilNow.grow, t - AT.boils, boil));
  drawTextLine(ctx, LABELS.upTo, 540, TEXT.upTo.y, TEXT.upTo.size, 700, ramp(t, AT.fast, AT.fast + 0.12), LABEL);
  drawChip(ctx, LABELS.mph, 325, TEXT.speed.y, TEXT.speed.size, pop(t, AT.fast), '#ffe07a');
  drawChip(ctx, LABELS.kmh, 745, TEXT.speed.y, TEXT.speed.size, pop(t, AT.fast + 0.12), '#ffe07a');
}

/** Low angle: the snail huge in front, him swooping down on it from the ledge behind. */
function drawSnailShot(ctx: Ctx, t: number, boil: number): void {
  const age = smashedAge(t);
  const floor = 1450;
  const contact = { x: 330, y: 850 };
  drawWater(ctx, MOODS.moss, t, 1540, boil);
  drawRising(ctx, t, 8);
  drawBoulder(ctx, -60, 1560, 430, 760, 9, boil);
  const side = sideOf(t, { rear: 0.1, floor: 172, angry: age > 0.3 ? 0.2 : 0.8, gaze: { x: 0.8, y: 0.4 } });
  const hit = clawAt(side, 1);
  const k = 1.5;
  ctx.save();
  ctx.translate(contact.x - 40 * (1 - strikeAt(t)), contact.y - 40 * (1 - strikeAt(t)));
  ctx.rotate(0.62);
  placed(ctx, -(hit.club.x + CLUB_R) * k, -hit.club.y * k, k, () => drawSide(ctx, side, boil));
  ctx.restore();
  drawBoulder(ctx, 560, 1790, 900, 370, 12, boil);
  placed(ctx, 480, floor, 1.8, () => drawSnail(ctx, age, cycles(1, t), boil), -1);
  drawImpact(ctx, contact.x + 30, contact.y + 40, 340, age, boil);
  drawRubble(ctx, 1500, 1, boil);
}

/** Side view: he strikes from his burrow; then a punch-in on the crab's face. */
function drawCrabShot(ctx: Ctx, t: number, boil: number): void {
  const age = crackedAge(t);
  const strike = strikeAt(t);
  const ledge = 1300;
  const zoom = lerp(1, 1.62, ramp(age, 0.2, 0.28)) + 0.12 * Math.max(0, age - 0.28);
  const face = { x: 735, y: 1010 };
  const u = (zoom - 1) / 0.62;
  ctx.save();
  ctx.translate(lerp(face.x, 540, Math.min(1, u)), lerp(face.y, 790, Math.min(1, u)));
  ctx.scale(zoom, zoom);
  ctx.translate(-face.x, -face.y);
  drawWater(ctx, MOODS.coral, t, 1540, boil);
  drawRising(ctx, t, 8);
  const side = sideOf(t, { rear: 0.2, floor: 172, angry: age > 0.3 ? 0.2 : 0.8, gaze: { x: 0.8, y: 0.2 } });
  const k = 1.42;
  const at = { x: -440 + 50 * strike - 260 * ramp(age, 0.14, 0.28), y: 1010 };
  drawBurrow(ctx, 40, 990, 215, boil);
  drawBoulder(ctx, 560, 1720, 900, 440, 14, boil);
  const run = clamp01((age - 0.5) / 0.2);
  placed(ctx, face.x + 700 * Math.max(0, age - 0.5) ** 1.6, ledge + 24, 1.12, () => drawCrab(ctx, age, cycles(1, t), run, boil));
  placed(ctx, at.x, at.y, k, () => drawSide(ctx, side, boil));
  drawBoulder(ctx, -40, 1640, 330, 400, 17, boil);
  const hit = clawAt(side, 1);
  drawImpact(ctx, -390 + (hit.club.x + CLUB_R) * k, at.y + hit.club.y * k, 270, age, boil);
  drawRubble(ctx, 1500, 2, boil);
  ctx.restore();
  drawChip(ctx, LABELS.rude, 540, TEXT.rude.y, TEXT.rude.size, pop(t, AT.cracked + 0.27, 0.2), '#fffaf0');
}

const SHOTS: Readonly<Record<Scene, (ctx: Ctx, t: number, boil: number) => void>> = {
  hook: drawFront, england: drawFront, bam: drawFront, tough: drawFront,
  name: drawName, size: drawSize, punch: drawPunchShot,
  snail: drawSnailShot, crab: drawCrabShot,
};

export function createMantis(ctx: Ctx): Short {
  const paper = makePaper();
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const boil = boilAt(t);
    const jolt = shakeAt(t);
    const { scene, age } = sceneAt(t);
    const punch = ['hook', 'bam', 'tough'].includes(scene) ? 1 : 1 + 0.05 * (1 - ramp(age, 0, 0.35));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
    ctx.save();
    ctx.translate(540 + jolt.x, 760 + jolt.y);
    ctx.scale(punch, punch);
    ctx.translate(-540, -760);
    SHOTS[scene](ctx, t, boil);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = GRAIN;
    ctx.drawImage(paper, 0, 0);
    ctx.restore();
    const flash = flashAt(t);
    if (flash > 0) {
      ctx.save();
      ctx.globalAlpha = flash;
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
      ctx.restore();
    }
    drawCaption(ctx, t);
    ctx.restore();
  };
  return withCredit({ loopSeconds: LOOP_S, draw, audio: renderMantisAudio }, ctx, PAPER_ON_DARK);
}
