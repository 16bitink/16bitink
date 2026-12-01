import { apply, bendTowards, createSkeleton, mul, rotation, solve, translate, twoBoneIK, wrapAngle, type BoneDef, type Mat, type Pt, type Solved, type SkeletonPose } from '../rig/skeleton';
import { deg, type BearPose, type Side } from './channels';
import { ARM_LEN, BEAR_PX, FORE, UPPER } from './parts';

/**
 * The bear's skeleton: real anatomy, cartoon proportions, seen from the front. Bear space: origin at his base
 * (BEAR_X, BEAR_BASE on screen), x right, y down, 1 unit = 1 screen px.
 *
 *   root (pelvis, under the water) > spine_low > chest > neck > head > ear_L, ear_R
 *   chest > scapula > humerus > forearm > paw, each side.
 *
 * Bears have no clavicle: each scapula hangs on the ribcage, slides up (elevation) and turns (upward rotation) on it.
 * The scapulohumeral rhythm: past ~60 deg of arm raise the scapula turns ~1 deg for every 2 deg more, so the shoulder
 * lifts and the arm's root moves up and out as the arms go overhead. The neck leaves the chest pointing forward (a
 * bear's neck is more forward than up), so its flex and extension pitch it out of the picture: flexed, the head comes
 * forward and sinks between the shoulders. The spine's flex/extension likewise. The elbow is a hinge (0-150 deg flexion,
 * never past straight); the humerus's turn (`Plane`) picks where that flexion shows in the picture, so the elbow can
 * point out and down whether the arm hangs or is raised, and the forearm foreshortens when it comes at the viewer.
 */

const armLen = (a: Pt, b: Pt): number => Math.hypot(b.x - a.x, b.y - a.y) * BEAR_PX * ARM_LEN;
export const UPPER_ARM = armLen(UPPER.l.a, UPPER.l.b);
export const FOREARM = armLen(FORE.l.a, FORE.l.b);
/** The paw's centre sits this far past the wrist, along the paw. */
export const PAW_REACH = armLen(FORE.l.b, FORE.l.paw);
export const PAW_R = 80;
export const SCAPULA = 112;

/** The neck's forward lean out of the picture at rest, and how much of it shows. */
const NECK_PITCH_REST = deg(66);
export const NECK_SHOWN = 160;
/** The head bone runs from the top of the neck up through the head; the head's centre (the face) on it. */
export const HEAD_CENTRE_LOCAL: Pt = { x: 100, y: 18 };
const SPINE_PITCH_REST = 0.25;

/** +1 where a positive angle turns the left arm's way (mirrored on the right). */
export const SIGN: Readonly<Record<Side, 1 | -1>> = { l: 1, r: -1 };

const scap = deg(145);
const hum = deg(35);
const arm = (s: Side): BoneDef[] => {
  const k = SIGN[s];
  const S = s === 'l' ? 'L' : 'R';
  return [
    { name: `scapula_${S}`, parent: 'chest', x: 141, y: -154 * k, angle: -scap * k, length: SCAPULA, min: s === 'l' ? -0.1 : -1.1, max: s === 'l' ? 1.1 : 0.1 },
    { name: `humerus_${S}`, parent: `scapula_${S}`, x: SCAPULA, y: 0, angle: -hum * k, length: UPPER_ARM, min: s === 'l' ? deg(-45) : deg(-170), max: s === 'l' ? deg(170) : deg(45), pitchMin: 0, pitchMax: deg(80) },
    { name: `forearm_${S}`, parent: `humerus_${S}`, x: UPPER_ARM, y: 0, angle: 0, length: FOREARM, min: deg(-180), max: deg(180), pitchMin: 0, pitchMax: Math.PI / 2 },
    { name: `paw_${S}`, parent: `forearm_${S}`, x: FOREARM, y: 0, angle: 0, length: PAW_REACH, min: deg(-50), max: deg(50) },
  ];
};

