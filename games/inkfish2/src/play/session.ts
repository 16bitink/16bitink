import * as THREE from 'three';
import { sound } from '../audio/sound';
import { makeFish, mouthAt, pose, PREY_COLORS } from '../engine/fish';
import { createPlace, type Place } from '../engine/place';
import type { Stage } from '../engine/stage';
import { makeStoneDoor } from '../engine/stone';
import { makeCrystal, makeCrystalStar, makeKnot, makePearl, makeSpring } from '../engine/things';
import { floorBelow } from '../levels/field';
import type { LevelDef, Point } from '../levels/types';
import { IN_PLACE } from '../logic/aside';
import { CALM as UNAFRAID } from '../logic/flee';
import { ABILITIES, deal, fresh, take, type AbilityId } from '../logic/evolve';
import { margins, standAt } from '../logic/view';
import { pointsFor, sizeOf } from '../logic/growth';
import { SLEEPING } from '../logic/statue';
import { LIMP } from '../logic/sting';
import { missionOf } from '../logic/mission';
import { showCards } from '../ui/cards';
import { makeChart } from '../ui/chart';
import { button, el, isTouch } from '../ui/dom';
import { makeGuide } from '../ui/guide';
import { makeHud } from '../ui/hud';
import { showLost, showPause } from '../ui/panels';
import { keepApart } from './apart';
import { drawIn, drift, gain, placePrey, seek } from './food';
import { makeCold } from './cold';
import { makeCrabs } from './crabs';
import { makeControls } from './controls';
import { makeEel } from './eel';
import { makeFlyers } from './flyers';
import { makeRaiders } from './raiders';
import { makeSecrets } from './secrets';
import { makePasserBy } from './giant';
import { isWon, makeGoal } from './goals';
import { makeHelper } from './helper';
import { piecesOf } from './ice';
import { makeFrost, makeIcicles } from './icicles';
import { haloOf, hunt } from './predators';
import { sign } from './sign';
import { makeStingers } from './stingers';
import { makeBlockDoors } from './warden';
import { ABILITY_TINT, HEARTS, isFull, maxHearts, setLamp, speedOf, type Door, type PearlThing, type Predator, type Prey, type World } from './world';
import { canDash, dash, dashCharge, swimYou } from './you';

export interface Session {
  readonly world: World;
  /** Time spent swimming here. */
  readonly seconds: number;
  frame(real: number, t: number): void;
  /** True while a card panel is up or before the start. */
  paused: boolean;
  pick(id: AbilityId): void;
  steerTo(x: number, y: number): void;
  dispose(): void;
}
export interface SessionEvents {
  /** The goal is met, or another pearl was found after that: time to save. */
  finished(pearls: readonly number[]): void;
  /** Asks what to do next. `stay` closes the question and plays on. */
  ask(stay: () => void): void;
  /** The last life is gone. */
  lost(): void;
  map(): void;
  again(): void;
  /** The level is over for this visit, won or not. */
  left(): void;
}

const SHOAL = 18;
/** How fast the water rises, units a second. */
const FLOOD_SPEED = 1.7;
const RESUME_SAFE = 1;
/** The last bite plays this long, at this part of the usual speed. */
const LAST_BITE = 0.9;
const LAST_BITE_SPEED = 0.35;
/** Seconds until the Warm heart brings a life back. */
const MEND = 25;
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EXIT_COLOR = '#ffab14';
const GATE_COLOR = '#5ff0e0';
const KNOT_COLOR = '#ff9a2a';
const CRYSTAL_COLORS = ['#46e6ff', '#ff5fc8', '#a58bff', '#6dffc0'] as const;

