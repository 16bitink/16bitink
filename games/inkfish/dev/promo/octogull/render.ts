import { PAPER } from '../../../src/art/pen';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { creditAt } from '../credit';
import { lerp, ramp, VIDEO, type Short } from '../short';
import { coolWall, drawOnFloor, drawPanel, drawSunburst, harbourBack, PANEL, PRINT_BORDER, seafront } from './art/panels';
import { type Art, loadArt } from './art/sprites';
import { renderOctoGullAudio } from './audio';
import { createOctoGullKit } from './kit';
import { drawHook, drawWaterSet } from './scenes';
import { captionAt, KEY_WORDS, TEXT } from './script';
import { askAt, AT, camAt, flashAt, LOOP_S, placeAt, printAt, shotAt, wrap } from './story';

/** Draws the "this octopus caught a seagull" short (story.ts has the choreography, scenes.ts the waterline set). */

const DARK = '#10181e';
const SAID: TextInk = { fill: PAPER, halo: DARK };
const KEY: TextInk = { fill: '#ffd23e', halo: DARK };
const CAPTION_MAX_W = 1000;
const CREDIT = { text: 'InkFish · 16bit.ink', y: 1292, size: 46 } as const;

/** The spoken phrase in one row: words come up as they are said, the key word in yellow. */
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
  for (const [i, w] of words.entries()) {
    const ink = KEY_WORDS.has(w) ? KEY : SAID;
    const grow = i === now.word ? 1.06 : 1;
    drawTextLine(ctx, w, x + (natural[i]! * k) / 2, TEXT.caption.y, size * k * grow, 700, i <= now.word ? 1 : 0.8, ink);
    x += (natural[i]! + space) * k;
  }
}

function backdrop(ctx: CanvasRenderingContext2D, top: string, bottom: string): void {
  const g = ctx.createLinearGradient(0, 0, 0, VIDEO.height);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}

/** "In Victoria, Canada,": the breakwater on a postcard. */
function drawHarbour(ctx: CanvasRenderingContext2D, art: Art, t: number, s: number): void {
  backdrop(ctx, '#a9c9e6', '#2c6f86');
  drawPanel(ctx, PANEL, 0.012, (c) => harbourBack(c, PANEL, art.harbour, lerp(1.0, 1.08, s / 1.3), lerp(10, -20, s / 1.3)));
  drawTextLine(ctx, 'Ogden Point, Victoria · March 2012', VIDEO.width / 2, TEXT.place.y, TEXT.place.size, 700, placeAt(t), SAID);
}

/** "Seagulls steal everybody's lunch.": a flashback panel, the sandwich snatched. */
function drawSteal(ctx: CanvasRenderingContext2D, art: Art, t: number, s: number): void {
  backdrop(ctx, '#f7d48a', '#d9804a');
  const jolt = Math.max(0, 1 - Math.abs(t - AT.steal - 0.05) / 0.2);
  drawPanel(ctx, PANEL, -0.018 + 0.01 * jolt, (c) => {
    seafront(c, PANEL);
    drawOnFloor(c, art.snatch, PANEL, PANEL.w / 2 + 6 * Math.sin(s * 30) * jolt, 0.97, -8 * jolt);
  });
}

