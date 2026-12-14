import { type Pt } from '../../../../src/art/pen';
import { smoothLoop } from '../../seal/art/paint';
import { hair, hatch, INK, type Ink, lerpPt, line, outline, PAPER_FILL, quad, scallops, shadeIn, stream, wash } from './ink';
import { drawLeg, drawTail, type Foot, type LegInk, type TailInk } from './raptorParts';
import { drawFoldedWing, drawWing, featherShape, type WingInk } from './wing';

/**
 * The bald eagle and the osprey, in profile facing right, drawn with the game's pen like the InkFish birds
 * (../../../../src/art/birdArt.ts), only big: an ink outline that swells and thins, flat washes, hatching on
 * the shadow side, feather groups in scallops and hair strokes. The eagle: dark brown, a white head and neck
 * (a ragged edge where the white meets the brown), a white tail, a big yellow hooked beak, a pale yellow eye
 * under a scowling brow with a catchlight, yellow feet with black talons. The osprey: white below, dark brown
 * above, a white head with a dark stripe through the yellow eye, a black hooked beak.
 *
 * Own units: the body's middle at 0,0, about 330 from the tail tip to the beak tip (the eagle).
 */

export type Species = 'eagle' | 'osprey';

interface Look {
  readonly body: string;
  readonly bodyAlpha: number;
  readonly head: Pt;
  readonly r: number;
  readonly beak: string;
  readonly beakK: number;
  readonly cere: string;
  readonly iris: string;
  readonly wing: WingInk;
  readonly wingSize: { readonly armLen: number; readonly handLen: number; readonly chord: number };
  /** The scapulars' wash: the feathers on the back that lie over the wing's root. */
  readonly scapulars: string;
  readonly tail: TailInk;
  readonly tailLen: number;
  readonly leg: LegInk;
  readonly bodyY: number;
}

const EAGLE_BROWN = '#4a2e1c';
const OSPREY_BROWN = '#463222';

const LOOKS: Readonly<Record<Species, Look>> = {
  eagle: {
    body: EAGLE_BROWN, bodyAlpha: 0.85, head: { x: 116, y: -48 }, r: 31, beak: '#f1bd2a', beakK: 1, cere: '#f6d76a', iris: '#f4e27a',
    wing: { lesser: '#a27c54', median: '#7e5a3a', greater: '#5e3f28', flight: '#3a2516', alpha: 0.85, finger: 0.3, fingers: [0.6, 0.8, 0.88, 0.85, 0.78, 0.7, 0.6], splay: 0.15 },
    wingSize: { armLen: 104, handLen: 168, chord: 80 },
    scapulars: '#6a4a30',
    tail: { color: '#d8d4cc', alpha: 0.18, bars: false }, tailLen: 92,
    leg: { trousers: EAGLE_BROWN, trouserAlpha: 0.85, trouserLen: 0.62 },
    bodyY: 1,
  },
  osprey: {
    body: OSPREY_BROWN, bodyAlpha: 0.85, head: { x: 108, y: -40 }, r: 26, beak: '#24222a', beakK: 0.74, cere: '#8f99a6', iris: '#f2c933',
    wing: { lesser: '#8e6e50', median: '#6e5038', greater: '#56402c', flight: '#3c2a1c', alpha: 0.85, finger: 0.22, fingers: [0.66, 0.84, 0.9, 0.84, 0.75, 0.66], splay: 0.12 },
    wingSize: { armLen: 118, handLen: 160, chord: 62 },
    scapulars: '#56402c',
    tail: { color: '#7a6450', alpha: 0.45, bars: true }, tailLen: 84,
    leg: { trousers: '#e8e2d6', trouserAlpha: 0.3, trouserLen: 0.36 },
    bodyY: 0.86,
  },
};

/** The body: a flat back, a full breast low and forward, the belly line rising to the vent under the tail. */
const BODY_PTS: readonly Pt[] = [
  { x: 96, y: -34 }, { x: 60, y: -46 }, { x: 10, y: -48 }, { x: -46, y: -40 }, { x: -96, y: -20 }, { x: -120, y: -6 },
  { x: -114, y: 10 }, { x: -84, y: 22 }, { x: -40, y: 32 }, { x: 6, y: 42 }, { x: 48, y: 50 }, { x: 84, y: 42 }, { x: 108, y: 18 }, { x: 112, y: -6 }, { x: 104, y: -24 },
];

export interface WingAngles {
  readonly arm: number;
  readonly hand: number;
}

export interface FishHold {
  readonly draw: (ctx: CanvasRenderingContext2D) => void;
}

