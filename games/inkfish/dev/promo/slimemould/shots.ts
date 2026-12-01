import { type Pt } from '../../../src/art/pen';
import { drawTextLine } from '../captions';
import { PAPER_ON_DARK } from '../credit';
import { VIDEO } from '../short';
import { spline } from '../crows/art/ink';
import { buildFan, drawFan, type FanShape } from './art/fan';
import { drawBlueprint, drawBrain, drawCoffee, drawCross, drawDayDial, drawTrain, drawTweezers } from './art/icons';
import { bakeAgar, bakeMap, clipLand } from './art/land';
import { drawOat } from './art/oat';
import { drawTube, drawVeins, MOULD, pulseAt } from './art/tube';
import { FANS, fanDir, FAR, MESH, MOULD_TUBES, RAIL_LINES, reach, TOKYO, TOWNS } from './map';
import {
  blobAt, dialAt, dimAt, flakeAt, ghostOverAt, ghostUnderAt, glintAt, growthAt, type Growth, iconAt, type IconBeat, ICONS, macroGrowAt, MACRO_BRAIN,
  nightAt, reached, sceneAt, type SceneName, tokyoLabelAt, trainAt, tweezersAt, zoomAt,
} from './story';

/** The pictures: the map (frame 1, the experiment, the match, the icons) and the macro of the living front. */

const W = VIDEO.width;
const H = VIDEO.height;
const OAT_R = 21;
const BLOB_R = 58;

let map: HTMLCanvasElement | null = null;
let agar: HTMLCanvasElement | null = null;
const FAN_SHAPES: readonly FanShape[] = FANS.map((_, i) => buildFan(300 + i * 11, 1.5, 10, 3));
const MACRO_FAN = buildFan(42, 1.3, 48, 6);

// ---------------------------------------------------------------- the railway

function railPath(ctx: CanvasRenderingContext2D, line: readonly Pt[]): void {
  ctx.beginPath();
  line.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
}

/** The rail lines in the classic map style: a pale bed with dark dashes. */
function drawRails(ctx: CanvasRenderingContext2D, alpha: number): void {
  if (alpha <= 0.002) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  for (const { line } of RAIL_LINES) {
    railPath(ctx, line);
    ctx.strokeStyle = 'rgba(8,10,14,0.7)';
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.strokeStyle = '#eef3fa';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = '#1f2630';
    ctx.lineWidth = 4;
    ctx.setLineDash([11, 11]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const p of TOWNS) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#eef3fa';
    ctx.fill();
    ctx.strokeStyle = '#1f2630';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/** A four-pointed sparkle. */
function sparkle(ctx: CanvasRenderingContext2D, at: Pt, r: number, alpha: number): void {
  if (alpha <= 0.002) return;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.6);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.3, 'rgba(255,244,190,0.5)');
  g.addColorStop(1, 'rgba(255,244,190,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 3.2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const l = i % 2 ? r * 0.18 : r;
    ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * l, Math.sin(a) * l);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGlint(ctx: CanvasRenderingContext2D, g: number): void {
  for (const { line, shared } of RAIL_LINES) {
    if (!shared) continue;
    const i = Math.min(line.length - 1, Math.floor(g * (line.length - 1)));
    sparkle(ctx, line[i]!, 20, Math.sin(Math.PI * Math.min(1, g * 1.05)));
  }
  if (g > 0.6) for (const p of TOWNS) sparkle(ctx, p, 16, Math.sin(Math.PI * ((g - 0.6) / 0.4)) * 0.9);
}

// ---------------------------------------------------------------- the mould

/** A lobed outline round `c`, radius r, wobbling in time. */
function lobes(c: Pt, r: number, t: number, seed: number, n = 40): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + 0.12 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 5 + seed * 2 + t * 1.2) + 0.025 * Math.sin(a * 13 - t);
    return { x: c.x + Math.cos(a) * r * k, y: c.y + Math.sin(a) * r * k };
  });
}

