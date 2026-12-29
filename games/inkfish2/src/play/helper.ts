import * as THREE from 'three';
import { makeRoutes, type Routes, type Way } from '../levels/route';
import type { Point } from '../levels/types';
import { breaks } from '../logic/growth';
import { STUCK_AFTER } from '../logic/mission';
import type { Guide } from '../ui/guide';
import type { Find, Goal } from './goals';
import { isFull, type World } from './world';

/** So close you can see it: the arrow has done its job. */
const ARRIVED = 3;
/** What flies is moving, so the arrow turns up to it a little earlier. */
const LEAP_FROM = 1.5;
const LOOK_EVERY = 0.15;
/** New holes in the rock are new ways, looked at no more often than this, in seconds. */
const HOLES_EVERY = 3;
const BESIDE = 58;
/** The name of a new ability stays on the screen this long before the arrow is explained. */
const SPEAK_AFTER = 2.6;
/** A leap that clears a root leans this much: sideways for every one up. */
const LEAN = 0.45;

export interface Helper {
  /** `needed` is false once the job is done. */
  step(dt: number, needed: boolean): void;
  /** Places the arrow on the screen. Call it after the camera has moved. */
  draw(camera: THREE.Camera, dt: number): void;
}

/** Points the way to the nearest thing the level asks for: always at full size, and before that to a player who gets nowhere. */
export function makeHelper(w: World, goal: Goal, guide: Guide): Helper {
  let routes: Routes | undefined;
  let way: ((from: Point) => Way | undefined) | undefined;
  /** The way to the plates of doors still shut, for when the goal lies behind one. */
  let toPlates: ((from: Point) => Way | undefined) | undefined;
  let plates: readonly Find[] = [];
  let finds: readonly Find[] = [];
  let known = '';
  let water = w.level.surface;
  /** Sheets that wait for an ice star are lids until they melt. */
  const lids = (): string => [...new Set(w.ice.map((c) => c.thaw ?? 0))].join();
  let lid = lids();
  let holes = 0;
  let holesIn = 0;
  let lastJob = '';
  let lastExtra = '';
  let said = false;
  let idle = 0;
  /** Seconds since you last grew or picked a card. */
  let settled = 0;
  let lookIn = 0;
  let shown: { find: Find; angle: number; side?: number } | undefined;
  let angle: number | undefined;

  const toward = ([x, y]: Point): number => Math.atan2(y - w.you.root.position.y, x - w.you.root.position.x);
  /** In the air the arrow stays on the animal you leapt for. */
  function follow(): void {
    const { x, y } = w.you.root.position;
    const far = ({ aim: [ax, ay] = [Infinity, 0] }: Find): number => Math.hypot(ax - x, ay - y);
    const find = goal.finds(w).filter((f) => f.aim).sort((a, b) => far(a) - far(b))[0];
    if (find) shown = { find, angle: toward(find.aim!) };
  }
  function look(): void {
    finds = goal.finds(w);
    const shut = w.doors.filter((d) => !d.broken && !breaks(d, w.step, w.own));
    // Working out the ways costs a moment, so only when something changed. A swimming target counts as moved after 2 units.
    // New water is new ways.
    if (w.level.surface !== water || lids() !== lid) routes = undefined;
    if (w.place.holes !== holes && holesIn <= 0) {
      holes = w.place.holes;
      holesIn = HOLES_EVERY;
      routes = undefined;
    }
    water = w.level.surface;
    lid = lids();
    plates = w.plates.filter((p) => !p.on).map((p) => ({ at: [p.x, p.y], pic: `plate-${w.level.biome ?? 'reef'}` }));
    const key = JSON.stringify([w.step, plates.length, water, lid, holes, w.own, shut.length, finds.map((f) => f.at.map((v) => Math.round(v / 2)))]);
    if (key !== known) {
      known = key;
      routes ??= makeRoutes({ ...w.level, ice: w.level.ice?.filter((s) => !s.thaw || w.ice.some((c) => c.thaw === s.thaw)) }, w.place.field);
      way = finds.length ? routes.to(finds.map((f) => f.at), w.step, w.own, shut) : undefined;
      toPlates = plates.length && finds.length ? routes.to(plates.map((f) => f.at), w.step, w.own, shut) : undefined;
    }
    const p = w.you.root.position;
    const straight = way?.([p.x, p.y]);
    const now = straight ?? toPlates?.([p.x, p.y]);
    const find = now && (straight ? finds : plates)[now.target];
    // Right under it: now up, and catch it.
    if (now && find?.aim && now.left < ARRIVED + LEAP_FROM) return void (shown = { find, angle: toward(find.aim) });
    if (!find || now.left < ARRIVED) {
      shown = undefined;
      return;
    }
    const { over, ahead } = now;
    const angle = over && !over.spring ? Math.atan2(1, over.side * LEAN) : Math.atan2(ahead[1] - p.y, ahead[0] - p.x);
    shown = { find, angle, side: over?.side };
  }

  /** Explains the arrow once. A giant has more urgent things to say. */
  function explain(): void {
    if (said || !shown || settled < SPEAK_AFTER) return;
    said = true;
    if (!isFull(w)) w.say('Stuck? Follow the arrow.', 4);
    else if (!goal.giant) w.say('Full size! Follow the arrow.', 4);
  }

  return {
    step(dt, needed) {
      if (!needed) {
        shown = undefined;
        return;
      }
      const wait = isFull(w) ? 0 : STUCK_AFTER;
      settled = w.grew > 0 || w.pending > 0 ? 0 : settled + dt;
      const job = goal.label(w);
      const extra = `${w.step}|${w.doors.filter((d) => d.broken).length}`;
      // Growing or breaking a crystal is getting somewhere too. But help that has come stays until the job itself moves on.
      if (job !== lastJob || (extra !== lastExtra && idle < wait)) {
        idle = lookIn = 0;
        shown = undefined;
      }
      lastJob = job;
      lastExtra = extra;
      idle += dt;
      holesIn -= dt;
      // In the air over a root: the pool behind it is that way.
      if (w.air > 0 && shown?.side) shown = { ...shown, angle: shown.side > 0 ? 0 : Math.PI };
      if (w.air > 0 && shown?.find.aim) follow();
      if (idle < wait || (lookIn -= dt) > 0 || w.air > 0 || w.rising > 0) return;
      lookIn = LOOK_EVERY;
      look();
      explain();
    },
    draw(camera, dt) {
      if (!shown) {
        angle = undefined;
        return guide.hide();
      }
      const turn = shown.angle - (angle ?? shown.angle);
      angle = (angle ?? shown.angle) + Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 7);
      const p = w.you.root.position;
      const spot = (x: number): THREE.Vector3 => new THREE.Vector3(x, p.y, 0).project(camera);
      const here = spot(p.x);
      const half = window.innerWidth / 2;
      const long = (spot(p.x + w.you.shown * 2).x - here.x) * half;
      guide.show(shown.find.pic, (here.x + 1) * half, ((1 - here.y) * window.innerHeight) / 2, long + BESIDE, angle);
    },
  };
}
