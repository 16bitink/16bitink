import { bodyProportions, drawFish, FISH_TEX } from '../../../src/art/fishArt';
import { bezier, bottomAt, C, heightAt, xAt, type Kit } from '../../../src/art/fish/kit';
import { ANATOMY } from '../../../src/art/fish/registry';
import { makeCanvas, type Pen, type Pt } from '../../../src/art/pen';
import { BOIL_FRAMES } from '../../../src/art/textures';
import { frameSeed, type Sprite } from '../sprites';

/**
 * The viperfish's own painted mouth (viperJaws in src/art/fish/species/deepPlayers.ts), taken apart so the
 * swimmer can open it without a second mouth riding down on the lower jaw:
 * - the body, drawn without the jaws;
 * - the lower jaw (its pale jutting chin and outline), the upper lip with the two upper fangs, and the two
 *   lower fangs, each in a layer of its own, stroke for stroke as the game draws them;
 * - the dark gape left out: the swimmer fills the mouth itself, as wide as the jaws are open.
 * Shut, the pieces put back together are the game's drawing; opening only moves them apart.
 */

/** The painted mouth at rest, texture px, fish facing right, as viperJaws draws it. */
export interface RestLips {
  /** Upper lip and the top of the lower jaw, from the corner of the mouth to the front. */
  readonly upper: readonly Pt[];
  readonly lower: readonly Pt[];
  /** The underside of the lower jaw, from the front of the chin back to where it meets the belly. */
  readonly chin: readonly Pt[];
  /** The corner of the mouth. */
  readonly corner: Pt;
}

function restLips(): RestLips {
  const a = ANATOMY.viperfish;
  const nx = xAt(a, 0);
  const corner = { x: xAt(a, 0.2), y: C + heightAt(a, 0.2) * 0.2 };
  const tip = { x: nx, y: C + 20 };
  return {
    upper: bezier({ x: nx, y: C }, { x: nx - 20, y: C + 4 }, corner, 10).reverse(),
    lower: bezier(corner, { x: nx - 22, y: C + 16 }, tip, 10),
    chin: bezier({ x: tip.x - 1, y: tip.y + 4 }, { x: nx - 24, y: C + 24 }, { x: xAt(a, 0.24), y: bottomAt(a, 0.24) - 1 }, 10),
    corner,
  };
}

export const VIPER_REST: RestLips = restLips();

/** A polyline's height at x (points in increasing x), held level past either end. */
function yOn(pts: readonly Pt[], x: number): number {
  if (x <= pts[0]!.x) return pts[0]!.y;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1]!;
    const q = pts[i]!;
    if (x <= q.x) return p.y + ((q.y - p.y) * (x - p.x)) / (q.x - p.x || 1);
  }
  return pts[pts.length - 1]!.y;
}

/**
 * The mouth at rest at texture x: the upper lip's height and the lower jaw's top. Behind the painted
 * corner, back to the swimmer's hinge (where the jaw hinges as it opens), both run straight to the hinge, shut.
 */
export function restEdges(rest: RestLips, hinge: Pt, x: number): { readonly top: number; readonly bottom: number } {
  if (x < rest.corner.x) {
    const f = Math.max(0, (x - hinge.x) / (rest.corner.x - hinge.x));
    const y = hinge.y + (rest.corner.y - hinge.y) * f;
    return { top: y, bottom: y };
  }
  return { top: yOn(rest.upper, x), bottom: yOn(rest.lower, x) };
}

/** A layer of the mouth: one canvas per boil frame, cut from the sprite at (x, y) sprite px. */
export interface MouthLayer {
  readonly frames: readonly HTMLCanvasElement[];
  readonly x: number;
  readonly y: number;
}

export interface ViperMouth {
  /** The viperfish without its painted jaws (the same strokes otherwise, eye included). */
  readonly body: Sprite;
  readonly jaw: MouthLayer;
  readonly upper: MouthLayer;
  readonly fangs: MouthLayer;
  readonly rest: RestLips;
  /** The painted gape's colour. */
  readonly gape: string;
  /** The eye, texture px: drawn last, over the upper lip it overlaps, as in the game. */
  readonly eye: { readonly x: number; readonly y: number; readonly r: number };
}

