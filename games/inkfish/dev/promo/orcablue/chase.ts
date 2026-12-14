import { drawOrca } from '../foodchain/art/orca';
import { drawBlueWhale } from '../orcawhale/blueWhale';
import { ramp, VIDEO } from '../short';
import { drawRays, drawSnow, drawVignette, drawWater, glow, type Rgb } from './sea';
import { chaseClock, cycles, whaleLitAt, wrap } from './story';

/**
 * "a pack of killer whales chased down an adult blue whale…": under water,
 * wide, just below the bright surface: the whole blue whale fleeing to the
 * right, the pack of fourteen streaming after it from the left and closing on
 * its flanks, streaks of water rushing past (chase). On "adult blue whale" a
 * soft light picks the whale out.
 */

const SURFACE_Y = 250;
const WHALE_LEN = 1040;
const TOP: Rgb = [46, 100, 142];
const MID: Rgb = [17, 52, 92];
const BOTTOM: Rgb = [4, 14, 30];

/** The pack while chasing: where each starts behind the whale and where it closes to (offsets from the whale's middle), and its size. */
const CHASERS: readonly { readonly from: readonly [number, number]; readonly to: readonly [number, number]; readonly len: number; readonly front: boolean }[] = [
  { from: [-900, -260], to: [-480, -200], len: 250, front: true },
  { from: [-1000, 40], to: [-560, 60], len: 270, front: true },
  { from: [-860, 300], to: [-420, 220], len: 250, front: true },
  { from: [-700, -420], to: [-200, -230], len: 240, front: false },
  { from: [-640, 420], to: [-120, 250], len: 250, front: true },
  { from: [-1150, -120], to: [-700, -90], len: 230, front: false },
  { from: [-1200, 220], to: [-760, 160], len: 230, front: true },
  { from: [-520, -360], to: [80, -200], len: 250, front: true },
  { from: [-480, 360], to: [160, 210], len: 260, front: true },
  { from: [-300, -480], to: [330, -170], len: 240, front: false },
  { from: [-260, 470], to: [380, 190], len: 250, front: true },
  { from: [-1300, -330], to: [-900, -260], len: 220, front: false },
  { from: [-1350, 380], to: [-950, 300], len: 220, front: false },
  { from: [-100, -520], to: [560, -60], len: 250, front: true },
];

export const CHASER_COUNT = CHASERS.length;

/** The whale on the scene: middle, heading (fleeing right and a little up), and its tail's phase. */
export function chaseWhaleAt(t: number): { readonly x: number; readonly y: number; readonly angle: number; readonly tail: number } {
  return {
    x: 560 + 10 * Math.sin(cycles(5, t)),
    y: 760 + 10 * Math.sin(cycles(4, t)),
    angle: -0.06 + 0.02 * Math.sin(cycles(4, t)),
    tail: cycles(36, t),
  };
}

function chasers(t: number): { x: number; y: number; angle: number; len: number; front: boolean; tail: number }[] {
  const w = chaseWhaleAt(t);
  const close = ramp(chaseClock(t), 0, 2.6);
  return CHASERS.map((c, i) => {
    const dx = c.from[0] + (c.to[0] - c.from[0]) * close;
    const dy = c.from[1] + (c.to[1] - c.from[1]) * close + 14 * Math.sin(cycles(6, t) + i);
    // Heading: mostly right, angled in towards the whale's line as they close.
    const angle = -0.18 * Math.sign(dy) * (1 - close * 0.5) + 0.05 * Math.sin(cycles(5, t) + i * 1.7) - Math.atan2(dy - c.to[1], 1400) * 0.4;
    return { x: w.x + dx, y: w.y + dy, angle, len: c.len, front: c.front, tail: cycles(40 + (i % 5), t) };
  });
}

/** Streaks of water rushing past, left: the camera keeping pace with the chase. */
function drawStreaks(ctx: CanvasRenderingContext2D, t: number): void {
  const u = wrap(t);
  ctx.save();
  ctx.strokeStyle = 'rgba(220,236,250,0.18)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const y = 300 + ((i * 97) % 1250);
    const len = 80 + (i % 5) * 50;
    const x = VIDEO.width + 200 - (((u * (900 + (i % 4) * 200) + i * 233) % (VIDEO.width + 500)));
    ctx.lineWidth = 2 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawChase(ctx: CanvasRenderingContext2D, sheet: HTMLCanvasElement, t: number): void {
  drawWater(ctx, sheet, TOP, MID, BOTTOM);
  // The bright, wavering underside of the surface.
  const band = ctx.createLinearGradient(0, SURFACE_Y - 60, 0, SURFACE_Y + 60);
  band.addColorStop(0, 'rgba(190,225,245,0.55)');
  band.addColorStop(1, 'rgba(190,225,245,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, VIDEO.width, SURFACE_Y + 60);
  drawRays(ctx, t, 0.9, SURFACE_Y - 40, '205,228,245', 1500);
  const w = chaseWhaleAt(t);
  drawSnow(ctx, t, '#dfe8ff', 0.8, 0, 0, wrap(t) * 520);
  drawStreaks(ctx, t);
  glow(ctx, w.x + 40, w.y, 720, '190,225,255', 0.35 * whaleLitAt(t));
  const pack = chasers(t);
  for (const o of pack.filter((p) => !p.front)) drawOrca(ctx, o.x, o.y, o.len, o.angle, t, { tail: o.tail });
  drawBlueWhale(ctx, w.x, w.y, WHALE_LEN, w.angle, t, { tail: w.tail });
  for (const o of pack.filter((p) => p.front)) drawOrca(ctx, o.x, o.y, o.len, o.angle, t, { tail: o.tail, jaw: 0.15 });
  drawVignette(ctx, 0.5);
}
