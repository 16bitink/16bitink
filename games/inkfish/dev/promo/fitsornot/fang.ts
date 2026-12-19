import { bodyProportions } from '../../../src/art/fishArt';
import { C, heightAt, xAt } from '../../../src/art/fish/kit';
import { ANATOMY } from '../../../src/art/fish/registry';
import type { Pose } from '../chain';
import { lipsOf, type SwimLook } from '../gape/swimmer';
import { VIPER_REST, type ViperMouth } from '../gape/viperMouth';

/**
 * Fang, the hero of "Fits Or Not?" (docs/series-fits-or-not.md): the
 * game's viperfish, as drawn in every InkFish gulp short (gape/swimmer.ts),
 * held on a still camera, big, facing right, so the meal in his jaws fills
 * the frame. Everything here is screen px; the meal hangs off his lips.
 */

export interface Pt {
  readonly x: number;
  readonly y: number;
}

/** Fang's length on screen in frame 1: his head and the meal fill the action band (y 560 .. 1150). */
export const FANG_LEN = 880;
/** His skin over his eye, for closed eyes (as the gulp shorts). */
export const FANG_LID = '#8a9fd3';
/** His lure's glow: low, so it never outshines the meal. */
export const FANG_LURE = 0.22;

/** How Fang is on screen at one moment. */
export interface FangLook {
  /** Centre of his body, screen px. */
  readonly x: number;
  readonly y: number;
  readonly length: number;
  /** Nose up, radians. */
  readonly tilt: number;
  /** Jaw opening, 0 shut .. 3 his widest gape. */
  readonly jaw: number;
  readonly eyes: 'squeeze' | 'happy' | null;
  readonly belly?: { readonly size: number; readonly at: number; readonly width: number };
  readonly squash?: number;
  readonly stretch?: number;
  /** Tail beat phase (radians) and strength. */
  readonly beat: number;
  readonly effort: number;
}

export const fangPose = (f: FangLook): Pose => ({
  j: 0, age: 0, shape: 'viperfish', x: f.x, y: f.y, length: f.length, facing: 1, tilt: f.tilt, beat: f.beat, effort: f.effort,
});

/**
 * How the swimmer draws him. `mouth` is his painted mouth taken apart (makeViperMouth, made once per short at
 * the sprite's res): it opens the game's own mouth instead of cutting through it, so no second row of teeth
 * rides down on the lower jaw.
 */
export const fangSwim = (f: FangLook, mouth?: ViperMouth): SwimLook => ({
  jaw: f.jaw, belly: f.belly, eyes: f.eyes, lid: FANG_LID, squash: f.squash ?? 1, stretch: f.stretch ?? 1, mouth,
});

/** His lips at `jaw`, texture px: the painted mouth's (its rest gape, then the jaw's drop), as the swimmer draws them. */
const lipsAt = (jaw: number): ReturnType<typeof lipsOf> => lipsOf('viperfish', jaw, VIPER_REST);

/** Screen px per texture px of his drawing. */
export const texScale = (f: FangLook): number => f.length / (2 * bodyProportions('viperfish').hl);

/** A point of his drawing (texture px, facing right) on screen: his head, which never bends. */
export function onFang(f: FangLook, tex: Pt): Pt {
  const k = texScale(f);
  const lx = (tex.x - 128) * k * (f.stretch ?? 1);
  const ly = (tex.y - 128) * k * (f.squash ?? 1);
  const c = Math.cos(-f.tilt);
  const s = Math.sin(-f.tilt);
  return { x: f.x + lx * c - ly * s, y: f.y + lx * s + ly * c };
}

/**
 * His mouth's frame: origin at the middle of his lips, `ex` along his body
 * out of the mouth, `ey` across it (down), `k` screen px per texture px.
 */
export interface MouthFrame {
  readonly origin: Pt;
  readonly ex: Pt;
  readonly ey: Pt;
  readonly k: number;
}

export function mouthFrame(f: FangLook): MouthFrame {
  const lips = lipsAt(f.jaw);
  const ex = { x: Math.cos(f.tilt), y: -Math.sin(f.tilt) };
  return { origin: onFang(f, lips.mid), ex, ey: { x: -ex.y, y: ex.x }, k: texScale(f) };
}

/** A point of the mouth's frame (px along and across) on screen. */
export const inMouth = (m: MouthFrame, p: Pt): Pt => ({ x: m.origin.x + m.ex.x * p.x + m.ey.x * p.y, y: m.origin.y + m.ex.y * p.x + m.ey.y * p.y });

/** Enters the mouth's frame on a canvas: 1 unit = 1 screen px, +x out of his mouth. */
export function enterMouth(ctx: CanvasRenderingContext2D, m: MouthFrame): void {
  ctx.translate(m.origin.x, m.origin.y);
  ctx.rotate(Math.atan2(m.ex.y, m.ex.x));
}

/** The tips of his upper and lower lip on screen, and the gape's height between them. */
export function lipTips(f: FangLook): { readonly upper: Pt; readonly lower: Pt; readonly gape: number } {
  const lips = lipsAt(f.jaw);
  const upper = onFang(f, { x: lips.mid.x, y: lips.mid.y - lips.height / 2 });
  const lower = onFang(f, { x: lips.mid.x, y: lips.mid.y + lips.height / 2 });
  return { upper, lower, gape: Math.hypot(lower.x - upper.x, lower.y - upper.y) };
}

/** His eye on screen (it rides up with the upper jaw as the mouth opens, as gape/swimmer.ts draws it), and its radius. */
export function eyeOf(f: FangLook): { readonly at: Pt; readonly r: number } {
  const a = ANATOMY.viperfish;
  const ex = xAt(a, a.eye.t);
  const tip = xAt(a, 0) + 1;
  const hinge = xAt(a, 0.3);
  const along = Math.min(1, Math.max(0, (ex - hinge) / (tip - hinge)));
  const up = f.jaw > 0 ? 0.32 * a.hh * f.jaw * Math.sin((Math.PI / 2) * along) ** 0.85 : 0;
  return { at: onFang(f, { x: ex, y: C - heightAt(a, a.eye.t) * 0.3 - up }), r: a.eye.r * 1.15 * texScale(f) };
}

/** Where his nose (the front of the upper jaw) is on screen. */
export const noseOf = (f: FangLook): Pt => lipTips(f).upper;
