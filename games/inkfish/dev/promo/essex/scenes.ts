import { PAPER } from '../../../src/art/pen';
import { drawTextLine, type TextInk } from '../captions';
import { lerp, VIDEO } from '../short';
import { type Art, drawCut, type Placement, POINTS, toScreen } from './art';
import { TEXT } from './script';
import { drawFoam, drawSea, drawSky, drawSpray, drawSplinters, drawUnderwater, EPIC, SAD, SHOCK, TENSE, type Palette } from './sea';
import {
  bookAt, driftAt, frontAt, mateAt, pacificAt, pOf, SHIP_AT, sinkAt, SPLINTERS, SPRAY, strikeAt, turnAt, WATER_Y, WHALE_SCALE, yearAt,
} from './story';

/** Each scene drawn whole for a moment of the loop (story.ts has the timing). */

const GOLD: TextInk = { fill: '#ffd76a', halo: '#1a1006' };
const PALE: TextInk = { fill: PAPER, halo: '#0b1218' };

/** A cut-out floating on the sea: the part above the waterline drawn, the part below faint, as if seen through the water. */
function drawAfloat(ctx: CanvasRenderingContext2D, img: HTMLImageElement, p: Placement, waterY: number, under = 0.22): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIDEO.width, waterY);
  ctx.clip();
  drawCut(ctx, img, p);
  ctx.restore();
  if (under <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, waterY, VIDEO.width, VIDEO.height - waterY);
  ctx.clip();
  drawCut(ctx, img, { ...p, alpha: (p.alpha ?? 1) * under });
  ctx.restore();
}

// ---------------------------------------------------------------- the waterline: the whale hits the ship (frame 1)

/** The split view: the sky and the ship above, the whale's body under the water, its head bursting up into the hull. */
export function drawStrike(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  const s = strikeAt(t);
  const p = pOf(t);
  ctx.save();
  ctx.translate(s.shake.x, s.shake.y);
  drawSky(ctx, EPIC, WATER_Y - 46, p * 6);
  // The far sea, seen edge-on just above the waterline, and the deep under it.
  const far = ctx.createLinearGradient(0, WATER_Y - 48, 0, WATER_Y);
  far.addColorStop(0, '#6d8486');
  far.addColorStop(1, EPIC.sea);
  ctx.fillStyle = far;
  ctx.fillRect(-40, WATER_Y - 48, VIDEO.width + 80, 50);
  const deep = ctx.createLinearGradient(0, WATER_Y, 0, VIDEO.height);
  deep.addColorStop(0, '#5f8a92');
  deep.addColorStop(1, '#0d1f27');
  ctx.fillStyle = deep;
  ctx.fillRect(-40, WATER_Y, VIDEO.width + 80, VIDEO.height - WATER_Y + 40);
  // The ship, jolted along and rolled about its stem by the hit.
  const ship: Placement = { ax: POINTS.shipStem.x, ay: POINTS.shipStem.y, x: SHIP_AT.x + s.shipDx, y: WATER_Y, scale: SHIP_AT.scale, rot: s.shipRoll };
  drawCut(ctx, art.ship, ship);
  // The whale, its head's front at `head`.
  drawCut(ctx, art.whaleRam, { ax: POINTS.ramHead.x, ay: POINTS.ramHead.y, x: s.head.x, y: s.head.y, scale: WHALE_SCALE, rot: s.tilt });
  drawUnderwater(ctx, EPIC, WATER_Y, t);
  // White water where the head breaks the surface and along the hull.
  const rising = s.dt < 0 ? Math.max(0, 1 + s.dt / 0.9) : 1;
  drawFoam(ctx, s.head.x - 110, WATER_Y + 4, 330, t, 0.95 * rising);
  drawFoam(ctx, SHIP_AT.x + s.shipDx + 260, WATER_Y + 6, 560, t * 0.7, 0.55);
  // The hit: the sea thrown up, the planks flying.
  const at = { x: s.head.x + 14, y: s.head.y - 10 };
  drawSpray(ctx, SPRAY, at.x - 10, WATER_Y - 20, s.dt, s.power, WATER_Y + 10);
  drawSplinters(ctx, SPLINTERS, at.x, at.y, s.dt, s.power, WATER_Y + 10);
  // "Moby-Dick": the book pops up over the sails.
  if (s.book > 0.01) {
    const pop = s.book < 1 ? s.book * (1 + 0.25 * Math.sin(s.book * Math.PI)) : 1;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 24;
    drawCut(ctx, art.book, { ax: art.book.width / 2, ay: art.book.height / 2, x: 860, y: 700, scale: 0.85 * pop, rot: 0.14, alpha: Math.min(1, s.book * 1.5) });
    ctx.restore();
  }
  ctx.restore();
  if (s.flash > 0) {
    ctx.fillStyle = `rgba(255,252,240,${(0.85 * s.flash).toFixed(3)})`;
    ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  }
}

