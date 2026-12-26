/** The six legs of a lantern crab, cut out of its picture. Each has a hip, a knee and a foot that steps on the seabed. */
import * as THREE from 'three';
import { bend, gait, stepsFor } from '../logic/legs';
import type { Point } from '../levels/types';

/** Everything here is measured on the photo, in its own pixels with y down: see dev/art/crab/prep.py. */
const CELL = { wide: 640, high: 360 };
/** The photo's middle and its foot line, and how the sheet shows it. */
const MIDDLE_X = 320;
const GROUND = 313;
const FOOT_ROOM = 4;
const SCALE = 0.86;
/** The loose legs are this much larger on the sheet. */
const UP = 1.5;

interface Art { readonly box: readonly [left: number, top: number, right: number, bottom: number]; /** Its corner in the free cell. */ readonly at: Point; readonly hip: Point; readonly knee: Point; readonly foot: Point }
const OUTER: Art = { box: [48, 156, 216, 300], at: [20, 20], hip: [172, 186], knee: [93, 202], foot: [71, 294] };
const INNER: Art = { box: [96, 192, 216, 318], at: [300, 20], hip: [172, 215], knee: [131, 232], foot: [122, 313] };

/** Which picture, where it joins the body, where the foot rests, how far forward it is, and when in the step it starts. */
interface Place { readonly art: Art; readonly hip: Point; readonly rest: Point; readonly z: number; readonly shade: number; readonly start: number }
/**
 * The first pair is the one behind. All lie just behind the claws, whose dome is about 0.75 forward there: farther back, a crab at
 * the side of the screen would seem to lose its legs.
 */
const LEGS: readonly Place[] = [
  { art: INNER, hip: [158, 194], rest: [88, 293], z: 0.48, shade: 0.5, start: 0.3 },
  { art: OUTER, hip: OUTER.hip, rest: [46, 304], z: 0.56, shade: 1, start: 0 },
  { art: INNER, hip: INNER.hip, rest: [111, GROUND], z: 0.6, shade: 1, start: 0.55 },
];
/** How far a foot reaches to both sides and how high it lifts, in pixels. */
const REACH = 25;
const LIFT = 27;
/** The legs are this much longer than on the photo, and the body stands this much higher, so you see them step from afar. */
const LONG = 1.2;
const TALLER = 14;
/** More steps a second than this only flicker. */
const QUICKEST = 5.5;
/** Uneven seabed moves a foot by no more than this, in pixels. */
const UNEVEN = 16;
/** The skin bends over this much around the knee. */
const SOFT = 7;
const COLUMNS = 6;
const ROWS = 12;

export interface CrabLegs {
  show(on: boolean): void;
  /** `moved` is how far the crab walked and `floor(x)` how high the seabed is beside it, for a crab of size 1. Answers how the body moves along. */
  step(dt: number, moved: number, clock: number, floor: (x: number) => number): { readonly sway: number; readonly rise: number; readonly lean: number };
}

/** One leg as a small sheet: each corner knows its place along the upper or the lower part. */
interface Leg { readonly place: Place; readonly side: 1 | -1; readonly geometry: THREE.BufferGeometry; readonly rest: readonly (readonly [x: number, y: number, low: number])[]; readonly upper: number; readonly lower: number; readonly turn: number }

const angle = (a: Point, b: Point): number => Math.atan2(b[1] - a[1], b[0] - a[0]);
const length = (a: Point, b: Point): number => Math.hypot(b[0] - a[0], b[1] - a[1]);

function makeLeg(place: Place, side: 1 | -1): Leg {
  const { box: [l, t, r, b], at, hip, knee, foot } = place.art;
  const geometry = new THREE.PlaneGeometry(1, 1, COLUMNS, ROWS);
  const uv = geometry.attributes.uv!;
  // The knee's own line: halfway between the two parts.
  const [ux, uy] = [Math.cos(angle(hip, knee)) + Math.cos(angle(knee, foot)), Math.sin(angle(hip, knee)) + Math.sin(angle(knee, foot))];
  const long = Math.hypot(ux, uy);
  const rest = Array.from({ length: uv.count }, (_, i) => {
    const x = l + uv.getX(i) * (r - l);
    const y = b - uv.getY(i) * (b - t);
    uv.setXY(i, (CELL.wide + at[0] + (x - l) * UP) / (CELL.wide * 2), 1 - (at[1] + (y - t) * UP) / (CELL.high * 2));
    const past = ((x - knee[0]) * ux + (y - knee[1]) * uy) / long;
    return [x, y, THREE.MathUtils.smoothstep(past, -SOFT, SOFT)] as const;
  });
  const turn = Math.sign((knee[0] - hip[0]) * (foot[1] - hip[1]) - (knee[1] - hip[1]) * (foot[0] - hip[0]));
  return { place, side, geometry, rest, upper: length(hip, knee) * LONG, lower: length(knee, foot) * LONG, turn: -turn };
}

