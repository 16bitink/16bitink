import type { Id, Pt, VehicleKind } from '../../sim/types';

/** A line driven over the sand: resampled every SAND_SAMPLE px, with the heading and the speed allowed at each sample. */
export interface SandLine {
  readonly xs: Float32Array; readonly ys: Float32Array; readonly hs: Float32Array; readonly caps: Float32Array;
  readonly len: number;
}

/** A point on a road, and the way along it (1 = along the road's line). */
export interface RoadAccess { readonly road: Id; readonly s: number; readonly dir: 1 | -1 }

/** How a site is reached: where a car leaves the road (and joins it again), and the grid path over the sand. */
export interface SandWay {
  readonly site: Id;
  /** The road point a car coming in stops at (it then turns off) and the way it is going. */
  readonly arrive: RoadAccess;
  /** The road point a car going out joins at, the way it goes on. */
  readonly leave: RoadAccess;
  /** The sand part, from beside the road to the site's gate (vertices in plan px). */
  readonly sand: readonly Pt[];
  /** True when the site has a street beside it: the sand part is just its gate. */
  readonly linked: boolean;
  /** The corners where the car leaves and joins its lane (plan px). */
  readonly offAt: Pt; readonly onAt: Pt;
  /** Px of road from the gate to where it turns off. */
  readonly roadPx: number;
}

/** in: over the sand to the gate; yard: through the gate to its stand (or to its next work spot); site: at its stand; back: from its stand to the gate; out, edge: over the sand to the road. */
export type MoverPhase = 'in' | 'yard' | 'site' | 'back' | 'out' | 'edge';

/** One vehicle of the works, from the gate to the site and back. */
export interface SandMover {
  readonly id: number;
  readonly uid: number;
  readonly kind: VehicleKind;
  readonly tint: number;
  readonly site: Id;
  phase: MoverPhase;
  line: SandLine | null;
  s: number; v: number;
  x: number; y: number; a: number;
  x0: number; y0: number; a0: number;
  /** Season clock when it leaves the site. */
  leaveAt: number;
  /** Its stand-in holding the lane while it turns off or on (-1: none). */
  block: number;
  /** The way it came, for the way back. */
  way: SandWay | null;
  /** Its stand inside the site (siteYard.ts), -1 none; the clock of its next move to another work spot. */
  stand: number;
  workAt: number;
  /** Seconds it has stood still. */
  stall?: number;
  /** A bus's stop at the port's gate on its line (px along it), dropping its crew or picking them up, and until when. */
  drop?: number;
  dropUntil?: number;
}

/** One trip of today's works timetable: in by the gate at `at`, out of the site at `leave`. */
export interface WorksTrip { readonly kind: VehicleKind; readonly at: number; readonly leave: number; readonly site: Id; readonly tint: number; /** Season clock it sets off from the gate to be there at `at`. */ readonly go: number }

export interface SandState {
  movers: SandMover[];
  /** Traffic uids of works vehicles driving in on the road, to their mover-to-be. */
  coming: Map<number, WorksTrip>;
  plan: WorksTrip[];
  /** The clock when today's plan was made (trips due before it are already under way as the day opens). */
  dawn?: number;
  next: number;
  nextId: number;
  /** Ways by site, for the network version they were found on. */
  ways: Map<Id, SandWay | null>;
  waysFor: number;
  /** Counted today: real workers and drawn vehicles that reached each site. */
  workers: number;
  vehicles: number;
}

/** A sand mover's uid, far from the traffic's and the households'. */
export const SAND_UID = 0x3000_0000;
/** Traffic tag of a works vehicle on the road (legs are 0 and up). */
export const SAND_TAG = -7;
