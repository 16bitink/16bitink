import { INK, PAPER } from '../../../src/art/pen';
import { drawTextLine, type TextInk } from '../captions';
import { drawOrca } from '../foodchain/art/orca';
import { drawBlueWhale } from '../orcawhale/blueWhale';
import { ramp, VIDEO } from '../short';
import { BOAT_WATERLINE, type Props } from './art/props';
import { TEXT } from './script';
import { css, drawRays, drawSnow, drawVignette, drawWater, type Rgb, wash } from './sea';
import { AT, CUTS, cutInAt, cycles, moodAt, shutterAt, stampAt, wrap } from './story';

/**
 * "the first kill scientists had EVER confirmed!": a split view at the
 * surface. Above, under a grey sky, the research boat (painted, art/props.ts),
 * a scientist's telephoto trained on the water, her colleague pointing; below,
 * far down in the blue, the whale and the pack, small and dim. On "EVER" the
 * amazed scientist slides up in a cut-in; on "confirmed!" a camera flash and a
 * red "FIRST EVER" stamp (shock). The kill itself is never shown.
 */

const WATERLINE = 640;
const BOAT_W = 640;
const RED = '#d8402e';
const STAMP_INK: TextInk = { fill: RED, halo: 'rgba(0,0,0,0)' };
const DEEP_TOP: Rgb = [40, 88, 124];
const DEEP_MID: Rgb = [14, 40, 72];
const DEEP_BOTTOM: Rgb = [3, 10, 24];

/** The cut-in frame: its middle and size (screen px). */
export const CUT_IN = { x: 790, y: 905, w: 440, h: 500 } as const;
/** Where the stamp lands (its middle). */
export const STAMP = { x: 300, y: TEXT.stamp.y } as const;