export interface RaptorPose {
  /** Body rotation (radians, + noses down). */
  readonly tilt: number;
  readonly near?: WingAngles;
  readonly far?: WingAngles;
  /** Wings folded along the side (perched). */
  readonly folded?: boolean;
  /** Beak open, 0 .. 1. */
  readonly cry: number;
  /** Extra head turn (radians). */
  readonly headTilt?: number;
  /** Feet, in the outer (unrotated) frame. */
  readonly feet: readonly Foot[];
  /** Drawn after the body and legs' shanks, before the toes (what it carries). */
  readonly fish?: FishHold;
}

const rot = (p: Pt, a: number): Pt => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) });

function bodyShape(look: Look): Pt[] {
  return smoothLoop(BODY_PTS.map((p) => ({ x: p.x, y: p.y * look.bodyY })), 6);
}

function drawBody(k: Ink, species: Species, look: Look): Pt[] {
  const body = bodyShape(look);
  if (species === 'eagle') {
    wash(k, body, look.body, look.bodyAlpha);
    k.pen.clipped(body, () => {
      // Feather groups: rows of scallops, pale-edged, tips pointing back, down the flank and over the breast.
      for (let r = 0; r < 4; r++) {
        const y = -26 + r * 18;
        scallops(k, { x: 60 - r * 6, y }, { x: -90 + r * 10, y: y + 10 }, 7, -6, 1, 0.5);
        scallops(k, { x: 60 - r * 6, y: y + 1.5 }, { x: -90 + r * 10, y: y + 11.5 }, 7, -6, 1, 0.35, '#d9bc94');
      }
      for (let r = 0; r < 5; r++) {
        const a = { x: 108 - r * 6, y: -12 + r * 12 };
        const b = { x: 58 - r * 4, y: 2 + r * 11 };
        scallops(k, a, b, 4, -5, 1, 0.55);
        scallops(k, { x: a.x, y: a.y + 1.5 }, { x: b.x, y: b.y + 1.5 }, 4, -5, 1, 0.4, '#e2c79e');
      }
      // The belly line: a contour just inside the breast and belly.
      hair(k, quad({ x: 104, y: 14 }, { x: 52, y: 52 }, { x: -60, y: 26 }, 12), 1.3, INK, 0.6);
    });
  } else {
    wash(k, body, '#dcd8d0', 0.12);
    k.pen.clipped(body, () => {
      // Dark back over white underparts, a streaky breast band.
      const back = [{ x: 120, y: -60 }, { x: 120, y: -26 }, { x: 40, y: -26 }, { x: -40, y: -16 }, { x: -130, y: 2 }, { x: -130, y: -60 }];
      k.pen.fill(back, look.body, look.bodyAlpha);
      hair(k, quad({ x: 110, y: -26 }, { x: 0, y: -26 }, { x: -130, y: 2 }, 10), 1.4, INK, 0.7);
      const rng = stream(31);
      for (let i = 0; i < 26; i++) {
        const x = 50 + rng() * 50;
        const y = -18 + rng() * 26;
        hair(k, [{ x, y }, { x: x - 9, y: y + 3 }], 1.8, '#6a4a33', 0.75);
      }
      for (let r = 0; r < 3; r++) scallops(k, { x: 60, y: 6 + r * 11 }, { x: -80, y: 8 + r * 7 }, 9, 4, 0.9, 0.3);
    });
  }
  // Shade under the belly.
  shadeIn(k, body, [{ x: -130, y: 10 }, { x: 110, y: 10 }, { x: 110, y: 60 }, { x: -130, y: 60 }], 5, 0.75, 1, 0.45);
  outline(k, body, 3);
  return body;
}

/** Head frame helpers: `h` maps head units (r = 30) to the bird's own units. */
type Head = (x: number, y: number) => Pt;