function fillLobes(ctx: CanvasRenderingContext2D, pts: readonly Pt[], fill: string | CanvasGradient, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

/** A pad of mould round a flake it has found (it spreads over food). */
function drawPad(ctx: CanvasRenderingContext2D, c: Pt, r: number, t: number, seed: number, alpha: number): void {
  if (alpha <= 0.002) return;
  const g = ctx.createRadialGradient(c.x - r * 0.2, c.y - r * 0.25, 0, c.x, c.y, r * 1.15);
  g.addColorStop(0, 'rgba(255,230,110,0.95)');
  g.addColorStop(0.55, 'rgba(242,182,24,0.8)');
  g.addColorStop(0.85, 'rgba(214,146,10,0.45)');
  g.addColorStop(1, 'rgba(214,146,10,0)');
  const edge = lobes(c, r * 1.1 * pulseAt(seed * 40, t, 60), t, seed);
  ctx.save();
  ctx.shadowColor = `rgba(${MOULD.glow},0.5)`;
  ctx.shadowBlur = 16;
  fillLobes(ctx, edge, g, alpha);
  ctx.restore();
}

/** The big blob at Tokyo, where the mould was put: a pulsing mass with veins running into it and a wet shine. */
function drawBlob(ctx: CanvasRenderingContext2D, k: number, t: number): void {
  const r = BLOB_R * k * pulseAt(0, t, 60);
  const edge = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2;
    const q = 1 + 0.1 * Math.sin(a * 7 + 0.6) + 0.05 * Math.sin(a * 2 + 1.3) + 0.03 * Math.sin(a * 13 + t * 1.3);
    return { x: TOKYO.x + Math.cos(a) * r * q, y: TOKYO.y + Math.sin(a) * r * q * 0.9 };
  });
  const g = ctx.createRadialGradient(TOKYO.x - r * 0.3, TOKYO.y - r * 0.35, 0, TOKYO.x, TOKYO.y, r * 1.15);
  g.addColorStop(0, '#fff3b0');
  g.addColorStop(0.35, '#fbd544');
  g.addColorStop(0.75, '#e7a90e');
  g.addColorStop(1, '#a86a04');
  ctx.save();
  ctx.shadowColor = `rgba(${MOULD.glow},0.7)`;
  ctx.shadowBlur = 40;
  fillLobes(ctx, edge, g);
  ctx.restore();
  // Veins radiating inside it, and a sheen.
  ctx.save();
  ctx.beginPath();
  edge.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  const veins: Pt[][] = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2 + 0.3;
    return [0.15, 0.5, 0.95].map((s, j) => ({ x: TOKYO.x + Math.cos(a + j * 0.25 * Math.sin(i)) * r * s, y: TOKYO.y + Math.sin(a + j * 0.25 * Math.sin(i)) * r * s }));
  });
  drawVeins(ctx, veins, 3.2, 0.6);
  ctx.strokeStyle = 'rgba(255,253,236,0.8)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(TOKYO.x - r * 0.08, TOKYO.y - r * 0.05, r * 0.62, Math.PI * 1.08, Math.PI * 1.42);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = MOULD.rim;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  edge.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/** The part of a line the front has reached. */
function reachedPart(line: readonly Pt[], front: number): Pt[] {
  const out: Pt[] = [];
  for (const p of line) {
    if (reach(p) > front) break;
    out.push(p);
  }
  return out;
}

