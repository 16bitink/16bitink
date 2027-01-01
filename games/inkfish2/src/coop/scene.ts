/** What a level for friends adds to the picture: doors with two plates, tiny bubbles, shining pearls, the giant, the way out, and the bubbles round caught friends. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import { pose, type Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import { makePlate, type Plate } from '../engine/stone';
import { makeBubble, makeSeep, makePearl } from '../engine/things';
import type { Point } from '../levels/types';
import { iconPicture, makeIconBubble } from '../party/iconBubble';
import { makeTrack } from '../party/motion';
import { stepFor } from '../party/rules';
import { makeBeast } from '../play/giant';
import { setLamp, type World } from '../play/world';
import { GIANT_SIZE } from './giant';
import { goalLines } from './goalLines';
import { HINT_WIDE, type Hint, type TeamHint } from './hint';
import { makeBossScene } from './bossScene';
import { makeDuskScene } from './duskScene';
import { makeBudScene } from './budScene';
import { makeEelScene } from './eelScene';
import { makeForestScene } from './forestScene';
import { HELP_AFTER, helpFor, progressOf } from './help';
import { makeHuddleScene } from './huddleScene';
import { makeHuntScene } from './huntScene';
import { makeQuarryScene } from './quarryScene';
import { bossLeft } from './bossHealth';
import type { Hurt } from '../play/health';
import type { CoopGate, CoopLevel } from './levels';
import { makePuzzleScene } from './puzzleScene';
import { skillOf, type SkillId } from './skills';
import { LURED, SHELL_WIDE, type Load } from './carry';
import { GIANT_ONLY, PASS, PLATE_REACH } from './locks';
import { DIZZY, EXIT_WIDE, type TeamView } from './team';

/** Pictures of worked stone, which otherwise come with chapter 4. */
export const STONE = ['door', 'door_n', 'masonry', 'mosaic'] as const;
export function doorHint({ hold, plates, light, wall, herd, seed, key, boss, buds }: CoopGate, name = ''): string {
  if (light) return 'A stone door. The light has to reach the far lamp.';
  if (wall) return 'A stone door. It waits for the shells to be touched in the right order.';
  if (buds) return 'A stone door. It waits until all its night buds are awake.';
  if (herd?.follows) return 'A stone door. It waits until all the glowflies are home.';
  if (herd) return 'A stone door. It waits until all the little ones are home.';
  if (seed) return 'A stone door. It waits for the great seed in its nest.';
  if (key) return 'A stone door. Somebody has to bring its pearl.';
  if (boss) return `A stone door. It opens when the ${name} is free.`;
  if (hold) return 'A heavy door. It stays open only while a friend is at its plate.';
  return plates.length > 1 ? 'A stone door. Both its plates must glow at the same time.' : 'A stone door. A friend must touch its plate.';
}
const AQUA = '#46ffe8';
const GOLD = '#ffc85a';
const PINK = '#ff7fd0';
const PALE = '#a9f1ff';
/** Something that happens this near is worth shaking and sounding for. */
const NEAR = 16;
/** Radius of a shining pearl. */
const PEARL = 0.62;
/** You are told why a pearl does not come loose from this near. */
const AT_IT = 2.2;
/** Seconds a beaten giant can still be seen. */
const FLEES_FOR = 3;
const TELL_AGAIN = 5;
const GROWL_EVERY = 6;

