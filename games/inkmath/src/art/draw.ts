import { ellipse, INK, Pen, type Pt } from './pen';

/**
 * The exact maths pieces, drawn in code with the ink pen so they are precise:
 * pearls, strings of 10 and 100, the hopping fish marker, corals for the map.
 * Seeded per call, so a redraw doesn't boil.
 */
export const PEARL = '#f7f1e6';
export const PEARL_SHADE = '#d9cbb3';
export const SEA_INK = '#2f7f8f';
export const CORAL_RED = '#e0674f';
export const GOLD = '#d9a441';

export function pearl(pen: Pen, x: number, y: number, r: number, fill = PEARL, line = Math.max(1, r * 0.22)): void {
  const { ctx } = pen;
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PEARL_SHADE;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.arc(x + r * 0.25, y + r * 0.3, r * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  pen.circle(x, y, r, line);
}

/** A string of 10 pearls, top at (x, y), knot on top; returns its height. */
export function tenString(pen: Pen, x: number, y: number, r: number): number {
  const gap = r * 2.05;
  pen.hair([{ x, y: y - r * 0.8 }, { x, y: y + gap * 9 + r }], Math.max(1, r * 0.18));
  pen.dot(x, y - r * 0.9, r * 0.45);
  // Pearls sit a little apart on the string, with a thinner outline, so a string of small pearls still reads as pearls.
  const rp = r * 0.86;
  for (let i = 0; i < 10; i++) pearl(pen, x, y + r + i * gap, rp, PEARL, Math.max(0.9, rp * 0.17));
  return r + gap * 10;
}

/** A string of 100: ten strings of 10 tied together at the top. */
export function hundredString(pen: Pen, x: number, y: number, r: number): void {
  const gap = r * 2.05;
  pen.stroke([{ x: x - r, y: y - r * 1.2 }, { x: x + gap * 9 + r, y: y - r * 1.2 }], Math.max(1.2, r * 0.3));
  for (let i = 0; i < 10; i++) tenString(pen, x + i * gap, y, r);
}

/** The hopping fish marker, nose pointing right, centred on (x, y). */
export function fish(pen: Pen, x: number, y: number, s: number, fill = SEA_INK): void {
  const body = ellipse(x, y, s, s * 0.55, 20);
  pen.fill(body, fill, 1);
  pen.closed(body, Math.max(1.2, s * 0.12));
  const tail: Pt[] = [
    { x: x - s * 0.9, y },
    { x: x - s * 1.6, y: y - s * 0.6 },
    { x: x - s * 1.5, y: y + s * 0.6 },
  ];
  pen.fill(tail, fill, 1);
  pen.closed(tail, Math.max(1.2, s * 0.12));
  pen.dot(x + s * 0.45, y - s * 0.12, s * 0.14, '#fff');
  pen.dot(x + s * 0.48, y - s * 0.12, s * 0.07, INK);
}

/** A map coral: 0 seed (a speck in a shell), 1 growing, 2 strong, 3 gold. */
export function coral(pen: Pen, cx: number, base: number, size: number, stage: 0 | 1 | 2 | 3): void {
  const colour = stage === 3 ? GOLD : CORAL_RED;
  pen.stroke([{ x: cx - size * 0.6, y: base }, { x: cx + size * 0.6, y: base }], 2);
  if (stage === 0) {
    const shell = ellipse(cx, base - size * 0.12, size * 0.22, size * 0.12, 16);
    pen.fill(shell, '#f1e3c8', 1);
    pen.closed(shell, 1.6);
    pen.dot(cx, base - size * 0.16, size * 0.06, CORAL_RED);
    return;
  }
  const depth = stage === 1 ? 2 : 4;
  const branch = (x: number, y: number, len: number, ang: number, d: number): void => {
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;
    pen.ctx.save();
    pen.ctx.strokeStyle = colour;
    pen.ctx.lineCap = 'round';
    pen.ctx.lineWidth = Math.max(2, d * 2.4);
    pen.ctx.beginPath();
    pen.ctx.moveTo(x, y);
    pen.ctx.lineTo(x2, y2);
    pen.ctx.stroke();
    pen.ctx.restore();
    pen.hair([{ x, y }, { x: x2, y: y2 }], 1.1);
    if (d <= 1) {
      pen.dot(x2, y2, Math.max(2, size * 0.035), colour);
      return;
    }
    branch(x2, y2, len * 0.72, ang - 0.45 + pen.jitter(0.08), d - 1);
    branch(x2, y2, len * 0.72, ang + 0.42 + pen.jitter(0.08), d - 1);
  };
  branch(cx, base, size * (stage === 1 ? 0.22 : 0.3), -Math.PI / 2, depth);
  if (stage === 3) for (let i = 0; i < 5; i++) pen.dot(cx + pen.jitter(size * 0.5), base - size * (0.3 + 0.5 * pen.rng()), 2.2, '#fff');
}
