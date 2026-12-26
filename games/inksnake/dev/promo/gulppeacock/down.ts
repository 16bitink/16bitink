import { createRng } from '../../../src/logic/rng';
import { INK } from '../../../src/art/palette';
import { ramp } from '../short';
import { FAN_AT, LOOP_S, SNEEZE_AT } from './story';

/** Bits of blue and green down, shaken loose by the fan and the sneeze, rocking to the ground (over the loop point too). */
interface Burst { readonly at: number; readonly x: number; readonly y: number; readonly count: number; readonly seed: number }
const BURSTS: readonly Burst[] = [{ at: FAN_AT + 0.08, x: 520, y: 800, count: 16, seed: 41 }, { at: SNEEZE_AT + 0.06, x: 330, y: 820, count: 9, seed: 87 }];
const LIFE = 2.2;
const COLOURS = ['#2f8ae0', '#1f9c7c', '#7fae3c', '#5fd2ea', '#c9a545'] as const;

function plume(ctx: CanvasRenderingContext2D, x: number, y: number, turn: number, size: number, colour: string, alpha: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-17, 0);
  ctx.quadraticCurveTo(-4, -11, 17, -2);
  ctx.quadraticCurveTo(2, 9, -17, 0);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-23, 1);
  ctx.quadraticCurveTo(0, -3, 13, -2);
  for (const u of [-9, -3, 3, 8]) {
    ctx.moveTo(u, -1);
    ctx.lineTo(u + 5, -6);
    ctx.moveTo(u, -1);
    ctx.lineTo(u + 5, 4);
  }
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function drawDown(ctx: CanvasRenderingContext2D, t: number): void {
  for (const b of BURSTS) {
    const s = (t - b.at + LOOP_S) % LOOP_S;
    if (s > LIFE) continue;
    const rng = createRng(b.seed);
    for (let i = 0; i < b.count; i++) {
      const angle = Math.PI * (0.05 + 0.9 * rng());
      const speed = 260 + 420 * rng();
      const [phase, size, tone] = [rng() * 6.28, 0.8 + rng() * 0.9, i % COLOURS.length];
      const thrown = (1 - Math.exp(-3.2 * s)) / 3.2;
      const x = b.x + Math.cos(angle) * speed * 1.7 * thrown + 26 * Math.sin(3 * s + phase);
      const y = b.y - Math.sin(angle) * speed * 1.7 * thrown + 95 * s * s * (0.6 + 0.5 * rng());
      plume(ctx, x, y, phase + 1.3 * Math.sin(2.6 * s + phase), size, COLOURS[tone]!, ramp(s, 0, 0.08) * (1 - ramp(s, LIFE - 0.7, LIFE)));
    }
  }
}
