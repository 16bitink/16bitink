import { INK, PAPER, type Pt } from '../../../src/art/pen';
import { drawTextLine, INK_ON_PAPER, type TextInk } from '../captions';
import { VIDEO } from '../short';
import { TEXT } from './script';
import { drawVignette } from './sea';
import { AT, CUTS, cycles, mapAt, wrap, yearAt } from './story';

/**
 * "Off Bremer Bay, Australia, in 2019,": the sea's surface off the south
 * coast of Western Australia, a pale morning sky, the low granite headlands
 * and a white beach across the bay; far out, a blow and a cluster of black
 * fins. A little ink map card of Australia with a pin at Bremer Bay pops in on
 * "Bremer", and "2019" on its own tag on "2019".
 */

const HORIZON = 1010;
const RED = '#d8402e';
const RED_ON_PAPER: TextInk = { fill: RED, halo: PAPER };

/** Australia's coast, [longitude, latitude], rough but recognisable; and Tasmania (from ../orcawhale/surface.ts). */
const MAINLAND: readonly (readonly [number, number])[] = [
  [113.6, -22.0], [114.2, -26.3], [115.0, -29.5], [115.7, -31.8], [115.0, -34.3], [117.9, -35.1], [119.4, -34.4], [123.6, -33.9],
  [126.0, -32.3], [129.0, -31.6], [131.2, -31.5], [134.2, -32.9], [135.9, -34.8], [137.7, -33.0], [138.0, -35.6], [139.6, -37.0],
  [140.9, -38.1], [143.5, -38.8], [144.9, -37.9], [146.3, -39.1], [148.0, -37.8], [149.9, -37.5], [150.9, -34.4], [151.3, -33.8],
  [152.5, -32.4], [153.6, -28.6], [153.1, -26.0], [152.9, -25.3], [151.0, -23.5], [149.4, -21.3], [146.8, -19.2], [145.4, -16.4],
  [145.3, -14.9], [143.6, -14.3], [142.5, -10.7], [141.6, -12.9], [141.5, -15.5], [140.8, -17.5], [139.3, -17.4], [137.7, -16.2],
  [135.9, -15.0], [136.7, -12.3], [135.3, -12.0], [132.6, -11.5], [131.0, -12.2], [130.1, -13.0], [129.4, -14.9], [128.1, -15.0],
  [126.0, -14.1], [124.4, -15.5], [122.2, -17.3], [121.1, -19.4], [118.8, -20.3], [116.7, -20.6], [114.6, -21.8],
];
const TASMANIA: readonly (readonly [number, number])[] = [[144.6, -40.7], [148.3, -40.9], [148.3, -42.2], [147.0, -43.6], [145.2, -42.2]];
/** Bremer Bay, Western Australia. */
const BREMER: readonly [number, number] = [119.4, -34.4];

/** The map card: its middle, size, and px per degree. */
const CARD = { x: 540, y: 470, w: 440, h: 360, scale: 9.2, mid: [133.5, -26] as const } as const;
const project = ([lon, lat]: readonly [number, number]): Pt => ({
  x: (lon - CARD.mid[0]) * CARD.scale,
  y: -(lat - CARD.mid[1]) * CARD.scale * 1.1,
});

