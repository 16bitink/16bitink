import { makeDraw, pt } from '../../../src/art/kit';
import { makeCanvas } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import { createRng } from '../../../src/logic/rng';
import { ART, paintPictures } from './engrave';
import { bookCobras, bookMongoose, bookZoom } from './story';

/**
 * "In Kipling's Jungle Book…": an old copy open on a dark table under a
 * lamp. The left page carries the title and the author; the right page the
 * chapter's name over a picture in the manner of an old engraving
 * (engrave.ts: our own mongoose and cobras turned into sepia line work; no
 * real illustration copied). The picture fills in as the words name it: the
 * mongoose first, then the two cobras.
 */
export interface Book {
  readonly table: HTMLCanvasElement;
  readonly spread: HTMLCanvasElement;
  /** The picture empty, with the mongoose, and with the mongoose and both cobras. */
  readonly art: readonly HTMLCanvasElement[];
}

const SPREAD = { x: 40, y: 600, w: 1000, h: 660 } as const;
const INKED = '#3a2a18';

function paintTable(w: number, h: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#3e2616');
  g.addColorStop(1, '#1b1008');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const rng = createRng(41);
  for (let i = 0; i < 80; i++) {
    const y = rng() * h;
    ctx.strokeStyle = `rgba(${rng() < 0.5 ? '20,10,4' : '110,70,40'},${0.15 + rng() * 0.2})`;
    ctx.lineWidth = 1 + rng() * 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(w * 0.3, y + (rng() - 0.5) * 30, w * 0.7, y + (rng() - 0.5) * 30, w, y + (rng() - 0.5) * 20);
    ctx.stroke();
  }
  glaze(ctx, 330, 520, 760, 620, 0, '#ffcf80', 0.32);
  return canvas;
}

function paintSpread(w: number, h: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(w, h);
  const d = makeDraw(ctx, 51, 0, 0);
  const { x, y, w: sw, h: sh } = SPREAD;
  const mid = x + sw / 2;
  glaze(ctx, mid, y + sh + 10, sw * 0.6, 40, 0, '#000000', 0.55);
  // The cover's edge under the pages, then the page block's edges.
  ctx.fillStyle = '#5a1f16';
  ctx.beginPath();
  ctx.roundRect(x - 14, y - 10, sw + 28, sh + 30, 12);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#e2d2ad' : '#cdbb94';
    ctx.fillRect(x + 4, y + sh + 2 + i * 2.4, sw - 8, 2.4);
  }
  for (const [px, flip] of [[x, 1], [mid, -1]] as const) {
    const page = ctx.createLinearGradient(px, 0, px + sw / 2, 0);
    const stops: readonly (readonly [number, string])[] = flip === 1
      ? [[0, '#e6d6b1'], [0.08, '#f1e5c8'], [0.85, '#eadbb9'], [1, '#bfa97e']]
      : [[0, '#bfa97e'], [0.12, '#eadbb9'], [0.92, '#f1e5c8'], [1, '#e6d6b1']];
    for (const [k, c] of stops) page.addColorStop(k, c);
    ctx.fillStyle = page;
    ctx.fillRect(px, y, sw / 2, sh);
  }
  // Foxing: a few pale brown age spots.
  const rng = createRng(77);
  for (let i = 0; i < 26; i++) glaze(ctx, x + rng() * sw, y + rng() * sh, 6 + rng() * 22, 5 + rng() * 16, 0, '#b08a52', 0.12);
  d.pen.hair([pt(mid, y + 4), pt(mid, y + sh - 4)], 2, '#7d6640', 0.7);
  // The left page: title, author, an ornament, and the first lines of text as grey rules.
  const lx = x + sw / 4;
  ctx.fillStyle = INKED;
  ctx.textAlign = 'center';
  ctx.font = '700 56px Georgia, serif';
  ctx.fillText('THE JUNGLE', lx, y + 150);
  ctx.fillText('BOOK', lx, y + 214);
  ctx.font = 'italic 38px Georgia, serif';
  ctx.fillText('Rudyard Kipling', lx, y + 278);
  d.pen.stroke([pt(lx - 120, y + 312), pt(lx - 20, y + 306), pt(lx, y + 300), pt(lx + 20, y + 306), pt(lx + 120, y + 312)], 2.4, INKED, 0.9, false);
  d.pen.circle(lx, y + 300, 6, 2, INKED);
  for (let i = 0; i < 9; i++) {
    const ly = y + 370 + i * 28;
    const len = i === 8 ? 180 : 330 + rng() * 40;
    ctx.fillStyle = 'rgba(120, 100, 70, 0.45)';
    ctx.fillRect(lx - 185, ly, len, 5);
  }
  // The right page: the chapter's name over the picture's frame.
  const rx = mid + sw / 4;
  ctx.fillStyle = INKED;
  ctx.font = 'italic 40px Georgia, serif';
  ctx.fillText('Rikki-Tikki-Tavi', rx, y + 100);
  ctx.strokeStyle = INKED;
  ctx.lineWidth = 3;
  ctx.strokeRect(ART.x - 8, ART.y - 8, ART.w + 16, ART.h + 16);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(ART.x - 14, ART.y - 14, ART.w + 28, ART.h + 28);
  return canvas;
}

export function bakeBook(w: number, h: number): Book {
  return { table: paintTable(w, h), spread: paintSpread(w, h), art: paintPictures() };
}

export function drawBook(ctx: CanvasRenderingContext2D, book: Book, t: number): void {
  ctx.drawImage(book.table, 0, 0);
  ctx.save();
  const k = bookZoom(t);
  ctx.translate(540, 930);
  ctx.scale(k, k);
  ctx.translate(-540, -930);
  ctx.drawImage(book.spread, 0, 0);
  ctx.drawImage(book.art[0]!, ART.x, ART.y);
  ctx.globalAlpha = bookMongoose(t);
  ctx.drawImage(book.art[1]!, ART.x, ART.y);
  ctx.globalAlpha = bookCobras(t);
  ctx.drawImage(book.art[2]!, ART.x, ART.y);
  ctx.restore();
}