/** `tall` is the height of a cell and `middle` the height of the root above the seabed, for a crab of size 1. */
export function makeCrabLegs(root: THREE.Object3D, skin: THREE.MeshLambertMaterial, tall: number, middle: number, offset: number): CrabLegs {
  const unit = (SCALE * tall) / CELL.high;
  const groundY = (FOOT_ROOM / CELL.high) * tall - middle;
  const group = new THREE.Group();
  root.add(group);
  const dark = skin.clone();
  dark.onBeforeCompile = skin.onBeforeCompile;
  dark.customProgramCacheKey = skin.customProgramCacheKey;
  dark.color.multiplyScalar(LEGS[0]!.shade);
  const legs = LEGS.flatMap((place) => ([1, -1] as const).map((side) => {
    const leg = makeLeg(place, side);
    const mesh = new THREE.Mesh(leg.geometry, place.shade < 1 ? dark : skin);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.z = place.z;
    // The right legs are the left ones in a mirror.
    mesh.scale.x = side;
    // The corners move, so the size measured at the start would be wrong.
    mesh.frustumCulled = false;
    group.add(mesh);
    return leg;
  }));
  let phase = offset;
  let going = 0;

  /** Bends a leg so that its foot is at `foot`, both ends in pixels. */
  function set(leg: Leg, hip: Point, to: Point): void {
    const { art } = leg.place;
    const { knee, foot } = bend(hip, to, leg.upper, leg.lower, leg.turn);
    const a = angle(hip, knee) - angle(art.hip, art.knee);
    const b = angle(knee, foot) - angle(art.knee, art.foot);
    const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
    const p = leg.geometry.attributes.position!;
    leg.rest.forEach(([x, y, low], i) => {
      const [hx, hy, kx, ky] = [x - art.hip[0], y - art.hip[1], x - art.knee[0], y - art.knee[1]].map((v) => v * LONG) as [number, number, number, number];
      const px = (hip[0] + hx * ca - hy * sa) * (1 - low) + (knee[0] + kx * cb - ky * sb) * low;
      const py = (hip[1] + hx * sa + hy * ca) * (1 - low) + (knee[1] + kx * sb + ky * cb) * low;
      p.setXYZ(i, (px - MIDDLE_X) * unit, groundY + (GROUND - py) * unit, 0);
    });
    p.needsUpdate = true;
  }

  return {
    show: (on) => void (group.visible = on),
    step(dt, moved, clock, floor) {
      const pace = dt > 0 ? stepsFor(moved / unit, REACH) / dt : 0;
      phase += Math.max(-QUICKEST, Math.min(QUICKEST, pace)) * dt;
      going += ((Math.abs(pace) > 0.01 ? 1 : 0) - going) * Math.min(1, dt * 12);
      // The body dips twice a step, and breathes while it stands.
      const rise = Math.sin(phase * Math.PI * 4) * 3.5 * going + Math.sin(clock * 2.2) * 1.6 * (1 - going) + TALLER;
      const sway = Math.sin(phase * Math.PI * 2) * 2.5 * going;
      for (const leg of legs) {
        const { hip, rest, start } = leg.place;
        const { ahead, lift } = gait(phase + start + (leg.side < 0 ? 0.5 : 0));
        // Pixels to the right on the screen, then as the mirrored leg sees them.
        const x = rest[0] + ahead * REACH * leg.side;
        const under = Math.max(-UNEVEN, Math.min(UNEVEN, floor((x - MIDDLE_X) * unit * leg.side) / unit));
        set(leg, [hip[0] + sway * leg.side, hip[1] - rise], [x, rest[1] - under - lift * LIFT * going]);
      }
      return { sway: sway * unit, rise: rise * unit, lean: Math.sin(phase * Math.PI * 2 + 1) * 0.025 * going };
    },
  };
}
