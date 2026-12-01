import { createSkeleton, mul, rotation, solve, translate, type Mat, type Pt } from '../rig/skeleton';
import { autoWeights, gridMesh, type Mesh, type WeightBone } from '../rig/skin';
import { ARM_LEN, ARM_W, BEAR_PX, FORE, HEAD_C, TORSO, TORSO_TOP, UPPER, type LoadedParts } from './parts';
import { BONES, boneOf, FOREARM, PAW_REACH, SCAPULA, UPPER_ARM } from './skeleton';
import type { Side } from './channels';

/**
 * The bear's skinned meshes, built once from the painted parts (no new art):
 * - each arm: the upper arm and the paw-less forearm composited straight (the rest pose), the upper arm's elbow end
 *   feathered over the forearm, into one texture, weighted to scapula / humerus / forearm / paw; its shoulder end
 *   (weighted to the scapula) lies over the torso's shoulder, so the shoulder deforms with it instead of a pin showing;
 * - the torso, weighted to spine_low, chest and both scapulae (the shoulders lift with them);
 * - the head with its ears cut off, and each ear (cut out of head.png) on its own bone, drawn behind the head so its
 *   base stays tucked under the head's fur when it turns.
 * Arm paws stay rigid pictures on the paw bone (bear.ts), as before.
 */

export interface Skin {
  readonly mesh: Mesh;
  readonly tex: HTMLCanvasElement;
}
export interface BearSkins {
  readonly torso: Skin;
  readonly head: Skin;
  readonly ear: Readonly<Record<Side, Skin>>;
  readonly arm: Readonly<Record<Side, Skin>>;
}

const REST = solve(createSkeleton(BONES), {});
const restFrame = (name: string): Mat => REST.by(name).skin;
const head = (name: string): Pt => REST.by(name).head;
const tail = (name: string): Pt => REST.by(name).tail;

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('bearanim: no 2d context');
  return [c, ctx];
}

/** A cell-keeping test from a texture's alpha (any pixel in the cell, plus a 2 px margin, drawn). */
function alphaKeep(c: HTMLCanvasElement): (x0: number, y0: number, x1: number, y1: number) => boolean {
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('bearanim: no 2d context');
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  return (x0, y0, x1, y1) => {
    const xa = Math.max(0, Math.floor(x0) - 2);
    const ya = Math.max(0, Math.floor(y0) - 2);
    const xb = Math.min(width - 1, Math.ceil(x1) + 2);
    const yb = Math.min(height - 1, Math.ceil(y1) + 2);
    for (let y = ya; y <= yb; y += 1) for (let x = xa; x <= xb; x += 1) if (data[(y * width + x) * 4 + 3]! > 3) return true;
    return false;
  };
}

function build(tex: HTMLCanvasElement, cols: number, rows: number, place: (x: number, y: number) => Pt, bones: readonly WeightBone[], bind: readonly Mat[], blend: number, power = 5): Skin {
  const g = gridMesh({ width: tex.width, height: tex.height, cols, rows, place, keep: alphaKeep(tex) });
  const { joints, weights } = autoWeights(g.positions, bones, { blend, power });
  return { tex, mesh: { ...g, bones: bones.map((b) => b.name), joints, weights, bind } };
}

// ------------------------------------------------------------------ arms

const ARM_CAP = 96;
const ARM_TIP = 76;
const ARM_HALF = 150;

/** One arm, straight: the paw-less forearm, then the upper arm (both ends feathered) over it, in arm space
 * (x along the arm from the shoulder joint, 1 px = 1 bear unit). */
function armTexture(P: LoadedParts, side: Side): HTMLCanvasElement {
  const [c, ctx] = canvas(ARM_CAP + UPPER_ARM + FOREARM + ARM_TIP, ARM_HALF * 2);
  ctx.imageSmoothingQuality = 'high';
  const lay = (img: CanvasImageSource, a: Pt, b: Pt, at: number): void => {
    ctx.save();
    ctx.translate(ARM_CAP + at, ARM_HALF);
    ctx.scale(BEAR_PX * ARM_LEN, BEAR_PX * ARM_W);
    ctx.rotate(-Math.atan2(b.y - a.y, b.x - a.x));
    ctx.translate(-a.x, -a.y);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  };
  lay(P.bare[side], FORE[side].a, FORE[side].b, UPPER_ARM);
  lay(P.upper[side], UPPER[side].a, UPPER[side].b, 0);
  return c;
}

function armSkin(P: LoadedParts, side: Side): Skin {
  const tex = armTexture(P, side);
  const [s, h, f, w] = (['scapula', 'humerus', 'forearm', 'paw'] as const).map((b) => boneOf(side, b)) as [string, string, string, string];
  const L1 = UPPER_ARM;
  const L2 = UPPER_ARM + FOREARM;
  const bones: WeightBone[] = [
    { name: s, a: { x: -SCAPULA, y: 0 }, b: { x: 0, y: 0 }, radius: 70 },
    { name: h, a: { x: 0, y: 0 }, b: { x: L1, y: 0 }, radius: 160, parent: s },
    { name: f, a: { x: L1, y: 0 }, b: { x: L2, y: 0 }, radius: 160, parent: h },
    { name: w, a: { x: L2, y: 0 }, b: { x: L2 + PAW_REACH, y: 0 }, radius: 80, parent: f },
  ];
  // bind: the arm straight along +x, each bone's frame at its joint
  const bind = [translate(-SCAPULA, 0), translate(0, 0), translate(L1, 0), translate(L2, 0)];
  return build(tex, 44, 14, (x, y) => ({ x: x - ARM_CAP, y: y - ARM_HALF }), bones, bind, 34);
}

