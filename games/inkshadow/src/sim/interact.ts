import { DESK, POTION, px, SHAPING } from './constants';
import { maxHpFor } from './body';
import { mossAdvice } from './goals';
import { itemName, rollItem } from './items';
import { centerX, overlap } from './physics';
import { withGoal, withMossLesson, withMossMet, withScene, withShaping, withSpell } from './progress';
import type { Input, Item, Pickup, Thing, World } from './state';
import { emit, newId } from './world';

const REACH = px(30);

/** The thing Flint stands at (Moss, a desk, the circle, a chest, the wall), if any. */
export function thingInReach(w: World): Thing | null {
  const b = w.flint.body;
  return (
    w.things.find((t) => t.kind !== 'pool' && Math.abs(t.x - centerX(b)) < REACH && Math.abs(t.y - (b.y + b.h)) < px(36) && (!t.used || t.kind === 'moss' || t.kind === 'inscription' || t.kind === 'desk')) ?? null
  );
}

/** E with no pool in reach: use what is here. Returns false when there is nothing. */
export function interact(w: World): boolean {
  const item = w.pickups.find((p) => p.item && overlap(pickBox(p), w.flint.body));
  if (item?.item) {
    equip(w, item.item, item);
    return true;
  }
  const t = thingInReach(w);
  if (!t) return false;
  USE[t.kind](w, t);
  return true;
}

const USE: Readonly<Record<Thing['kind'], (w: World, t: Thing) => void>> = {
  chest: openChest,
  secret: openChest,
  desk: useDesk,
  circle: startCircle,
  moss: talkMoss,
  inscription: readWall,
  pool: () => undefined,
};

function openChest(w: World, t: Thing): void {
  if (t.used) return;
  t.used = true;
  const depth = w.layout.rooms[t.room]?.depth ?? 0;
  w.pickups.push({ id: newId(w), x: t.x, y: t.y, item: rollItem(w.rng, depth, t.kind === 'secret' ? 1 : 0), heal: 0, lock: 0.4 });
}

function useDesk(w: World, t: Thing): void {
  const f = w.flint;
  if (f.scroll?.def === 'ward' && !w.profile.spellsKnown.includes('ward')) {
    f.study = DESK.studyTime;
    emit(w, { type: 'toast', text: 'Studying the Ward scroll…' });
    return;
  }
  if (t.used) {
    emit(w, { type: 'toast', text: 'The desk has nothing more for you this loop.' });
    return;
  }
  t.used = true;
  f.potions = POTION.charges;
  emit(w, { type: 'toast', text: 'Potions refilled' });
}

/** The study channel: 6 s at the desk; a foe walking in breaks it. */
export function stepStudy(w: World, dt: number): void {
  const f = w.flint;
  if (f.study <= 0) return;
  if (w.foes.some((fo) => fo.hp > 0 && fo.awake && !fo.ally && fo.room === w.room)) {
    f.study = 0;
    emit(w, { type: 'toast', text: 'Your study is broken' });
    return;
  }
  f.study -= dt;
  if (f.study > 0) return;
  f.study = 0;
  f.scroll = null;
  w.profile = withSpell(w.profile, 'ward');
  emit(w, { type: 'toast', text: 'Learned Ward: it stays with you now' });
}

function startCircle(w: World, t: Thing): void {
  if (t.used) return;
  t.used = true;
  w.circle = { t: 0, inside: 0, beadX: 0, beadY: 0, ringX: 0, ringY: 0 };
}

export const CIRCLE = { ringR: px(14), bead: px(70), bound: px(60) } as const;

/** Keep the mana bead inside the moving ring for 20 s: up to 15 Shaping xp. */
export function stepCircle(w: World, input: Input, dt: number): void {
  const c = w.circle;
  if (!c) return;
  c.t += dt;
  c.ringX = px(40) * Math.sin(c.t * 1.3) + px(18) * Math.sin(c.t * 2.9);
  c.ringY = px(28) * Math.sin(c.t * 1.7 + 1);
  const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  c.beadX = clamp(c.beadX + dx * CIRCLE.bead * dt, CIRCLE.bound);
  c.beadY = clamp(c.beadY + dy * CIRCLE.bead * dt, CIRCLE.bound);
  if (Math.hypot(c.beadX - c.ringX, c.beadY - c.ringY) < CIRCLE.ringR) c.inside += dt;
  if (c.t < SHAPING.circleTime) return;
  const xp = Math.round((SHAPING.circleMax * c.inside) / SHAPING.circleTime);
  w.profile = withShaping(w.profile, xp);
  emit(w, { type: 'toast', text: `Practice done: Shaping +${xp} xp` });
  w.circle = null;
}

const clamp = (v: number, m: number): number => Math.max(-m, Math.min(m, v));

function talkMoss(w: World): void {
  let p = w.profile;
  if (!p.prisoners.moss.met) {
    p = withGoal(withSpell(withMossLesson(withMossMet(p), 'glow'), 'glow'), 'moss');
    if (!p.scenesSeen.includes('mossFirst')) {
      p = withScene(p, 'mossFirst');
      emit(w, { type: 'scene', id: 'mossFirst' });
    }
    w.profile = p;
    emit(w, { type: 'goal', id: 'moss' });
    emit(w, { type: 'toast', text: 'Learned Glow' });
    return;
  }
  emit(w, { type: 'say', who: 'moss', text: mossAdvice(p, w.mossVisits + p.loopCount) });
  w.mossVisits += 1;
}

function readWall(w: World): void {
  if (w.profile.spellsKnown.includes('call')) return emit(w, { type: 'toast', text: 'You know these words already.' });
  if (w.glow <= 0) return emit(w, { type: 'toast', text: 'Something is carved here, but it is too dark to read.' });
  w.profile = withGoal(withSpell(w.profile, 'call'), 'call');
  emit(w, { type: 'goal', id: 'call' });
  emit(w, { type: 'toast', text: 'Learned Call: E at a shadow pool' });
}

const pickBox = (p: Pickup): { x: number; y: number; w: number; h: number } => ({ x: p.x - px(8), y: p.y - px(14), w: px(16), h: px(14) });

function current(w: World, item: Item): Item | null {
  const f = w.flint;
  return item.slot === 'wand' ? f.wand : item.slot === 'robe' ? f.robe : item.slot === 'charm' ? f.charm : f.scroll;
}

/** Walking over: heal drops, and items that are better than what Flint carries. */
export function stepPickups(w: World, dt: number): void {
  const f = w.flint;
  for (const p of w.pickups) {
    p.lock -= dt;
    if (p.lock > 0 || !overlap(pickBox(p), f.body)) continue;
    if (!p.item) {
      f.hp = Math.min(f.maxHp, f.hp + p.heal);
      p.lock = 1e9;
      continue;
    }
    const cur = current(w, p.item);
    if (!cur || p.item.rarity > cur.rarity) equip(w, p.item, p);
  }
  w.pickups = w.pickups.filter((p) => p.lock < 1e8);
}

function equip(w: World, item: Item, from: Pickup): void {
  const f = w.flint;
  const old = current(w, item);
  from.lock = 1e9;
  if (item.slot === 'wand') f.wand = item;
  else if (item.slot === 'robe') f.robe = item;
  else if (item.slot === 'charm') f.charm = item;
  else f.scroll = item;
  const max = maxHpFor(f);
  f.hp = Math.max(1, Math.min(max, f.hp + (max - f.maxHp)));
  f.maxHp = max;
  if (old) w.pickups.push({ id: newId(w), x: from.x, y: from.y, item: old, heal: 0, lock: 1.5 });
  emit(w, { type: 'toast', text: itemName(item) });
}
