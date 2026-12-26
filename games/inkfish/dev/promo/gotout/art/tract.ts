import { INK, PAPER, Pen, type Pt } from '../../../../src/art/pen';
import { makeTrack, trackAt, tube, type Track } from '../../eelescape/geom';
import { big } from '../../orcapod/ui';

/**
 * The depth gauge: a cartoon digestive tract drawn like a tube map. A pink
 * pipe runs from the lips at the top past the gills, through the fat stomach
 * and the winding gut to a little round door, with a station at each; a
 * glowing dot shows how far down the animal got. Own px: 272 wide, y 40–900.
 */

export type Station = 'MOUTH' | 'GILLS' | 'STOMACH' | 'EXIT';
export const STATIONS: readonly Station[] = ['MOUTH', 'GILLS', 'STOMACH', 'EXIT'];
const COLOURS: Readonly<Record<Station, string>> = { MOUTH: '#ff8a3d', GILLS: '#2fb4e8', STOMACH: '#ef4f7f', EXIT: '#35b866' };

const CTRL: readonly Pt[] = [
  { x: 82, y: 96 }, { x: 82, y: 190 }, { x: 80, y: 292 }, { x: 74, y: 390 }, { x: 88, y: 500 }, { x: 112, y: 590 }, { x: 170, y: 640 }, { x: 216, y: 676 },
  { x: 160, y: 706 }, { x: 72, y: 716 }, { x: 48, y: 752 }, { x: 110, y: 776 }, { x: 200, y: 786 }, { x: 206, y: 826 }, { x: 140, y: 846 }, { x: 82, y: 866 },
];
const MARK: Readonly<Record<Station, number>> = { MOUTH: 0, GILLS: 2, STOMACH: 4, EXIT: CTRL.length - 1 };
const TRACK: Track = makeTrack(CTRL, 0);
const LENGTH = TRACK.marks[CTRL.length - 1]!;

/** How far down a station is, 0 (the lips) .. 1 (the door). */
export const depthOf = (s: Station): number => TRACK.marks[MARK[s]]! / LENGTH;
export const pointAt = (depth: number): Pt => trackAt(TRACK, depth * LENGTH).p;
export const stationPoint = (s: Station): Pt => CTRL[MARK[s]]!;

const LINE: readonly Pt[] = Array.from({ length: 150 }, (_, i) => pointAt(i / 149));
/** The pipe's half width: fat at the stomach, thin in the gut. */
const half = (f: number): number => {
  const y = f * LENGTH;
  const stomach = TRACK.marks[MARK.STOMACH]!;
  return 19 + 38 * Math.exp(-(((y - stomach) / 68) ** 2)) - 5 * Math.min(1, Math.max(0, (y - stomach - 110) / 60));
};

export interface TractLook {
  /** Where the glowing dot is, 0 .. 1; null for none. */
  readonly dot: number | null;
  /** Seconds, for the pulse and the boil. */
  readonly t: number;
  /** The station lit up, if any. */
  readonly lit?: Station;
  /** 0 .. 1: the labels shown. */
  readonly labels?: number;
}

export function drawTract(ctx: CanvasRenderingContext2D, o: TractLook): void {
  const boil = Math.floor(o.t * 6) % 3;
  const pen = new Pen(ctx, 4100 + boil * 977, 0.9);
  const wall = tube(LINE, (f) => half(f) + 7);
  const hole = tube(LINE, half);
  const outer = [...wall.left, ...[...wall.right].reverse()];
  const inner = [...hole.left, ...[...hole.right].reverse()];
  pen.fill(outer.map((p) => ({ x: p.x + 5, y: p.y + 7 })), INK, 0.18);
  pen.fill(outer, '#e8788c', 1);
  pen.stroke([...outer, outer[0]!], 3.4, INK, 1, false);
  pen.fill(inner, '#f9c3b4', 1);
  // A shadow down one side and folds across the pipe.
  const mid = (i: number): Pt => ({ x: (hole.left[i]!.x + LINE[i]!.x) / 2, y: (hole.left[i]!.y + LINE[i]!.y) / 2 });
  pen.fill([...LINE.map((_, i) => mid(i)), ...[...hole.left].reverse()], '#c9566f', 0.35);
  for (let i = 5; i < LINE.length - 4; i += 5) pen.hair([hole.left[i]!, mid(i)], 1.6, '#8e2f48', 0.55);
  drawLips(pen);
  drawGills(pen);
  drawDoor(ctx, pen);
  if (o.dot !== null) drawWay(ctx, o.dot);
  for (const s of STATIONS) {
    const p = stationPoint(s);
    const on = o.lit === s;
    if (s !== 'EXIT') {
      pen.dot(p.x, p.y, on ? 17 : 13, INK, 1);
      pen.dot(p.x, p.y, on ? 13 : 9.5, on ? COLOURS[s] : PAPER, 1);
    }
    const labels = o.labels ?? 1;
    if (labels > 0) label(ctx, s, on, labels, o.t);
  }
  if (o.dot !== null) glowDot(ctx, pointAt(o.dot), o.t);
}

