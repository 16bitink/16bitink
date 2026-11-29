/** Right of way: who may leave the stop line now. */
import { ENTRY_T, LANE_T, poseAt, type Track } from './track';
import { IDM, PATIENCE, RING, SIGNAL, YIELD } from './tune';
import { ringExit, ringConflictEnd, ringJoinPace, ringWay } from './ringBuild';
import type { NodeRt, OutOpt } from './world';
import type { Claim, Sim } from './sim';
import { MOTION_SWITCHES } from './switches';
import { GAME_PACE, GAP_S } from './kinematics';
import { POSE } from './store';
import { WIDE_KIND, touchStart } from './turnSweeps';
import { COMFY_BRAKE, REACT_EASY, REACT_FIRM, brakeAsked, impatience, letsOut, stopping } from './courtesy';
import type { Conflict } from './track';

/** Distance from the front bumper to the stop line. */
export const toLine = (sim: Sim, i: number): number => sim.cars.track[i]!.len - sim.cars.s[i]! - sim.cars.half[i]!;

/** Far enough ahead to keep rolling if the answer is yes. */
export const askAt = (v: number): number => (v * v) / (2 * IDM.brake * 0.8) + v * 0.25 + 6;

/** Is there room behind the last car of a lane, after everyone already promised some? */
export function hasRoom(sim: Sim, i: number, lane: Track, promised = true): boolean {
  const c = sim.cars;
  const incoming = promised ? lane.incoming : 0;
  if (lane.tail < 0 && incoming <= 0) return true;
  const q = lane.tail;
  const free = q < 0 ? lane.len : c.s[q]! - c.half[q]! + c.v[q]! * 0.5;
  return free >= incoming + c.need(i);
}

const exitOf = (sim: Sim, conn: Track, o: OutOpt): { lane: Track; exit: Track | null } => {
  if (conn.kind !== ENTRY_T) return { lane: conn.to!, exit: null };
  const exit = ringExit(sim.world.nodes[conn.node]!.ring!.arms[o.exitArm]!, conn.lane);
  return { lane: exit.to!, exit };
};

function grant(sim: Sim, i: number, conn: Track, lane: Track, exit: Track | null): void {
  const c = sim.cars;
  c.granted[i] = 1;
  c.outTo[i] = lane;
  c.exitBy[i] = exit;
  lane.incoming += c.need(i);
  conn.occ.push(i);
}

/** Drivers without priority come nearly to a stop before they go; ring entries decide late. */
function askWhen(sim: Sim, i: number, conn: Track): number {
  const v = sim.cars.v[i]!;
  if (conn.kind === ENTRY_T) return RING.ask + v * RING.askTime;
  if (conn.giveWay) return YIELD.stop;
  return askAt(v);
}

/** Ask for the junction. True = the car may drive on. Only the first car of a lane asks. */
export function askWay(sim: Sim, i: number): boolean {
  const c = sim.cars;
  if (c.granted[i]) return true;
  const t = c.track[i]!;
  const o = c.opt[i];
  const conn = o?.conn[t.lane];
  if (!o || !conn) return false;
  const d = toLine(sim, i);
  if (conn.free && conn.node >= 0 && sim.world.nodes[conn.node]!.kind === 'free') return true;
  if (d > askWhen(sim, i, conn)) return false;
  if (c.ticket[i] === 0) c.ticket[i] = sim.time;
  const { lane, exit } = exitOf(sim, conn, o);
  if (!hasRoom(sim, i, lane)) {
    // Room promised to cars it is letting by (not taken by bodies): its nose keeps the lanes it holds meanwhile.
    if (conn.kind !== ENTRY_T && hasRoom(sim, i, lane, false)) keepClaims(sim, i, conn);
    return false;
  }
  // A turn-round folds back on itself: one car in it at a time (round a turning head's circle they follow one another,
  // its ways in and out side by side, as round a roundabout).
  if (conn.turnRound && conn.turnRound !== 'head' && conn.occ.length > 0) return false;
  // A works lorry joining at the dead end has asked for the turn to be kept clear while it pulls on.
  if (conn.turnRound && conn.shutUntil > sim.time) return false;
  const n = sim.world.nodes[conn.node]!;
  const ok = conn.free || (n.kind === 'ring' ? ringClear(sim, i, conn, exit!, n, d) : turnClear(sim, i, conn, n, d));
  if (ok) {
    grant(sim, i, conn, lane, exit);
    n.lastWay = sim.time;
  }
  return ok;
}