function makeDoors(place: Place, level: LevelDef): Door[] {
  const free = (x: number, y: number): boolean => place.field.solid(x, y) > 0.2;
  return level.crystals.map((c, i) => {
    // Too hard for you at any size: something bigger has to break it.
    const knot = c.need > 9 && place.biome.rock.side === 'bark';
    const color = c.exit ? EXIT_COLOR : knot ? KNOT_COLOR : CRYSTAL_COLORS[i % 4]!;
    const reach = c.r * 1.5;
    const sideways = free(c.x - reach, c.y) || free(c.x + reach, c.y);
    const upright = free(c.x, c.y - reach) || free(c.x, c.y + reach);
    const made = knot ? makeKnot(place.group, c, place.biome.rock.side, color, place.rnd) : sideways && upright && c.need > 9 ? makeCrystalStar(place.group, c, color, place.rnd) : makeCrystal(place.group, c, sideways, color, place.rnd);
    return { ...c, color, look: knot ? 'knot' : 'crystal', mesh: made.mesh, hit: made.hit, lamp: place.lamp(c.x, c.y, 0.8, color, 2.6, 2.8, { shine: 0.5 }), broken: false };
  });
}
/** Round stone doors. Each rolls into the thicker rock beside its passage. */
function makeGates(place: Place, level: LevelDef): Door[] {
  const { solid } = place.field;
  return (level.gates ?? []).map(({ x, y, r }): Door => {
    const across = Math.max(solid(x - r * 1.5, y), solid(x + r * 1.5, y)) > Math.max(solid(x, y - r * 1.5), solid(x, y + r * 1.5));
    const deep = r * 2.2;
    const [ux, uy] = across ? [0, solid(x, y + deep) < solid(x, y - deep) ? 1 : -1] : [solid(x + deep, y) < solid(x - deep, y) ? 1 : -1, 0];
    const { root, hit, roll } = makeStoneDoor(place.group, x, y, r, ux, uy);
    return { x, y, r, need: Infinity, look: 'gate', color: GATE_COLOR, mesh: root, hit, roll, lamp: place.lamp(x, y, 1.4, GATE_COLOR, 1.6, 1.8, { shine: 0.4 }), broken: false };
  });
}
function makePearls(place: Place, level: LevelDef, had: readonly number[]): PearlThing[] {
  return level.pearls.map(([x, y], i) => {
    const { mesh, lit } = makePearl(place.group, x, y, 0.34);
    // One you found on an earlier visit is a faint ghost: it can be taken again, but it is already yours.
    lit.value = had.includes(i) ? 0.45 : 1;
    return { x, y, mesh, lamp: place.lamp(x, y, 0.8, '#fff0c8', had.includes(i) ? 1 : 2.6, had.includes(i) ? 1.2 : 2.4, { behind: 1.2, shine: 0.6 }), taken: false };
  });
}
function makePredators(place: Place, level: LevelDef): Predator[] {
  return level.predators.map((d, i) => {
    const color = d.marked ? '#ff2fc0' : '#ff5a1c';
    const f = makeFish(place.group, place.biome.hunter, place.biome.hunter, d.size, color);
    f.root.position.set(d.x, d.y, 0);
    f.dir = i % 2 ? 1 : -1;
    f.speed = 1.1;
    f.bob = i * 2;
    f.lamp = place.lamp(d.x, d.y, 0.9, color, 1.9, haloOf(d.size) * (d.marked ? 1.4 : 1), { shine: d.marked ? 0.8 : 0.35, behind: 2.4 });
    if (d.marked) f.mark.value.set('#ff5fd8');
    return Object.assign(f, { home: { x: d.x, y: d.y }, marked: d.marked ?? false, away: 0, eaten: false, frozen: 0, ...(d.asleep ? { statue: SLEEPING } : {}) });
  });
}
function makeShoal(place: Place): Prey[] {
  return Array.from({ length: SHOAL }, (_, i) => {
    const { shape, skins } = place.biome.prey;
    const skin = skins[i % 3]!;
    const f = makeFish(place.group, shape, skin, 0.2, PREY_COLORS[skin]);
    f.lamp = place.lamp(0, 0, 0, PREY_COLORS[skin], 0.8, 1, { shine: 0.7, behind: 1.7 });
    f.dim = 0.65;
    return Object.assign(f, { skin, nerve: UNAFRAID, aside: IN_PLACE });
  });
}

/** The bubble springs, each with a light at its foot. */
function makeSprings(place: Place, level: LevelDef): void {
  for (const s of level.springs ?? []) {
    const foot = floorBelow(place.field, s.x, s.y + 4);
    makeSpring(place.group, s.x, foot, s.half, level.surface);
    place.lamp(s.x, foot + 0.8, 0.6, '#8dffe6', 3, 3.6, { shine: 0.6 });
    place.lamp(s.x, level.surface - 1, 0.4, '#c8fff2', 1.4, 2.6, { shine: 0.35 });
  }
}

/** How much more sky you see just under the surface: what flies there, and what is about to strike. */
const SKYWARD = 3.4;