export interface Mark { readonly at: Point; readonly color: string }
export interface Held { readonly fish: Fish; /** Seconds until the bubble pops by itself. */ readonly left: number }
export interface TeamScene {
  /** The last word on how the team is doing. */
  readonly now: TeamView | null;
  /** The giant, for everything that must not swim through it. */
  readonly giant: readonly { readonly fish: Fish }[];
  hear(v: TeamView, t: number): void;
  /** `show` is the moment on screen; `held` are the friends in bubbles, you too. */
  step(dt: number, t: number, show: number, held: readonly Held[]): void;
  /** The skill this friend has found. */
  skillOf(id: number): SkillId | null;
  /** How a friend is doing, when that matters more than their skill. */
  noteOf(id: number): string;
  dispose(): void;
  /** What still has to be done, for so many players. */
  goals(players: number): readonly string[];
  /** Where somebody should be now, for the signs in the sea. */
  hints(): readonly TeamHint[];
  /** Who shows how much health is left. */
  hurt(): readonly Hurt[];
  /** Places worth swimming to, for the small map. */
  marks(): readonly Mark[];
}
const skillIn = (v: TeamView, id: number): SkillId | null => v.skills.find((s) => s.id === id)?.skill ?? null;
interface Thing { readonly x: number; readonly y: number; readonly mesh: THREE.Mesh; readonly lamp: Lamp }