// ---------------------------------------------------------------- crossings

function greenFor(n: NodeRt, t: Track, sim: Sim): boolean {
  return n.light === 0 && n.phases[n.phase]!.some((l) => l.i === t.link) && sim.world.links[t.link] !== undefined;
}

function lightAllows(sim: Sim, i: number, conn: Track, n: NodeRt, d: number): boolean {
  if (n.kind !== 'signal') return true;
  const lane = conn.from!;
  if (greenFor(n, lane, sim)) return true;
  // A driver who waited out the green for a gap turns on the amber.
  const mine = n.phases[n.phase]!.some((l) => l.i === lane.link);
  if (mine && n.light === 1 && conn.left && d < SIGNAL.sneak && sim.cars.linkWait[i]! > 1) return true;
  // The amber is for stopping: a driver too close to stop short of the line comfortably goes on through it.
  return mine && n.light === 1 && d < tooCloseToStop(sim.cars.v[i]!);
}

/** Px within which a car at v can't stop short of a line at a comfortable rate (its foot ramps for 0.4 s first). */
const tooCloseToStop = (v: number): number => (v * v) / (2 * IDM.brake) + v * 0.4;

/** Patience shrinks the gap a driver will take. */
function gapNow(wait: number, gap: number): number {
  const worn = Math.max(0, Math.min(1, (wait - PATIENCE.from) / (PATIENCE.to - PATIENCE.from)));
  return gap * (1 - (1 - PATIENCE.least) * worn);
}

function turnClear(sim: Sim, i: number, conn: Track, n: NodeRt, d: number): boolean {
  const c = sim.cars;
  if (!lightAllows(sim, i, conn, n, d)) return false;
  if (conn.oneByOne && sim.time - n.lastWay < YIELD.oneByOne) return false;
  // A forgotten driver (or one waiting to turn left across a steady stream) starts asking to be let out: each driver
  // coming decides once, with the city's share (letThrough).
  if (n.kind === 'yield' && (conn.giveWay || conn.left) && d < YIELD.stop && sim.time - c.ticket[i]! > YIELD.courtesy) c.courtesy[i] = 1;
  if (n.kind === 'signal' && conn.left && d < YIELD.stop && Math.min(n.lightFor, sim.time - c.ticket[i]!) > (n.j.control === 'smart' ? SIGNAL.smartCourtesy : SIGNAL.courtesy)) c.courtesy[i] = 1;
  if (claimedAgainst(sim, i, conn)) return false;
  if (d < YIELD.stop) noseInto(sim, i, conn, n.kind === 'signal' ? SIGNAL_PATIENCE : 0);
  if (!boxClear(sim, i, conn, d)) return false;
  const gap = n.kind === 'signal' ? SIGNAL.leftGap : gapNow(sim.time - c.ticket[i]!, YIELD.gap);
  for (const x of conn.conflicts) if (yieldsTo(sim, i, conn, x, n, d, gap)) return false;
  if (conn.left && MOTION_SWITCHES.GAP_ACCEPT && !oncomingGap(sim, i, conn, n, d)) return false;
  return true;
}

// ---------------------------------------------------------------- nosing in (round 10)

/** Seconds more a left turner at a signal waits before it noses in front of the green (a green or two is the usual wait there). */
const SIGNAL_PATIENCE = 12;

/** Seconds a waiting driver's claim on a lane lasts unless it asks again (it asks every step while it waits). */
const CLAIM_KEEP = 0.5;

/** The claim on lane `from` while it runs (its claimer still waiting there), else null. */
function liveClaim(sim: Sim, from: Track): Claim | null {
  const k = sim.claims.get(from);
  return k && k.until >= sim.time && sim.cars.alive[k.i] && sim.cars.uid[k.i] === k.uid ? k : null;
}

/** Does a lane's claim stop car i (it is not one let through first, and its turn crosses the claimer's)? */
function claimedAgainst(sim: Sim, i: number, conn: Track): boolean {
  const k = liveClaim(sim, conn.from!);
  if (!k || k.i === i || k.exempt.includes(sim.cars.uid[i]!)) return false;
  return conn.conflicts.some((x) => x.other === k.conn);
}

/** Is car q on lane `from` held for i's nose (i's claim, and q not one of those it lets by first)? */
function heldFor(sim: Sim, from: Track, i: number, q: number): boolean {
  const k = liveClaim(sim, from);
  return !!k && k.i === i && !k.exempt.includes(sim.cars.uid[q]!);
}