function drawBeak(k: Ink, h: Head, look: Look, cry: number): void {
  const b = look.beakK;
  const B = (x: number, y: number): Pt => h(18 + (x - 18) * b, y * b);
  const hinge = B(22, 6);
  // The lower mandible swings down from the hinge for a cry; the mouth shows dark behind it.
  const open = cry * 0.55;
  const lowerPts = [B(22, 4), B(48, 5), B(55, 9), B(46, 14), B(26, 13)];
  const lower = lowerPts.map((p) => {
    const d = rot({ x: p.x - hinge.x, y: p.y - hinge.y }, open);
    return { x: hinge.x + d.x, y: hinge.y + d.y };
  });
  if (cry > 0.05) {
    const mouth = [B(22, 4), B(54, 6), lower[2]!, lower[4]!];
    k.pen.fill(mouth, '#5a1a1a', 0.95);
    hair(k, [B(30, 7), lower[3]!], 2.4, '#c06060', 0.8);
  }
  const ls = smoothLoop(lower, 3);
  wash(k, ls, look.beak, 0.95);
  outline(k, ls, 2);
  const upper = smoothLoop([B(18, -18), B(36, -20), B(54, -13), B(65, -1), B(66, 13), B(61, 21), B(57, 12), B(49, 5), B(34, 3), B(18, 5)], 4);
  wash(k, upper, look.beak, 0.95);
  // Shade under the hook, a highlight along the ridge.
  shadeIn(k, upper, [B(40, 0), B(70, -4), B(70, 24), B(40, 10)], 4, 0.6, 1, 0.55);
  hair(k, quad(B(34, -15), B(52, -11), B(61, 2), 6), 1.6, look.beakK < 1 ? '#9aa0aa' : '#fff3c0', 0.8);
  const cere = smoothLoop([B(18, -18), B(32, -20), B(34, -8), B(32, 3), B(18, 5)], 3);
  wash(k, cere, look.cere, 0.95, false);
  hair(k, [B(31, -19), B(33, -7), B(31, 3)], 1.4, INK, 0.8);
  k.pen.dot(B(26, -8).x, B(26, -8).y, 2.4 * k.px, INK);
  outline(k, upper, 2.6);
  hair(k, [B(20, 4), B(50, 5)], 1.6, INK, 0.9);
}

function drawHead(k: Ink, species: Species, look: Look, h: Head, cry: number): void {
  const head = smoothLoop([h(-30, -6), h(-22, -26), h(0, -31), h(20, -25), h(30, -8), h(29, 12), h(16, 26), h(-6, 28), h(-24, 16)], 6);
  wash(k, head, '#cfcbc4', 0.1);
  if (species === 'osprey') {
    k.pen.clipped(head, () => {
      // The dark stripe through the eye, back down the nape; fine streaks on the crown.
      k.pen.fill(smoothLoop([h(16, -10), h(4, -14), h(-14, -12), h(-36, -2), h(-36, 12), h(-14, 2), h(4, -2), h(16, -4)], 4), OSPREY_BROWN, 0.88);
      for (let i = 0; i < 9; i++) hair(k, [h(-14 + i * 4, -27 + (i % 3)), h(-19 + i * 4, -22 + (i % 3))], 1.3, '#6a4a33', 0.8);
    });
  } else {
    k.pen.clipped(head, () => {
      for (let i = 0; i < 10; i++) hair(k, [h(-26 + i * 3, -12 + (i % 4) * 5), h(-31 + i * 3, -9 + (i % 4) * 5)], 1, '#9a948c', 0.6);
    });
  }
  shadeIn(k, head, [h(-40, 12), h(40, 12), h(40, 40), h(-40, 40)], 4.5, 0.8, 0.9, 0.4);
  // The crown, face and chin outlined; the back of the head runs into the neck.
  k.pen.stroke(smoothLoop([h(-30, -6), h(-22, -26), h(0, -31), h(20, -25), h(30, -8), h(29, 12), h(16, 26), h(-6, 28), h(-24, 16)], 6).slice(4, 50), 3 * k.px, INK, 1, true);
  drawBeak(k, h, look, cry);
  // The eye: a pale iris, a black pupil, a catchlight, under a heavy brow.
  const e = h(10, -7);
  const er = 6.2 * (look.r / 30);
  k.pen.fill(smoothLoop([h(2, -7), h(10, -13), h(18, -8), h(10, -1)], 4), INK, 0.9);
  k.pen.fill(Array.from({ length: 16 }, (_, i) => ({ x: e.x + Math.cos((i / 16) * Math.PI * 2) * er, y: e.y + Math.sin((i / 16) * Math.PI * 2) * er })), look.iris, 1);
  k.pen.dot(e.x + er * 0.15, e.y, er * 0.52, INK);
  k.pen.dot(e.x + er * 0.42, e.y - er * 0.38, er * 0.26, PAPER_FILL);
  k.pen.circle(e.x, e.y, er, 1.6 * k.px);
  const brow = species === 'eagle'
    ? smoothLoop([h(-6, -16), h(10, -19), h(26, -13), h(20, -10), h(8, -13), h(-4, -11)], 4)
    : smoothLoop([h(0, -14), h(12, -16), h(22, -11), h(12, -12)], 3);
  k.pen.fill(brow, species === 'eagle' ? '#e8e4dc' : '#ffffff', 1);
  hatch(k, brow, 3.5, 0.5, 0.9, 0.5);
  line(k, quad(h(-6, -15), h(10, -20), h(27, -12), 6), 3.2);
}

