import { drawSpokenLine, INK_ON_PAPER } from '../captions';
import { withCredit } from '../credit';
import { INK, PAPER_FILL, RED } from '../../../src/art/palette';
import { makeCanvas, Pen } from '../../../src/art/pen';
import { VIDEO, type Short } from '../short';
import { boilAt } from '../sprites';
import { renderCapCrabAudio } from './audio';
import { type BeachArt, drawBeach, makeBeach } from './art/beach';
import labUrl from './art/lab.png?url';
import { type Cast, type CrabSet, drawCrabAt, makeCast } from './cast';
import {
  CROWD, crowdCrabAt, crowdZoom, GREY_CRAB, greyAt, greyZoom, homeCrab, type HomeId, LAB, labToScreen, LOOP_S, MAP_PINS, MAT, PHOTO, PHOTO_COUNT, photosAt,
  pinPulse, shotAt, spokenAt, trioAt, walkAt, washAt,
} from './story';

/** Draws #168 "This hermit crab lives in a bottle cap" (story.ts has the choreography). */

interface Kit {
  readonly beach: BeachArt;
  readonly cast: Cast;
  readonly lab: HTMLImageElement;
  readonly photos: readonly HTMLCanvasElement[];
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`capcrab: ${url} failed to load`));
    img.src = url;
  });
}

/** Zoomed `z` about screen point (ax, ay). */
function zoomed(ctx: CanvasRenderingContext2D, z: number, ax: number, ay: number, draw: () => void): void {
  ctx.save();
  ctx.translate(ax, ay);
  ctx.scale(z, z);
  ctx.translate(-ax, -ay);
  draw();
  ctx.restore();
}

// ---------------------------------------------------------------- the photos on the wall

/** What the beach photos show: a crab in its home, on sand of the morning or of noon. */
const PHOTO_HOMES: readonly HomeId[] = ['whelk', 'cap', 'whelk', 'can', 'cap1', 'whelk', 'jar', 'cap3', 'whelk', 'cap2', 'whelk', 'cap4'];

function makePhoto(set: CrabSet, i: number): HTMLCanvasElement {
  const w = PHOTO.w - 24;
  const h = PHOTO.h - 62;
  const { canvas, ctx } = makeCanvas(w, h);
  const warm = i % 3 === 1;
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.4);
  sky.addColorStop(0, warm ? '#f6c79a' : '#86c6ea');
  sky.addColorStop(1, warm ? '#fbe6c6' : '#d8eff2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.4);
  ctx.fillStyle = warm ? '#7fb6c4' : '#5ea9cf';
  ctx.fillRect(0, h * 0.3, w, h * 0.14);
  const sand = ctx.createLinearGradient(0, h * 0.42, 0, h);
  sand.addColorStop(0, '#cdb382');
  sand.addColorStop(1, '#efdfb6');
  ctx.fillStyle = sand;
  ctx.fillRect(0, h * 0.42, w, h * 0.58);
  const pen = new Pen(ctx, 77 + i, 0.4);
  pen.hair([{ x: 0, y: h * 0.44 }, { x: w, y: h * 0.43 }], 1.4, PAPER_FILL, 0.8);
  const facing = i % 2 ? -1 : 1;
  drawCrabAt(ctx, set, { x: w / 2 - facing * 12, y: h * 0.86, k: PHOTO_HOMES[i] === 'can' ? 0.62 : 0.76, facing, home: PHOTO_HOMES[i]! }, i % 3);
  return canvas;
}