/** Does i give way to the movement `other` (it has the right of way, or comes straight on at a left turner)? */
const givesWayTo = (conn: Track, other: Track): boolean =>
  other.prio > conn.prio || (conn.left && !other.left && other.prio === conn.prio && oncoming(conn, other));

/**
 * Nosing in (the owner, courtesy by city; round 10: a street giving way to a busy avenue let nobody out in 110 s). A
 * driver at its line takes the lanes it must cross one by one: on each it lets by the cars too close to stop and holds
 * the rest from the first that lets it out (and can stop at ease) or, once it has waited, can still brake firmly for its
 * line. Held cars lose their right of way and stop at their line; it goes once the cars it let by are past (real drivers
 * inch out lane by lane, waving the next car to a stop).
 */
function noseInto(sim: Sim, i: number, conn: Track, patience: number): void {
  const c = sim.cars;
  if (impatience(sim.time - c.ticket[i]! - patience) <= 0 && c.courtesy[i] !== 1) return;
  for (const x of conn.conflicts) {
    const from = x.other.from;
    if (!from || from.kind !== LANE_T || !givesWayTo(conn, x.other)) continue;
    const held = liveClaim(sim, from);
    if (held && held.i !== i) continue;
    const exempt = held ? held.exempt : letBy(sim, i, from, patience);
    if (!exempt) continue;
    sim.claims.set(from, { i, uid: c.uid[i]!, conn, until: sim.time + CLAIM_KEEP, exempt });
    for (let q = from.head; q >= 0; q = c.behind[q]!) {
      if (c.granted[q] && !exempt.includes(c.uid[q]!) && conflictsWith(c.opt[q]?.conn[from.lane], conn)) c.revoke(q);
    }
  }
}

/** Its claims run on while it waits for room promised to the cars it lets by. */
function keepClaims(sim: Sim, i: number, conn: Track): void {
  for (const x of conn.conflicts) {
    const k = x.other.from ? liveClaim(sim, x.other.from) : null;
    if (k && k.i === i) sim.claims.set(x.other.from!, { ...k, until: sim.time + CLAIM_KEEP });
  }
}

const conflictsWith = (t: Track | null | undefined, conn: Track): boolean => !!t && t.conflicts.some((x) => x.other === conn);

/** Px up a lane a nosing driver looks for the car it can hold. Further off, any car can stop. */
const HOLD_LOOK = 320;

/**
 * The cars of lane `from` that i lets by before its nose holds the lane: those in front of the first car that lets it out
 * or can brake for it (their uids). Null: none of them can be held yet.
 */
function letBy(sim: Sim, i: number, from: Track, patience: number): number[] | null {
  const c = sim.cars;
  const by: number[] = [];
  for (let q = from.head; q >= 0; q = c.behind[q]!) {
    const dq = toLine(sim, q);
    if (dq > HOLD_LOOK || mayHold(sim, i, q, dq, patience)) return by;
    by.push(c.uid[q]!);
  }
  return by;
}

/** May i's nose stop q, `dq` px short of its line: q lets it out (and can stop at ease), or can still brake firmly for it. */
function mayHold(sim: Sim, i: number, q: number, dq: number, patience: number): boolean {
  if (letThrough(sim, q, i) && dq >= stopping(sim.cars.v[q]!, COMFY_BRAKE, REACT_EASY)) return true;
  return noseIn(sim, i, q, dq, patience);
}

/** Is the box clear for i? A car in it, or granted on its lane, blocks until it is past, unless it will be past before i gets there. */
function boxClear(sim: Sim, i: number, conn: Track, d: number): boolean {
  const c = sim.cars;
  for (const x of conn.conflicts) {
    const occ = x.other.occ;
    for (let k = 0; k < occ.length; k++) {
      const q = occ[k]!;
      if (!touches(sim, x, i, q)) continue;
      const onLane = c.track[q]!.kind === LANE_T;
      if (!onLane && c.s[q]! - c.half[q]! >= x.end) continue;
      if (!pastBefore(sim, i, conn, d, x, q, onLane)) return false;
    }
  }
  return true;
}

/** Seconds a granted car must be out of the way before the waiting car's body gets there. */
const PAST_MARGIN = 0.8;
/** Below this share of its turn's speed a granted car is not counted on to be through in time. */
const FLOWING = 0.6;