/** "This time, the lunch fought back!": the octopus holding the gull up, a sunburst. */
function drawFought(ctx: CanvasRenderingContext2D, art: Art, t: number, s: number): void {
  drawSunburst(ctx, 540, 880, s * 0.25);
  const hop = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - AT.fought + 0.05) / 0.5))));
  const pulse = 1 + 0.05 * Math.max(0, 1 - Math.abs(t - AT.back - 0.1) / 0.25);
  const k = 1.13 * pulse * lerp(0.92, 1, ramp(s, 0, 0.3));
  const img = art.hold;
  const w = img.width * k;
  const h = img.height * k;
  const sway = 0.03 * Math.sin(s * 5);
  ctx.save();
  ctx.translate(540, 900 - 50 * hop);
  ctx.rotate(sway);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
  // Sparkles round the prize.
  ctx.save();
  ctx.fillStyle = '#fffbe2';
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + s * 1.5;
    const r = 470 + 30 * Math.sin(s * 6 + i);
    const x = 540 + Math.cos(a) * r;
    const y = 880 + Math.sin(a) * r * 0.75;
    const z = 14 + 8 * Math.sin(s * 9 + i * 2);
    ctx.beginPath();
    ctx.moveTo(x, y - z);
    ctx.lineTo(x + z * 0.3, y);
    ctx.lineTo(x, y + z);
    ctx.lineTo(x - z * 0.3, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** "And nobody believed it…": two doubters, "?"s. */
function drawDoubt(ctx: CanvasRenderingContext2D, art: Art, t: number, s: number): void {
  backdrop(ctx, '#56677a', '#1d2733');
  drawPanel(ctx, PANEL, 0.01, (c) => {
    coolWall(c, PANEL);
    drawOnFloor(c, art.doubters, PANEL, PANEL.w / 2, 0.96, 3 * Math.sin(s * 4));
  });
  const ask = askAt(t);
  if (ask > 0) {
    drawTextLine(ctx, '?', 150, TEXT.ask.y + 6 * Math.sin(s * 7), TEXT.ask.size * ask, 700, ask, KEY);
    drawTextLine(ctx, '?', 955, TEXT.ask.y - 20 + 6 * Math.sin(s * 7 + 1.5), TEXT.ask.size * 0.85 * ask, 700, ask, KEY);
  }
}

let PHOTO: HTMLCanvasElement | null = null;

/** "until they saw the photos of": the woman with the long lens, the flash, the print zooming into frame 1. */
function drawPhoto(ctx: CanvasRenderingContext2D, art: Art, t: number, s: number): void {
  backdrop(ctx, '#2f5f73', '#0f222c');
  const raise = ramp(t, AT.saw - 0.1, AT.photos - 0.05);
  drawPanel(ctx, PANEL, -0.012, (c) => {
    harbourBack(c, PANEL, art.harbour, 1.25, -120);
    c.fillStyle = 'rgba(240,245,250,0.25)';
    c.fillRect(0, 0, PANEL.w, PANEL.h);
    drawOnFloor(c, art.photographer, PANEL, PANEL.w / 2 + 10, lerp(0.98, 1.03, s / 1.7), -10 * raise);
  });
  const p = printAt(t);
  if (!p) return;
  PHOTO ??= document.createElement('canvas');
  PHOTO.width = VIDEO.width;
  PHOTO.height = VIDEO.height;
  const pc = PHOTO.getContext('2d')!;
  drawHook(pc, art, t - LOOP_S);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.scale(p.k, p.k);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = '#fbf8f1';
  const B = PRINT_BORDER;
  ctx.fillRect(-VIDEO.width / 2 - B, -VIDEO.height / 2 - B, VIDEO.width + 2 * B, VIDEO.height + 2 * B);
  ctx.shadowColor = 'transparent';
  ctx.drawImage(PHOTO, -VIDEO.width / 2, -VIDEO.height / 2);
  ctx.restore();
}

function drawFlash(ctx: CanvasRenderingContext2D, t: number): void {
  const f = flashAt(t);
  if (f <= 0) return;
  ctx.fillStyle = `rgba(255,253,245,${0.85 * f})`;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}

function createOctoGullShort(ctx: CanvasRenderingContext2D, art: Art): Short {
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const shot = shotAt(t);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    switch (shot.name) {
      case 'hook':
        drawHook(ctx, art, t);
        break;
      case 'harbour':
        drawHarbour(ctx, art, t, shot.s);
        break;
      case 'float':
      case 'arm':
      case 'grab':
      case 'gone':
        drawWaterSet(ctx, art, t, camAt(t), shot.name);
        break;
      case 'steal':
        drawSteal(ctx, art, t, shot.s);
        break;
      case 'fought':
        drawFought(ctx, art, t, shot.s);
        break;
      case 'doubt':
        drawDoubt(ctx, art, t, shot.s);
        break;
      case 'photo':
        drawPhoto(ctx, art, t, shot.s);
        break;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawFlash(ctx, t);
    drawCaption(ctx, t);
    const credit = creditAt(t, LOOP_S);
    if (credit > 0) drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, CREDIT.y, CREDIT.size, 700, credit, SAID);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderOctoGullAudio };
}

export async function createOctoGull(ctx: CanvasRenderingContext2D): Promise<Short> {
  const art = await loadArt();
  if (new URLSearchParams(location.search).has('kit')) return createOctoGullKit(ctx, art);
  return createOctoGullShort(ctx, art);
}

