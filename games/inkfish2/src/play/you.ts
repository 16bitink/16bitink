import { sound } from '../audio/sound';
import { pose, type Fish } from '../engine/fish';
import { GRAVITY, leapSpeed } from '../logic/leap';
import { currentAt } from '../levels/field';
import { bodyRadius, breaks, pushOn } from '../logic/growth';
import { setLamp, unstick, type World } from './world';

const DASH_SPEED = 11;
const DASH_WAIT = 2.4;
/** Crystals this hard are not for you at any size. */
const NEVER = 9;
const AIR_STEERING = 1.2;
/** A leap at least this fast calls the lightning in a storm. */
const STRIKE_FROM = 10;
const HOP = 4;
const HOP_ALONG = 6;
/** A wall only turns you away; you fall down along it. */
const OFF_WALL = 1.5;
/** Slower than this against rock, you are caught in a notch. */
const WEDGED = 0.8;
/** Water to land in must be this much wider than the fish. */
const ROOM = 0.3;

export function dash(w: World): void {
  if (w.dash > 0 || !w.steering || w.air > 0) return;
  const { you } = w;
  const l = w.wish.length();
  w.dash = DASH_WAIT / (1 + w.own.fins * 0.5);
  you.v.x += (l > 0.01 ? w.wish.x / l : you.dir) * DASH_SPEED;
  you.v.y += (l > 0.01 ? w.wish.y / l : 0) * DASH_SPEED;
  you.flash = Math.max(you.flash, 0.5);
  w.place.burst(you.root.position.x, you.root.position.y, '#46d9ff', 14, 3);
  sound.play('dash');
}

/** How much a current moves you this frame, with a word of advice when it wins. */
function current(w: World, you: Fish): number {
  const c = currentAt(w.level.currents, you.root.position.x, you.root.position.y);
  if (!c) return 0;
  const against = Math.sign(you.v.x) === -Math.sign(c.push) && Math.abs(you.v.x) > 2;
  if (against && w.step < c.need && !w.own.fins) w.say(`The current is too strong. Grow to size ${c.need}, or find Long fins.`);
  return pushOn(c, w.step, w.own);
}

function doors(w: World, you: Fish, r: number): void {
  const p = you.root.position;
  for (const c of w.doors) {
    c.hit.value = Math.max(0, c.hit.value - 0.02);
    if (c.broken) continue;
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const d = Math.hypot(dx, dy) || 0.01;
    const reach = c.r + r;
    if (d > reach) continue;
    if (breaks(c, w.step, w.own)) {
      smash(w, c);
      you.chomp = you.flash = 1;
      w.say(c.exit ? 'The cave is open! Swim in.' : 'Crystal broken!');
      continue;
    }
    p.x += (dx / d) * (reach - d);
    p.y += (dy / d) * (reach - d);
    if (c.hit.value > 0) continue;
    c.hit.value = 0.6;
    sound.play('knock');
    w.place.burst(w.lips.x, w.lips.y, c.color, 10, 3);
    w.say(c.need > NEVER ? 'Far too hard for you. Something bigger could break it.' : c.exit ? `The way out is behind this crystal. Grow to size ${c.need}, or find Strong jaws.` : `Too hard. Grow to size ${c.need}, or find Strong jaws.`);
  }
}

export function smash(w: World, c: World['doors'][number]): void {
  c.broken = true;
  c.mesh.visible = false;
  setLamp(c.lamp, 0, 0);
  w.place.burst(c.x, c.y, c.color, 130, 9, 1.7);
  sound.play('shatter');
  w.hold = 0.09;
  w.kick = 0.3;
  w.changed();
}

/** Seconds over which progress is judged, so shaking on the spot does not count as swimming. */
const PROGRESS_TIME = 0.15;
const NUDGE = 2.5;

/** Notices when rock holds you although the whole body fits a little further on, and helps you round the corner. */
function slip(w: World, p: { x: number; y: number }, fromX: number, fromY: number, r: number, dt: number): void {
  const { solid } = w.place.field;
  const l = w.wish.length();
  if (l < 0.5 || dt <= 0) return void (w.pinned = 0);
  const ax = w.wish.x / l;
  const ay = w.wish.y / l;
  const along = ((p.x - fromX) * ax + (p.y - fromY) * ay) / dt;
  w.progress += (along - w.progress) * Math.min(1, dt / PROGRESS_TIME);
  const held = w.progress < l * 0.3 && [0.8, 1.6, 2.4].some((k) => solid(p.x + ax * k, p.y + ay * k) > r);
  w.pinned = Math.max(0, Math.min(1, w.pinned + (held ? 4 : -0.8) * dt));
  if (w.pinned < 0.2) return;
  const side = solid(p.x + ax * 0.9 - ay * 0.8, p.y + ay * 0.9 + ax * 0.8) - solid(p.x + ax * 0.9 + ay * 0.8, p.y + ay * 0.9 - ax * 0.8);
  if (Math.abs(side) < 0.1) return;
  const step = Math.sign(side) * NUDGE * w.pinned * dt;
  p.x -= ay * step;
  p.y += ax * step;
}