function shape(ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

/** A pop with a little overshoot, from the moment it starts showing. */
const popOf = (s: number): number => (s < 0.35 ? 0.7 + 0.3 * Math.sin((Math.min(1, s / 0.35) * Math.PI) / 2) + 0.12 * Math.sin(Math.min(1, s / 0.35) * Math.PI) : 1);

function drawCard(ctx: CanvasRenderingContext2D, t: number): void {
  const show = mapAt(t);
  if (show <= 0) return;
  const u = wrap(t);
  ctx.save();
  ctx.globalAlpha = show;
  ctx.translate(CARD.x, CARD.y);
  ctx.rotate(-0.035);
  const pop = popOf(u - AT.bremer + 0.08);
  ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(-CARD.w / 2 + 12, -CARD.h / 2 + 14, CARD.w, CARD.h);
  ctx.fillStyle = PAPER;
  ctx.fillRect(-CARD.w / 2, -CARD.h / 2, CARD.w, CARD.h);
  ctx.strokeStyle = 'rgba(40,70,100,0.2)';
  ctx.lineWidth = 2;
  for (let y = -CARD.h / 2 + 22; y < CARD.h / 2 - 10; y += 20) {
    ctx.beginPath();
    ctx.moveTo(-CARD.w / 2 + 14, y);
    ctx.lineTo(CARD.w / 2 - 14, y + 5);
    ctx.stroke();
  }
  for (const land of [MAINLAND, TASMANIA]) {
    shape(ctx, land.map(project));
    ctx.fillStyle = '#d9c39a';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  // The pin at Bremer Bay, dropping in, and a ring pulsing round it.
  const pin = project(BREMER);
  const drop = Math.min(1, Math.max(0, (u - AT.bremer) / 0.25));
  const pinY = pin.y - 60 * (1 - drop) ** 2;
  const ring = ((u - AT.bremer) % 0.8) / 0.8;
  if (drop >= 1) {
    ctx.strokeStyle = `rgba(216,64,46,${(0.8 * (1 - ring)).toFixed(3)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(pin.x, pin.y, 8 + 26 * ring, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.moveTo(pin.x, pinY);
  ctx.bezierCurveTo(pin.x - 20, pinY - 22, pin.x - 18, pinY - 46, pin.x, pinY - 46);
  ctx.bezierCurveTo(pin.x + 18, pinY - 46, pin.x + 20, pinY - 22, pin.x, pinY);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(pin.x, pinY - 31, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeRect(-CARD.w / 2 + 2, -CARD.h / 2 + 2, CARD.w - 4, CARD.h - 4);
  ctx.restore();
  drawTextLine(ctx, 'Bremer Bay, Australia', VIDEO.width / 2, TEXT.place.y, TEXT.place.size, 700, show, INK_ON_PAPER);
}

/** "2019" on a red-edged paper tag. */
function drawYear(ctx: CanvasRenderingContext2D, t: number): void {
  const show = yearAt(t);
  if (show <= 0) return;
  const pop = popOf(wrap(t) - AT.year + 0.06);
  const y = TEXT.year.y;
  ctx.save();
  ctx.globalAlpha = show;
  ctx.translate(VIDEO.width / 2, y - TEXT.year.size * 0.32);
  ctx.rotate(0.04);
  ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-120 + 8, -62 + 10, 240, 124);
  ctx.fillStyle = PAPER;
  ctx.fillRect(-120, -62, 240, 124);
  ctx.strokeStyle = RED;
  ctx.lineWidth = 6;
  ctx.strokeRect(-112, -54, 224, 108);
  ctx.restore();
  ctx.save();
  ctx.translate(VIDEO.width / 2, y - TEXT.year.size * 0.32);
  ctx.rotate(0.04);
  ctx.scale(pop, pop);
  drawTextLine(ctx, '2019', 0, TEXT.year.size * 0.32, TEXT.year.size, 700, show, RED_ON_PAPER);
  ctx.restore();
}

/** The granite headlands and the beach across the bay, low on the horizon. */
function drawShore(ctx: CanvasRenderingContext2D, drift: number): void {
  const far: Pt[] = [{ x: -40, y: HORIZON }, { x: -40, y: HORIZON - 70 }, { x: 60, y: HORIZON - 96 }, { x: 170, y: HORIZON - 120 },
    { x: 260, y: HORIZON - 104 }, { x: 330, y: HORIZON - 60 }, { x: 420, y: HORIZON - 30 }, { x: 560, y: HORIZON - 18 }, { x: 640, y: HORIZON }];
  const near: Pt[] = [{ x: 760, y: HORIZON }, { x: 820, y: HORIZON - 40 }, { x: 900, y: HORIZON - 92 }, { x: 980, y: HORIZON - 138 },
    { x: 1060, y: HORIZON - 150 }, { x: 1130, y: HORIZON - 120 }, { x: 1130, y: HORIZON }];
  ctx.save();
  ctx.translate(-drift, 0);
  for (const [pts, fill, light] of [[far, '#7d8a8c', '#a9b2ad'], [near, '#5f6b6b', '#929c96']] as const) {
    shape(ctx, pts);
    const g = ctx.createLinearGradient(0, HORIZON - 150, 0, HORIZON);
    g.addColorStop(0, light);
    g.addColorStop(1, fill);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(27,26,31,0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Granite's rounded slabs: a few soft streaks down the rock.
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 3;
    for (let i = 1; i < pts.length - 2; i += 2) {
      ctx.beginPath();
      ctx.moveTo(pts[i]!.x + 10, pts[i]!.y + 8);
      ctx.quadraticCurveTo(pts[i]!.x + 30, (pts[i]!.y + HORIZON) / 2, pts[i]!.x + 20, HORIZON - 6);
      ctx.stroke();
    }
  }
  // The beach: a pale strip between the headlands, and scrub above it.
  ctx.fillStyle = '#ece3cc';
  ctx.fillRect(560, HORIZON - 14, 240, 14);
  ctx.fillStyle = '#6f7a5a';
  ctx.beginPath();
  ctx.moveTo(560, HORIZON - 14);
  ctx.quadraticCurveTo(680, HORIZON - 34, 800, HORIZON - 30);
  ctx.lineTo(800, HORIZON - 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Far out in the bay: a blow, the whale's back, and the pack's black fins round it. */
function drawFins(ctx: CanvasRenderingContext2D, t: number, drift: number): void {
  const u = wrap(t);
  const x0 = 400 - drift * 1.3;
  const y0 = HORIZON + 70;
  ctx.save();
  // The whale's long grey back.
  ctx.fillStyle = '#3d4d55';
  ctx.beginPath();
  ctx.ellipse(x0, y0, 150, 13, 0, Math.PI, 0);
  ctx.fill();
  // The blow, rising and thinning.
  const b = ((u - CUTS.coast) % 1.6) / 1.6;
  const blow = ctx.createRadialGradient(x0 + 90, y0 - 60 - 50 * b, 4, x0 + 90, y0 - 60 - 50 * b, 70);
  blow.addColorStop(0, `rgba(240,244,246,${(0.75 * (1 - b)).toFixed(3)})`);
  blow.addColorStop(1, 'rgba(240,244,246,0)');
  ctx.fillStyle = blow;
  ctx.fillRect(x0 + 10, y0 - 200, 160, 200);
  // Fins: tall black triangles, a few bobbing in and out.
  for (let i = 0; i < 7; i++) {
    const x = x0 - 210 + i * 70 + 12 * Math.sin(cycles(5, t) + i);
    const h = (i % 3 === 0 ? 62 : 44) * (0.75 + 0.25 * Math.sin(cycles(7, t) + i * 1.3));
    const y = y0 + 12 + (i % 2) * 16;
    ctx.fillStyle = '#121418';
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.quadraticCurveTo(x - 6, y - h * 0.6, x + 4, y - h);
    ctx.quadraticCurveTo(x + 6, y - h * 0.5, x + 16, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawCoast(ctx: CanvasRenderingContext2D, t: number): void {
  const u = wrap(t);
  const drift = 30 * (u - CUTS.coast);
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, '#8fb1c8');
  sky.addColorStop(0.7, '#d4dfdf');
  sky.addColorStop(1, '#efe8d6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIDEO.width, HORIZON);
  drawShore(ctx, drift);
  const sea = ctx.createLinearGradient(0, HORIZON, 0, VIDEO.height);
  sea.addColorStop(0, '#6f97a6');
  sea.addColorStop(0.3, '#3c6a80');
  sea.addColorStop(1, '#173a52');
  ctx.fillStyle = sea;
  ctx.fillRect(0, HORIZON, VIDEO.width, VIDEO.height - HORIZON);
  // Swell lines, closer and wider towards us.
  ctx.strokeStyle = 'rgba(230,240,245,0.28)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const d = i / 17;
    const y = HORIZON + 20 + d * d * 880;
    ctx.lineWidth = 1.5 + 4 * d;
    const len = 60 + 260 * d;
    for (let j = 0; j < 4; j++) {
      const x = ((j * 330 + i * 137 - drift * (0.4 + d) + 40 * Math.sin(cycles(3, t) + i)) % 1300 + 1300) % 1300 - 110;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len / 2, y - 6 - 8 * d, x + len, y);
      ctx.stroke();
    }
  }
  drawFins(ctx, t, drift);
  drawVignette(ctx, 0.25, '20,30,40');
  drawCard(ctx, t);
  drawYear(ctx, t);
}