/**
 * Will q, granted and driving on at its speed, be out of the way of i's turn before i (pulling away at its best) gets
 * there? Then i may go now: a far lane's car is judged when i will reach that lane, not now (gap acceptance per lane).
 */
function pastBefore(sim: Sim, i: number, conn: Track, d: number, x: Conflict, q: number, onLane: boolean): boolean {
  const c = sim.cars;
  const other = x.other;
  const vq = c.v[q]!;
  if (vq < FLOWING * Math.min(other.vmax, c.vf[q]! * other.from!.vmax)) return false;
  const left = onLane ? toLine(sim, q) + 2 * c.half[q]! + x.end : x.end - c.s[q]! + c.half[q]!;
  const there = timeTo(Math.max(0, d) + touchStart(conn, other), c.v[i]!, conn.vmax);
  return left / Math.min(vq, other.vmax) + PAST_MARGIN <= there;
}

/**
 * Courtesy by city (the owner): a driver kept waiting long (`courtesy` set, asking) goes in front of `driver` only if
 * that driver lets it, its one seeded draw with the city's share (src/sim/courtesy.ts); otherwise it waits on.
 */
const letThrough = (sim: Sim, driver: number, waiter: number): boolean =>
  sim.cars.courtesy[waiter] === 1 && letsOut(sim.seed, sim.courtesy, sim.cars.uid[driver]!, sim.cars.uid[waiter]!);

/**
 * Impatience (the owner, courtesy by city): a driver kept waiting goes in front of a car still far enough off to brake
 * for it, at a braking that grows firmer with the wait (never an emergency stop); that car then stops at its line.
 */
function noseIn(sim: Sim, i: number, q: number, dq: number, patience = 0): boolean {
  const waited = sim.time - sim.cars.ticket[i]! - patience;
  return impatience(waited) > 0 && dq >= stopping(sim.cars.v[q]!, brakeAsked(waited), REACT_FIRM);
}

/** Do these two cars' bodies touch on these turns? A conflict only a wide body makes needs a wide vehicle in it. */
const touches = (sim: Sim, x: Conflict, i: number, q: number): boolean =>
  !x.wide || WIDE_KIND[sim.cars.kind[i]!] === 1 || WIDE_KIND[sim.cars.kind[q]!] === 1;

/** Seconds of clear oncoming traffic a left turner wants: 3 s real, at the game's pace (src/sim/kinematics.ts). */
export const LEFT_GAP = GAP_S / GAME_PACE;
/** Oncoming: the other movement's lane runs within this cosine of straight at us. */
const ONCOMING_COS = -0.7;
/** Oncoming cars further off than this (seconds) never matter. */
const LOOK_S = 8;

const endHeading = (t: Track): number => { poseAt(t, t.len, POSE); return POSE.h; };
/** The two movements come from lanes facing each other across the junction. */
const oncoming = (a: Track, b: Track): boolean => Math.cos(endHeading(b.from!) - endHeading(a.from!)) < ONCOMING_COS;

/**
 * A left turn across the oncoming lanes: every oncoming car (not only the first of its lane, which `yieldsTo` asks)
 * must be at least LEFT_GAP behind the moment this car reaches the line. Patience shrinks it as it does a yield's.
 */
function oncomingGap(sim: Sim, i: number, conn: Track, n: NodeRt, d: number): boolean {
  const c = sim.cars;
  const mine = Math.max(0, d) / Math.max(20, c.v[i]!);
  const gap = gapNow(sim.time - c.ticket[i]!, LEFT_GAP);
  for (const x of conn.conflicts) {
    const other = x.other, from = other.from!;
    if (other.left || other.prio < conn.prio || !oncoming(conn, other)) continue;
    if (n.kind === 'signal' && !greenFor(n, from, sim)) continue;
    for (let q = from.head; q >= 0; q = c.behind[q]!) {
      if (c.granted[q] || !touches(sim, x, i, q)) continue;
      // Held at its line for i's nose: it waits for i, not i for it.
      if (heldFor(sim, from, i, q)) continue;
      const o = c.opt[q];
      if (o && o.conn[from.lane] !== other) continue;
      const theirs = Math.max(0, toLine(sim, q)) / Math.max(14, c.v[q]!);
      if (theirs > mine + LOOK_S) break;
      if (q === from.head && letThrough(sim, q, i)) continue;
      if (theirs < mine + gap) return false;
    }
  }
  return true;
}

