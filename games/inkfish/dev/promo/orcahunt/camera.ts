import { FRAME } from '../descent/frame';
import { animals } from './art/roster';
import { GHOSTS } from './facts';
import { ORCA_M, STEPS, stepAt } from './ladder';
import { VIDEO_S } from './timeline';

/**
 * The one stage: the sand along the bottom (its band holds the counter),
 * you standing on it at the left, the step's prey to your right with its
 * snout tip just past you, and the 25 ft orca right above the prey, snout
 * tip over snout tip, so the two lengths read off one line. World metres:
 * x right from your feet, y up from the sand. The camera only changes its
 * scale: you stay at the same screen spot, the sand at the same line, and
 * as the prey grows the frame zooms out in log space (whalesize's camera).
 */

const W = FRAME.width;

export interface Pt {
  readonly x: number;
  readonly y: number;
}

export const GROUND_Y = 880;
export const YOU_X = 230;
/** The top px the stack (prey + orca) may reach: the HUD's top band stays clear. */
const TOP_PX = 170;
/** Screen px from your hand to the prey's snout. */
const GAP_PX = 70;
const YOU_W_M = 0.45;

export interface Camera {
  /** px per metre. */
  readonly scale: number;
}

/** The prey's snout tip, world metres, for a prey `len` long drawn by art with these depth/top. */
export function preySnout(cam: Camera, len: number, depth: number, top: number): Pt {
  return { x: YOU_W_M + GAP_PX / cam.scale, y: (depth - top) * len + 0.03 * len + 0.04 };
}

/** The orca's snout tip: over the prey's, its belly clear of the prey's top. */
export function orcaSnout(cam: Camera, preyAt: Pt, preyLen: number, preyTop: number): Pt {
  const o = animals().orca;
  const gap = Math.max(0.25, 40 / cam.scale);
  return { x: preyAt.x, y: preyAt.y + preyTop * preyLen + gap + (o.depth - o.top) * ORCA_M };
}

/** The scale (px per metre) a prey `len` long wants: prey and orca both fit across, the stack fits under the HUD. */
function scaleFor(len: number, fitLen = len): number {
  const prey = STEPS.find((s) => s.length === len);
  const art = prey ? animals()[prey.id] : animals().orca;
  const o = animals().orca;
  const across = (W - 90 - YOU_X - GAP_PX) / (Math.max(fitLen, ORCA_M) + YOU_W_M);
  const stackTop = (art.depth + 0.03) * len + 0.04 + 0.35 + o.depth * ORCA_M;
  const tall = (GROUND_Y - TOP_PX) / stackTop;
  return Math.min(across, tall);
}

/** The width the frame wants at t (metres across), before smoothing. */
function target(t: number): number {
  const i = Math.max(0, stepAt(t));
  const st = STEPS[i]!;
  let fit = st.length * (st.id === 'blue' ? 1.05 : 1);
  for (const g of GHOSTS) if (t >= g.from - 0.2 && t < g.until && g.widen !== false) fit = Math.max(fit, g.length);
  return W / scaleFor(st.length, fit);
}

const DT = 1 / 30;
const N = Math.ceil(VIDEO_S / DT) + 2;
const LEAD = Math.round(1.0 / DT);
const HALF = Math.round(0.7 / DT);

let logWidth: Float64Array | null = null;

/** log width per frame: widened 1 s ahead (max over the lead), then averaged over ±0.7 s. */
function bake(): Float64Array {
  const raw = Float64Array.from({ length: N }, (_, k) => Math.log(target(k * DT)));
  const led = raw.map((_, k) => {
    let m = -Infinity;
    for (let j = k; j <= Math.min(N - 1, k + LEAD); j++) m = Math.max(m, raw[j]!);
    return m;
  });
  return Float64Array.from({ length: N }, (_, k) => {
    let s = 0;
    let n = 0;
    for (let j = Math.max(0, k - HALF); j <= Math.min(N - 1, k + HALF); j++, n++) s += led[j]!;
    return s / n;
  });
}

/** Frame width at t, metres. */
export function widthAt(t: number): number {
  logWidth ??= bake();
  const k = Math.max(0, Math.min(N - 1, t / DT));
  const i = Math.floor(k);
  const j = Math.min(N - 1, i + 1);
  return Math.exp(logWidth[i]! + (logWidth[j]! - logWidth[i]!) * (k - i));
}

export const cameraAt = (t: number): Camera => ({ scale: W / widthAt(t) });

export const toScreen = (cam: Camera, p: Pt): Pt => ({ x: YOU_X + p.x * cam.scale, y: GROUND_Y - p.y * cam.scale });
