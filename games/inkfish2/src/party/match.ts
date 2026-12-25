/** One round with friends on this screen. Your own fish moves here at once; the rest comes from the host. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import { dyed } from '../engine/assets';
import { makeFish, mouthAt, type Fish } from '../engine/fish';
import { createPlace } from '../engine/place';
import type { Stage } from '../engine/stage';
import { bloom } from '../play/bloom';
import { makePearl } from '../engine/things';
import type { Point } from '../levels/types';
import { fresh } from '../logic/evolve';
import { margins, standAt } from '../logic/view';
import { swimSpeed } from '../logic/growth';
import { relish } from '../play/food';
import { makeControls } from '../play/controls';
import { setLamp, type World } from '../play/world';
import { canDash, dash, dashCharge, swimYou } from '../play/you';
import { makeChart } from '../ui/chart';
import { el, isTouch } from '../ui/dom';
import { makeFriends, type Friend } from './friends';
import { makePartyHud } from './hud';
import type { PartyMap } from './maps';
import { canBite, FREEZES, middleOf, modeOf, type Fighter, type ModeId } from './modes';
import type { PlayerCard, ToHost, ToPlayer } from './messages';
import { makeClock } from './motion';
import { fishOf, FULL, paintOf, partySize, skinOf, stepFor } from './rules';
import { BY_COLD, BY_HUNTER, preySizes } from './sea';
import { makeHunters, makeSmallFish, type Shoal } from './shoal';
import { keepSolid } from './solid';
import type { Voice } from './voice';
import { makeWall } from './wall';

export interface Match {
  readonly world: World;
  readonly ui: HTMLElement;
  /** Your own. */
  readonly color: string;
  readonly friends: ReadonlyMap<number, Friend>;
  readonly small: Shoal['things'];
  hear(m: ToPlayer): void;
  seat(players: readonly PlayerCard[]): void;
  frame(real: number, t: number): void;
  /** True while a panel covers the sea: you drift, the others play on. */
  covered: boolean;
  steerTo(x: number, y: number): void;
  dispose(): void;
}
export interface MatchEvents { say(m: ToHost, sure?: boolean): void; menu(): void; readonly voice: Pick<Voice, 'key' | 'of' | 'toggle'> }