// ---------------------------------------------------------------- 1820, the Pacific

const PACIFIC_HORIZON = 1010;

export function drawPacific(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  const pose = pacificAt(t);
  const zoom = 1 + 0.06 * pose.push;
  ctx.save();
  ctx.translate(VIDEO.width / 2, PACIFIC_HORIZON);
  ctx.scale(zoom, zoom);
  ctx.translate(-VIDEO.width / 2, -PACIFIC_HORIZON);
  drawSky(ctx, TENSE, PACIFIC_HORIZON, t * 10);
  drawSea(ctx, TENSE, PACIFIC_HORIZON, t);
  const bob = 4 * Math.sin(t * 2.2);
  const water = 1072;
  drawAfloat(ctx, art.ship, { ax: POINTS.shipStem.x, ay: POINTS.shipStem.y, x: 590, y: water + bob, scale: 0.5, rot: 0.02 * Math.sin(t * 1.7) }, water + 2, 0);
  drawFoam(ctx, 700, water + 4, 250, t, 0.5);
  // A spout far off: something big is out there.
  if (pose.spout > 0) {
    ctx.save();
    ctx.globalAlpha = pose.spout;
    for (let i = 0; i < 6; i++) {
      const h = 40 + 22 * i * pose.spout;
      ctx.fillStyle = `rgba(236,236,228,${0.7 - i * 0.09})`;
      ctx.beginPath();
      ctx.ellipse(196 + (i % 2 ? 8 : -8) * i * 0.6, 1030 - h, 12 + 7 * i, 9 + 4 * i, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(40,46,48,0.85)';
    ctx.beginPath();
    ctx.ellipse(196, 1032, 46, 8, 0, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  drawTextLine(ctx, 'November 20, 1820', VIDEO.width / 2, TEXT.date.y, TEXT.date.size, 700, 0.95 * pose.date, PALE);
}

// ---------------------------------------------------------------- turned around

const TURN_HORIZON = 860;

export function drawTurn(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  const pose = turnAt(t);
  drawSky(ctx, SHOCK, TURN_HORIZON, t * 12);
  drawSea(ctx, SHOCK, TURN_HORIZON, t * 1.4);
  // The ship off to the right, smaller, rocking from the first hit.
  const shipWater = 985;
  drawAfloat(ctx, art.ship, { ax: POINTS.shipStem.x, ay: POINTS.shipStem.y, x: 700, y: shipWater, scale: 0.62, rot: 0.03 * Math.sin(t * 3) }, shipWater, 0);
  drawFoam(ctx, 840, shipWater + 4, 330, t, 0.6);
  // The wake looping round, laid down as the whale turns.
  const c = { x: 470, y: 1180, rx: 360, ry: 120 };
  const a0 = -0.4 * Math.PI;
  const a1 = a0 + pose.wake * Math.PI * 1.75;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(190,212,218,0.16)';
  ctx.lineWidth = 110;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, a0, a1);
  ctx.stroke();
  ctx.restore();
  // Churned water along the wake: foam lumps, fresher (whiter, bigger) near the whale.
  const steps = Math.floor(40 * pose.wake);
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (i / 40) * Math.PI * 1.75;
    const fresh = steps ? i / steps : 1;
    const depth = 0.6 + 0.4 * Math.sin(a);
    drawFoam(ctx, c.x + c.rx * Math.cos(a), c.y + c.ry * Math.sin(a), (60 + 90 * fresh) * depth, t + i, 0.25 + 0.6 * fresh);
  }
  // The flukes rising out of the water at the loop's head as it rolls into the turn.
  const head = { x: c.x + c.rx * Math.cos(a1), y: c.y + c.ry * Math.sin(a1) };
  const water = head.y + 6;
  const rise = 420 * (1 - pose.flukes);
  drawAfloat(ctx, art.whaleDive, { ax: art.whaleDive.width * 0.62, ay: art.whaleDive.height, x: head.x, y: water + rise, scale: 1.25 }, water, 0.25);
  drawFoam(ctx, head.x, water, 380, t, 0.95);
}

// ---------------------------------------------------------------- straight at us

export function drawFront(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  const { near } = frontAt(t);
  const horizon = 900;
  drawSky(ctx, SHOCK, horizon, t * 12);
  drawSea(ctx, SHOCK, horizon, t * 2);
  const k = near * near;
  const scale = lerp(0.75, 2.3, k);
  const water = lerp(1040, 1300, k);
  const shake = 6 * near * Math.sin(t * 60);
  const p: Placement = { ax: art.whaleFront.width * 0.5, ay: POINTS.frontWater, x: 520 + shake, y: water, scale };
  drawAfloat(ctx, art.whaleFront, p, water + 4, 0.35);
  // The bow wave piled up in front of the head, and spray off its sides.
  drawFoam(ctx, p.x - 20, water + 6, art.whaleFront.width * scale * 0.8, t * 2, 1);
  const side = toScreen(p, { x: art.whaleFront.width * 0.05, y: POINTS.frontWater });
  drawSpray(ctx, SPRAY.slice(0, 18), side.x, water, 0.3 + 0.2 * Math.sin(t * 9), 0.4 + 0.6 * near, water);
}

// ---------------------------------------------------------------- the ship goes down

export function drawSink(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  const pose = sinkAt(t);
  const horizon = 980;
  drawSky(ctx, SAD, horizon, t * 6);
  drawSea(ctx, SAD, horizon, t * 0.8);
  const water = 1130;
  const wreck: Placement = {
    ax: POINTS.wreckMid.x, ay: POINTS.wreckMid.y, x: 600, y: water + 20 + 430 * pose.sink * pose.sink, scale: 1.25, rot: -0.1 - 0.6 * pose.sink,
  };
  drawAfloat(ctx, art.wreck, wreck, water, 0.12);
  drawFoam(ctx, 560, water + 4, 620, t, 0.75);
  // The crew rowing away, small, in front.
  const boatWater = 1232;
  drawAfloat(ctx, art.boatRow, { ax: art.boatRow.width / 2, ay: POINTS.boatRowWater, x: 360 - 150 * pose.row, y: boatWater + 3 * Math.sin(t * 3), scale: 0.6 }, boatWater + 4, 0);
  drawFoam(ctx, 420 - 150 * pose.row, boatWater + 6, 180, t, 0.5);
}

// ---------------------------------------------------------------- months adrift

/** The sky as days and nights go over: `phase` 0 .. 1 is one day (sunrise at 0, sunset at 0.5). */
function driftPalette(phase: number): { readonly pal: Palette; readonly night: number } {
  const night = phase < 0.45 ? 0 : phase < 0.55 ? (phase - 0.45) / 0.1 : phase < 0.92 ? 1 : 1 - (phase - 0.92) / 0.08;
  const mix = (a: string, b: string, u: number): string => {
    const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
    return `rgb(${pa.map((v, i) => Math.round(v + (pb[i]! - v) * u)).join(',')})`;
  };
  return {
    night,
    pal: {
      skyTop: mix(SAD.skyTop, '#0a1020', night),
      skyLow: mix('#c9c3ae', '#26304a', night),
      sea: mix(SAD.sea, '#1a2432', night),
      seaDeep: mix(SAD.seaDeep, '#080c14', night),
      under: SAD.under,
    },
  };
}

const STARS = Array.from({ length: 60 }, (_, i) => ({ x: (i * 397) % 1080, y: 120 + ((i * 211) % 820), r: 1.5 + (i % 3) }));

export function drawDrift(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  const pose = driftAt(t);
  const phase = (pose.days + 0.08) % 1;
  const { pal, night } = driftPalette(phase);
  const horizon = 1000;
  drawSky(ctx, pal, horizon, t * 8, night < 0.5);
  if (night > 0) {
    ctx.save();
    ctx.globalAlpha = night;
    ctx.fillStyle = '#f4f1e0';
    for (const s of STARS) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // The sun by day, the moon by night, each arcing over.
  const body = (u: number, r: number, colour: string, glow: string): void => {
    const x = 60 + 960 * u;
    const y = horizon - 40 - 440 * Math.sin(Math.PI * u);
    const g = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3);
    g.addColorStop(0, glow);
    g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  if (phase < 0.52) body(phase / 0.52, 46, '#fff1c8', 'rgba(255,232,170,0.55)');
  else body((phase - 0.5) / 0.5, 34, '#eef0f4', 'rgba(220,230,255,0.3)');
  drawSea(ctx, pal, horizon, t * 0.6);
  // Three tiny boats far apart on the empty sea.
  const bob = (k: number): number => 3 * Math.sin(t * 2 + k);
  ctx.save();
  ctx.globalAlpha = pose.boats;
  drawAfloat(ctx, art.boatSail, { ax: art.boatSail.width / 2, ay: POINTS.boatSailWater, x: 210, y: 1046 + bob(1), scale: 0.24 }, 1048, 0);
  drawAfloat(ctx, art.boatSail, { ax: art.boatSail.width / 2, ay: POINTS.boatSailWater, x: 880, y: 1034 + bob(2), scale: 0.2, flip: true }, 1036, 0);
  ctx.restore();
  drawAfloat(ctx, art.boatSail, { ax: art.boatSail.width / 2, ay: POINTS.boatSailWater, x: 540, y: 1130 + bob(0), scale: 0.62, rot: 0.03 * Math.sin(t * 1.6) }, 1134, 0);
  drawFoam(ctx, 540, 1136, 300, t, 0.4);
  if (night > 0) {
    ctx.fillStyle = `rgba(6,10,24,${(0.35 * night).toFixed(3)})`;
    ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  }
}

// ---------------------------------------------------------------- the first mate, the journal

/** A dark warm room lit by one lamp at (x, y). */
function drawLamplit(ctx: CanvasRenderingContext2D, x: number, y: number, flicker: number, dim: number): void {
  ctx.fillStyle = '#140c08';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  // The cabin's planked wall.
  ctx.save();
  ctx.strokeStyle = 'rgba(80,52,30,0.5)';
  ctx.lineWidth = 3;
  for (let px = 40; px < VIDEO.width; px += 130) {
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px + 8, VIDEO.height);
    ctx.stroke();
  }
  ctx.restore();
  const g = ctx.createRadialGradient(x, y, 20, x, y, 1100 * flicker);
  g.addColorStop(0, `rgba(255,190,100,${(0.75 * dim).toFixed(3)})`);
  g.addColorStop(0.35, `rgba(170,96,40,${(0.45 * dim).toFixed(3)})`);
  g.addColorStop(1, 'rgba(20,12,8,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}

export function drawMate(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  const pose = mateAt(t);
  const scale = 1.95 * (1 + 0.05 * pose.push);
  const p: Placement = { ax: art.mate.width / 2, ay: art.mate.height, x: 540, y: 1300, scale };
  const lamp = toScreen(p, { x: 418, y: 170 });
  drawLamplit(ctx, lamp.x, lamp.y, pose.flicker, 1);
  drawCut(ctx, art.mate, p);
  // The flame's glow over him.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y, 300 * pose.flicker);
  g.addColorStop(0, 'rgba(255,200,110,0.45)');
  g.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.restore();
}

export function drawYears(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  const pose = mateAt(t);
  drawLamplit(ctx, 540, 900, pose.flicker, 0.8);
  drawCut(ctx, art.journal, { ax: art.journal.width / 2, ay: art.journal.height / 2, x: 540, y: 1000, scale: 1.75, rot: -0.03 });
  drawTextLine(ctx, String(yearAt(t)), VIDEO.width / 2, TEXT.year.y, TEXT.year.size, 700, 1, GOLD);
}

// ---------------------------------------------------------------- Melville, the book

/** Gold light with slowly turning rays behind a hero. */
function drawGlory(ctx: CanvasRenderingContext2D, x: number, y: number, turn: number): void {
  const g = ctx.createRadialGradient(x, y, 40, x, y, 1200);
  g.addColorStop(0, '#f7d98a');
  g.addColorStop(0.4, '#b57a2c');
  g.addColorStop(1, '#2a1606');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.fillStyle = 'rgba(255,236,170,0.16)';
  for (let i = 0; i < 14; i++) {
    ctx.rotate((Math.PI * 2) / 14);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(1500, -110);
    ctx.lineTo(1500, 110);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawMelville(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  drawGlory(ctx, 540, 820, t * 0.2);
  drawCut(ctx, art.melville, { ax: art.melville.width / 2, ay: art.melville.height, x: 540, y: 1290, scale: 2.2 });
}

export function drawBook(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  const pose = bookAt(t);
  drawGlory(ctx, 540, 820, pose.rays);
  const scale = 2.1 * (0.85 + 0.15 * pose.rise) * (1 + 0.06 * pose.sparkle);
  ctx.save();
  ctx.shadowColor = 'rgba(30,14,0,0.6)';
  ctx.shadowBlur = 40;
  drawCut(ctx, art.book, { ax: art.book.width / 2, ay: art.book.height / 2, x: 540, y: 820, scale, rot: 0.04 * Math.sin(t * 2) });
  ctx.restore();
  // "EVER!": a burst of sparkles.
  if (pose.sparkle > 0.01) {
    ctx.save();
    ctx.fillStyle = '#fff6d0';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.3;
      const r = 300 + 380 * (1 - pose.sparkle);
      const x = 540 + Math.cos(a) * r;
      const y = 820 + Math.sin(a) * r * 1.15;
      const s = 26 * pose.sparkle * (i % 2 ? 0.7 : 1);
      ctx.globalAlpha = pose.sparkle;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const rr = k % 2 ? s * 0.3 : s;
        const aa = (k / 8) * Math.PI * 2;
        ctx.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  drawTextLine(ctx, '1851', VIDEO.width / 2, TEXT.bookYear.y, TEXT.bookYear.size, 700, pose.rise, GOLD);
}
