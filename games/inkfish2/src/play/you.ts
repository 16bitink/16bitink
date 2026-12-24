import { pose, type Fish } from '../engine/fish';
import { currentAt } from '../levels/field';
import { bodyRadius, breaks, pushOn } from '../logic/growth';
import { setLamp, unstick, type World } from './world';

const DASH_SPEED = 11;
const DASH_WAIT = 2.4;
/** Crystals this hard are not for you at any size. */
const NEVER = 9;

export function dash(w: World): void {
  if (w.dash > 0 || !w.steering) return;
  const { you } = w;
  const l = w.wish.length();
  w.dash = DASH_WAIT / (1 + w.own.fins * 0.5);
  you.v.x += (l > 0.01 ? w.wish.x / l : you.dir) * DASH_SPEED;
  you.v.y += (l > 0.01 ? w.wish.y / l : 0) * DASH_SPEED;
  you.flash = Math.max(you.flash, 0.5);
  w.place.burst(you.root.position.x, you.root.position.y, '#46d9ff', 14, 3);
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
      w.say('Crystal broken!');
      continue;
    }
    p.x += (dx / d) * (reach - d);
    p.y += (dy / d) * (reach - d);
    if (c.hit.value > 0) continue;
    c.hit.value = 0.6;
    w.place.burst(w.lips.x, w.lips.y, c.color, 10, 3);
    w.say(c.need > NEVER ? 'Far too hard for you. Something bigger could break it.' : `Too hard. Grow to size ${c.need}, or find Strong jaws.`);
  }
}

export function smash(w: World, c: World['doors'][number]): void {
  c.broken = true;
  c.mesh.visible = false;
  setLamp(c.lamp, 0, 0);
  w.place.burst(c.x, c.y, c.color, 130, 9, 1.7);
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

export function swimYou(w: World, dt: number): void {
  const { you } = w;
  const p = you.root.position;
  const { left, right } = w.level.world;
  const fromX = p.x;
  const fromY = p.y;
  you.v.lerp(w.wish, Math.min(1, dt * 4));
  p.x += (you.v.x + current(w, you)) * dt;
  p.y = Math.min(w.level.surface - 0.5, p.y + you.v.y * dt);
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