/** One visit to a level, from the first stroke to the win. */
export function createSession(stage: Stage, host: HTMLElement, def: LevelDef, had: readonly number[], on: SessionEvents): Session {
  // Its water can rise while you play, so every visit has its own copy.
  const level: { -readonly [K in keyof LevelDef]: LevelDef[K] } = { ...def };
  const place = createPlace(stage, level, level.number, level.goal.kind === 'escape');
  const you = makeFish(place.group, place.biome.player, place.biome.player, sizeOf(1));
  const glow = you.base;
  you.root.position.set(level.start[0], level.start[1], 0);
  makeSprings(place, level);
  const ui = el('div', `play${level.sky === undefined ? '' : ' open'}${isTouch() ? ' touch' : ''}`);
  host.append(ui);
  const chart = makeChart(level, place.field, place.biome.chart);
  place.onDig = (x, r) => chart.dug(x - r - 1, x + r + 1);
  const top = pointsFor(level.full);
  const marks = Array.from({ length: level.full - 2 }, (_, i) => pointsFor(i + 2) / top);
  const hud = makeHud(ui, chart, marks, { dash: () => !session.paused && dash(world), pause: () => pause() });
  const eels = place.field.holes.filter((h) => !h.eel.old).map((h) => makeEel(place, h));
  const world: World = {
    level, eels: eels.map((e) => e.fish), rising: 0, place, you, yourLamp: place.lamp(0, 0, 0, place.biome.aura, 2, 2, { always: true, shine: 0.45, behind: 2.3 }),
    shoal: makeShoal(place), predators: makePredators(place, level), doors: [...makeDoors(place, level), ...makeGates(place, level), ...makeBlockDoors(place, level)], pearls: makePearls(place, level, had),
    found: new Set(), plates: [], mirror: 0, surge: 0,
    lips: new THREE.Vector3(), wish: new THREE.Vector2(), pinned: 0, progress: 0, headway: 0, was: new THREE.Vector2(...level.start), steering: false, air: 0, ice: piecesOf(level), chill: 0, iced: false, sliding: 0, flop: 0, pushing: 0, hopping: 0, leaptFrom: new THREE.Vector2(...level.start), skipped: false, rays: 0, step: 1, points: 0, hearts: HEARTS, own: fresh(), eaten: 0,
    safe: 0, dash: 0, grew: 0, pending: 0, hold: 0, kick: 0, say: hud.say, changed: () => refresh(),
  };
  for (const f of world.shoal) {
    placePrey(world, f, 3, 17);
    f.shown = f.size;
    f.root.scale.setScalar(f.size);
  }
  const icicles = level.icicles ? makeIcicles(world) : undefined;
  const frost = makeFrost(world);
  const goal = makeGoal(place, level, icicles);
  const secrets = level.secrets || level.gates ? makeSecrets(world) : undefined;
  const crabs = level.crabs && makeCrabs(world, level.crabs);
  const stingers = level.stingers && makeStingers(world, level.stingers);
  const cold = level.cold === undefined ? undefined : makeCold(world, ui, level.cold);
  const helper = makeHelper(world, goal, makeGuide(ui));
  if (level.fromCave) place.lamp(level.start[0], level.start[1], 0.3, EXIT_COLOR, 2.6, 3.4, { shine: 0.4, behind: 1.5 });
  const passBy = goal.giant || level.surface > level.world.top ? undefined : makePasserBy(place);
  const flyers = level.sky === undefined ? undefined : makeFlyers(world);
  const raiders = level.raiders && makeRaiders(world, level.raiders);
  /** The goal was met. It stays met. */
  let won = false;

  function refresh(): void {
    const label = goal.label(world);
    hud.show({
      hearts: world.hearts, maxHearts: maxHearts(world), step: world.step, full: level.full, growth: world.points / top,
      goal: label, goalDone: label !== '' && goal.done(world), pearls: world.pearls.filter((p) => p.taken).length, maxPearls: level.pearls.length, own: world.own,
    });
  }

  /** Closes the pause menu. Set only while it is open. */
  let closeMenu: (() => void) | undefined;
  /** Stops the game and opens the menu. Does nothing while something else already holds the game. */
  function pause(): void {
    if (session.paused) return;
    session.paused = true;
    const found = level.pearls.flatMap((_, i) => (had.includes(i) || world.pearls[i]!.taken ? [i] : []));
    closeMenu = showPause(ui, level, { goal: goal.label(world), mission: missionOf(level, isFull(world)), found, own: world.own, finished: won }, { resume, again: on.again, map: on.map });
  }
  function resume(): void {
    if (!closeMenu) return;
    closeMenu();
    closeMenu = undefined;
    session.paused = false;
    // A moment to find the fish again before anything can bite.
    world.safe = Math.max(world.safe, RESUME_SAFE);
  }

  /** Seconds left of the last bite in slow motion, before the card. */
  let ending: number | undefined;
  function lose(): void {
    ending ??= LAST_BITE;
  }
  function showEnd(): void {
    session.paused = true;
    on.lost();
    showLost(ui, level, { step: world.step, goal: goal.label(world), finished: won }, { again: on.again, map: on.map });
  }

  function offer(): void {
    session.paused = true;
    world.pending--;
    showCards(ui, deal(place.biome.fish, world.own), world.own, world.step - world.pending, (id) => session.pick(id));
  }

  function pick(id: AbilityId): void {
    ui.querySelector('.evolve')?.remove();
    world.own = take(world.own, id);
    session.paused = false;
    if (id === 'life') world.hearts = maxHearts(world);
    you.fin.value = world.own.fins * 0.3;
    you.base = glow + world.own.glow * 0.7;
    you.flash = 1;
    world.safe = 1.5;
    you.mark.value.set('#fff');
    for (const [k, color] of Object.entries(ABILITY_TINT)) if (world.own[k as AbilityId]) you.mark.value.lerp(new THREE.Color(color), 0.45);
    place.burst(you.root.position.x, you.root.position.y, '#5fe3ff', 80, 8, 1.4);
    hud.say(`${ABILITIES[id].name}!`);
    refresh();
    if (world.pending > 0) offer();
  }

  const taken = (): number[] => world.pearls.flatMap((p, i) => (p.taken ? [i] : []));
  function takePearls(): void {
    const p = you.root.position;
    for (const q of world.pearls) {
      if (q.taken || Math.hypot(q.x - p.x, q.y - p.y) > 0.6 + you.size) continue;
      q.taken = true;
      q.mesh.visible = false;
      setLamp(q.lamp, 0, 0);
      you.flash = 1;
      place.burst(q.x, q.y, '#fff0c8', 70, 6, 1.3);
      sound.play('pearl');
      hud.say('A pearl!');
      gain(world, 4);
      if (won) on.finished(taken());
    }
  }

  const controls = makeControls(stage, {
    steer(touch) {
      world.steering = true;
      // A laptop with a touch screen gets the stick with the first touch.
      if (touch) ui.classList.add('touch');
    },
    click: () => !session.paused && dash(world),
  });

  /** The Warm heart: a lost life grows back by itself. */
  let mend = 0;
  function heal(dt: number): void {
    if (!world.own.regrow || world.hearts >= maxHearts(world)) return void (mend = 0);
    if ((mend += dt) < MEND) return;
    mend = 0;
    world.hearts++;
    you.flash = 1;
    hud.say('A life back!');
    refresh();
  }

  let wake = 0;
  const aura = new THREE.Color(place.biome.aura);
  const [wakeA, wakeB] = place.biome.wake;
  function shine(dt: number): void {
    const p = you.root.position;
    const spread = (a: number): number => (Math.random() - 0.5) * 2 * a;
    for (wake += world.air > 0 ? 0 : dt * you.v.length() * 6; wake > 1; wake--) {
      place.spark(p.x - you.dir * you.shown * 1.7 + spread(0.2), p.y + spread(0.4) * you.shown, spread(0.25), -you.v.x * 0.1, spread(0.3), Math.random() < 0.5 ? wakeA : wakeB, 0.07 + Math.random() * 0.1, 0.6 + Math.random() * 0.8);
    }
    if (world.air > 0 && Math.random() < dt * 50) place.spark(p.x + spread(0.8) * you.shown, p.y + spread(0.3) * you.shown, 0.4, you.v.x * 0.5, you.v.y * 0.3, '#bff4ff', 0.08 + Math.random() * 0.08, 0.7, -13);
    for (const c of level.currents) {
      if (Math.abs(p.x - (c.x0 + c.x1) / 2) > 26 || Math.abs(p.y - c.y) > 14 || Math.random() > dt * 45) continue;
      const from = c.push < 0 ? c.x0 + 2 + Math.random() * (c.x1 - c.x0) : c.x0 - 1 + Math.random() * (c.x1 - c.x0);
      place.spark(from, c.y + spread(c.half * 0.8), spread(0.8), Math.sign(c.push) * 16, 0, '#9fe8ff', 0.08 + Math.random() * 0.08, 0.6 + Math.random() * 0.5);
    }
    const { yourLamp: l, own } = world;
    l.color.lerp(aura, Math.min(1, dt * 0.5));
    l.p.set(p.x + you.dir * 0.4, p.y + 0.2, 1.5);
    setLamp(l, 1.7 + you.size + own.glow * 3.4 + you.flash * 1.6, 1.2 + you.size * 1.5 + own.glow * 1.1 + you.flash * 0.5);
    for (const q of world.pearls) if (!q.taken) q.mesh.position.y = q.y + Math.sin(l.p.x * 0.2 + performance.now() / 600) * 0.12;
  }

  const eye = new THREE.Vector3(level.start[0], level.start[1], standAt(sizeOf(1) * 6.5 + 15.5, window.innerWidth, window.innerHeight));
  function look(dt: number, t: number): void {
    const p = you.root.position;
    const { left, right, bottom, top: roof } = level.world;
    const k = Math.min(1, dt * 3.2);
    const { innerWidth: w, innerHeight: h } = window;
    const { side, floor, up } = margins(eye.z, w, h);
    const wide = goal.giant ? 5 : 0;
    const high = level.surface >= roof ? roof - 4 : level.sky === undefined ? 2.2 : level.surface + (world.air > 0 ? Math.max(2.5, p.y - level.surface - 2.5) : -2.7 + SKYWARD * (1 - THREE.MathUtils.smoothstep(level.surface - p.y, 1, 4.5)));
    const clamp = THREE.MathUtils.clamp;
    eye.x += (clamp(p.x + you.v.x * 0.25, left + side, right - side) - eye.x) * k;
    eye.y += (clamp(p.y + you.v.y * 0.2 + 0.7, bottom + floor, high + up) - eye.y) * k;
    eye.z += (standAt(15.5 + you.size * 6.5 + wide, w, h) - eye.z) * k;
    stage.look(eye.x, eye.y, eye.z, Math.min(1, (place.field.daylight(eye.x, Math.min(eye.y, 2)) + 0.1) * place.day), CALM ? 0 : world.kick, t);
  }

  /** Said once, in the first level, when you come near the surface and have not jumped by yourself. */
  let hint = level.number === 1 ? 1.2 : 0;
  function hintLeap(dt: number): void {
    if (hint <= 0) return;
    if (world.air > 0) hint = 0;
    else if (you.root.position.y > level.surface - 3.5 && (hint -= dt) <= 0) hud.say(isTouch() ? 'Hold up to hop out of the water. Press Dash to leap higher.' : 'Swim up to hop out of the water. Click to leap higher.', 5);
  }

  function flood(dt: number): void {
    const up = Math.min(world.rising, dt * FLOOD_SPEED);
    level.surface += up;
    world.rising -= up;
  }

  function live(dt: number, t: number): void {
    controls.read(world.wish, you.root.position, speedOf(world));
    if (you.stun > 0) world.wish.multiplyScalar(LIMP);
    swimYou(world, dt);
    mouthAt(you, world.lips);
    takePearls();
    for (const f of world.shoal) {
      if (f.caught !== null) drawIn(world, f, dt);
      else {
        drift(world, f, dt, t);
        seek(world, f);
      }
      sign(world, f, dt);
      pose(f, dt);
    }
    for (const f of world.predators) {
      if (f.caught !== null) drawIn(world, f, dt);
      else {
        hunt(world, f, dt, t, lose);
        if (f.away <= 0) seek(world, f);
      }
      sign(world, f, dt);
      pose(f, dt);
    }
    for (const e of eels) e.step(world, dt, lose);
    crabs?.(dt, lose);
    stingers?.(dt, t);
    icicles?.step(dt, t, lose);
    secrets?.step(dt);
    frost(dt, t);
    cold?.(dt, lose);
    heal(dt);
    flood(dt);
    flyers?.(dt, t);
    raiders?.(dt, lose);
    hintLeap(dt);
    goal.step(world, dt, t, lose);
    keepApart(world, goal.giant, dt);
    passBy?.(dt, t, stage.camera.position.y);
    you.root.visible = world.safe <= 0 || world.safe > 9 || world.grew > 0 || Math.sin(t * 28) > -0.5;
    shine(dt);
  }

  let chartIn = 0;
  /** A moment to see what you did before the question comes up. */
  let endIn = 1.2;
  function ask(): void {
    session.paused = true;
    on.ask(stay);
  }
  function stay(): void {
    session.paused = false;
    world.safe = Math.max(world.safe, RESUME_SAFE);
    ui.querySelector('.finish')?.remove();
    ui.append(button('main finish', 'Finish level', () => !session.paused && ask()));
  }
  function wrapUp(real: number): void {
    if (won || (endIn -= real) > 0) return;
    won = true;
    on.finished(taken());
    ask();
  }
  /** The giant brings its own music. */
  const calm = level.roof || level.weather === 'night' || level.weather === 'moon' || (level.day ?? 1) < 0.5 ? 'deep' : 'open';
  function listen(): void {
    sound.track(goal.giant && (level.goal.kind === 'escape' || isFull(world)) ? 'chase' : calm);
    sound.surface(world.air > 0);
    sound.hush(session.paused);
  }
  let lastLabel = '';
  let seconds = 0;
  function frame(real: number, t: number): void {
    let dt = session.paused ? 0 : real;
    seconds += dt;
    if (ending !== undefined && dt) {
      if ((ending -= dt) <= 0) {
        showEnd();
        dt = 0;
      } else dt *= LAST_BITE_SPEED;
    }
    if (world.hold > 0) {
      world.hold -= dt;
      dt *= 0.12;
    }
    world.kick = Math.max(0, world.kick - real * 0.7);
    world.safe = Math.max(0, world.safe - dt);
    world.dash = Math.max(0, world.dash - dt);
    world.surge = Math.max(0, world.surge - dt);
    world.mirror = Math.max(0, world.mirror - dt);
    world.grew = Math.max(0, world.grew - dt);
    if (dt) live(dt, t);
    if (dt) helper.step(dt, !won);
    look(real, t);
    helper.draw(stage.camera, real);
    listen();
    place.update(dt, t, you.root.position.x, you.root.position.y);
    hud.tick(real, canDash(world) && !session.paused, dashCharge(world));
    hud.stick(controls.knob());
    if ((chartIn -= real) <= 0) {
      chartIn = 0.15;
      const spots = world.pearls.filter((p) => !p.taken).map((p) => ({ at: [p.x, p.y] as Point, color: '#fff0c8' }));
      const shut = world.doors.filter((d) => !d.broken && d.look !== 'block').map((d) => ({ at: [d.x, d.y] as Point, color: d.color }));
      chart.draw([you.root.position.x, you.root.position.y], [...goal.marks(world), ...(secrets?.heard() ?? [])], [...spots, ...shut, ...(cold ? place.vents.map((at) => ({ at, color: '#ff9a3a' })) : [])]);
      const label = goal.label(world);
      if (label !== lastLabel) refresh();
      lastLabel = label;
    }
    if (session.paused || ending !== undefined) return;
    if (world.pending > 0 && world.hold <= 0 && world.grew <= 0) offer();
    else if (!won && !world.pending && isWon(world, goal)) {
      if (goal.label(world) !== lastLabel) refresh();
      lastLabel = goal.label(world);
      wrapUp(real);
    }
  }

  const key = (e: KeyboardEvent): void => {
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) return closeMenu ? resume() : pause();
    if (e.code !== 'Space' || session.paused) return;
    e.preventDefault();
    dash(world);
  };
  const leave = (): void => {
    controls.release();
    pause();
  };
  const away = (): void => {
    if (document.hidden) leave();
  };
  window.addEventListener('keydown', key);
  window.addEventListener('blur', leave);
  document.addEventListener('visibilitychange', away);

  const session: Session = {
    world, frame, pick, paused: true,
    steerTo: controls.pointAt,
    get seconds() {
      return seconds;
    },
    dispose() {
      on.left();
      controls.dispose();
      hud.dispose();
      window.removeEventListener('keydown', key);
      window.removeEventListener('blur', leave);
      document.removeEventListener('visibilitychange', away);
      ui.remove();
      place.dispose();
    },
  };
  refresh();
  if (level.number === 1) hud.say(isTouch() ? 'Swim with the stick on the left. Eat fish smaller than you.' : 'Swim with the mouse or the arrow keys. Click or press Space to dash. Eat fish smaller than you.', 7);
  return session;
}
export { isFull };
