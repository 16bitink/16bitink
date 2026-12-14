import { type Pt } from '../../../../src/art/pen';
import { drawFish } from '../../../../src/art/fishArt';
import { FISH_TEX } from '../../../../src/art/fish/kit';
import { hatch, hair, inkFor, type Ink, outline, quad, wash } from './ink';
import { drawRaptor, headAt, hipsAt, type RaptorPose, type Species } from './raptor';
import { type Foot } from './raptorParts';

/**
 * The short's cast in the game's pen, every pose drawn in code (raptor.ts): the bald eagle carrying the
 * silver fish (frame 1), swooping talons-first, perched proud on a branch; the osprey carrying the fish and
 * the osprey turned back, wings flared, screaming; and the fish on its own: the game's own mullet
 * (../../../../src/art/fish/species/shallows.ts), the silvery fish the InkFish player knows.
 *
 * Each pose lives in "art px" (the units story.ts places with a `Placed`): the pose's centre spot at 0,0,
 * about as big as the painted cut-outs these drawings replaced, so story.ts's scales still hold.
 */

export type ArtKey = 'eagleFish' | 'ospreyCry' | 'ospreyFish' | 'eagleReach' | 'eaglePerch' | 'fish';

export interface Placed {
  /** Screen point where the pose's centre spot lands. */
  readonly x: number;
  readonly y: number;
  /** Screen px per art px. */
  readonly k: number;
  /** Radians, about the centre spot. */
  readonly a?: number;
  /** Mirrored left-right (about the centre spot). */
  readonly flip?: boolean;
  readonly alpha?: number;
  /** A vertical squash: 1 = none. */
  readonly sy?: number;
  /** The wingbeat, -1 (wings down) .. 1 (up). */
  readonly beat?: number;
}

/** Art px per bird unit, per pose. */
const SIZE: Readonly<Record<ArtKey, number>> = { eagleFish: 1.45, ospreyCry: 1.15, ospreyFish: 1.1, eagleReach: 1.25, eaglePerch: 1.25, fish: 1.83 };

/** The game's mullet texture is FISH_TEX square, centred; this many texture px per bird unit when carried. */
const CARRIED_FISH = 0.95;
const FISH_C = FISH_TEX / 2;

const TILT = { eagleFish: -0.12, ospreyCry: -0.28, ospreyFish: 0, eagleReach: 0.12, eaglePerch: -1.05 } as const;
const HELD_FISH: Readonly<Record<'eagleFish' | 'ospreyFish', Pt>> = { eagleFish: { x: -4, y: 120 }, ospreyFish: { x: 6, y: 104 } };
const REACH_TALONS: Pt = { x: 172, y: 70 };
const PERCH_CHEST: Pt = { x: 52, y: -62 };

const scaled = (p: Pt, k: number): Pt => ({ x: p.x * k, y: p.y * k });

/** Frame 1's eagle, wingtip to beak tip (art px, measured on the drawing). */
export const EAGLE_FISH_SPAN = 377 * SIZE.eagleFish;

/** Spots on each pose (art px from its centre), for story.ts to aim at. */
export const SPOTS = {
  eagleFish: { c: { x: 0, y: 0 }, head: scaled(headAt('eagle', TILT.eagleFish), SIZE.eagleFish), fish: scaled(HELD_FISH.eagleFish, SIZE.eagleFish) },
  ospreyCry: {
    c: { x: 0, y: 0 },
    head: scaled({ x: -headAt('osprey', TILT.ospreyCry).x, y: headAt('osprey', TILT.ospreyCry).y }, SIZE.ospreyCry),
    feet: scaled({ x: -40, y: 100 }, SIZE.ospreyCry),
  },
  ospreyFish: { c: { x: 0, y: 0 }, head: scaled(headAt('osprey', TILT.ospreyFish), SIZE.ospreyFish), fish: scaled(HELD_FISH.ospreyFish, SIZE.ospreyFish) },
  eagleReach: { c: { x: 0, y: 0 }, head: scaled(headAt('eagle', TILT.eagleReach), SIZE.eagleReach), talons: scaled(REACH_TALONS, SIZE.eagleReach) },
  eaglePerch: { c: { x: 0, y: 0 }, head: scaled(headAt('eagle', TILT.eaglePerch), SIZE.eaglePerch), chest: scaled(PERCH_CHEST, SIZE.eaglePerch) },
  fish: { c: { x: 0, y: 0 } },
} as const;

/** The game's mullet, centred at `c`, turned `a`, `k` texture px per unit. */
function drawMullet(ctx: CanvasRenderingContext2D, c: Pt, a: number, k: number, seed: number): void {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(a);
  ctx.scale(k, k);
  ctx.translate(-FISH_C, -FISH_C);
  drawFish(ctx, 'mullet', 'light', seed);
  ctx.restore();
}

const carried = (at: Pt, a: number, seed: number) => ({ draw: (ctx: CanvasRenderingContext2D) => drawMullet(ctx, at, a, CARRIED_FISH, seed) });

function foot(hip: Pt, ankle: Pt, fwd: number, curl: number, spread: number, far = false): Foot {
  return { hip, ankle, fwd, curl, spread, toeLen: 38, far };
}

function wings(beat: number, near: [number, number], far: [number, number]): Pick<RaptorPose, 'near' | 'far'> {
  return {
    near: { arm: near[0] + 0.2 * beat, hand: near[1] + 0.3 * beat },
    far: { arm: far[0] + 0.16 * beat, hand: far[1] + 0.24 * beat },
  };
}