/** Does i have to wait for the first car of the other movement's lane? */
function yieldsTo(sim: Sim, i: number, conn: Track, x: Conflict, n: NodeRt, d: number, gap: number): boolean {
  const c = sim.cars;
  const other = x.other;
  const from = other.from!;
  const q = from.head;
  if (q >= 0 && !touches(sim, x, i, q)) return false;
  // Its nose holds that lane: its cars stop at their line for it.
  if (q >= 0 && heldFor(sim, from, i, q)) return false;
  if (q < 0 || (other.prio < conn.prio && !letThrough(sim, i, q)) || c.granted[q] || c.opt[q]?.conn[from.lane] !== other) return false;
  if (n.kind === 'signal' && !greenFor(n, from, sim)) return false;
  const dq = toLine(sim, q);
  if (other.prio < conn.prio) return dq < YIELD.stop && hasRoom(sim, q, other.to!);
  if (other.prio > conn.prio) {
    if (letThrough(sim, q, i) || noseIn(sim, i, q, dq)) return false;
    const mine = Math.max(0, d) / Math.max(20, c.v[i]!);
    const theirs = dq / Math.max(14, c.v[q]!);
    return theirs < mine + gap && hasRoom(sim, q, other.to!);
  }
  // Same priority: straight-ahead traffic goes before an oncoming left turner (who waits for its gap, oncomingGap).
  // A left turner kept waiting by a steady stream goes in front of a driver who lets it through (courtesy by city).
  if (MOTION_SWITCHES.GAP_ACCEPT && conn.left !== other.left && oncoming(conn, other)) {
    if (!conn.left) return letThrough(sim, i, q) && dq < YIELD.stop && hasRoom(sim, q, other.to!);
    // The left turner goes in front of a driver who lets it, or into a gap that shrinks the longer it waits (gap).
    if (letThrough(sim, q, i) || noseIn(sim, i, q, dq)) return false;
    return dq / Math.max(14, c.v[q]!) < Math.max(0, d) / Math.max(20, c.v[i]!) + gap && hasRoom(sim, q, other.to!);
  }
  // First come, first through; never behind a driver another's nose holds at its line (it cannot go before that one:
  // round 2 of the port street, four cars at a give-way crossroads each waiting on the next for a minute).
  return dq < YIELD.near && c.ticket[q]! > 0 && (c.ticket[q]! < c.ticket[i]! || (c.ticket[q] === c.ticket[i] && q < i)) && hasRoom(sim, q, other.to!) && !claimedAgainst(sim, q, other);
}

// ---------------------------------------------------------------- roundabouts

/** Cars on the ring or promised a place: a full ring would lock. */
function ringLoad(n: NodeRt, lane: number): number {
  let sum = 0;
  for (const a of n.ring!.arms) {
    sum += a.arcs[lane]!.count + a.spans[lane]!.count;
    for (const e of a.entries) if (e.lane === lane) sum += e.occ.length;
  }
  return sum;
}

/** A driver who has just come lets in one who has waited far too long at another entry. */
function waitsForStarved(sim: Sim, i: number, n: NodeRt, entry: Track, exit: Track): boolean {
  const c = sim.cars;
  const enough = Math.max(RING.starving, sim.time - c.ticket[i]! + RING.fresh);
  for (const a of n.ring!.arms) {
    for (const e of a.entries) {
      const q = e.from!.head;
      if (q < 0 || q === i || c.granted[q] || c.ticket[q] === 0 || sim.time - c.ticket[q]! < enough) continue;
      const o = c.opt[q];
      if (!o || o.exitArm < 0 || o.conn[e.from!.lane] !== e) continue;
      const leave = ringExit(n.ring!.arms[o.exitArm]!, e.lane);
      if (!hasRoom(sim, q, leave.to!)) continue;
      if (e.lane === entry.lane || movementsConflict(entry, exit, e, leave)) return true;
    }
  }
  return false;
}