/** Which way the nearest open water is, from a place on top of the rock. */
function toWater(w: World, x: number, r: number): number {
  const { left, right } = w.level.world;
  const wet = (at: number): boolean => at > left + 2 && at < right - 2 && w.place.field.solid(at, w.level.surface - 1) > r + ROOM;
  for (let d = 0.5; d < right - left; d += 0.5) {
    if (wet(x + d)) return 1;
    if (wet(x - d)) return -1;
  }
  return 1;
}

/** Out of the water: you fly in an arc, and can only lean a little to the side. */
function fly(w: World, dt: number): void {
  const { you, level } = w;
  const p = you.root.position;
  w.air += dt;
  you.v.y -= GRAVITY * dt;
  if (!w.flop) you.v.x += (w.wish.x - you.v.x) * Math.min(1, dt * AIR_STEERING);
  const fromX = p.x;
  const fromY = p.y;
  p.x += you.v.x * dt;
  p.y += you.v.y * dt;
  const r = bodyRadius(you.size);
  const { solid } = w.place.field;
  if (solid(p.x, p.y) < r) {
    const nx = solid(p.x + 0.2, p.y) - solid(p.x - 0.2, p.y);
    const ny = solid(p.x, p.y + 0.2) - solid(p.x, p.y - 0.2);
    unstick(w, p, 0, 0, r);
    const wedged = Math.hypot(p.x - fromX, p.y - fromY) < WEDGED * dt;
    if (wedged || ny > Math.abs(nx) * 0.5) {
      // On top of rock: hop to the nearest water, and keep to that way until you are in, so nobody gets stranded.
      w.flop ||= toWater(w, p.x, r);
      you.v.set(w.flop * HOP_ALONG, Math.max(you.v.y, HOP));
    } else {
      you.v.x = Math.sign(nx) * OFF_WALL;
      if (w.flop) w.flop = Math.sign(nx) || w.flop;
    }
  }
  if (p.y > level.surface - 0.5 || you.v.y > 0) return;
  w.air = w.flop = 0;
  w.place.splash(p.x, Math.min(1.3, 0.35 + Math.abs(you.v.y) * 0.05 + you.size * 0.3));
  sound.play('dive', { gain: 0.5 + Math.min(0.5, Math.abs(you.v.y) * 0.05), pitch: 1.2 - you.size * 0.25 });
  w.kick = Math.max(w.kick, 0.07);
  you.v.y *= 0.65;
}

/** At the surface a fast fish leaves the water; a slow one stops. */
function surface(w: World): void {
  const { you, level } = w;
  const p = you.root.position;
  if (p.y <= level.surface - 0.5) return;
  const up = level.sky === undefined ? 0 : leapSpeed(you.v.y, w.step);
  p.y = level.surface - 0.5;
  if (!up) {
    if (level.sky !== undefined) you.v.y = Math.min(0, you.v.y);
    return;
  }
  you.v.y = up;
  w.air = 0.001;
  sound.play('leap', { pitch: 1.2 - you.size * 0.25 });
  if (up > STRIKE_FROM) w.place.strike();
  w.place.splash(p.x, Math.min(1.2, 0.25 + up * 0.04 + you.size * 0.25));
}

export function swimYou(w: World, dt: number): void {
  const { you } = w;
  const p = you.root.position;
  const { left, right } = w.level.world;
  if (w.air > 0) {
    fly(w, dt);
    p.x = Math.max(left + 1.5, Math.min(right - 1.5, p.x));
    if (Math.abs(you.v.x) > 0.5) you.dir = Math.sign(you.v.x);
    pose(you, dt);
    return;
  }
  const fromX = p.x;
  const fromY = p.y;
  you.v.lerp(w.wish, Math.min(1, dt * 4));
  p.x += (you.v.x + current(w, you)) * dt;
  p.y += you.v.y * dt;
  surface(w);
  const r = bodyRadius(you.size);
  // The head leads where the body points, so a fish swimming up or down a shaft is narrow.
  const tilt = you.inner.rotation.z;
  unstick(w, p, you.dir * Math.cos(tilt) * you.size * 0.95, Math.sin(tilt) * you.size * 0.95, r * 0.75 - w.pinned * you.size * 1.5);
  unstick(w, p, 0, 0, r);
  slip(w, p, fromX, fromY, r, dt);
  p.x = Math.max(left + 1.5, Math.min(right - 1.5, p.x));
  if (Math.abs(you.v.x) > 0.5) you.dir = Math.sign(you.v.x);
  doors(w, you, r);
  pose(you, dt);
}
