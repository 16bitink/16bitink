import type { Pt } from '../../../src/art/pen';
import { drawOrca } from '../foodchain/art/orca';
import { drawBlueWhale, whaleToScreen } from '../orcawhale/blueWhale';
import { VIDEO } from '../short';
import { css, drawRays, drawSnow, drawVignette, drawWater, glow, mixRgb, type Rgb, wash } from './sea';
import { arrivalOf, type Cam, camAt, cycles, earthAt, moodAt, packAt } from './story';
import { drawEarth } from './earth';

/**
 * Frame 1, the pull-back, the whale alone and the return: the blue whale side
 * on, filling the frame on a rising diagonal (head up and right, flukes off
 * the bottom left), and the pack of fourteen orcas round it: one over its
 * head, two at its chin, the rest along the flank and at the tail, some
 * behind the body (peeking over the back and under the belly), most in front.
 * Drawn in scene px through a camera (frame 1 is the scene 1:1).
 */

/** The whale: its middle, snout to flukes in scene px, heading (up and to the right). */
export const WHALE = { x: 337, y: 1038, length: 2100, angle: -0.85 } as const;
export const onWhale = (p: Pt): Pt => whaleToScreen(p, WHALE.x, WHALE.y, WHALE.length, WHALE.angle);

/** One orca of the pack: where it sits against the whale (whale-local units: +x to the snout, -y over the back), its heading relative to the whale's, size and depth. */
export interface Slot {
  readonly at: Pt;
  readonly turn: number;
  readonly length: number;
  readonly behind: boolean;
  /** When it slides back in, 0 first .. 0.5 last. */
  readonly stagger: number;
  /** Its own wiggle: tail-beat cycles a loop and a phase. */
  readonly beat: number;
  readonly phase: number;
}

const slot = (x: number, y: number, turn: number, length: number, behind: boolean, stagger: number, beat: number, phase: number): Slot => ({
  at: { x, y }, turn, length, behind, stagger, beat, phase,
});

/** The fourteen. */
export const PACK: readonly Slot[] = [
  slot(1180, -215, 0.16, 378, false, 0.1, 19, 0.3), // over the head, nose down at the blowholes
  slot(1380, 235, -0.3, 361, false, 0.2, 21, 1.4), // at the chin
  slot(760, 360, -0.08, 334, false, 0.35, 18, 2.2), // under the throat
  slot(1500, -360, 0.5, 334, false, 0.0, 20, 0.9), // over the snout, cutting across it
  slot(560, -300, 0.04, 334, true, 0.3, 17, 3.1), // over the back
  slot(470, 150, 0.26, 387, false, 0.15, 22, 4.0), // ramming the flank
  slot(120, -160, -0.2, 370, false, 0.25, 19, 5.2), // along the upper flank
  slot(-80, 400, 0.1, 334, false, 0.45, 18, 0.5), // under the belly
  slot(-360, 115, 0.3, 378, false, 0.05, 21, 1.9), // ramming low on the flank
  slot(-520, -290, 0.0, 334, true, 0.4, 17, 2.7), // over the back, aft
  slot(-860, -120, -0.15, 370, false, 0.2, 20, 3.6), // by the tail stock
  slot(-1150, 210, 0.2, 361, false, 0.3, 22, 4.4), // at the tail
  slot(-1360, -270, 0.1, 334, true, 0.5, 18, 5.5), // at the flukes
  slot(-1560, 60, -0.2, 352, false, 0.35, 19, 6.0), // behind the flukes
];

/** An orca of the pack on the scene at t: its middle, heading, and whether it faces left (drawn mirrored). */
export interface PackOrca {
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly length: number;
  readonly tail: number;
  readonly behind: boolean;
}

export function packOrcaAt(s: Slot, t: number): PackOrca {
  const base = onWhale(s.at);
  const angle = WHALE.angle + s.turn + 0.04 * Math.sin(cycles(3, t) + s.phase);
  const nx = -Math.sin(WHALE.angle);
  const ny = Math.cos(WHALE.angle);
  const bob = 12 * Math.sin(cycles(4, t) + s.phase);
  const arr = arrivalOf(packAt(t), s.stagger);
  // Out of frame it waits off to its side of the whale (over the back: up and left; under the belly: down and right) and a little behind.
  const side = s.at.y < 0 ? -1 : 1;
  const away = 1 - arr;
  const back = 300 * away;
  const out = 1500 * away * side;
  return {
    x: base.x + nx * bob - Math.cos(angle) * back + nx * out,
    y: base.y + ny * bob - Math.sin(angle) * back + ny * out,
    angle,
    length: s.length,
    tail: cycles(s.beat, t),
    behind: s.behind,
  };
}

