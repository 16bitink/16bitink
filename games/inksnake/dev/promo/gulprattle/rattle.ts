import type { Pt } from '../sprites';

/**
 * The sidewinder's rattle, live in screen px: a short string of hollow
 * horny segments off the tail's end, each a rounded bead with a groove
 * between the lobes, buff-tan and translucent at the tip, the basal one
 * greyer, in thin ink. While it buzzes it is a blur: faint copies either
 * side of it and quick motion ticks (the real thing shakes ~50 times a second).
 */
const C = { base: '#8f7a5e', bead: '#d9bf8c', lit: '#f1e2bc', deep: '#9c7c4c', ink: '#2a1e12' } as const;
const SEGMENTS = 6;

/** `base` where the tail ends, `dir` the way the rattle points (unit), `half` its half depth, `len` its length; `buzz` 0 .. 1, `clock` seconds. */
export interface RattleLook {
  readonly base: Pt;
  readonly dir: Pt;
  readonly half: number;
  readonly len: number;
  readonly buzz: number;
  readonly clock: number;
}

function segment(ctx: CanvasRenderingContext2D, x: number, rx: number, ry: number, i: number): void {
  const g = ctx.createLinearGradient(0, -ry, 0, ry);
  const tone = i === 0 ? C.base : C.bead;
  g.addColorStop(0, C.lit);
  g.addColorStop(0.4, tone);
  g.addColorStop(1, C.deep);
  ctx.beginPath();
  ctx.ellipse(x, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = Math.max(1, ry * 0.09);
  ctx.strokeStyle = C.ink;
  ctx.stroke();
  // The groove across the bead, and its rim catching the light.
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.15, 0, rx * 0.32, ry * 0.86, 0, -Math.PI / 2, Math.PI / 2);
  ctx.lineWidth = Math.max(0.8, ry * 0.06);
  ctx.strokeStyle = 'rgba(60,40,20,0.55)';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.1, -ry * 0.35, rx * 0.4, ry * 0.18, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,248,226,0.45)';
  ctx.fill();
}

function body(ctx: CanvasRenderingContext2D, half: number, len: number): void {
  const step = len / SEGMENTS;
  for (let i = SEGMENTS - 1; i >= 0; i--) {
    const ry = half * (1.08 - 0.07 * i);
    segment(ctx, step * (i + 0.5), step * 0.7, ry, i);
  }
}

export function drawRattle(ctx: CanvasRenderingContext2D, r: RattleLook): void {
  const angle = Math.atan2(r.dir.y, r.dir.x);
  const amp = r.buzz * r.half * 0.9;
  const jitter = amp * 0.45 * Math.sin(r.clock * 2 * Math.PI * 13.7);
  ctx.save();
  ctx.translate(r.base.x, r.base.y);
  ctx.rotate(angle);
  if (amp > 0.5) {
    // The blur: faint copies at the ends of the shake, swung from the base.
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.globalAlpha = 0.32;
      ctx.rotate((side * amp) / (r.len * 1.4));
      body(ctx, r.half, r.len);
      ctx.restore();
    }
  }
  ctx.save();
  ctx.rotate(jitter / (r.len * 1.4));
  body(ctx, r.half, r.len);
  ctx.restore();
  if (amp > 0.5) {
    // Motion ticks beside the tip.
    ctx.strokeStyle = `rgba(250,244,226,${0.85 * r.buzz})`;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, r.half * 0.16);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const x = r.len * (0.5 + 0.28 * k);
        const y = side * (r.half * 1.6 + amp * 0.8 + k * r.half * 0.25);
        ctx.beginPath();
        ctx.moveTo(x - r.half * 0.5, y);
        ctx.quadraticCurveTo(x, y + side * r.half * 0.3, x + r.half * 0.5, y);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** The muffled buzz showing through the kingsnake's skin: quick pale ticks either side of the lump at `at`, across `across` (unit), the lump `half` deep. */
export function drawBuzzMarks(ctx: CanvasRenderingContext2D, at: Pt, across: Pt, half: number, level: number, clock: number): void {
  if (level <= 0) return;
  const wob = Math.sin(clock * 2 * Math.PI * 9) * half * 0.06;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(252,246,228,${0.95 * level})`;
  ctx.lineWidth = Math.max(3, half * 0.09);
  const along = { x: across.y, y: -across.x };
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const off = half * (1.25 + 0.3 * k) + wob;
      const c = { x: at.x + across.x * side * off + along.x * (k - 1) * half * 0.45, y: at.y + across.y * side * off + along.y * (k - 1) * half * 0.45 };
      const w = half * (0.34 - 0.06 * k);
      ctx.beginPath();
      ctx.moveTo(c.x - along.x * w, c.y - along.y * w);
      ctx.quadraticCurveTo(c.x + across.x * side * w * 0.5, c.y + across.y * side * w * 0.5, c.x + along.x * w, c.y + along.y * w);
      ctx.stroke();
    }
  }
  ctx.restore();
}