/** How often you tell the host where you are, in seconds. */
const TELL = 0.05;
/** No news for this long, in milliseconds, and the round is waiting for the host. */
const SILENCE = 2500;
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createMatch(stage: Stage, host: HTMLElement, map: PartyMap, playing: ModeId, me: PlayerCard, players: readonly PlayerCard[], on: MatchEvents): Match {
  const mode = modeOf(playing);
  const place = createPlace(stage, map, 41);
  /** Kept for the whole round, also for those who leave. */
  const colors = new Map<number, string>();
  const names = new Map<number, string>();
  function dress(list: readonly PlayerCard[]): void {
    for (const p of list) {
      names.set(p.id, p.name);
      colors.set(p.id, paintOf(p.color));
    }
  }
  dress(players);
  const mine = colors.get(me.id)!;
  const kind = fishOf(me.fish).shape;
  const you = makeFish(place.group, kind, dyed(kind, skinOf(me.color)), partySize(0), mine);
  const ui = el('div', `play party open${isTouch() ? ' touch' : ''}`);
  host.append(ui);
  const chart = makeChart(map, place.field, place.biome.chart, true);
  const hud = makePartyHud(ui, chart, { dash: () => press(), menu: on.menu, mic: on.voice.key });
  const small = makeSmallFish(place, preySizes(map.size));
  const hunters = makeHunters(place, map.predators.length);
  const friends = makeFriends(place, ui);
  friends.seat(players, me.id, colors);
  const world: World = {
    level: map, eels: [], rising: 0, place, you, yourLamp: place.lamp(0, 0, 0, mine, 2, 2, { always: true, shine: 0.45, behind: 2.3 }),
    shoal: [], predators: [], doors: [], pearls: [], lips: new THREE.Vector3(), wish: new THREE.Vector2(), pinned: 0, progress: 0, headway: 0, was: new THREE.Vector2(...map.start), steering: false, air: 0, ice: [], chill: 0,
    iced: false, sliding: 0, flop: 0, pushing: 0, hopping: 0, leaptFrom: new THREE.Vector2(...map.start), skipped: false, rays: 0, step: 1, points: 0, hearts: 1, own: fresh(), eaten: 0,
    safe: 0, dash: 0, grew: 0, pending: 0, hold: 0, kick: 0, say: hud.say, changed: () => undefined,
  };
  you.root.position.set(map.start[0], map.start[1], 0);

  const pearl = makePearl(place.group, 0, 0, 0.42, '#ffd98a');
  pearl.mesh.visible = false;
  const pearlLamp = place.lamp(0, 0, 0.8, '#ffd98a', 0, 0, { always: true, behind: 1.2, shine: 0.6 });
  let pearlAt: { readonly x: number; readonly y: number } | null = null;
  function putPearl(p: typeof pearlAt): void {
    if (p && !pearlAt) hud.say('A golden pearl! Be the first to get it.');
    pearlAt = p;
    pearl.mesh.visible = p !== null;
    if (p) pearlLamp.p.set(p.x, p.y, 0.8);
    setLamp(pearlLamp, p ? 3.2 : 0, p ? 3 : 0);
  }

  const wall = makeWall(place.group, middleOf(map), map.world.bottom, map.surface);
  const frost = el('div', 'frosted');
  ui.prepend(frost);
  /** How far from the middle the water is still warm, and how long you have been in the cold. */
  let warm: number | null = null;
  let cold = 0;
  let lives = mode.lives;
  /** The friend you follow once you are out. */
  let watched: Friend | undefined;

  const clock = makeClock();
  let newest = 0;
  let heard = performance.now();
  let left = 0;
  /** Not known before the host has put you somewhere. */
  let life = -1;
  let sentIn = 0;
  let n = 0;

  function grow(points: number): void {
    const step = stepFor(points);
    const bigger = step > world.step;
    if (bigger) {
      sound.play('grow');
      hud.say(step === FULL ? 'Full size! Now you can eat the hunters.' : `You grew to size ${step}!`);
    }
    world.points = points;
    world.step = step;
    you.size = partySize(points);
    if (bigger) bloom(place, you, mine);
  }
  function rank(): void {
    const all = [{ id: me.id, points: world.points, lives }, ...[...friends.all.values()].map((f) => ({ id: f.card.id, points: f.points, lives: f.lives }))];
    hud.show(all.sort((a, b) => (mode.lives ? b.lives - a.lives : 0) || b.points - a.points || a.id - b.id).map(({ id, points, lives: left }) => ({ id, points, ...(mode.lives ? { lives: left } : {}), name: names.get(id)!, color: colors.get(id)!, you: id === me.id, speech: on.voice.of(id) })), left);
    for (const f of friends.all.values()) f.tag.dataset['speech'] = on.voice.of(f.card.id);
  }
  function bitten({ id, by, x, y, life: next, lives: rest }: Extract<ToPlayer, { k: 'bitten' }>): void {
    const placed = id === by;
    if (id !== me.id) {
      const f = friends.all.get(id);
      if (!f) return;
      if (!placed) {
        const p = f.fish.root.position;
        place.burst(p.x, p.y, f.color, 80, 8, 1.4);
        const who = f.card.name;
        const out = mode.lives > 0 && rest === 0;
        if (by === me.id) hud.say(out ? `You got ${who}! ${who} is out.` : `You bit ${who}!`);
        else if (out) hud.say(by === BY_COLD ? `${who} is out.` : `${by === BY_HUNTER ? 'A hunter' : names.get(by) ?? 'A friend'} got ${who}. ${who} is out!`);
      }
      f.lives = rest;
      f.life = next;
      f.track.clear();
      return;
    }
    const p = you.root.position;
    if (!placed) {
      place.burst(p.x, p.y, mine, 90, 9, 1.5);
      sound.play('hurt');
      world.kick = 0.25;
      const who = by === BY_COLD ? 'The cold' : by === BY_HUNTER ? 'A hunter' : names.get(by) ?? 'A friend';
      const then = !mode.lives || by === BY_HUNTER ? (world.step > 1 ? 'You start again a size smaller.' : 'Try again!') : rest > 1 ? `${rest} lives left.` : 'Last life!';
      hud.say(`${who} got you! ${rest > 0 ? then : 'You are out.'}`, 3.5);
    } else rest > 0 ? hud.say(mode.hint, 3) : hud.say('This round is already on. Watch, and play the next one!', 5);
    life = next;
    lives = rest;
    cold = 0;
    if (rest <= 0) return goOut();
    p.set(x, y, 0);
    you.v.set(0, 0);
    you.shown = 0.01;
    world.air = world.flop = world.hopping = 0;
    if (placed) eye.set(x, y, eye.z);
  }
  function ate({ by, what, i, turn }: Extract<ToPlayer, { k: 'ate' }>): void {
    const eater = by === me.id ? you : friends.all.get(by)?.fish;
    if (what === 'pearl') {
      if (pearlAt) place.burst(pearlAt.x, pearlAt.y, '#ffd98a', 70, 6, 1.3);
      if (by === me.id) {
        sound.play('pearl');
        hud.say('You got the golden pearl!');
      } else if (names.has(by)) hud.say(`${names.get(by)} got the golden pearl.`);
      putPearl(null);
    } else if (by !== me.id && eater) (what === 'prey' ? small : hunters).taken(i, turn, eater);
  }

  const swimming = (): Friend[] => [...friends.all.values()].filter((f) => f.lives > 0 && f.track.at(Infinity));
  function goOut(): void {
    you.root.visible = false;
    world.steering = false;
    world.air = 0;
    you.v.set(0, 0);
    setLamp(world.yourLamp, 0, 0);
    frost.style.opacity = '0';
    hud.watching();
  }
  /** Out of the round, the big button shows you the next one who still swims. */
  function press(): void {
    if (match.covered) return;
    if (lives > 0 || !mode.lives) return dash(world);
    const all = swimming();
    watched = all[(all.indexOf(watched!) + 1) % all.length];
    if (watched) hud.say(`Watching ${watched.card.name}`, 1.6);
  }
  /** The camera goes where you would be, so that is where the friend is. */
  function follow(): void {
    world.steering = false;
    const all = swimming();
    if (!watched || !all.includes(watched)) watched = all[0];
    if (!watched) return;
    you.root.position.copy(watched.fish.root.position);
    you.v.copy(watched.fish.v);
    you.size = watched.fish.size;
  }
  function chill(dt: number): void {
    const out = Math.abs(you.root.position.x - middleOf(map)) > (warm ?? Infinity);
    if (out && cold === 0) hud.say('Freezing water! Swim back to the middle.', 3);
    cold = Math.max(0, Math.min(FREEZES, cold + (out && world.safe <= 0 ? dt : -2 * dt)));
    frost.style.opacity = String(cold / FREEZES);
  }
  const fighter = (f: Fish): Fighter => ({ x: f.root.position.x, dir: f.dir, size: f.size });

  /** Your mouth opens near a friend you can bite, and the bite counts if the host agrees. */
  function bite(f: Friend): void {
    const q = f.fish.root.position;
    const p = you.root.position;
    if (!f.fish.root.visible && !f.safe) return;
    if (f.safe || world.safe > 0 || world.air > 0 || !world.steering || !canBite(mode, fighter(you), fighter(f.fish)) || (q.x - p.x) * you.dir <= -0.3 * you.size) return;
    const gap = Math.hypot(q.x - world.lips.x, q.y - world.lips.y);
    const reach = you.size + f.fish.size;
    you.want = Math.max(you.want, 1 - THREE.MathUtils.smoothstep(gap, 1.1 * reach, 3.4 * reach));
    if (gap > reach * 1.05 || you.shut > 0) return;
    on.say({ k: 'bite', what: 'friend', i: f.card.id, turn: f.life });
    relish(world, f.color, true);
    you.shut = 0.5;
  }

  const controls = makeControls(stage, {
    steer(touch) {
      world.steering = true;
      if (touch) ui.classList.add('touch');
    },
    click: () => press(),
  });
  const eye = new THREE.Vector3(map.start[0], map.start[1], standAt(18, window.innerWidth, window.innerHeight));
  function look(dt: number, t: number): void {
    const p = you.root.position;
    const { left: west, right, bottom } = map.world;
    const k = Math.min(1, dt * 3.2);
    const { clamp } = THREE.MathUtils;
    const { innerWidth: w, innerHeight: h } = window;
    const { side, floor, up } = margins(eye.z, w, h);
    const high = map.surface + (world.air > 0 ? Math.max(2.5, p.y - map.surface - 2.5) : -2.7);
    eye.x += (clamp(p.x + you.v.x * 0.25, west + side, right - side) - eye.x) * k;
    eye.y += (clamp(p.y + you.v.y * 0.2 + 0.7, bottom + floor, high + up) - eye.y) * k;
    // A little farther away than alone, so you see your friends come.
    eye.z += (standAt(18 + you.size * 6.5, w, h) - eye.z) * k;
    stage.look(eye.x, eye.y, eye.z, Math.min(1, place.field.daylight(eye.x, Math.min(eye.y, 2)) + 0.1), CALM ? 0 : world.kick, t);
  }
  const aura = new THREE.Color(mine);
  function shine(dt: number): void {
    const p = you.root.position;
    const { yourLamp: l } = world;
    l.color.lerp(aura, Math.min(1, dt * 0.5));
    l.p.set(p.x + you.dir * 0.4, p.y + 0.2, 1.5);
    setLamp(l, 1.7 + you.size + you.flash * 1.6, 1.2 + you.size * 1.5 + you.flash * 0.5);
    if (Math.random() < dt * you.v.length() * 6) place.spark(p.x - you.dir * you.shown * 1.7, p.y + (Math.random() - 0.5) * 0.8 * you.shown, 0, -you.v.x * 0.1, Math.random() - 0.5, mine, 0.07 + Math.random() * 0.1, 0.6 + Math.random() * 0.8);
  }

  let chartIn = 0;
  let waiting = false;
  function frame(real: number, t: number): void {
    const now = performance.now();
    // The sea does not stop for one player, so a bite only slows your own fish.
    const dt = world.hold > 0 ? real * 0.12 : real;
    world.hold = Math.max(0, world.hold - real);
    world.kick = Math.max(0, world.kick - real * 0.7);
    world.dash = Math.max(0, world.dash - dt);
    if (match.covered) world.wish.set(0, 0);
    else controls.read(world.wish, you.root.position, swimSpeed(world.own));
    const out = mode.lives > 0 && lives <= 0;
    if (out) follow();
    else swimYou(world, dt);
    mouthAt(you, world.lips);
    const show = clock.show(now);
    small.step(world, real, show, (i, turn) => on.say({ k: 'bite', what: 'prey', i, turn }), (f) => relish(world, f.color, f.size > you.size * 0.8));
    hunters.step(world, real, show, (i, turn) => on.say({ k: 'bite', what: 'hunter', i, turn }), (f) => {
      relish(world, f.color, true);
      hud.say('You ate a hunter!');
    });
    friends.step(real, t, show);
    if (!out) {
      for (const f of friends.all.values()) bite(f);
      keepSolid(world, friends.all.values(), hunters.things, small.things);
      chill(dt);
    }
    wall.show(warm);
    you.root.visible = !out && (world.safe <= 0 || Math.sin(t * 28) > -0.5);
    if (pearlAt) pearl.mesh.position.set(pearlAt.x, pearlAt.y + Math.sin(t * 2) * 0.12, 0);
    if (!out) shine(dt);
    if ((sentIn -= real) <= 0 && life >= 0 && !out) {
      sentIn = TELL;
      const p = you.root.position;
      on.say({ k: 'me', n: n++, life, x: p.x, y: p.y, vx: you.v.x, vy: you.v.y, dir: you.dir }, false);
    }
    look(real, t);
    sound.track('open');
    sound.surface(world.air > 0);
    place.update(real, t, you.root.position.x, you.root.position.y);
    friends.pin(stage.camera, out ? undefined : you);
    hud.tick(real, (out || canDash(world)) && !match.covered, dashCharge(world));
    hud.stick(controls.knob());
    const lost = now - heard > SILENCE;
    if (lost) hud.say('Waiting for the host…', 0.5);
    else if (waiting) hud.say('Back again!', 1);
    waiting = lost;
    if ((chartIn -= real) > 0) return;
    chartIn = 0.15;
    const dots = [...friends.all.values()].filter((f) => f.lives > 0).map((f) => ({ at: [f.fish.root.position.x, f.fish.root.position.y] as Point, color: f.color }));
    chart.draw([you.root.position.x, you.root.position.y], pearlAt ? [[pearlAt.x, pearlAt.y]] : [], dots, warm === null ? undefined : [middleOf(map) - warm, middleOf(map) + warm]);
    rank();
  }

  const key = (e: KeyboardEvent): void => {
    if (e.code === 'Escape' && !e.repeat) return on.menu();
    if (e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) return on.voice.toggle();
    if (e.code !== 'Space' || match.covered) return;
    e.preventDefault();
    press();
  };
  window.addEventListener('keydown', key);
  window.addEventListener('blur', controls.release);

  const match: Match = {
    world, ui, frame, color: mine, friends: friends.all, small: small.things, covered: false, steerTo: controls.pointAt,
    hear(m) {
      if (m.k === 'ate') return ate(m);
      if (m.k === 'bitten') return bitten(m);
      // Quick messages may overtake each other.
      if (m.k !== 'sea' || m.t <= newest) return;
      newest = m.t;
      heard = performance.now();
      clock.hear(m.t, heard);
      left = m.left;
      if (m.warm !== null && warm === null) hud.say('Freezing water is closing in from both sides!', 4);
      warm = m.warm;
      small.hear(m.prey, m.t);
      hunters.hear(m.hunters, m.t);
      for (const s of m.swimmers) {
        if (s.id !== me.id) friends.hear(s, m.t);
        else if (s.life === life) {
          world.safe = s.safe ? 1 : 0;
          grow(s.points);
        }
      }
      if ((m.pearl === null) !== (pearlAt === null)) putPearl(m.pearl);
    },
    seat(list) {
      dress(list);
      friends.seat(list, me.id, colors);
    },
    dispose() {
      controls.dispose();
      hud.dispose();
      window.removeEventListener('keydown', key);
      window.removeEventListener('blur', controls.release);
      ui.remove();
      place.dispose();
    },
  };
  return match;
}