const DEEP_TOP: Rgb = [34, 82, 128];
const DEEP_MID: Rgb = [13, 40, 78];
const DEEP_BOTTOM: Rgb = [3, 11, 26];
const DREAD_TOP: Rgb = [16, 34, 62];
const DREAD_MID: Rgb = [6, 15, 34];
const GOLD_TOP: Rgb = [66, 140, 190];
const GOLD_MID: Rgb = [22, 76, 128];

const setCam = (ctx: CanvasRenderingContext2D, cam: Cam): void => {
  ctx.translate(VIDEO.width / 2, 860);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.cx, -cam.cy);
};

/** Bubbles off the pack's backs as they shove (only the orcas in place). */
function drawBubbles(ctx: CanvasRenderingContext2D, o: PackOrca, t: number, phase: number, alpha: number): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(225,238,250,0.65)';
  ctx.fillStyle = 'rgba(225,238,250,0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const along = (i * 0.21 + cycles(4, t) / (2 * Math.PI) + phase * 0.1) % 1;
    const x = o.x - Math.cos(o.angle) * o.length * (0.2 + 0.3 * along) + 14 * Math.sin(i * 2.1 + phase);
    const y = o.y - Math.sin(o.angle) * o.length * (0.2 + 0.3 * along) - 60 - along * 160;
    ctx.globalAlpha = alpha * (1 - along) * 0.8;
    ctx.beginPath();
    ctx.arc(x, y, 4 + (i % 3) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSwarm(ctx: CanvasRenderingContext2D, sheet: HTMLCanvasElement, t: number): void {
  const mood = moodAt(t);
  const top = mixRgb(mixRgb(DEEP_TOP, DREAD_TOP, mood.dread), GOLD_TOP, mood.gold);
  const mid = mixRgb(mixRgb(DEEP_MID, DREAD_MID, mood.dread), GOLD_MID, mood.gold);
  drawWater(ctx, sheet, top, mid, DEEP_BOTTOM);
  drawRays(ctx, t, 1 - 0.7 * mood.dread + 0.6 * mood.gold, -150, mood.gold > 0.01 ? '255,226,160' : '200,228,250', 1900);
  drawSnow(ctx, t, '#dfe8ff', 0.85 - 0.3 * mood.dread);
  const cam = camAt(t);
  const pack = PACK.map((s) => packOrcaAt(s, t));
  ctx.save();
  setCam(ctx, cam);
  // The ones behind the whale, a little hazed by the water between.
  for (const o of pack.filter((p) => p.behind)) drawOrca(ctx, o.x, o.y, o.length, o.angle, t, { tail: o.tail, jaw: 0.12 });
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = css(mid);
  ctx.fillRect(-2000, -2000, 5000, 6000);
  ctx.restore();
  drawBlueWhale(ctx, WHALE.x, WHALE.y, WHALE.length, WHALE.angle, t, { tail: cycles(4, t), throat: 0.05 });
  pack.forEach((o, i) => {
    if (o.behind) return;
    drawOrca(ctx, o.x, o.y, o.length, o.angle, t, { tail: o.tail, jaw: 0.12 + 0.1 * Math.max(0, Math.sin(cycles(5, t) + i)) });
    drawBubbles(ctx, o, t, i, packAt(t));
  });
  ctx.restore();
  // The mood: dread darkens and cools from the edges; the whale alone glows warm.
  drawVignette(ctx, 0.5 + 0.25 * mood.dread);
  wash(ctx, 'multiply', css([40, 50, 100]), 0.25 * mood.dread);
  glow(ctx, 760, 260, 900, '255,214,140', 0.3 * mood.gold);
  const e = earthAt(t);
  if (e > 0.005) drawEarth(ctx, 270, 470, 120, e, t);
}