/** The spreading film at the front while it grows: a lobed, bright ring round Tokyo. */
function drawFront(ctx: CanvasRenderingContext2D, front: number, alpha: number, t: number): void {
  if (front <= 4 || alpha <= 0.002) return;
  ctx.save();
  ctx.translate(TOKYO.x, TOKYO.y);
  ctx.scale(1, 0.82);
  const n = 160;
  const edge = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + 0.035 * Math.sin(a * 19 + 1) + 0.02 * Math.sin(a * 37 + t * 2) + 0.012 * Math.sin(a * 71);
    return { x: Math.cos(a) * front * k, y: Math.sin(a) * front * k };
  });
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, front * 1.06);
  const s = (v: number): number => Math.max(0, Math.min(1, v));
  g.addColorStop(0, `rgba(${MOULD.sheet},0.05)`);
  g.addColorStop(s(1 - 120 / front), `rgba(${MOULD.sheet},0.12)`);
  g.addColorStop(s(1 - 46 / front), `rgba(${MOULD.sheet},0.4)`);
  g.addColorStop(s(1 - 14 / front), 'rgba(255,224,96,0.85)');
  g.addColorStop(1, 'rgba(255,240,170,0.9)');
  ctx.globalAlpha = alpha;
  fillLobes(ctx, edge, g);
  ctx.strokeStyle = MOULD.rim;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  edge.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawMould(ctx: CanvasRenderingContext2D, g: Growth, t: number): void {
  ctx.save();
  clipLand(ctx);
  // The first web, given up to a faint trace once the network has formed.
  const web = MESH.filter((m) => m.at < g.front).map((m) => {
    const rb = reach(m.b);
    const f = rb > m.at ? Math.min(1, (g.front - m.at) / (rb - m.at)) : 1;
    return f >= 1 ? spline([m.a, m.mid, m.b], 5) : [m.a, { x: m.a.x + (m.b.x - m.a.x) * f, y: m.a.y + (m.b.y - m.a.y) * f }];
  });
  drawVeins(ctx, web, 3, 1 - g.thin);
  drawFront(ctx, g.front, 1 - g.thin, t);
  // Pads on every flake it has found.
  TOWNS.forEach((p, i) => {
    if (i > 0) drawPad(ctx, p, OAT_R * 1.55, t, i, reached(g, p));
  });
  // The main tubes, thickening as the rest is given up.
  const done = g.front >= FAR + 60;
  for (const tube of MOULD_TUBES) {
    const line = done ? tube.line : reachedPart(tube.line, g.front);
    drawTube(ctx, line, tube.w * g.tubes, t, { dist0: reach(TOWNS[tube.a]!), shape: tube.shape });
  }
  // Fans still exploring at the edge.
  FANS.forEach((f, i) => {
    const p = TOWNS[f.town]!;
    drawFan(ctx, FAN_SHAPES[i]!, { at: p, dir: fanDir(f.town), r: f.r * 1.15, trunk: 7 }, t, 0.25 + 0.75 * g.fans, g.fans);
  });
  ctx.restore();
}

// ---------------------------------------------------------------- icons

const ICON_X: Readonly<Record<IconBeat['name'], number>> = { brain: 196, plan: 540, coffee: 884 };
const ICON_Y = 790;

