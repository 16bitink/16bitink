import { INK, PAPER } from '../../../src/art/pen';
import { BOIL_FRAMES } from '../../../src/art/textures';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { creditAt, PAPER_ON_DARK } from '../credit';
import { VIDEO, type Short } from '../short';
import { makeSprite, type Sprite } from '../sprites';
import { renderPufferCircleAudio } from './audio';
import { drawFloor } from './floor';
import { drawPuffer, eyeOn, type PufferLook } from './fishfx';
import {
  drawChip, drawCircle, drawDust, drawEgg, drawGrain, drawHeart, drawLens, drawMeasure, drawMood, drawNight, drawSky, GOLD, makeSea, makeShallows,
} from './scene';
import { captionAt, CREDIT, KEY_WORDS, LABELS, TEXT } from './script';
import {
  AT, beatAt, boilAt, builtAt, camAt, clockAt, CUTS, dateOutfitAt, dustAt, eggAt, EGGS, eggSpot, femaleAt, fishAt, FISH_LEN, heartAt, lensAt, LOOP_S, measureAt,
  moodAt, poofAt, RADIUS, shotAt, sizeAt, sweatAt, toScreen, wrap, type Camera, FOCUS,
} from './story';

/** Draws "This tiny fish built THAT!" (story.ts has the choreography). */

const CAPTION_MAX_W = 980;
const KEY: TextInk = { fill: GOLD, halo: INK };
const CAPTION_INK: TextInk = { fill: PAPER, halo: INK };

/** The spoken phrase, key words in gold, over a paper-coloured fill with an ink halo. */
function drawCaption(ctx: CanvasRenderingContext2D, t: number): void {
  const line = captionAt(t);
  if (!line) return;
  const size = TEXT.caption.size;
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
  words.forEach((w, i) => drawTextLine(ctx, w, centres[i]!, TEXT.caption.y, size * k, 700, 1, KEY_WORDS.has(w) ? KEY : CAPTION_INK));
}

function drawCredit(ctx: CanvasRenderingContext2D, t: number): void {
  const alpha = creditAt(t, LOOP_S);
  if (alpha > 0) drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, CREDIT.y, CREDIT.size, 700, alpha, PAPER_ON_DARK);
}

/** The day counter: the sun or moon in its window and "DAY n". */
function drawClock(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  const c = clockAt(t);
  if (!c || c.show <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = c.show;
  drawSky(ctx, VIDEO.width / 2, 350, 52, c.night, boil);
  drawTextLine(ctx, `DAY ${c.day}`, VIDEO.width / 2, TEXT.day.y, TEXT.day.size, 700, c.show, CAPTION_INK);
  ctx.restore();
}

/** The world under the camera: the sand, the circle, the eggs. */
function drawWorld(ctx: CanvasRenderingContext2D, sea: HTMLCanvasElement, cam: Camera, t: number, boil: number): void {
  ctx.drawImage(sea, 0, 0);
  ctx.save();
  ctx.translate(FOCUS.x, FOCUS.y);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.x, -cam.y);
  drawGrain(ctx, cam.z, boil);
  drawCircle(ctx, builtAt(t), boil, cam.z);
  if (wrap(t) < CUTS.fish + 0.3) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 260);
    g.addColorStop(0, 'rgba(255,235,170,0.6)');
    g.addColorStop(1, 'rgba(255,235,170,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-300, -300, 600, 600);
  }
  const glow = Math.max(0, Math.min(1, (wrap(t) - AT.middle) / 0.4)) * (wrap(t) < CUTS.date ? 1 : 0);
  if (glow > 0) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 190);
    g.addColorStop(0, `rgba(255,224,140,${0.55 * glow})`);
    g.addColorStop(1, 'rgba(255,224,140,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-200, -200, 400, 400);
  }
  for (let i = 0; i < EGGS; i++) {
    const p = eggSpot(i);
    drawEgg(ctx, p.x, p.y, 17, eggAt(t, i), cam.z);
  }
  ctx.restore();
}