function pose(key: Exclude<ArtKey, 'fish'>, beat: number, seed: number): { species: Species; pose: RaptorPose } {
  const tilt = TILT[key];
  const [front, back] = hipsAt(tilt);
  switch (key) {
    case 'eagleFish': {
      const f = HELD_FISH.eagleFish;
      return {
        species: 'eagle',
        pose: {
          tilt, cry: 0, ...wings(beat, [-2.15, -2.5], [-1.62, -1.95]),
          feet: [foot(back, { x: f.x - 34, y: f.y - 30 }, 0.7, 1, 0.9, true), foot(front, { x: f.x + 40, y: f.y - 32 }, 0.6, 1, 0.9)],
          fish: carried(f, 0.04, seed),
        },
      };
    }
    case 'ospreyFish': {
      const f = HELD_FISH.ospreyFish;
      return {
        species: 'osprey',
        pose: {
          tilt, cry: 0, ...wings(beat, [-2.45, -2.8], [-1.95, -2.3]),
          feet: [foot(back, { x: f.x - 40, y: f.y - 28 }, 0.7, 1, 0.9, true), foot(front, { x: f.x + 36, y: f.y - 30 }, 0.6, 1, 0.9)],
          fish: carried(f, 0.02, seed),
        },
      };
    }
    case 'ospreyCry':
      return {
        species: 'osprey',
        pose: {
          tilt, cry: 1, ...wings(beat, [-2.15, -2.5], [-1.6, -1.9]),
          feet: [foot(back, { x: back.x + 6, y: back.y + 66 }, 1.1, 0.35, 1, true), foot(front, { x: front.x + 22, y: front.y + 62 }, 0.95, 0.35, 1)],
        },
      };
    case 'eagleReach':
      return {
        species: 'eagle',
        pose: {
          tilt, cry: 0.35, ...wings(beat, [-2.3, -2.7], [-1.85, -2.2]),
          feet: [foot(back, { x: 112, y: 86 }, 0.05, 0.12, 1.2, true), foot(front, { x: 132, y: 64 }, -0.15, 0.12, 1.2)],
        },
      };
    case 'eaglePerch':
      return {
        species: 'eagle',
        pose: {
          tilt, cry: 0, folded: true, headTilt: 0.62,
          feet: [foot({ x: -2, y: 40 }, { x: -12, y: 112 }, 0.25, 1.1, 0.8, true), foot({ x: 24, y: 46 }, { x: 26, y: 114 }, 0.15, 1.1, 0.8)],
        },
      };
  }
}

/** The perch: a pen-drawn pine branch under the eagle's feet. */
function drawBranch(k: Ink): void {
  const top = quad({ x: -190, y: 120 }, { x: 0, y: 108 }, { x: 200, y: 128 }, 12);
  const under = quad({ x: 200, y: 150 }, { x: 0, y: 136 }, { x: -190, y: 146 }, 12);
  const shape = [...top, { x: 206, y: 139 }, ...under, { x: -196, y: 133 }];
  wash(k, shape, '#7a5636', 0.55);
  k.pen.clipped(shape, () => {
    for (let i = 0; i < 9; i++) hair(k, quad({ x: -180 + i * 42, y: 118 }, { x: -170 + i * 42, y: 130 }, { x: -184 + i * 42, y: 144 }, 5), 1.1, '#1b1a1f', 0.5);
  });
  hatch(k, [{ x: -200, y: 132 }, { x: 210, y: 132 }, { x: 210, y: 160 }, { x: -200, y: 160 }], 4, 0.4, 1, 0.5);
  outline(k, shape, 2.8);
  hair(k, quad({ x: 120, y: 122 }, { x: 160, y: 96 }, { x: 196, y: 92 }, 6), 2.2, '#1b1a1f', 0.9);
}

/** Draws a pose with its centre spot at (x, y). */
export function drawArt(ctx: CanvasRenderingContext2D, key: ArtKey, p: Placed, boil: number): void {
  const alpha = p.alpha ?? 1;
  if (alpha <= 0.002) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(p.x, p.y);
  if (p.a) ctx.rotate(p.a);
  ctx.scale(p.k * (p.flip ? -1 : 1) * SIZE[key], p.k * (p.sy ?? 1) * SIZE[key]);
  const seed = 7 + boil * 131 + key.length * 17;
  if (key === 'fish') {
    drawMullet(ctx, { x: 0, y: 0 }, 0, 1, seed);
  } else {
    // The osprey turned back screams to the LEFT.
    if (key === 'ospreyCry') ctx.scale(-1, 1);
    const k = inkFor(ctx, seed);
    if (key === 'eaglePerch') drawBranch(k);
    const { species, pose: ps } = pose(key, p.beat ?? 0, seed);
    drawRaptor(k, species, ps);
  }
  ctx.restore();
}

/** A pose's spot on the screen, for a placement. */
export function spotOnScreen(_key: ArtKey, p: Placed, spot: { readonly x: number; readonly y: number }): { x: number; y: number } {
  const dx = spot.x * p.k * (p.flip ? -1 : 1);
  const dy = spot.y * p.k * (p.sy ?? 1);
  const a = p.a ?? 0;
  return { x: p.x + dx * Math.cos(a) - dy * Math.sin(a), y: p.y + dx * Math.sin(a) + dy * Math.cos(a) };
}
