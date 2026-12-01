import { INK, type Pt } from '../../../../src/art/pen';
import { blob, hash } from '../../alvin/art/draw';
import { stroke } from '../../monkseal/art/researcherHead';
import { dab, mix, path, smoothLoop, softLine, taper } from '../../seal/art/paint';
import { drawEngraving } from './engraving';

/** The props: the floating straw hat, the old book, the lab's tank, camera and prop. */

/** A woven straw hat floating on the water, tilted, its brim half under. */
export function strawHat(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, tilt: number, dim: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  const straw = mix('#d8b06a', '#3a3a4a', dim);
  const shade = mix('#8a6a32', '#1e1e28', dim);
  ctx.beginPath();
  ctx.ellipse(0, 0, 120, 30, 0, 0, Math.PI * 2);
  ctx.fillStyle = straw;
  ctx.fill();
  stroke(ctx, 2.2);
  // The weave in rings round the brim.
  for (const r of [0.55, 0.75, 0.92]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 120 * r, 30 * r, 0, 0, Math.PI * 2);
    stroke(ctx, 1.2, shade);
  }
  const crown = smoothLoop([{ x: -58, y: 0 }, { x: -52, y: -48 }, { x: 0, y: -62 }, { x: 52, y: -48 }, { x: 58, y: 0 }, { x: 0, y: 12 }], 5);
  path(ctx, crown);
  const g = ctx.createLinearGradient(-60, -60, 60, 10);
  g.addColorStop(0, mix('#f0cc86', '#4a4a5a', dim));
  g.addColorStop(1, shade);
  ctx.fillStyle = g;
  ctx.fill();
  stroke(ctx, 2.2);
  softLine(ctx, [{ x: -57, y: -8 }, { x: 0, y: 2 }, { x: 57, y: -8 }], 10, mix('#5a2a1a', '#1a1a22', dim), 0.85, 3);
  for (let i = -4; i <= 4; i++) softLine(ctx, [{ x: i * 12, y: -56 + Math.abs(i) * 3 }, { x: i * 13, y: -6 }], 1.4, shade, 0.6, 2);
  // The water's line across the brim's far half.
  ctx.fillStyle = `rgba(40,38,50,${0.5 + 0.3 * dim})`;
  ctx.beginPath();
  ctx.ellipse(0, 12, 130, 18, 0, 0, Math.PI);
  ctx.fill();
  ctx.restore();
}

/**
 * An old book open on a desk: yellowed pages, lines of faded handwriting (no
 * readable words), an engraving of a horse and an eel on the right page.
 * `riffle` 0 .. 1 turns a page over; `stamp` 0 .. 1 slams a red "?" down.
 */