export const BONES: readonly BoneDef[] = [
  { name: 'root', parent: null, x: 0, y: -180, angle: -Math.PI / 2, length: 60, min: -0.1, max: 0.1 },
  { name: 'spine_low', parent: 'root', x: 60, y: 0, angle: 0, length: 220, min: deg(-7.5), max: deg(7.5), pitchRest: SPINE_PITCH_REST, pitchMin: deg(-7.5), pitchMax: deg(7.5) },
  { name: 'chest', parent: 'spine_low', x: 220, y: 0, angle: 0, length: 240, min: deg(-7.5), max: deg(7.5), pitchRest: SPINE_PITCH_REST, pitchMin: deg(-7.5), pitchMax: deg(7.5) },
  { name: 'neck', parent: 'chest', x: 80, y: 0, angle: 0, length: NECK_SHOWN, min: deg(-17), max: deg(17), pitchRest: NECK_PITCH_REST, pitchMin: deg(-35), pitchMax: deg(35), skinPitch: false },
  { name: 'head', parent: 'neck', x: NECK_SHOWN, y: 0, angle: 0, length: 240, min: deg(-17), max: deg(17) },
  { name: 'ear_L', parent: 'head', x: 221, y: -131, angle: -0.9, length: 70, min: deg(-34), max: deg(34) },
  { name: 'ear_R', parent: 'head', x: 279, y: 103, angle: 0.44, length: 60, min: deg(-34), max: deg(34) },
  ...arm('l'),
  ...arm('r'),
];
export const SKELETON = createSkeleton(BONES);
export const boneOf = (side: Side, part: 'scapula' | 'humerus' | 'forearm' | 'paw'): string => `${part}_${side === 'l' ? 'L' : 'R'}`;

// ------------------------------------------------------------------ anatomy: channels to bones

/** The humerus's elevation from hanging in 3D, from its raise in the picture and its flexion towards the viewer. */
export const elevation = (raise: number, fwd: number): number => Math.acos(Math.max(-1, Math.min(1, Math.cos(raise) * Math.cos(fwd))));

/** The scapula's upward rotation for an arm raise (scapulohumeral rhythm): nothing below ~60 deg, then 1 per 2. */
export function scapulaTurn(raise: number): number {
  const start = deg(60);
  const knee = deg(20);
  const x = raise - start;
  if (x <= 0) return 0;
  return 0.5 * (x < knee ? (x * x) / (2 * knee) : x - knee / 2);
}
/** The scapula's elevation (px up the ribcage) for its turn, breathing and the proud chest. */
export const scapulaLift = (turn: number, breath: number, chest: number): number => 16 * turn + 2.5 * (breath + 1) + 6 * chest;

/** The forearm's turn in the picture and its pitch out of it, for an elbow flexion and the humerus's turn. */
export function elbowInPicture(flex: number, plane: number): { readonly rot: number; readonly pitch: number } {
  return { rot: Math.atan2(Math.sin(flex) * Math.cos(plane), Math.cos(flex)), pitch: Math.asin(Math.min(1, Math.sin(flex) * Math.sin(plane))) };
}

/** The bones' pose for the bear's channels. */
export function bonePose(p: BearPose): SkeletonPose {
  const out: Record<string, { rot?: number; pitch?: number; tx?: number; ty?: number }> = {
    root: { tx: p.rootX, ty: p.rootY, rot: p.lean },
    spine_low: { rot: 0.4 * p.spineBend, pitch: 0.4 * (p.spinePitch - 0.1 * p.chest) },
    chest: { rot: 0.6 * p.spineBend, pitch: 0.6 * (p.spinePitch - 0.1 * p.chest) },
    neck: { rot: p.neckTilt, pitch: p.neckPitch },
    head: { rot: p.headRoll },
    // positive ear channels turn the ears out (away from the midline)
    ear_L: { rot: -p.earL },
    ear_R: { rot: p.earR },
  };
  for (const side of ['l', 'r'] as const) {
    const k = SIGN[side];
    const raise = side === 'l' ? p.lRaise : p.rRaise;
    const fwd = side === 'l' ? p.lFwd : p.rFwd;
    const flex = side === 'l' ? p.lElbow : p.rElbow;
    const plane = side === 'l' ? p.lPlane : p.rPlane;
    const wrist = side === 'l' ? p.lWrist : p.rWrist;
    // the rhythm follows the 3D elevation; the in-picture raise less the scapula's share is the shoulder joint's
    const s = scapulaTurn(elevation(raise, fwd));
    const e = elbowInPicture(flex, plane);
    out[boneOf(side, 'scapula')] = { rot: k * s, tx: scapulaLift(s, p.breath, p.chest) };
    out[boneOf(side, 'humerus')] = { rot: k * (raise - s), pitch: fwd };
    out[boneOf(side, 'forearm')] = { rot: k * e.rot, pitch: e.pitch };
    out[boneOf(side, 'paw')] = { rot: k * wrist };
  }
  return out;
}

const cache = new WeakMap<BearPose, Solved>();
/** The bear's skeleton solved for a pose (cached per pose object). */
export function solveBear(p: BearPose): Solved {
  const have = cache.get(p);
  if (have) return have;
  const s = solve(SKELETON, bonePose(p));
  cache.set(p, s);
  return s;
}

// ------------------------------------------------------------------ handy places