function drawIcon(ctx: CanvasRenderingContext2D, beat: IconBeat, at: Pt, size: number, t: number, out?: { readonly from: number; readonly to: number }): void {
  const s = iconAt(beat, t, out);
  if (s.k <= 0 || s.alpha <= 0.002) return;
  ctx.save();
  ctx.globalAlpha = s.alpha;
  ctx.translate(at.x, at.y);
  ctx.scale((size / 100) * s.k, (size / 100) * s.k);
  // A soft dark disc behind, so each reads over the glowing map.
  const g = ctx.createRadialGradient(0, 0, 40, 0, 0, 150);
  g.addColorStop(0, 'rgba(10,10,14,0.6)');
  g.addColorStop(1, 'rgba(10,10,14,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-150, -150, 300, 300);
  if (beat.name === 'brain') drawBrain(ctx);
  else if (beat.name === 'plan') drawBlueprint(ctx);
  else drawCoffee(ctx, t);
  drawCross(ctx, s.cross);
  ctx.restore();
}

// ---------------------------------------------------------------- the shots

function drawMap(ctx: CanvasRenderingContext2D, t: number): void {
  map ??= bakeMap();
  const k = zoomAt(t);
  ctx.save();
  ctx.translate(W / 2, 880);
  ctx.scale(k, k);
  ctx.translate(-W / 2, -880);
  ctx.drawImage(map, 0, 0);
  drawRails(ctx, ghostUnderAt(t));
  const g = growthAt(t);
  drawMould(ctx, g, t);
  drawBlob(ctx, blobAt(t), t);
  TOWNS.forEach((_, i) => {
    const f = flakeAt(i, t);
    if (f) {
      ctx.save();
      ctx.globalAlpha = f.alpha;
      drawOat(ctx, f.at, OAT_R * f.scale, 0.4 + i * 1.7, i, f.glaze, f.shadow);
      ctx.restore();
    }
  });
  const tw = tweezersAt(t);
  if (tw) {
    ctx.save();
    ctx.translate(tw.tip.x, tw.tip.y);
    ctx.scale(2.1, 2.1);
    drawTweezers(ctx, tw.open);
    ctx.restore();
  }
  drawRails(ctx, ghostOverAt(t));
  const train = trainAt(t);
  if (train) {
    ctx.save();
    ctx.globalAlpha = train.alpha;
    drawTrain(ctx, train.at, train.a, 1.6);
    ctx.restore();
  }
  const glint = glintAt(t);
  if (glint !== null) drawGlint(ctx, glint);
  const label = tokyoLabelAt(t);
  if (label > 0) drawTextLine(ctx, 'Tokyo', TOKYO.x, TOKYO.y + BLOB_R + 52, 54, 700, label, PAPER_ON_DARK);
  ctx.restore();
  const night = nightAt(t);
  if (night > 0) {
    ctx.fillStyle = `rgba(4,8,28,${night})`;
    ctx.fillRect(0, 0, W, H);
  }
  const dial = dialAt(t);
  if (dial && dial.alpha > 0) {
    ctx.save();
    ctx.globalAlpha = dial.alpha;
    ctx.translate(574, 1118);
    ctx.scale(0.64, 0.64);
    drawDayDial(ctx, dial.turn);
    ctx.restore();
  }
  const dim = dimAt(t);
  if (dim > 0) {
    ctx.fillStyle = `rgba(6,6,10,${dim})`;
    ctx.fillRect(0, 0, W, H);
  }
  for (const beat of ICONS) drawIcon(ctx, beat, { x: ICON_X[beat.name], y: ICON_Y }, 112, t);
}

function drawMacro(ctx: CanvasRenderingContext2D, t: number): void {
  agar ??= bakeAgar();
  const s = sceneAt(t);
  const k = 1 + 0.06 * ((s.u - s.from) / (s.to - s.from));
  ctx.save();
  ctx.translate(W / 2, 1000);
  ctx.scale(k, k);
  ctx.translate(-W / 2, -1000);
  ctx.drawImage(agar, 0, 0);
  drawOat(ctx, { x: 850, y: 1170 }, 120, -0.5, 2, 0.35, 1);
  drawOat(ctx, { x: 170, y: 1480 }, 96, 0.9, 4, 0.5, 1);
  drawFan(ctx, MACRO_FAN, { at: { x: 540, y: 2080 }, dir: -Math.PI / 2, r: 1380 * macroGrowAt(t), trunk: 92 }, t);
  ctx.restore();
  drawIcon(ctx, MACRO_BRAIN, { x: 540, y: 820 }, 175, t, { from: 99, to: 100 });
}

export const SHOTS: Readonly<Record<SceneName, (ctx: CanvasRenderingContext2D, t: number) => void>> = {
  hook: drawMap,
  macro: drawMacro,
  flakes: drawMap,
  grow: drawMap,
  match: drawMap,
  icons: drawMap,
  again: drawMap,
};