export function oldBook(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, riffle: number, stamp: number, boil: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // The leather cover under the pages.
  path(ctx, smoothLoop([{ x: -440, y: -300 }, { x: 0, y: -280 }, { x: 440, y: -300 }, { x: 450, y: 320 }, { x: 0, y: 340 }, { x: -450, y: 320 }], 3));
  ctx.fillStyle = '#5a2e1c';
  ctx.fill();
  stroke(ctx, 3);
  for (const side of [-1, 1]) {
    const page = [{ x: 0, y: -270 }, { x: side * 210, y: -290 }, { x: side * 420, y: -282 }, { x: side * 428, y: 300 }, { x: side * 210, y: 308 }, { x: 0, y: 320 }];
    path(ctx, smoothLoop(page, 4));
    const g = ctx.createLinearGradient(side * 430, 0, 0, 0);
    g.addColorStop(0, '#ead8a8');
    g.addColorStop(0.8, '#e2cc94');
    g.addColorStop(1, '#a88a52');
    ctx.fillStyle = g;
    ctx.fill();
    stroke(ctx, 2);
    ctx.save();
    ctx.clip();
    dab(ctx, side * 360, 240, 90, '150,110,50', 0.3);
    dab(ctx, side * 300, -230, 60, '150,110,50', 0.25);
    ctx.restore();
  }
  // Faded handwriting on the left page: wavy strokes, no words.
  for (let r = 0; r < 15; r++) {
    const y = -230 + r * 34;
    const len = r === 14 ? 160 : 300 + hash(r) * 50;
    const pts: Pt[] = Array.from({ length: 24 }, (_, i) => ({ x: -390 + (len * i) / 23, y: y + Math.sin(i * 2.6 + r) * 5 + (hash(r * 31 + i) - 0.5) * 4 }));
    softLine(ctx, pts, 3.2, '#5a4430', 0.55, 2);
  }
  // The engraving on the right page: a horse in the water, an eel rising at it.
  ctx.save();
  ctx.translate(210, 20);
  ctx.strokeStyle = '#4a3828';
  ctx.lineWidth = 3;
  ctx.strokeRect(-170, -200, 340, 330);
  ctx.beginPath();
  ctx.rect(-170, -200, 340, 330);
  ctx.clip();
  drawEngraving(ctx);
  ctx.restore();
  for (let r = 0; r < 4; r++) softLine(ctx, [{ x: 60, y: 180 + r * 30 }, { x: 360 - r * 30, y: 182 + r * 30 }], 3, '#5a4430', 0.5, 2);
  // The page turning over.
  if (riffle > 0 && riffle < 1) {
    const x = 420 * Math.cos(Math.PI * riffle);
    path(ctx, [{ x: 0, y: -270 }, { x, y: -286 + Math.sin(Math.PI * riffle) * -40 }, { x, y: 304 + Math.sin(Math.PI * riffle) * -40 }, { x: 0, y: 320 }]);
    ctx.fillStyle = riffle < 0.5 ? '#e8d6a6' : '#d8c08a';
    ctx.fill();
    stroke(ctx, 2);
  }
  // The stamp: a red "?" in a ring, coming down hard and landing at a slight angle.
  if (stamp > 0) {
    const land = Math.min(1, stamp * 1.6);
    const sc = 1 + 1.6 * (1 - land) ** 2;
    ctx.save();
    ctx.translate(200, -30);
    ctx.rotate(-0.18);
    ctx.scale(sc, sc);
    ctx.globalAlpha = Math.min(1, stamp * 3) * 0.88;
    ctx.strokeStyle = '#c0281e';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(0, 0, 150, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 126, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#c0281e';
    ctx.font = '700 230px Caveat';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 10);
    // Worn ink: a few gaps in the print.
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 14; i++) dab(ctx, (hash(i + boil * 0) - 0.5) * 280, (hash(i * 3.1) - 0.5) * 280, 8 + hash(i * 7) * 10, '0,0,0', 0.5);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * The lab: a glass tank of clear water on a bench, and over it the prop: a
 * metal plate on a rod held in a clamp, the eel's target. The tank's
 * inside spans x ±w/2 from cx, water from `water` down to `floor`.
 */
export interface Tank { readonly cx: number; readonly w: number; readonly top: number; readonly water: number; readonly floor: number }

export function tankBack(ctx: CanvasRenderingContext2D, k: Tank): void {
  const x0 = k.cx - k.w / 2;
  const g = ctx.createLinearGradient(0, k.water, 0, k.floor);
  g.addColorStop(0, '#7fb8c4');
  g.addColorStop(1, '#3a6a78');
  ctx.fillStyle = g;
  ctx.fillRect(x0, k.water, k.w, k.floor - k.water);
  ctx.fillStyle = 'rgba(200,230,240,0.18)';
  ctx.fillRect(x0, k.top, k.w, k.water - k.top);
  // Gravel on the floor.
  for (let i = 0; i < 70; i++) {
    const x = x0 + hash(i) * k.w;
    const y = k.floor - 6 - hash(i * 3) * 26;
    dab(ctx, x, y, 7 + hash(i * 5) * 6, i % 2 ? '120,104,80' : '70,64,56', 0.9);
  }
}

export function tankFront(ctx: CanvasRenderingContext2D, k: Tank, t: number): void {
  const x0 = k.cx - k.w / 2;
  ctx.save();
  // The surface seen through the glass, the glass's sheen and its frame.
  softLine(ctx, [{ x: x0, y: k.water }, { x: x0 + k.w, y: k.water }], 6, '#d8f2f6', 0.8, 3);
  for (let i = 0; i < 4; i++) {
    const x = x0 + ((i * 0.27 + t * 0.03) % 1) * k.w;
    softLine(ctx, [{ x, y: k.top + 20 }, { x: x + 60, y: k.floor - 20 }], 18, '#ffffff', 0.08, 4);
  }
  ctx.strokeStyle = '#2a3238';
  ctx.lineWidth = 14;
  ctx.strokeRect(x0, k.top, k.w, k.floor - k.top);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(x0 - 7, k.top - 7, k.w + 14, k.floor - k.top + 14);
  // The bench.
  ctx.fillStyle = '#4a3a30';
  ctx.fillRect(x0 - 80, k.floor + 7, k.w + 160, 60);
  softLine(ctx, [{ x: x0 - 80, y: k.floor + 12 }, { x: x0 + k.w + 80, y: k.floor + 12 }], 6, '#8a7060', 0.7, 3);
  ctx.restore();
}

/** The prop: a rod down from a clamp, a metal plate at its foot just over the water. Returns the plate's face. */
export function target(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): Pt {
  ctx.save();
  // The rod hangs from a clamp above the frame.
  taper(ctx, [{ x: x + 70 * s, y: -40 }, { x, y: y - 60 * s }], 14 * s, 12 * s, '#8a9098', 1);
  softLine(ctx, [{ x: x + 66 * s, y: -40 }, { x: x - 3 * s, y: y - 70 * s }], 4 * s, '#e6ecf0', 0.7, 2);
  const plate = [{ x: x - 30 * s, y: y - 80 * s }, { x: x + 30 * s, y: y - 80 * s }, { x: x + 34 * s, y }, { x: x - 34 * s, y }];
  path(ctx, plate);
  const g = ctx.createLinearGradient(x - 34 * s, 0, x + 34 * s, 0);
  g.addColorStop(0, '#dfe6ea');
  g.addColorStop(0.5, '#9aa4ac');
  g.addColorStop(1, '#5a646c');
  ctx.fillStyle = g;
  ctx.fill();
  stroke(ctx, 2.4);
  ctx.restore();
  return { x: x - 34 * s, y: y - 30 * s };
}

/** A video camera on a tripod, its red light on while it films. */
export function camera(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rec: number, t: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#26282e';
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  for (const dx of [-70, 0, 70]) {
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(dx, 330);
    ctx.stroke();
  }
  path(ctx, smoothLoop([{ x: -90, y: -50 }, { x: 70, y: -54 }, { x: 80, y: 36 }, { x: -90, y: 40 }], 3));
  const g = ctx.createLinearGradient(0, -54, 0, 40);
  g.addColorStop(0, '#5a5e68');
  g.addColorStop(1, '#1e2026');
  ctx.fillStyle = g;
  ctx.fill();
  stroke(ctx, 2.6);
  // The lens, facing left at the tank.
  ctx.fillStyle = '#16181c';
  ctx.fillRect(-150, -34, 64, 56);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(-150, -34, 64, 56);
  ctx.beginPath();
  ctx.ellipse(-152, -6, 10, 30, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#3a5a7a';
  ctx.fill();
  stroke(ctx, 2);
  dab(ctx, -154, -18, 8, '200,230,255', 0.8);
  const on = rec * (Math.sin(t * Math.PI * 2 * 1.5) > -0.3 ? 1 : 0.25);
  blob(ctx, 52, -30, 22, 22, 0, '255,60,40', 0.6 * on);
  ctx.fillStyle = on > 0.5 ? '#ff3a28' : '#6a1a14';
  ctx.beginPath();
  ctx.arc(52, -30, 8, 0, Math.PI * 2);
  ctx.fill();
  stroke(ctx, 1.6);
  ctx.restore();
}