/** The size bracket under the fish in the close-up, with its two labels. */
function drawSizeLabels(ctx: CanvasRenderingContext2D, cam: Camera, t: number): void {
  const s = sizeAt(t);
  if (s.bracket <= 0.01) return;
  const len = cam.z * FISH_LEN;
  const y = FOCUS.y + len * 0.34;
  const half = (len / 2) * s.bracket;
  ctx.save();
  for (const [color, w] of [[PAPER, 14], [INK, 6]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(VIDEO.width / 2 - half, y);
    ctx.lineTo(VIDEO.width / 2 + half, y);
    for (const d of [-1, 1]) {
      ctx.moveTo(VIDEO.width / 2 + d * half, y - 26);
      ctx.lineTo(VIDEO.width / 2 + d * half, y + 26);
    }
    ctx.stroke();
  }
  ctx.restore();
  drawChip(ctx, LABELS.inches, 380, y + 120, TEXT.chip.size, s.inches);
  drawChip(ctx, LABELS.cm, 700, y + 120, TEXT.chip.size, s.cm);
}

/** The measure across the circle at its widest, 6 ft and 2 m. */
function drawMeasureLabels(ctx: CanvasRenderingContext2D, cam: Camera, t: number): void {
  const m = measureAt(t);
  if (m.line <= 0.01) return;
  const y = toScreen(cam, 0, 0).y;
  drawMeasure(ctx, y, RADIUS * cam.z, m.line);
  drawChip(ctx, LABELS.feet, 330, y - 100, TEXT.measure.size, m.feet);
  drawChip(ctx, LABELS.metres, 760, y - 100, TEXT.measure.size, m.metres);
}

/** A teardrop of sweat (screen px). */
function drawSweat(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#a9ddf0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.bezierCurveTo(26, -2, 22, 24, 0, 24);
  ctx.bezierCurveTo(-22, 24, -26, -2, 0, -34);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function maleLook(t: number, cam: Camera): PufferLook {
  const u = wrap(t);
  const f = fishAt(t);
  const at = toScreen(cam, f.x, f.y);
  const shot = shotAt(u);
  const dateOn = dateOutfitAt(u);
  return {
    x: at.x, y: at.y, length: cam.z * FISH_LEN, heading: f.heading, droop: f.droop, beat: beatAt(u), effort: f.effort,
    spines: shot === 'date' ? 0.3 * dateOn : 0, smug: shot === 'date' ? dateOn * 0.7 : 0,
    tongue: shot === 'tired' ? 0.5 + 0.4 * Math.sin(u * 22) : 0, dateOutfit: dateOn,
  };
}

/** Hearts drifting up from the pair (the visit) or the date's fish. */
function drawHearts(ctx: CanvasRenderingContext2D, cam: Camera, t: number, at: { x: number; y: number }): void {
  for (let i = 0; i < 7; i++) {
    const age = heartAt(t, i);
    if (age <= 0) continue;
    const x = at.x + 150 * Math.sin(i * 2.4 + age * 3) + (i - 3) * 40;
    const y = Math.max(300, at.y - 120 - age * 400);
    drawHeart(ctx, x, y, (60 + 40 * ((i * 5) % 3)) * Math.min(1, age * 6) * (cam.z > 1 ? 1.4 : 1), 0.25 * Math.sin(i + age * 6), Math.min(1, (1 - age) * 2.2));
  }
}

function drawTop(ctx: CanvasRenderingContext2D, sea: HTMLCanvasElement, sprite: Sprite, t: number, boil: number): void {
  const u = wrap(t);
  const cam = camAt(u);
  drawWorld(ctx, sea, cam, u, boil);
  const male = maleLook(u, cam);
  drawPuffer(ctx, sprite, boil, male);
  const her = femaleAt(u);
  if (her) {
    const p = toScreen(cam, her.x, her.y);
    drawPuffer(ctx, sprite, boil, { x: p.x, y: p.y, length: cam.z * FISH_LEN, heading: her.heading, mirrored: her.mirrored, beat: beatAt(u) + 1, effort: 0.3, her: true });
    drawHearts(ctx, cam, u, p);
  }
  if (shotAt(u) === 'date') drawHearts(ctx, cam, u, { x: male.x, y: male.y });
  drawSizeLabels(ctx, cam, u);
  drawMeasureLabels(ctx, cam, u);
  const lens = lensAt(u);
  if (lens > 0.01) {
    const c = toScreen(cam, 330 - 260 * lens, -150);
    drawLens(ctx, c.x, c.y, 140, lens);
  }
  const dust = dustAt(u);
  if (dust > 0) drawDust(ctx, FOCUS.x, FOCUS.y, 380, dust * 0.9, 3.3);
  if (shotAt(u) === 'tired') {
    const eye = eyeOn(male);
    for (let i = 0; i < 3; i++) {
      const age = sweatAt(u, i);
      if (age <= 0) continue;
      const dir = i === 1 ? -1 : 1;
      drawSweat(ctx, eye.x + dir * (70 + 260 * age) * (1 + 0.3 * i), eye.y - 130 - 160 * age + 640 * age * age * 0.6, 1.5, 1 - age * age);
    }
  }
  const poof = poofAt(u);
  if (poof > 0) {
    const bow = eyeOn(male);
    drawDust(ctx, bow.x + male.length * 0.12, bow.y + male.length * 0.12, male.length * 0.5, poof, 6.1);
  }
}

function createShort(ctx: CanvasRenderingContext2D, sprite: Sprite): Short {
  const sea = makeSea();
  const shallows = makeShallows();
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const boil = boilAt(t) % BOIL_FRAMES;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (shotAt(t) === 'floor') drawFloor(ctx, shallows, sprite, t, boil);
    else drawTop(ctx, sea, sprite, t, boil);
    const night = clockAt(t)?.night ?? 0;
    drawNight(ctx, night);
    drawMood(ctx, moodAt(t));
    drawClock(ctx, t, boil);
    drawCaption(ctx, t);
    drawCredit(ctx, t);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderPufferCircleAudio };
}

export function createPufferCircle(ctx: CanvasRenderingContext2D): Short {
  return createShort(ctx, makeSprite('puffer', 6));
}