export interface ArmJoints {
  /** Shoulder, elbow and wrist joints, the paw's centre and its angle (bear space). */
  readonly s: Pt;
  readonly e: Pt;
  readonly w: Pt;
  readonly p: Pt;
  readonly pa: number;
  readonly palm: number;
  readonly grip: number;
  readonly chin: number;
}

export function armJoints(pose: BearPose, side: Side): ArmJoints {
  const sk = solveBear(pose);
  const paw = sk.by(boneOf(side, 'paw'));
  const l = side === 'l';
  return {
    s: sk.by(boneOf(side, 'humerus')).head,
    e: sk.by(boneOf(side, 'forearm')).head,
    w: paw.head,
    p: apply(paw.world, { x: PAW_REACH, y: 0 }),
    pa: paw.angle,
    palm: l ? pose.lPalm : pose.rPalm,
    grip: l ? pose.lGrip : pose.rGrip,
    chin: l ? pose.lChin : pose.rChin,
  };
}

/** The face's frame (origin at the head's centre, x right, y down, screen px), in bear space. */
export function headFrame(pose: BearPose): Mat {
  return mul(solveBear(pose).by('head').world, mul(translate(HEAD_CENTRE_LOCAL.x, HEAD_CENTRE_LOCAL.y), rotation(Math.PI / 2)));
}
export const headCentre = (pose: BearPose): Pt => apply(headFrame(pose), { x: 0, y: 0 });

// ------------------------------------------------------------------ IK for the key poses

export interface ArmGoal {
  /** Paw centre (bear space) and the paw's absolute angle (used by an extra paw; the own paw lies along the forearm). */
  readonly at: Pt;
  readonly pa: number;
  readonly palm: number;
  readonly front: number;
  readonly grip?: number;
  readonly chin?: number;
  /** Where the elbow should point (bear space); default out and down from the shoulder. */
  readonly pole?: Pt;
  /** A fixed bend direction (the IK's pole as a sign) instead of `pole`: the elbow never changes side on a path. */
  readonly bend?: 1 | -1;
  /** Aim the wrist (the paw bent to `pa`) even for the forearm's own paw. */
  readonly bendWrist?: boolean;
  /** The humerus's flexion towards the viewer (foreshortens it; brings the elbow in). */
  readonly fwd?: number;
  /** Overrides the humerus's turn (0 / PI) the IK picks, for a nearly straight arm that should match a neighbour. */
  readonly plane?: number;
}

/** The arm channels that put the paw on its goal: two-bone IK with the elbow towards the pole, iterated so the shoulder
 * (which the rhythm moves with the raise) settles. */
export function reachFor(base: BearPose, side: Side, g: ArmGoal): Partial<Record<keyof BearPose, number>> {
  const k = SIGN[side];
  const own = g.palm + (g.grip ?? 0) + (g.chin ?? 0) === 0 && !g.bendWrist;
  let ch: Partial<Record<keyof BearPose, number>> = {};
  for (let it = 0; it < 5; it++) {
    const sk = solveBear({ ...base, ...ch });
    const shoulder = sk.by(boneOf(side, 'humerus')).head;
    const chestA = sk.by('chest').angle;
    const target = own ? g.at : { x: g.at.x - Math.cos(g.pa) * PAW_REACH, y: g.at.y - Math.sin(g.pa) * PAW_REACH };
    const l2 = own ? FOREARM + PAW_REACH : FOREARM;
    const pole = g.pole ?? { x: shoulder.x - k * 400, y: shoulder.y + 400 };
    const fwd = g.fwd ?? 0;
    const ik = twoBoneIK(shoulder, target, UPPER_ARM * Math.cos(fwd), l2, g.bend ?? bendTowards(shoulder, target, pole), 20);
    // thorax-relative raise from hanging: left humerus world = chest - 180 + raise; right = chest + 180 - raise
    const raise = side === 'l' ? wrapAngle(ik.a1 - chestA + Math.PI - deg(90)) + deg(90) : wrapAngle(chestA + Math.PI - ik.a1 - deg(90)) + deg(90);
    const flex = Math.abs(ik.rel);
    const plane = g.plane ?? (k * ik.rel >= 0 ? 0 : Math.PI);
    const fore = ik.a1 + ik.rel;
    const wrist = own ? 0 : k * wrapAngle(g.pa - fore);
    ch = side === 'l'
      ? { lRaise: raise, lFwd: fwd, lElbow: flex, lPlane: plane, lWrist: wrist, lPalm: g.palm, lGrip: g.grip ?? 0, lChin: g.chin ?? 0, lFront: g.front }
      : { rRaise: raise, rFwd: fwd, rElbow: flex, rPlane: plane, rWrist: wrist, rPalm: g.palm, rGrip: g.grip ?? 0, rChin: g.chin ?? 0, rFront: g.front };
  }
  return ch;
}