// ------------------------------------------------------------------ torso

function torsoSkin(P: LoadedParts): Skin {
  const img = P.img.torso;
  const [tex, ctx] = canvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  const place = (x: number, y: number): Pt => ({ x: (x - TORSO.neck.x) * BEAR_PX, y: TORSO_TOP + y * BEAR_PX });
  const seg = (name: string, radius: number, parent?: string): WeightBone => ({ name, a: head(name), b: tail(name), radius, parent });
  const bones: WeightBone[] = [
    { ...seg('spine_low', 260), a: { x: 0, y: 40 } },
    seg('chest', 230, 'spine_low'),
    seg(boneOf('l', 'scapula'), 150),
    seg(boneOf('r', 'scapula'), 150),
  ];
  const skin = build(tex, 36, 30, place, bones, bones.map((b) => restFrame(b.name)), 90, 3);
  return { ...skin, mesh: { ...skin.mesh, weights: flankFollowsChest(skin.mesh) } };
}

/**
 * Below the armpit the outer flank follows the scapula less and the chest more, so when the shoulder lifts the side's
 * silhouette stays one smooth line instead of shearing into a double edge.
 */
function flankFollowsChest(mesh: Mesh): Float32Array {
  const armpitY = head(boneOf('l', 'humerus')).y;
  const out = new Float32Array(mesh.weights);
  for (let v = 0; v < mesh.positions.length / 2; v++) {
    const below = mesh.positions[v * 2 + 1]! - armpitY;
    const keep = 1 - 0.9 * smoothFall(below);
    for (let k = 0; k < 2; k++) {
      if (!mesh.bones[mesh.joints[v * 2 + k]!]!.startsWith('scapula')) continue;
      const w = out[v * 2 + k]! * keep;
      out[v * 2 + (1 - k)] = 1 - w;
      out[v * 2 + k] = w;
    }
  }
  return out;
}
const smoothFall = (below: number): number => {
  const u = Math.max(0, Math.min(1, (below + 20) / 150));
  return u * u * (3 - 2 * u);
};

// ------------------------------------------------------------------ head and ears

/** The ears in head.png px: centre and radius of the disc that holds each, and the head's own disc. */
const EARS: Readonly<Record<Side, { readonly c: Pt; readonly r: number }>> = { l: { c: { x: 58, y: 96 }, r: 62 }, r: { c: { x: 286, y: 40 }, r: 52 } };
const SKULL = { c: { x: 203, y: 214 }, r: 182 } as const;

/** Paints a mask: the ear's disc outside the skull's disc (feathered `soft` px at the skull's edge). */
function earMask(ctx: CanvasRenderingContext2D, side: Side, soft: number): void {
  const e = EARS[side];
  ctx.save();
  ctx.beginPath();
  ctx.arc(e.c.x, e.c.y, e.r, 0, Math.PI * 2);
  ctx.clip();
  const g = ctx.createRadialGradient(SKULL.c.x, SKULL.c.y, SKULL.r - soft, SKULL.c.x, SKULL.c.y, SKULL.r + soft);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

const headPlace = (x: number, y: number): Pt => {
  const c = REST.by('head').world;
  // head.png px -> the face's frame (centre at HEAD_C) -> bear space at rest
  const fx = (x - HEAD_C.x) * BEAR_PX;
  const fy = (y - HEAD_C.y) * BEAR_PX;
  const face = mul(c, mul(translate(100, 18), rotation(Math.PI / 2)));
  return { x: face.a * fx + face.c * fy + face.e, y: face.b * fx + face.d * fy + face.f };
};

function headSkin(P: LoadedParts): Skin {
  const img = P.img.head;
  const [tex, ctx] = canvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'destination-out';
  earMask(ctx, 'l', 3);
  earMask(ctx, 'r', 3);
  const bones: WeightBone[] = [{ name: 'head', a: head('head'), b: tail('head'), radius: 400 }];
  return build(tex, 20, 20, headPlace, bones, [restFrame('head')], 30);
}

function earSkin(P: LoadedParts, side: Side): Skin {
  const img = P.img.head;
  const [tex, ctx] = canvas(img.width, img.height);
  const e = EARS[side];
  ctx.save();
  ctx.beginPath();
  ctx.arc(e.c.x, e.c.y, e.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(img, 0, 0);
  ctx.restore();
  const name = side === 'l' ? 'ear_L' : 'ear_R';
  const bones: WeightBone[] = [
    { name: 'head', a: head('head'), b: head(name), radius: 50 },
    { name, a: head(name), b: tail(name), radius: 60, parent: 'head' },
  ];
  return build(tex, 20, 20, headPlace, bones, [restFrame('head'), restFrame(name)], 14);
}

export function buildSkins(P: LoadedParts): BearSkins {
  return {
    torso: torsoSkin(P),
    head: headSkin(P),
    ear: { l: earSkin(P, 'l'), r: earSkin(P, 'r') },
    arm: { l: armSkin(P, 'l'), r: armSkin(P, 'r') },
  };
}

let skins: BearSkins | null = null;
export function setSkins(s: BearSkins): void {
  skins = s;
}
export function bearSkins(): BearSkins {
  if (!skins) throw new Error('bearanim: skins not built (loadParts builds them)');
  return skins;
}
