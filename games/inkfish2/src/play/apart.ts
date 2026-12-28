/** No fish swims through another: after everybody has moved, those that touch are moved apart. */
import type { Fish } from '../engine/fish';
import { apart, bodyOf, JAWS, yields, type Body } from '../logic/bodies';
import { asideAfter, getsNowhere } from '../logic/aside';
import type { Giant } from './giant';
import { keepOut, unstick, type World } from './world';

/** You steer, the others only drift: you push harder than your size, so a sleepy fish cannot block a narrow way. */
const DRIVE = 1.6;
/** At most so far a frame somebody of the story moves you, so you never jump. */
const SOFT = 0.3;
/** An eel is a slim fish. */
const SLIM = 0.6;

export const bodyFor = (f: Fish, front?: number, girth = 1): Body => bodyOf(f.root.position, f.dir, f.inner.rotation.z, f.size * girth, front);
const swims = (f: Fish & { away?: number }): boolean => f.caught === null && (f.away ?? 0) <= 0;
const move = (f: Fish, by: { x: number; y: number }, share: number): void => {
  f.root.position.x += by.x * share;
  f.root.position.y += by.y * share;
};
/** Two fish that both give way. True when they touched. */
function part(a: Fish, b: Fish, frontA?: number, frontB?: number, push = 1): boolean {
  const by = apart(bodyFor(a, frontA), bodyFor(b, frontB));
  if (!by) return false;
  const share = yields(a.size * push, b.size);
  move(a, by, share);
  move(b, by, share - 1);
  return true;
}
/** You stop at something as heavy as you: what is left of your speed is along it. */
function graze(f: Fish, by: { x: number; y: number }): void {
  const d = Math.hypot(by.x, by.y) || 1;
  const into = (f.v.x * by.x + f.v.y * by.y) / d;
  if (into >= 0) return;
  f.v.x -= (into * by.x) / d;
  f.v.y -= (into * by.y) / d;
}

/** Another body pushes you by this much. With rock behind you, you slip past instead: nobody can be held against a wall. Then it is false. */
export function shove(w: World, by: { readonly x: number; readonly y: number }, stops = true): boolean {
  const p = w.you.root.position;
  const { x, y } = p;
  p.x += by.x;
  p.y = Math.min(p.y + by.y, w.level.surface - 0.5);
  unstick(w, p, 0, 0, w.you.size * 0.7);
  const got = (p.x - x) * by.x + (p.y - y) * by.y;
  if (got < (by.x ** 2 + by.y ** 2) * 0.5) {
    p.set(x, y, 0);
    return false;
  }
  if (stops) graze(w.you, by);
  return true;
}

/** How fast you really get where you steer, once everybody has pushed everybody. */
function measure(w: World, dt: number): void {
  const { x, y } = w.you.root.position;
  const l = w.wish.length();
  const along = dt > 0 && l > 0 ? ((x - w.was.x) * w.wish.x + (y - w.was.y) * w.wish.y) / l / dt : 0;
  w.headway += (along - w.headway) * Math.min(1, dt / 0.2);
  w.was.set(x, y);
}

export function keepApart(w: World, giant: Giant | undefined, dt: number): void {
  measure(w, dt);
  const { you } = w;
  const prey = w.shoal.filter(swims);
  const hunters = w.predators.filter(swims);
  const rest = (f: Fish): void => unstick(w, f.root.position, 0, 0, 0.2 + f.size * 0.7);
  prey.forEach((f, i) => {
    let touched = false;
    for (let k = i + 1; k < prey.length; k++) touched = part(f, prey[k]!) || touched;
    for (const h of hunters) touched = part(f, h, undefined, JAWS) || touched;
    if (touched) rest(f);
  });
  hunters.forEach((h, i) => {
    let touched = false;
    for (let k = i + 1; k < hunters.length; k++) touched = part(h, hunters[k]!) || touched;
    if (touched) keepOut(w, h);
  });
  const firm = w.firm?.() ?? [];
  for (const b of firm) for (const f of prey) {
    const by = apart(bodyFor(f), b);
    if (!by) continue;
    move(f, by, 1);
    rest(f);
  }
  // In the air or on the ice you are out of their way.
  if (w.air > 0 || w.iced) return;
  const stopped = getsNowhere(w.wish.length(), w.headway);
  for (const f of prey) {
    const touched = f.aside.gives <= 0 && part(you, f, undefined, undefined, DRIVE);
    if (touched) rest(f);
    f.aside = asideAfter(f.aside, dt, touched && stopped);
  }
  for (const h of hunters) {
    const by = apart(bodyFor(you), bodyFor(h, JAWS));
    if (!by) continue;
    const share = yields(you.size * DRIVE, h.size);
    move(h, by, share - 1);
    keepOut(w, h);
    shove(w, { x: by.x * share, y: by.y * share }, h.size > you.size * 0.8);
  }
  // These do not give way at all. A frozen giant is a block of ice with its own edge.
  for (const b of firm) {
    const by = apart(bodyFor(you), b);
    if (!by) continue;
    const far = Math.hypot(by.x, by.y);
    const k = Math.min(1, SOFT / far);
    // They stand on the ground, so there is always water above them.
    if (!shove(w, { x: by.x * k, y: by.y * k })) shove(w, { x: 0, y: far * k });
  }
  const heavy = [...w.eels.filter((e) => e.root.visible).map((e) => bodyFor(e, undefined, SLIM)), ...(giant?.fish.root.visible && !giant.frozen ? [bodyFor(giant.fish, JAWS)] : [])];
  for (const b of heavy) {
    const by = apart(bodyFor(you), b);
    if (by) shove(w, by);
  }
}