/** Where each of viperJaws' pen strokes goes, in the order it draws them. */
const ROUTE = [
  'gape', // the dark gape
  'jaw', 'jaw', 'jaw', // the lower jaw: paper, wash, outline
  'upper', // the upper lip
  'upper', 'upper', 'upper', 'upper', // two upper fangs, fill and outline each
  'fangs', 'fangs', 'fangs', 'fangs', // two lower fangs
] as const;
type Route = (typeof ROUTE)[number];

/** The gape's colour as it comes out on screen: INK_BLUE (#1f3f8a) at 0.88, over the pale body and the dark water. */
const GAPE = '#2a488e';

/** The viperfish's mouth in pieces, `res` sprite px per texture px (as makeSprite). */
export function makeViperMouth(res: number): ViperMouth {
  const a = ANATOMY.viperfish;
  const face = a.face;
  if (!face) throw new Error('viperfish has no painted face to take apart');
  const side = FISH_TEX * res;
  const box = { x: Math.floor(xAt(a, 0.32) * res), y: Math.floor((C - 34) * res) };
  const w = side - box.x;
  const h = Math.ceil(80 * res);
  const scratch = makeCanvas(1, 1).ctx;
  const body: HTMLCanvasElement[] = [];
  const layers: Record<Exclude<Route, 'gape'>, HTMLCanvasElement[]> = { jaw: [], upper: [], fangs: [] };
  for (let f = 0; f < BOIL_FRAMES; f++) {
    const b = makeCanvas(side, side);
    b.ctx.scale(res, res);
    const out = { jaw: makeCanvas(w, h), upper: makeCanvas(w, h), fangs: makeCanvas(w, h) };
    const split = (k: Kit): void => {
      const m = b.ctx.getTransform();
      for (const l of Object.values(out)) l.ctx.setTransform(m.a, m.b, m.c, m.d, m.e - box.x, m.f - box.y);
      // Every stroke still goes through the game's pen, in order, so its wobble matches the game's drawing.
      let call = 0;
      let depth = 0;
      let target: CanvasRenderingContext2D = scratch;
      const pen: Pen = new Proxy(k.pen, {
        get(real, prop) {
          if (prop === 'ctx') return target;
          const v: unknown = Reflect.get(real, prop, real);
          if (typeof v !== 'function') return v;
          return (...args: unknown[]): unknown => {
            if (depth === 0) {
              const route = ROUTE[call++];
              if (!route) throw new Error('viperJaws draws more strokes than the mouth layers expect');
              target = route === 'gape' ? scratch : out[route].ctx;
            }
            depth++;
            try {
              return (v as (...xs: unknown[]) => unknown).apply(pen, args);
            } finally {
              depth--;
            }
          };
        },
      });
      face({ ...k, pen });
      if (call !== ROUTE.length) throw new Error(`viperJaws drew ${call} strokes, the mouth layers expect ${ROUTE.length}`);
    };
    drawFish(b.ctx, 'viperfish', 'light', frameSeed(f), undefined, { ...a, face: split });
    body.push(b.canvas);
    layers.jaw.push(out.jaw.canvas);
    layers.upper.push(out.upper.canvas);
    layers.fangs.push(out.fangs.canvas);
  }
  const layer = (frames: HTMLCanvasElement[]): MouthLayer => ({ frames, x: box.x, y: box.y });
  return {
    body: { frames: body, bodyPx: bodyProportions('viperfish').hl * 2 * res, res },
    jaw: layer(layers.jaw),
    upper: layer(layers.upper),
    fangs: layer(layers.fangs),
    rest: VIPER_REST,
    gape: GAPE,
    eye: { x: xAt(a, a.eye.t), y: C - heightAt(a, a.eye.t) * 0.3, r: a.eye.r },
  };
}