/** The way so far, dotted in light. */
function drawWay(ctx: CanvasRenderingContext2D, depth: number): void {
  const n = Math.max(2, Math.round(depth * 149));
  ctx.save();
  ctx.strokeStyle = '#fff3b8';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.85;
  ctx.setLineDash([2, 15]);
  ctx.beginPath();
  LINE.slice(0, n).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}

const LABEL_AT: Readonly<Record<Station, Pt>> = { MOUTH: { x: 196, y: 98 }, GILLS: { x: 200, y: 292 }, STOMACH: { x: 208, y: 484 }, EXIT: { x: 184, y: 880 } };

function label(ctx: CanvasRenderingContext2D, s: Station, on: boolean, alpha: number, t: number): void {
  const p = LABEL_AT[s];
  big(ctx, s, p.x, p.y, s === 'STOMACH' ? 30 : 38, on ? COLOURS[s] : '#fffdf4', alpha, 0, 160, on ? 1.12 + 0.04 * Math.sin(t * 5) : 0.92);
}

function drawLips(pen: Pen): void {
  const c = CTRL[0]!;
  const lip = (k: number): Pt[] => Array.from({ length: 13 }, (_, i) => ({ x: c.x - 48 + i * 8, y: c.y - 24 + k * 20 * Math.sin((i / 12) * Math.PI) + (k < 0 && i === 6 ? 6 : 0) }));
  const mouth = [...lip(-1), ...lip(1).reverse()];
  pen.fill(mouth, '#d8344f', 1);
  pen.stroke([...mouth, mouth[0]!], 3.2, INK, 1, false);
  pen.hair([{ x: c.x - 42, y: c.y - 24 }, { x: c.x, y: c.y - 20 }, { x: c.x + 42, y: c.y - 24 }], 3, INK, 0.9);
  pen.hair([{ x: c.x - 22, y: c.y - 36 }, { x: c.x - 8, y: c.y - 39 }], 3, '#ffc4bd', 0.9);
}

/** Three slits leading out of the pipe at the gills. */
function drawGills(pen: Pen): void {
  const c = CTRL[MARK.GILLS]!;
  for (let i = -1; i <= 1; i++) {
    const y = c.y + i * 19;
    const slit = [{ x: c.x + 18, y: y - 5 }, { x: c.x + 46, y: y + 4 }, { x: c.x + 20, y: y + 6 }];
    pen.fill(slit, '#7d2038', 1);
    pen.stroke([...slit, slit[0]!], 2.2, INK, 1, false);
  }
}

/** The way out at the bottom: a little round door full of daylight. */
function drawDoor(ctx: CanvasRenderingContext2D, pen: Pen): void {
  const c = CTRL[CTRL.length - 1]!;
  pen.dot(c.x, c.y, 40, INK, 1);
  pen.dot(c.x, c.y, 36, '#b87a3e', 1);
  const g = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, 29);
  g.addColorStop(0, '#fffef0');
  g.addColorStop(1, '#ffe07a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c.x, c.y, 29, 0, Math.PI * 2);
  ctx.fill();
  pen.circle(c.x, c.y, 29, 2.4, INK);
}

export function glowDot(ctx: CanvasRenderingContext2D, p: Pt, t: number, r = 13): void {
  const reach = r * 3.6 * (1 + 0.16 * Math.sin(t * 6));
  ctx.save();
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, reach);
  g.addColorStop(0, 'rgba(255,240,140,0.95)');
  g.addColorStop(0.35, 'rgba(255,214,70,0.5)');
  g.addColorStop(1, 'rgba(255,214,70,0)');
  ctx.fillStyle = g;
  ctx.fillRect(p.x - reach, p.y - reach, reach * 2, reach * 2);
  ctx.fillStyle = '#ffe14a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fffdf0';
  ctx.beginPath();
  ctx.arc(p.x - r * 0.3, p.y - r * 0.35, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