/** Nothing on the ring near enough to be cut up, going back RING.back px from the entry. */
function ringClear(sim: Sim, i: number, conn: Track, exit: Track, n: NodeRt, d: number): boolean {
  const c = sim.cars;
  const arms = n.ring!.arms;
  const arm = arms[conn.arm]!;
  const lane = conn.lane;
  if (ringLoad(n, lane) >= n.ring!.max[lane]! || waitsForStarved(sim, i, n, conn, exit)) return false;
  if (n.ring!.max.length > 1 && !ringCrossingsClear(sim, conn, exit, n)) return false;
  // Different approaches from the same road share a merge. Followers on the same entry keep their gap.
  if (arm.entries.some((e) => e !== conn && e.lane === lane && e.occ.length > 0)) return false;
  const tail = arm.arcs[lane]!.tail;
  if (tail >= 0 && c.s[tail]! - c.half[tail]! + c.v[tail]! * 0.6 < c.len[i]! * 0.7) return false;
  const gap = gapNow(sim.time - c.ticket[i]!, RING.gap);
  const mine = timeTo(Math.max(0, d) + conn.len, c.v[i]!, ringJoinPace(conn));
  let back = 0;
  for (let k = 0; k < arms.length && back < RING.back; k++) {
    const at = arms[(conn.arm - k + arms.length) % arms.length]!;
    if (k > 0) {
      if (anyBlocks(sim, at.arcs[lane]!, back, k, arms.length, mine, gap)) return false;
      back += at.arcs[lane]!.len;
      for (const e of at.entries) if (e.lane === lane && entering(sim, e, back, k, arms.length, mine, gap)) return false;
    }
    if (anyBlocks(sim, at.spans[lane]!, back, k, arms.length, mine, gap)) return false;
    back += at.spans[lane]!.len;
  }
  return true;
}

/** Reserve crossing movements before entering, so nobody has to stop across a circulating lane. */
function ringCrossingsClear(sim: Sim, entry: Track, exit: Track, n: NodeRt): boolean {
  const c = sim.cars;
  const path = ringWay(entry, exit);
  for (const part of n.ring!.tracks) {
    if (part.lane === entry.lane) continue;
    for (const q of part.occ) {
      const leave = c.exitBy[q];
      if (!leave) continue;
      const rear = c.track[q] === part ? c.s[q]! - c.body[q]! - Math.max(0, c.lag[q]!) : 0;
      if (ringWay(part, leave).some((a) => path.some((b) => ringConflictEnd(a, b) >= (a === part ? rear : 0)))) return false;
    }
  }
  return true;
}

function movementsConflict(entry: Track, exit: Track, other: Track, leave: Track): boolean {
  const path = ringWay(entry, exit);
  return ringWay(other, leave).some((a) => path.some((b) => ringConflictEnd(a, b) >= 0));
}

/** Seconds to drive `d` px from speed v, pulling away at the sim's rate up to `top` (an entry's own cap). */
export function timeTo(d: number, v: number, top: number): number {
  const vt = Math.max(top, v, 1);
  const ramp = (vt * vt - v * v) / (2 * IDM.accel);
  if (ramp >= d) return (Math.sqrt(v * v + 2 * IDM.accel * d) - v) / IDM.accel;
  return (vt - v) / IDM.accel + (d - ramp) / vt;
}

/** The same for cars already on their way in at an earlier arm. */
function entering(sim: Sim, e: Track, back: number, hops: number, arms: number, mine: number, gap: number): boolean {
  const c = sim.cars;
  for (let k = 0; k < e.occ.length; k++) {
    const q = e.occ[k]!;
    const exit = c.exitBy[q];
    const leavesIn = exit ? (exit.arm - e.arm + arms) % arms || arms : arms;
    const d = c.track[q] === e ? e.len - c.s[q]! : e.len + c.track[q]!.len - c.s[q]!;
    if (leavesIn > hops && blocks(sim, q, back + d, mine, gap)) return true;
  }
  return false;
}

/** Does a car on this piece of ring, `back` px + its distance to the piece's end before our entry, get in the way? */
function anyBlocks(sim: Sim, t: Track, back: number, hops: number, arms: number, mine: number, gap: number): boolean {
  const c = sim.cars;
  for (let q = t.head; q >= 0; q = c.behind[q]!) {
    const exit = c.exitBy[q];
    const leavesIn = exit ? (exit.arm - t.arm + arms) % arms || arms : arms;
    if (leavesIn > hops && blocks(sim, q, back + t.len - c.s[q]!, mine, gap)) return true;
  }
  return false;
}

/** A ring car `dq` px before our entry: would it reach it close to when we do? */
function blocks(sim: Sim, q: number, dq: number, mine: number, gap: number): boolean {
  const c = sim.cars;
  // A slow ring car is about to pick up to the ring's own speed (never assumed faster than the ring is driven).
  const v = Math.max(Math.min(RING.assume, ringJoinPace(c.track[q]!)), c.v[q]!);
  return (dq - c.body[q]!) / v < mine + gap * RING.ahead && (dq + c.half[q]!) / v > mine - gap * RING.behind;
}