/** `me` is your own number; `nameOf` tells the others apart. */
export function makeTeamScene(w: World, level: CoopLevel, me: number, nameOf: (id: number) => string, others: () => ReadonlyMap<number, { readonly fish: Fish; readonly trap: number }>, ui: HTMLElement, prey: () => readonly { readonly fish: Fish }[]): TeamScene {
  const { place, you } = w;
  const { group } = place;
  const thing = (x: number, y: number, mesh: THREE.Mesh, color: string, power: number, halo: number): Thing => ({ x, y, mesh, lamp: place.lamp(x, y, 0.8, color, power, halo, { shine: 0.6, behind: 1.4 }) });
  const crystals = w.doors.filter((d) => d.look !== 'gate');
  const gates = w.doors.filter((d) => d.look === 'gate');
  const plates = (level.gates ?? []).flatMap((g, gate) => g.plates.map(([x, y]): Plate & { x: number; y: number; gate: number; lamp: Lamp } => ({ ...makePlate(group, x, y), x, y, gate, lamp: place.lamp(x, y, 0.3, AQUA, 1.8, 2, { shine: 0.5, behind: 1.6 }) })));
  /** The plates that wake a spring. One may be good for several. */
  const wakers = [...new Map((level.breaths ?? []).flatMap((b) => b.plates.map((p) => [p.join(), p] as const))).values()].map(([x, y]) => ({ ...makePlate(group, x, y), x, y, held: false, lamp: place.lamp(x, y, 0.3, AQUA, 1.8, 2, { shine: 0.5, behind: 1.6 }) }));
  const forest = makeForestScene(w, level, me);
  const buds = makeBudScene(w, level);
  const eels = makeEelScene(w);
  const puzzles = makePuzzleScene(w, level);
  const huddle = makeHuddleScene(w, level, me, ui, nameOf);
  /** Those the way out waits for, and those of doors. `to` is where one has to be carried. */
  const pearlOf = ([x, y]: Point, color: string, door: number, to: Point | undefined) => {
    const { mesh, lit } = makePearl(group, x, y, PEARL, color);
    return { ...thing(x, y, mesh, color, 3.4, 3.4), lit, color, door, to };
  };
  const own = level.keys ?? [];
  const keys = [...own.map((k) => pearlOf(k, GOLD, -1, level.shell)), ...(level.gates ?? []).flatMap((g, i) => (g.key ? [pearlOf(g.key, AQUA, i, [g.x, g.y])] : []))];
  const shell = level.shell && { ring: makeSeep(group, ...level.shell, SHELL_WIDE, AQUA), lamp: place.lamp(...level.shell, 0.6, AQUA, 2, 3, { shine: 0.5 }), at: level.shell };
  if (shell) shell.ring.open.value = 0.3;
  const pearls = level.pearls.map(([x, y]) => thing(x, y, makePearl(group, x, y, 0.34).mesh, '#fff0c8', 2.6, 2.4));
  const shrinkers = (level.shrinkers ?? []).map(([x, y]) => thing(x, y, makeBubble(group, 1, PINK, 1), PINK, 2.6, 2.8));
  const gifts = level.gifts.map(({ id, at: [x, y] }) => {
    const { color } = skillOf(id);
    const icon = iconPicture(skillOf(id).icon);
    return { ...thing(x, y, makeIconBubble(group, icon, color), color, 2.4, 2.6), id, icon };
  });
  const [ex, ey] = level.exit;
  const exit = makeSeep(group, ex, ey, EXIT_WIDE, GOLD);
  const exitLamp = place.lamp(ex, ey, 0.6, GOLD, 1.2, 3, { shine: 0.4 });
  // Around the light of a hunt a closed gate would look like the warm circle.
  exit.mesh.visible = !level.hunt;
  const beast = level.giant && makeBeast(place, GIANT_SIZE, ...level.giant.nest, level.boss && (level.boss.name === 'Duskmane' ? 'duskmane' : 'moonback'));
  const hunt = makeHuntScene(w, level, me, prey, beast, (id) => (id === me ? you : others().get(id)?.fish));
  const quarry = level.quarry && makeQuarryScene(w, level.quarry, me);
  const boss = beast && level.boss && (level.boss.name === 'Duskmane' ? makeDuskScene(w, beast) : makeBossScene(w, level, level.boss.lamps, beast));
  const track = makeTrack();
  const bubbles: THREE.Mesh[] = [];
  let now: TeamView | null = null;
  let toldIn = 0;
  let growlIn = 0;
  /** Seconds the giant still sees stars. */
  let dizzy = 0;

  const far = (q: { readonly x: number; readonly y: number }): number => Math.hypot(you.root.position.x - q.x, you.root.position.y - q.y);
  const giantAway = (q: { readonly x: number; readonly y: number; readonly door: number }): boolean => !now?.giant || q.door >= 0 || dizzy > 0 || Math.hypot(now.giant.x - q.x, now.giant.y - q.y) >= LURED;
  function taken(q: Thing, color: string): void {
    q.mesh.visible = false;
    setLamp(q.lamp, 0, 0);
    place.burst(q.mesh.position.x, q.mesh.position.y, color, 70, 6, 1.3);
    sound.play('pearl');
  }

  /** Where pearl `i` lies in the shell. */
  const bed = (i: number): { x: number; y: number } => ({ x: shell!.at[0] + (i - (own.length - 1) / 2) * 1.35, y: shell!.at[1] - 0.2 });
  /** A door nobody holds any more. Whoever is in its way is put on the side they were nearer to. */
  function shutAgain(g: (typeof gates)[number]): void {
    g.broken = false;
    setLamp(g.lamp, 1.6, 1.8);
    const p = you.root.position;
    if (far(g) < NEAR) w.say('Nobody is at the plate. The door shuts again.', 3);
    if (Math.hypot(p.x - g.x, p.y - g.y) < g.r + you.size) p.x = g.x + (p.x < g.x ? -1 : 1) * (g.r + you.size + 0.1);
  }
  /** Compares what is new with what was, so everything is shown and said once. */
  function hear(v: TeamView, t: number): void {
    const was = now;
    now = v;
    if (v.giant) track.push(t, v.giant);
    v.broken.forEach((on, i) => {
      const c = crystals[i];
      if (!on && c?.broken) {
        // The boss wakes up, and its crystals grow back.
        c.broken = false;
        c.mesh.visible = true;
        setLamp(c.lamp, 2.6, 2.8);
        place.burst(c.x, c.y, c.color, 60, 5, 1.2);
      }
      if (!on || !c || c.broken) return;
      c.broken = true;
      c.mesh.visible = false;
      setLamp(c.lamp, 0, 0);
      if (!was) return;
      place.burst(c.x, c.y, c.color, 130, 9, 1.7);
      if (far(c) < NEAR) sound.play('shatter');
      if (c.need > GIANT_ONLY) {
        dizzy = DIZZY;
        w.kick = Math.max(w.kick, 0.4);
      }
      if (level.hunt) return w.say('Crash! It sees stars. Bite its tail, all of you!', 3.5);
      if (!boss) w.say(c.need > GIANT_ONLY ? (own.some(([x, y]) => Math.hypot(x - c.x, y - c.y) < 1) ? 'Crash! The giant sees stars. Quick, take the pearl!' : 'Crash! The lid is broken, and light comes out of the deep.') : c.pair ? 'Both at once! The great crystal breaks.' : 'A friend broke a crystal!', 3);
    });
    v.gates.forEach((k, i) => {
      const g = gates[i];
      const { hold, plates: own } = level.gates![i]!;
      if (!g || (g.broken && !hold) || (hold && was && k === was.gates[i])) return;
      g.roll?.(k);
      if (k > 0 && was?.gates[i] === 0) {
        // The boss has the last word about its own door.
        if (!level.gates![i]!.boss) w.say(hold ? 'The door is open while somebody stays at its plate!' : own.length > 1 ? 'Both at once! The stone door rolls open.' : 'The stone door rolls open.', 3);
        sound.play('door');
      }
      if (k > 0 && far(g) < NEAR) w.kick = Math.max(w.kick, 0.05);
      if (k < PASS) {
        if (g.broken) shutAgain(g);
        return;
      }
      g.broken = true;
      setLamp(g.lamp, 0, 0);
    });
    v.plates.forEach((on, i) => {
      const b = plates[i];
      if (!b || on === (was?.plates[i] ?? false)) return;
      b.lamp.color.set(on ? GOLD : AQUA);
      setLamp(b.lamp, on ? 2 : 1.8, 2);
      if (!on || !was) return;
      place.ring(b.x, b.y, GOLD, 3.4);
      place.burst(b.x, b.y, GOLD, 50, 6, 1.2);
      // The last plate opens the door, and the door has a sound of its own.
      if (v.gates[b.gate]! > 0 || level.gates![b.gate]!.hold || plates.every((o, k) => o.gate !== b.gate || v.plates[k])) return;
      sound.play('lantern');
      w.say(far(b) < AT_IT + you.size ? 'Stay here! A friend must touch the other plate.' : 'A plate glows! Go to the other one.', 3.5);
    });
    v.loads.forEach(({ by }, i) => {
      const had = was?.loads[i]?.by ?? null;
      if (!was || by === had) return;
      const at = keys[i]!.mesh.position;
      if (by === null) return void (v.keys[i] || w.say('A shining pearl was dropped. Pick it up again!', 3));
      place.burst(at.x, at.y, keys[i]!.color, 50, 5, 1.1);
      sound.play('pearl');
      w.say(by === me ? (keys[i]!.door < 0 ? 'You carry a shining pearl. Take it to the shell!' : 'You have the pearl of a door. Take it there!') : `${nameOf(by)} carries a shining pearl. Look after them!`, 3.5);
    });
    v.keys.forEach((on, i) => {
      if (!on || was?.keys[i] || !keys[i]) return;
      if (keys[i].door >= 0) return taken(keys[i], AQUA);
      if (shell) {
        // It stays in the shell for all to see.
        const { x, y } = bed(i);
        keys[i].mesh.position.set(x, y, 0.4);
        place.ring(...shell.at, GOLD, 4);
        if (was) sound.play('pearl', { pitch: 1.25 });
        const left = v.keys.slice(0, own.length).filter((k) => !k).length;
        if (was) w.say(left ? `Home! ${left} more to bring.` : 'All the pearls are home!', 3);
        return;
      }
      taken(keys[i], GOLD);
      const left = v.keys.slice(0, own.length).filter((k) => !k).length;
      if (was) w.say(left ? `A shining pearl! ${left} to go. The giant is angry!` : 'That was the last shining pearl!', 3);
    });
    v.pearls.forEach((on, i) => {
      if (!on || was?.pearls[i] || !pearls[i]) return;
      taken(pearls[i], '#fff0c8');
      if (was) w.say('The team found a hidden pearl!');
    });
    v.shrinkers.forEach((on, i) => {
      const s = shrinkers[i];
      if (!s || on === s.mesh.visible) return;
      s.mesh.visible = on;
      setLamp(s.lamp, on ? 2.6 : 0, on ? 2.8 : 0);
      if (!on) place.burst(s.x, s.y, PINK, 60, 6, 1.1);
    });
    puzzles.hear(v, was);
    forest.hear(v, was);
    buds.hear(v, was);
    eels.hear(v, was);
    huddle.hear(v, was);
    hunt.hear(v, was);
    quarry?.hear(v, was, t);
    boss?.hear(v, was);
    v.gifts.forEach((on, i) => {
      const g = gifts[i];
      if (!g || on === g.mesh.visible) return;
      g.mesh.visible = on;
      setLamp(g.lamp, on ? 2.4 : 0, on ? 2.6 : 0);
      place.burst(g.x, g.y, skillOf(g.id).color, 50, 5, 1.1);
    });
    for (const { id, skill } of v.skills) {
      if (!was || skillIn(was, id) === skill) continue;
      if (id !== me) w.say(`${nameOf(id)} has ${skillOf(skill).name}.`);
      else {
        sound.play('pearl', { pitch: 1.25 });
        w.say(skillOf(skill).text, 3.5);
      }
    }
    if (v.open && was && !was.open) {
      place.ring(ex, ey, GOLD, 6);
      sound.play('win');
      w.say(boss ? `The ${level.boss!.name} is free! It opens the way out. Swim to the bubbles, all of you.` : 'The way out is open! Swim to the bubbles, all of you.', 5);
    }
    exit.open.value = v.open ? 0.42 : 0.12;
    exit.mesh.visible = v.open || !level.hunt;
    setLamp(exitLamp, v.open ? 2 : 1, v.open ? 3.4 : 2.4);
  }
  /** A plate glows while its springs blow, and says so to whoever stays there. */
  function tendWaker(b: (typeof wakers)[number], dt: number): void {
    const on = [you, ...[...others().values()].map((o) => o.fish)].some((f) => Math.hypot(f.root.position.x - b.x, f.root.position.y - b.y) < PLATE_REACH + f.size);
    if (on !== b.held) {
      b.held = on;
      b.lamp.color.set(on ? GOLD : AQUA);
      if (on) place.ring(b.x, b.y, GOLD, 3.4);
      if (on && far(b) < AT_IT + you.size) w.say('Stay here! A spring blows for your friend.', 3.5);
    }
    b.lit.value += ((on ? 1 : 0) - b.lit.value) * Math.min(1, dt * 6);
  }
  /** A pearl swims along just over the fish that has it, or lies where it was dropped. */
  function carry(k: (typeof keys)[number], { by, x, y }: Load, t: number): void {
    const fish = by === null ? undefined : by === me ? you : others().get(by)?.fish;
    const p = fish?.root.position;
    k.mesh.position.set(p?.x ?? x, p && fish ? p.y + fish.size * 0.8 + PEARL : y + Math.sin(t * 2) * 0.1, 0.8);
    k.lit.value = 1;
    k.lamp.p.set(k.mesh.position.x, k.mesh.position.y, 1.2);
    k.lamp.power = 3.4;
  }
  /** Signs in the sea. The doors only get them once the team gets nowhere. */
  let hints: readonly TeamHint[] = [];
  let stuckFor = 0;
  let progress = '';
  function doorHints(dt: number): readonly Hint[] {
    if (!now) return [];
    const shut = (level.gates ?? []).some((g, i) => !g.hold && now!.gates[i]! < PASS);
    const pair = level.crystals.some((c, i) => c.pair && !now!.broken[i]);
    if (now.open && !shut && !pair) return [{ x: ex, y: ey, text: 'This way out' }];
    const at = progressOf(now);
    stuckFor = at === progress ? stuckFor + dt : 0;
    progress = at;
    return stuckFor < HELP_AFTER ? [] : helpFor(level, now);
  }
  function tendHints(dt: number, crew: readonly { readonly id: number; readonly fish: Fish }[]): void {
    if (level.hunt) {
      const warm = huddle.hints(now, crew);
      return void (hints = you.root.visible ? (warm.length ? warm : [...hunt.hints(now), ...(quarry?.hints() ?? [])].slice(0, 1)) : []);
    }
    const door = (level.gates ?? []).findIndex((_, k) => !gates[k]?.broken);
    const all = door >= 0 && level.gates![door]!.boss ? (boss?.hints?.(now) ?? []) : doorHints(dt);
    hints = all.map((h) => {
      const there = crew.filter(({ fish: { root: { position: p }, size } }) => Math.hypot(p.x - h.x, p.y - h.y) < HINT_WIDE + size);
      return { ...h, taken: there.length > 0, yours: there.some((c) => c.id === me) };
    });
  }
  /** A giant that lost its hunt swims off into the deep, and is gone. */
  let gone = 0;
  function flee(beast: Fish, dt: number): void {
    gone += dt;
    beast.root.visible = gone < FLEES_FOR;
    if (!beast.root.visible) return void (beast.lamp && setLamp(beast.lamp, 0, 0), beast.root.position.set(0, 999, 0));
    beast.v.set(beast.dir * 16, -2);
    beast.root.position.x += beast.v.x * dt;
    beast.root.position.y += beast.v.y * dt;
    beast.root.position.z -= dt * 4;
    beast.want = 0;
    pose(beast, dt);
  }
  function stepGiant(dt: number, show: number): void {
    const at = track.at(show);
    if (beast && level.hunt && now && !now.giant) return flee(beast, dt);
    if (!beast || !at || !now?.giant) return;
    const { dir, facing, want, after } = now.giant;
    beast.root.position.set(at.x, at.y, 0);
    beast.v.set(at.vx, at.vy);
    [beast.dir, beast.facing, beast.want] = [dir, facing, want];
    pose(beast, dt);
    if (beast.lamp) setLamp(beast.lamp, now.boss?.mood === 'free' ? 6 : after === null ? 2 : 3.4, now.boss?.mood === 'free' ? 9 : after === null ? 3.6 : 5);
    if (after === null || (growlIn -= dt) > 0) return;
    growlIn = GROWL_EVERY;
    if (far(at) < NEAR * 1.6) sound.play('growl');
  }
  return {
    get now() {
      return now;
    },
    giant: beast ? [{ fish: beast }] : [],
    hear,
    step(dt, t, show, held) {
      stepGiant(dt, show);
      toldIn -= dt;
      dizzy -= dt;
      const still = new Set(held.map((h) => h.fish));
      const crew = [{ id: me, fish: you }, ...[...others()].map(([id, { fish }]) => ({ id, fish }))].filter((c) => !still.has(c.fish));
      const shiners = crew.map(({ id, fish: { root } }) => ({ id, x: root.position.x, y: root.position.y, mirror: now !== null && skillIn(now, id) === 'mirror' }));
      puzzles.step(dt, t, shiners, now);
      forest.step(dt, t, shiners, now);
      eels.step(dt, crew.map(({ id, fish: { root } }) => ({ x: root.position.x, y: root.position.y, mine: id === me, sweet: now !== null && skillIn(now, id) === 'lure' })), now);
      buds.step(dt, t, crew.map(({ id, fish: { root } }) => ({ x: root.position.x, y: root.position.y, mine: id === me, lantern: now !== null && skillIn(now, id) === 'lantern' })), now);
      huddle.step(dt, t, crew, now);
      hunt.step(dt);
      quarry?.step(dt, t, show, crew);
      for (const b of wakers) tendWaker(b, dt);
      boss?.step(dt, t, shiners, now);
      tendHints(dt, crew);
      plates.forEach((b, i) => (b.lit.value += ((now?.plates[i] ? 1 : 0) - b.lit.value) * Math.min(1, dt * 6)));
      for (const s of shrinkers) s.mesh.position.set(s.x, s.y + Math.sin(t * 1.6 + s.x) * 0.16, 0.7);
      const mine = now && skillIn(now, me);
      for (const g of gifts) {
        g.mesh.position.set(g.x, g.y + Math.sin(t * 1.6 + g.x) * 0.16, 0.7);
        if (!mine || !g.mesh.visible || toldIn > 0 || far(g) > AT_IT + you.size) continue;
        toldIn = TELL_AGAIN;
        w.say(`Stay here to swap ${skillOf(mine).name} for ${skillOf(g.id).name}.`, 2);
      }
      keys.forEach((k, i) => {
        const load = now?.loads[i];
        if (now?.keys[i]) {
          if (shell) setLamp(k.lamp, 2, 2);
          return;
        }
        const moved = load !== undefined && (load.by !== null || Math.hypot(load.x - k.x, load.y - k.y) > 0.5);
        if (load && moved) return carry(k, load, t);
        const loose = giantAway(k);
        k.lit.value += ((loose ? 1 : 0.35) - k.lit.value) * Math.min(1, dt * 4);
        k.lamp.power = loose ? 3.4 + Math.sin(t * 5) * 0.8 : 1;
        k.mesh.position.y = k.y + Math.sin(t * 2 + i) * 0.1;
        if (loose || toldIn > 0 || far(k) > AT_IT + you.size) return;
        toldIn = TELL_AGAIN;
        w.say('The giant is too close. Somebody must lead it away!', 3);
      });
      for (let i = 0; i < Math.max(held.length, bubbles.length); i++) {
        const h = held[i];
        const m = (bubbles[i] ??= makeBubble(group, 1, PALE));
        m.visible = h !== undefined;
        if (!h) continue;
        const p = h.fish.root.position;
        // It shivers just before it pops.
        const shake = h.left < 3 ? Math.sin(t * 40) * 0.05 : 0;
        m.position.set(p.x + shake, p.y, 0.9);
        m.scale.setScalar(h.fish.shown * 1.75 + 0.5);
      }
    },
    hints: () => hints,
    hurt: () => (beast && level.boss && now?.boss ? [{ fish: beast, left: bossLeft(now.boss, level.boss.name) }] : hunt.hurt(now)),
    skillOf: (id) => (now ? skillIn(now, id) : null),
    noteOf: (id) => huddle.noteOf(now, id),
    dispose() {
      huddle.dispose();
      gifts.forEach((g) => g.icon.dispose());
    },
    goals: (players) => (now ? goalLines(level, now, players) : []),
    marks: () => [
      ...plates.flatMap((b, i): Mark[] => (gates[b.gate]?.broken && !level.gates![b.gate]!.hold ? [] : [{ at: [b.x, b.y], color: now?.plates[i] ? GOLD : AQUA }])),
      ...puzzles.marks(now),
      ...forest.marks(now),
      ...huddle.marks(),
      ...hunt.marks(now),
      ...(quarry?.marks() ?? []),
      ...buds.marks(now),
      ...wakers.map((b): Mark => ({ at: [b.x, b.y], color: b.held ? GOLD : AQUA })),
      ...(boss?.marks(now) ?? []),
      ...hints.map((h): Mark => ({ at: [h.x, h.y], color: h.taken ? GOLD : AQUA })),
      ...crystals.filter((c) => !c.broken).map((c): Mark => ({ at: [c.x, c.y], color: c.color })),
      ...shrinkers.filter((s) => s.mesh.visible).map((s): Mark => ({ at: [s.x, s.y], color: PINK })),
      ...gifts.filter((g) => g.mesh.visible).map((g): Mark => ({ at: [g.x, g.y], color: skillOf(g.id).color })),
      ...keys.filter((k, i) => k.mesh.visible && !now?.keys[i]).map((k): Mark => ({ at: [k.mesh.position.x, k.mesh.position.y], color: k.color })),
      ...(shell ? [{ at: shell.at, color: '#ffffff' }] : []),
      ...(now?.giant ? [{ at: [now.giant.x, now.giant.y] as Point, color: now.boss?.mood === 'free' ? '#b98bff' : '#ff5a1c' }] : []),
      ...(now?.open ? [{ at: level.exit, color: '#ffffff' }] : []),
    ],
  };
}