function drawPhotos(ctx: CanvasRenderingContext2D, kit: Kit, t: number): void {
  for (const s of photosAt(t)) {
    ctx.save();
    ctx.translate(s.cx, s.top + PHOTO.h / 2);
    ctx.rotate(s.tilt);
    ctx.scale(Math.max(0.02, s.open), 1);
    // A soft shadow on the wall, the white polaroid card, the picture, and a pin.
    ctx.fillStyle = 'rgba(40,30,20,0.22)';
    ctx.fillRect(-PHOTO.w / 2 + 6, -PHOTO.h / 2 + 8, PHOTO.w, PHOTO.h);
    ctx.fillStyle = '#fbf8f0';
    ctx.fillRect(-PHOTO.w / 2, -PHOTO.h / 2, PHOTO.w, PHOTO.h);
    ctx.drawImage(kit.photos[s.photo % PHOTO_COUNT]!, -PHOTO.w / 2 + 12, -PHOTO.h / 2 + 12);
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-PHOTO.w / 2, -PHOTO.h / 2, PHOTO.w, PHOTO.h);
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.fillStyle = '#d8452f';
    ctx.beginPath();
    ctx.arc(s.cx, s.top + 6, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(s.cx - 3, s.top + 3, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLab(ctx: CanvasRenderingContext2D, kit: Kit, t: number): void {
  const img = kit.lab;
  // The wall above, continued from the picture's top row; the desk below.
  ctx.drawImage(img, LAB.sx, LAB.sy, LAB.sw, 2, LAB.x, 0, LAB.w, LAB.y + 2);
  const desk = ctx.createLinearGradient(0, LAB.y + LAB.h, 0, VIDEO.height);
  desk.addColorStop(0, '#8a5a2e');
  desk.addColorStop(1, '#5e3b1d');
  ctx.fillStyle = desk;
  ctx.fillRect(0, LAB.y + LAB.h - 2, VIDEO.width, VIDEO.height);
  ctx.drawImage(img, LAB.sx, LAB.sy, LAB.sw, LAB.sh, LAB.x, LAB.y, LAB.w, LAB.h);
  drawPhotos(ctx, kit, t);
  // The map's pins ping, one after another, from "all over the world".
  MAP_PINS.forEach(([rx, ry], i) => {
    const u = pinPulse(t, i);
    if (u < 0) return;
    const p = labToScreen(rx, ry);
    ctx.save();
    ctx.strokeStyle = RED;
    ctx.globalAlpha = 0.9 * (1 - u);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 4, 6 + 26 * u, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });
}

// ---------------------------------------------------------------- the beach views

function drawWalk(ctx: CanvasRenderingContext2D, kit: Kit, t: number, boil: number): void {
  const w = walkAt(t);
  drawBeach(ctx, kit.beach, w.camX, w.wash, boil);
  for (const c of [w.whelk, w.cap]) if (c.x > -600 && c.x < VIDEO.width + 300) drawCrabAt(ctx, kit.cast.big, c, boil);
}

function drawCrowd(ctx: CanvasRenderingContext2D, kit: Kit, t: number, boil: number): void {
  zoomed(ctx, crowdZoom(t), 540, 1000, () => {
    drawBeach(ctx, kit.beach, 0, washAt(t), boil);
    for (const c of CROWD) {
      const place = crowdCrabAt(c, t);
      if (place) drawCrabAt(ctx, kit.cast.small, place, boil);
    }
  });
}

/** Overcast: the colour drained and a cool grey laid over it. */
function overcast(ctx: CanvasRenderingContext2D, grey: number): void {
  if (grey <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'saturation';
  ctx.globalAlpha = 0.8 * grey;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.45 * grey;
  ctx.fillStyle = '#8d97a6';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.restore();
}

function drawGrey(ctx: CanvasRenderingContext2D, kit: Kit, t: number, boil: number): void {
  zoomed(ctx, greyZoom(t), 420, 1000, () => {
    drawBeach(ctx, kit.beach, 300, washAt(t), boil);
    drawCrabAt(ctx, kit.cast.big, GREY_CRAB, boil);
  });
  overcast(ctx, greyAt(t));
}

function drawTrio(ctx: CanvasRenderingContext2D, kit: Kit, t: number, boil: number): void {
  drawBeach(ctx, kit.beach, -600, washAt(t), boil);
  for (const c of trioAt(t)) drawCrabAt(ctx, kit.cast.big, c, boil);
}

/** A coir doormat lying in front of the cap's opening, "HOME" stencilled on it. */
function drawMat(ctx: CanvasRenderingContext2D, boil: number): void {
  const { x, y, w, h } = MAT;
  const pen = new Pen(ctx, 1680 + boil, 0.5);
  const shape = [{ x: x + 40, y: y - h / 2 }, { x: x + w - 30, y: y - h / 2 }, { x: x + w, y: y + h / 2 }, { x, y: y + h / 2 }];
  pen.fill(shape.map((p) => ({ x: p.x + 6, y: p.y + 8 })), INK, 0.12);
  pen.fill(shape, '#b8844a', 1);
  pen.clipped(shape, () => {
    const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    g.addColorStop(0, 'rgba(255,230,180,0.35)');
    g.addColorStop(1, 'rgba(80,40,10,0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y - h / 2, w, h);
    pen.hatch(shape, 4, 1.45, 0.6, { color: '#6b4420', alpha: 0.45 });
  });
  const inner = [{ x: x + 58, y: y - h / 2 + 9 }, { x: x + w - 46, y: y - h / 2 + 9 }, { x: x + w - 22, y: y + h / 2 - 9 }, { x: x + 22, y: y + h / 2 - 9 }];
  outline(ctx, inner, '#5a3514', 2.4, 0.8);
  ctx.save();
  ctx.translate(x + w * 0.74, y + 4);
  ctx.transform(1, 0, -0.35, 1, 0, 0);
  ctx.scale(1, 0.55);
  ctx.font = '700 64px Caveat';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#4a2a0e';
  ctx.globalAlpha = 0.85;
  ctx.fillText('HOME', 0, 0);
  ctx.restore();
  outline(ctx, shape, INK, 2, 0.9);
}

/** A straight-edged outline (the pen's strokes round off corners). */
function outline(ctx: CanvasRenderingContext2D, pts: readonly { x: number; y: number }[], colour: string, width: number, alpha: number): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawHome(ctx: CanvasRenderingContext2D, kit: Kit, t: number, boil: number): void {
  drawBeach(ctx, kit.beach, -1200, washAt(t), boil);
  drawMat(ctx, boil);
  drawCrabAt(ctx, kit.cast.big, homeCrab(t), boil);
}

function createInner(ctx: CanvasRenderingContext2D, kit: Kit): Short {
  return {
    loopSeconds: LOOP_S,
    draw(seconds: number): void {
      const t = ((seconds % LOOP_S) + LOOP_S) % LOOP_S;
      const boil = boilAt(t);
      const shot = shotAt(t);
      if (shot === 'walk') drawWalk(ctx, kit, t, boil);
      else if (shot === 'lab') drawLab(ctx, kit, t);
      else if (shot === 'crowd') drawCrowd(ctx, kit, t, boil);
      else if (shot === 'grey') drawGrey(ctx, kit, t, boil);
      else if (shot === 'trio') drawTrio(ctx, kit, t, boil);
      else drawHome(ctx, kit, t, boil);
      for (const r of spokenAt(t)) drawSpokenLine(ctx, r.words, r.current, INK_ON_PAPER, RED, r.y, r.size, r.unsaid);
    },
    audio: renderCapCrabAudio,
  };
}

/** The short with its "InkCrab · 16bit.ink" credit, which main.ts doesn't add for this one. */
export async function createCapCrab(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast = makeCast();
  const kit: Kit = { beach: makeBeach(), cast, lab: await loadImage(labUrl), photos: Array.from({ length: PHOTO_COUNT }, (_, i) => makePhoto(cast.small, i)) };
  return withCredit(createInner(ctx, kit), ctx);
}