function drawSky(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createLinearGradient(0, 0, 0, WATERLINE);
  g.addColorStop(0, '#76889a');
  g.addColorStop(1, '#c3ccd0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, WATERLINE);
  // Far headland on the horizon.
  ctx.fillStyle = 'rgba(80,96,104,0.55)';
  ctx.beginPath();
  ctx.moveTo(VIDEO.width, WATERLINE - 4);
  ctx.quadraticCurveTo(920, WATERLINE - 70, 760, WATERLINE - 4);
  ctx.closePath();
  ctx.fill();
}

/** The hunt far below: the whale and a few of the pack, small, hazed by depth. */
function drawFarHunt(ctx: CanvasRenderingContext2D, t: number): void {
  const x = 520 + 10 * Math.sin(cycles(3, t));
  const y = 1080;
  ctx.save();
  ctx.globalAlpha = 0.8;
  drawBlueWhale(ctx, x, y, 760, -0.05, t, { tail: cycles(18, t) });
  const ring = [[-430, -90, 170], [-360, 110, 160], [380, -100, 170], [300, 120, 160], [-80, -150, 150], [60, 160, 160]] as const;
  ring.forEach(([dx, dy, len], i) => drawOrca(ctx, x + dx + 12 * Math.sin(cycles(5, t) + i), y + dy, len, 0.08 * Math.sin(cycles(4, t) + i), t, { tail: cycles(30 + i, t) }));
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = css(DEEP_MID);
  ctx.fillRect(0, WATERLINE, VIDEO.width, VIDEO.height - WATERLINE);
  ctx.restore();
}

function drawBoatProp(ctx: CanvasRenderingContext2D, props: Props, t: number): void {
  const img = props.boat;
  const k = BOAT_W / img.width;
  const h = img.height * k;
  const roll = 0.025 * Math.sin(cycles(5, t));
  const heave = 6 * Math.sin(cycles(5, t) + 0.8);
  ctx.save();
  ctx.translate(390, WATERLINE + heave);
  ctx.rotate(roll);
  ctx.drawImage(img, -BOAT_W / 2, -h * BOAT_WATERLINE, BOAT_W, h);
  ctx.restore();
  // The water's edge over the hull: a pale line and a little froth.
  ctx.save();
  ctx.fillStyle = 'rgba(40,88,124,0.75)';
  ctx.fillRect(0, WATERLINE + 2, VIDEO.width, 18);
  ctx.strokeStyle = 'rgba(235,244,248,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= VIDEO.width; x += 20) {
    const y = WATERLINE + 2 + 3 * Math.sin(x * 0.03 + cycles(6, t));
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** The amazed scientist in a paper-edged cut-in, sliding up from below. */
function drawCutIn(ctx: CanvasRenderingContext2D, props: Props, t: number): void {
  const show = cutInAt(t);
  if (show <= 0.005) return;
  const rise = (1 - show) * 700;
  const { x, y, w, h } = CUT_IN;
  ctx.save();
  ctx.translate(x, y + rise);
  ctx.rotate(0.035);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(-w / 2 + 14, -h / 2 + 16, w, h);
  ctx.fillStyle = PAPER;
  ctx.fillRect(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24);
  ctx.beginPath();
  ctx.rect(-w / 2, -h / 2, w, h);
  ctx.save();
  ctx.clip();
  const sky = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  sky.addColorStop(0, '#8ea0b0');
  sky.addColorStop(1, '#d5dcdc');
  ctx.fillStyle = sky;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  const img = props.scientist;
  const k = (w * 1.05) / img.width;
  const lean = 6 * Math.sin(cycles(6, wrap(t)));
  ctx.drawImage(img, -w / 2 - 6 + lean, -h / 2 + 24, img.width * k, img.height * k);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

/** "FIRST EVER", stamped in red ink: it lands big and settles. */
function drawStamp(ctx: CanvasRenderingContext2D, t: number): void {
  const s = stampAt(t);
  if (s <= 0.005) return;
  const scale = 1.6 - 0.6 * s;
  ctx.save();
  ctx.translate(STAMP.x, STAMP.y);
  ctx.rotate(-0.16);
  ctx.scale(scale, scale);
  ctx.globalAlpha = s;
  ctx.fillStyle = 'rgba(244,237,220,0.88)';
  ctx.fillRect(-210, -74, 420, 120);
  ctx.strokeStyle = RED;
  ctx.lineWidth = 8;
  ctx.strokeRect(-200, -64, 400, 100);
  ctx.lineWidth = 3;
  ctx.strokeRect(-188, -52, 376, 76);
  ctx.restore();
  ctx.save();
  ctx.translate(STAMP.x, STAMP.y);
  ctx.rotate(-0.16);
  ctx.scale(scale, scale);
  drawTextLine(ctx, 'FIRST EVER', 0, 10, TEXT.stamp.size * 0.78, 700, s, STAMP_INK);
  ctx.restore();
}

export function drawBoat(ctx: CanvasRenderingContext2D, sheet: HTMLCanvasElement, props: Props, t: number): void {
  const u = wrap(t);
  // A slow push in on the boat for "scientists".
  const zoom = 1 + 0.08 * ramp(u, CUTS.boat, AT.ever);
  ctx.save();
  ctx.translate(390, WATERLINE);
  ctx.scale(zoom, zoom);
  ctx.translate(-390, -WATERLINE);
  drawWater(ctx, sheet, DEEP_TOP, DEEP_MID, DEEP_BOTTOM);
  drawRays(ctx, t, 0.7, WATERLINE, '205,228,245', 1300);
  drawSnow(ctx, t, '#dfe8ff', 0.6);
  drawFarHunt(ctx, t);
  drawSky(ctx);
  drawBoatProp(ctx, props, t);
  ctx.restore();
  // The shutter: a quick darkening blink at the edges.
  wash(ctx, 'multiply', '#5a6470', 0.35 * shutterAt(t));
  drawVignette(ctx, 0.45);
  drawCutIn(ctx, props, t);
  drawStamp(ctx, t);
  const flash = moodAt(t).flash;
  if (flash > 0.005) wash(ctx, 'source-over', '#fffdf4', 0.85 * flash);
}