/** The neck from the body to the head; on the eagle its white ends in a ragged edge on the brown. */
function drawNeck(k: Ink, species: Species, look: Look, h: Head, tilt: number): void {
  const B = (x: number, y: number): Pt => rot({ x, y: y * look.bodyY }, tilt);
  const top = quad(B(34, -45), lerpPt(B(70, -60), h(-28, -18), 0.5), h(-26, -14), 8);
  const bottom = quad(h(-6, 26), lerpPt(B(100, -6), h(-6, 26), 0.4), B(100, 10), 8);
  const ragged: Pt[] = [];
  const from = B(100, 10);
  const to = B(34, -45);
  for (let i = 1; i < 9; i++) {
    const s = i / 9;
    const p = lerpPt(from, to, s);
    const back = rot({ x: -1, y: 0.4 }, tilt);
    ragged.push({ x: p.x + back.x * (i % 2 ? 16 : 4) + (i % 2 ? 0 : -4), y: p.y + back.y * (i % 2 ? 16 : 4) });
  }
  const neck = [...top, ...bottom, ...ragged];
  wash(k, neck, '#cfcbc4', 0.1);
  if (species === 'eagle') {
    k.pen.clipped(neck, () => {
      for (let i = 0; i < 12; i++) {
        const p = lerpPt(lerpPt(top[3]!, bottom[5]!, (i % 4) / 4), ragged[(i * 3) % 8]!, 0.5);
        hair(k, [p, { x: p.x - 8, y: p.y + 4 }], 1, '#9a948c', 0.6);
      }
    });
    k.pen.stroke([from, ...ragged, to], 1.6 * k.px, INK, 0.85, false);
  }
  shadeIn(k, neck, [B(60, 0), B(120, 0), B(120, 30), B(60, 30)], 4.5, 0.8, 0.9, 0.4);
  line(k, top, 3);
  line(k, bottom, 3);
}

/** The scapulars: rounded feathers on the back lying over the near wing's root, so the wing grows out of the body. */
function drawScapulars(k: Ink, look: Look): void {
  for (let i = 0; i < 4; i++) {
    const base = { x: 34 - i * 15, y: (-44 + i * 3) * look.bodyY };
    const tip = { x: base.x - 44, y: base.y + 8 };
    const shape = featherShape(base, tip, 26, 0, -0.1);
    wash(k, shape, look.scapulars, 0.85);
    shadeIn(k, shape, [base, tip, { x: tip.x, y: tip.y + 20 }, { x: base.x, y: base.y + 20 }], 4.5, 0.9, 0.9, 0.35);
    outline(k, shape, 2);
  }
}

/** Draws one raptor in its own units at the current transform. */
export function drawRaptor(k: Ink, species: Species, pose: RaptorPose): void {
  const look = LOOKS[species];
  const { ctx } = k.pen;
  const size = look.wingSize;
  const wingOf = (root: Pt, a: WingAngles, far: boolean) => ({ root, arm: a.arm, hand: a.hand, armLen: size.armLen * (far ? 0.9 : 1), handLen: size.handLen * (far ? 0.9 : 1), chord: size.chord * (far ? 0.88 : 1), far });
  ctx.save();
  ctx.rotate(pose.tilt);
  if (pose.far) drawWing(k, wingOf({ x: 40, y: -40 * look.bodyY }, pose.far, true), look.wing);
  drawTail(k, { x: -100, y: -2 }, Math.PI - 0.04, look.tailLen, 0.62, 9, look.tail, 26);
  ctx.restore();
  // What it carries hangs below the body; the legs and toes are drawn over it.
  pose.fish?.draw(ctx);
  ctx.save();
  ctx.rotate(pose.tilt);
  drawBody(k, species, look);
  if (pose.folded) drawFoldedWing(k, { x: 70, y: -28 }, 190, look.wing);
  ctx.restore();
  for (const f of pose.feet) drawLeg(k, f, look.leg);
  const hc = rot(look.head, pose.tilt);
  const ht = pose.tilt * 0.45 + (pose.headTilt ?? 0);
  const s = look.r / 30;
  const h: Head = (x, y) => {
    const p = rot({ x: x * s, y: y * s }, ht);
    return { x: hc.x + p.x, y: hc.y + p.y };
  };
  drawNeck(k, species, look, h, pose.tilt);
  drawHead(k, species, look, h, pose.cry);
  if (pose.near) {
    ctx.save();
    ctx.rotate(pose.tilt);
    drawWing(k, wingOf({ x: 14, y: -34 * look.bodyY }, pose.near, false), look.wing);
    drawScapulars(k, look);
    ctx.restore();
  }
}

/** Where the body-frame hips are, in the outer frame. */
export function hipsAt(tilt: number): readonly [Pt, Pt] {
  return [rot({ x: 38, y: 34 }, tilt), rot({ x: -18, y: 36 }, tilt)];
}

/** The head's middle, in the outer frame. */
export function headAt(species: Species, tilt: number): Pt {
  return rot(LOOKS[species].head, tilt);
}
