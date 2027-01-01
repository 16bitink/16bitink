/** One round with friends on this screen. Your own fish moves here at once; the rest comes from the host. */
import * as THREE from 'three';
import { coopOf } from '../coop/levels';
import { ownOf, skillOf } from '../coop/skills';
import { makeSigns } from '../coop/signs';
import { PAUSE } from '../coop/team';
import { makeHealthBars } from '../play/health';
import { doorHint, makeTeamScene, type Held, type TeamScene } from '../coop/scene';
import { sound } from '../audio/sound';
import { dyed } from '../engine/assets';
import { makeFish, mouthAt, pose, type Fish } from '../engine/fish';
import { createPlace } from '../engine/place';
import type { Stage } from '../engine/stage';
import { headReaches } from '../logic/bodies';
import { bodyFor } from '../play/apart';
import { bloom } from '../play/bloom';
import type { Point } from '../levels/types';
import { fresh } from '../logic/evolve';
import { margins, standAt } from '../logic/view';
import { swimSpeed } from '../logic/growth';
import { crunch, pullIn, relish } from '../play/food';
import { makeControls } from '../play/controls';
import { makeDoors, makeGates } from '../play/doors';
import { sees, setLamp, type World } from '../play/world';
import { canDash, dash, dashCharge, swimYou } from '../play/you';
import { makeChart } from '../ui/chart';
import { el, isTouch } from '../ui/dom';
import { boostOf, canNip, CHILLED, CROWN_WORTH, FREEZE_REACH, jawsBite, NIP_EVERY, SHOCKED, TEAM_FROM, type BoostId } from './boosts';
import { eventOf, type EventId } from './events';
import { makeExtras } from './extras';
import { makeCritters, type Critters } from './critters';
import { makeFriends, PULL, type Friend } from './friends';
import { makePartyHud } from './hud';
import type { PartyMap } from './maps';
import { canBite, modeOf, type Fighter, type ModeId } from './modes';
import type { Bubble, PlayerCard, ToHost, ToPlayer } from './messages';
import { nipLine, zapLine } from './lines';
import { makeClock } from './motion';
import { fishOf, FULL, GROW_AT, paintOf, partySize, skinOf, stepFor } from './rules';
import { BY_HUNTER, BY_NOBODY, preySizes } from './sea';
import { makeHunters, makeSmallFish, type Shoal } from './shoal';
import { keepSolid } from './solid';
import type { Voice } from './voice';

export interface Match {
  readonly world: World;
  readonly ui: HTMLElement;
  /** Your own. */
  readonly color: string;
  readonly friends: ReadonlyMap<number, Friend>;
  readonly small: Shoal['things'];
  readonly hunters: Shoal['things'];
  readonly critters: Critters;
  /** Only in a level for a team. */
  readonly team: TeamScene | undefined;
  /** You are in a bubble and wait for a friend. */
  readonly trapped: boolean;
  /** The power-ups that float around. */
  readonly bubbles: readonly Bubble[];
  hear(m: ToPlayer): void;
  seat(players: readonly PlayerCard[]): void;
  frame(real: number, t: number): void;
  /** True while a panel covers the sea: you drift, the others play on. */
  covered: boolean;
  steerTo(x: number, y: number): void;
  dispose(): void;
}
export interface MatchEvents { say(m: ToHost, sure?: boolean): void; menu(): void; readonly voice: Pick<Voice, 'key' | 'of' | 'mutes'> }

/** Where the tail of a fish of size 1 is, behind its middle. */
const TAIL = 1.6;
/** How often you tell the host where you are, in seconds. */
const TELL = 0.033;
/** After a bite you see what got you for this long, in seconds, before you are back. */
const LAST_SIGHT = 1.1;
/** No news for this long, in milliseconds, and the round is waiting for the host. */
const SILENCE = 2500;
/** The camera comes this much nearer to what got you. */
const CLOSER = 0.72;
/** How far the camera looks up on a hunt for flying animals, when you are not deep down. */
const SKYWARD = 3.4;
/** How much of the daylight goes in "Lights out", and how fast. */
const DARK = 0.85;
const DUSK = 1.2;
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createMatch(stage: Stage, host: HTMLElement, map: PartyMap, playing: ModeId, me: PlayerCard, players: readonly PlayerCard[], on: MatchEvents): Match {
  const mode = modeOf(playing);
  const place = createPlace(stage, map, 41);
  const level = mode.team && coopOf(map.id);
  const begin = level ? GROW_AT[level.begin - 1]! : 0;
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
  const you = makeFish(place.group, kind, dyed(kind, skinOf(me.color)), partySize(begin), mine);
  const ui = el('div', `play party open${isTouch() ? ' touch' : ''}`);
  host.append(ui);
  const chart = makeChart(map, place.field, place.biome.chart, true);
  const hud = makePartyHud(ui, chart, { dash: () => press(), menu: on.menu, mic: on.voice.key, mutes: on.voice.mutes }, level?.full);
  const small = makeSmallFish(place, preySizes(map.size));
  const hunters = makeHunters(place, map.predators.map((q) => q.size));
  const friends = makeFriends(place, ui, mode.hunts === true);
  friends.seat(players, me.id, colors);
  const world: World = {
    level: map, springs: [], eels: [], rising: 0, place, you, yourLamp: place.lamp(0, 0, 0, mine, 2, 2, { always: true, shine: 0.45, behind: 2.3 }),
    shoal: [], predators: [], doors: level ? [...makeDoors(place, level), ...makeGates(place, level, (i) => doorHint(level.gates![i]!, level.boss?.name))] : [], pearls: [], found: new Set(), plates: [], mirror: 0, surge: 0, lips: new THREE.Vector3(), wish: new THREE.Vector2(), pinned: 0, progress: 0, headway: 0, was: new THREE.Vector2(...map.start), steering: false, air: 0, ice: [], chill: 0,
    iced: false, sliding: 0, flop: 0, pushing: 0, hopping: 0, leaptFrom: new THREE.Vector2(...map.start), skipped: false, rays: 0, step: stepFor(begin), points: begin, hearts: 1, own: fresh(), eaten: 0,
    safe: 0, dash: 0, grew: 0, pending: 0, hold: 0, kick: 0, say: hud.say, changed: () => undefined,
  };
  you.root.position.set(map.start[0], map.start[1], 0);

  const critters = makeCritters(world, map);
  const team = level && makeTeamScene(world, level, me.id, (id) => nameOf(id), () => friends.all, ui, () => hunters.things);
  const signs = team && makeSigns(place.group, ui);
  const health = makeHealthBars(ui);
  /** Seconds until your bubble pops by itself, while you are in one. */
  let trap = 0;
  /** On a hunt whoever is caught is eaten, and comes back later. */
  const hunts = mode.hunts === true;
  const extras = makeExtras(place, ui);
  const nameOf = (id: number): string => names.get(id) ?? 'A friend';
  let boost: BoostId | null = null;
  let crown: number | null = null;
  let event: EventId | null = null;
  /** 0 by day, 1 in "Lights out". */
  let night = 0;
  const daylight = place.day;
  function wear(next: BoostId | null, seconds: number): void {
    hud.boost(next, seconds);
    if (next === boost) return;
    boost = next;
    world.own = next === 'speed' ? { ...fresh(), speed: 3, bubble: 2 } : fresh();
    aura.set(next ? boostOf(next).color : mine);
  }
  function happen(now: { readonly id: EventId; readonly left: number } | null): void {
    hud.event(now);
    if ((now?.id ?? null) === event) return;
    event = now?.id ?? null;
    if (!event) return;
    hud.say(eventOf(event).text, 4);
    sound.play(event === 'hunt' ? 'growl' : 'lantern');
  }
  function crowned(id: number | null): void {
    if (id === crown) return;
    crown = id;
    if (id === null) return;
    hud.say(id === me.id ? 'You wear the crown! Everyone wants to bite you.' : `${nameOf(id)} wears the crown. Bite the leader for +${CROWN_WORTH}!`);
  }
  const fishById = (id: number): Fish | undefined => (id === me.id ? you : friends.all.get(id)?.fish);
  function took({ id, boost: b, x, y }: Extract<ToPlayer, { k: 'boost' }>): void {
    place.burst(x, y, boostOf(b).color, 50, 5, 1.1);
    if (id !== me.id) return;
    sound.play('pearl', { pitch: 1.25 });
    hud.say(boostOf(b).text, 3);
  }
  function zapped(m: Extract<ToPlayer, { k: 'zap' }>): void {
    const { color } = boostOf(m.boost);
    const cold = m.boost === 'freeze';
    place.burst(m.x, m.y, color, cold ? 90 : 50, cold ? 11 : 7, 1.3);
    if (cold) place.ring(m.x, m.y, color, FREEZE_REACH);
    const at = new THREE.Vector3(m.x, m.y, 0);
    if (at.distanceTo(you.root.position) < 14) sound.play(cold ? 'shatter' : 'fry');
    for (const id of m.hit) {
      const f = fishById(id);
      if (!f) continue;
      f.stun = cold ? CHILLED : SHOCKED;
      if (cold) extras.ice(f, CHILLED);
    }
    if (cold) for (const { fish } of hunters.things) if (fish.root.visible && fish.root.position.distanceTo(at) < FREEZE_REACH + fish.size && sees(world, fish.root.position, at)) extras.ice(fish, CHILLED);
    const line = zapLine(m, me.id, nameOf);
    if (line) hud.say(line);
  }
  function nipped(m: Extract<ToPlayer, { k: 'nip' }>): void {
    const f = fishById(m.id);
    if (f) place.burst(f.root.position.x - f.dir * f.shown * 1.6, f.root.position.y, m.helper === null ? '#ffffff' : '#ffd98a', m.helper === null ? 16 : 60, 5);
    if ([m.id, m.by, m.helper].includes(me.id)) sound.play(m.helper === null ? 'knock' : m.id === me.id ? 'hurt' : 'pearl');
    if (m.id === me.id) world.kick = Math.max(world.kick, 0.12);
    const line = nipLine(m, me.id, nameOf);
    if (line) hud.say(line, 3);
  }

  /** A crab got somebody with its claws. */
  function pinched({ id, i }: Extract<ToPlayer, { k: 'pinch' }>): void {
    const at = critters.pinched(i);
    if (at) place.burst(at.x, at.y, '#ff5a1c', 30, 5);
    if (id !== me.id || caught || trap > 0 || (mode.lives > 0 && lives <= 0)) return;
    const away = Math.sign(you.root.position.x - (at?.x ?? 0)) || 1;
    you.v.set(away * 13, 4);
    world.kick = 0.22;
    sound.play('hurt');
    hud.say(world.step > 1 && !team ? 'A crab pinched you! You are a size smaller.' : 'Ouch! A crab pinched you.', 3);
  }
  const blink = el('div', 'blink');
  ui.prepend(blink);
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

  /** The biggest you have been in this level. */
  let grown = stepFor(begin);
  function grow(points: number): void {
    const step = stepFor(points);
    const bigger = step > world.step;
    // Coming out of a tiny bubble is not growing.
    if (bigger && (!team || step > grown)) {
      sound.play('grow');
      hud.say(team ? (step >= FULL ? 'You are full size!' : `You grew to size ${step}!`) : step === FULL ? 'Full size! Now you can eat the hunters.' : `You grew to size ${step}!`);
    }
    grown = Math.max(grown, step);
    world.points = points;
    world.step = step;
    you.size = partySize(points);
    if (bigger) bloom(place, you, mine);
  }
  const skillName = (id: number): string => {
    const skill = team?.skillOf(id);
    return skill ? skillOf(skill).name : '';
  };
  const trapOf = (id: number): number => (id === me.id ? trap : friends.all.get(id)?.trap ?? 0);
  function rank(): void {
    const all = [{ id: me.id, points: world.points, lives }, ...[...friends.all.values()].map((f) => ({ id: f.card.id, points: f.points, lives: f.lives }))];
    hud.show(all.sort((a, b) => (team ? a.id - b.id : 0) || (mode.lives ? b.lives - a.lives : 0) || b.points - a.points || a.id - b.id).map(({ id, points, lives: left }) => ({ id, points, crown: id === crown, ...(mode.lives ? { lives: left } : {}), ...(team ? { note: trapOf(id) > 0 ? (hunts ? `Back in ${Math.ceil(trapOf(id))}` : 'Caught!') : team.noteOf(id) || skillName(id) || `Size ${stepFor(points)}` } : {}), name: names.get(id)!, color: colors.get(id)!, you: id === me.id, speech: on.voice.of(id) })), left, team?.now ? { food: team.now.foods.find((f) => f.id === me.id)?.food ?? 0, goals: team.goals(friends.all.size + 1) } : undefined);
    for (const f of friends.all.values()) f.tag.dataset['speech'] = on.voice.of(f.card.id);
  }
  function bitten({ id, by, x, y, life: next, lives: rest }: Extract<ToPlayer, { k: 'bitten' }>): void {
    const placed = id === by;
    if (id !== me.id) {
      const f = friends.all.get(id);
      if (!f) return;
      if (!placed) {
        const p = f.fish.root.position;
        const eater = by === BY_NOBODY ? undefined : by === BY_HUNTER ? hunterAt(p) : fishById(by);
        if (eater?.root.visible) friends.take(f, eater);
        else place.burst(p.x, p.y, f.color, 80, 8, 1.4);
        const who = f.card.name;
        const out = mode.lives > 0 && rest === 0;
        if (by === me.id) hud.say(`${id === crown ? `You got the leader! +${CROWN_WORTH}` : out ? `You got ${who}!` : `You bit ${who}!`}${out ? ` ${who} is out.` : ''}`);
        else if (out) hud.say(by === BY_NOBODY ? `${who} is out.` : `${by === BY_HUNTER ? 'A hunter' : names.get(by) ?? 'A friend'} got ${who}. ${who} is out!`);
      }
      f.lives = rest;
      f.life = next;
      f.track.clear();
      return;
    }
    if (caught) land();
    const p = you.root.position;
    if (!placed) {
      sound.play('hurt');
      world.kick = 0.25;
      const who = by === BY_HUNTER ? 'A hunter' : names.get(by) ?? 'A friend';
      const then = !mode.lives || by === BY_HUNTER ? (world.step > 1 ? 'You start again a size smaller.' : 'Try again!') : rest > 1 ? `${rest} lives left.` : 'Last life!';
      hud.say(by === BY_NOBODY ? 'You were away for too long. You are out.' : `${who} got you! ${rest > 0 ? then : 'You are out.'}`, 3.5);
    } else rest > 0 ? hud.say(level?.quarry || level?.giant?.tough ? level.tip : mode.hint, 3) : hud.say('This round is already on. Watch, and play the next one!', 5);
    const back = (): void => arrive(next, rest, x, y);
    if (placed) return back();
    const eater = by === BY_NOBODY ? undefined : by === BY_HUNTER ? hunterAt(p) : fishById(by);
    caught = { by: eater?.root.visible ? eater : undefined, left: LAST_SIGHT, back };
    wear(null, 0);
    world.air = world.flop = world.hopping = world.dash = 0;
    you.stun = 0;
    you.v.set(0, 0);
    you.root.visible = true;
    if (caught.by) {
      you.caught = 0;
      you.from.copy(p);
    } else {
      place.burst(p.x, p.y, mine, 90, 9, 1.5);
    }
  }
  /** In a team nobody is eaten: a bubble closes round you, and a friend can pop it. */
  function trapped({ id, x, y, life: next }: Extract<ToPlayer, { k: 'trap' }>): void {
    const f = friends.all.get(id);
    const p = (id === me.id ? you : f?.fish)?.root.position;
    if (!p) return;
    const biter = [...hunters.things, ...(team?.giant ?? [])].map((h) => h.fish).filter((h) => h.root.visible && h.root.position.distanceTo(p) < h.size * 4 + 2)[0];
    if (hunts) return eaten(id, next, biter);
    if (biter) biter.chomp = biter.flash = 1;
    place.burst(p.x, p.y, '#a9f1ff', 80, 7, 1.3);
    if (f) {
      f.life = next;
      f.track.clear();
      return hud.say(!biter && level && level.cold !== undefined ? `${f.card.name} is frozen! Swim there to thaw them.` : `${f.card.name} is caught! Swim there to pop the bubble.`, 3.5);
    }
    life = next;
    trap = 1;
    p.set(x, y, 0);
    you.v.set(0, 0);
    you.stun = world.air = world.flop = world.hopping = world.dash = 0;
    world.steering = false;
    world.kick = 0.25;
    sound.play('hurt');
    const frozen = !biter && level && level.cold !== undefined;
    hud.say(frozen ? 'Frozen stiff! A friend can thaw you.' : 'Caught! A friend can pop your bubble.', 4);
  }
  const colds = level?.cold !== undefined;
  /** Without a biter it was the cold, or a snap flower. */
  function eaten(id: number, next: number, biter: Fish | undefined): void {
    const f = friends.all.get(id);
    if (f) {
      if (biter) friends.take(f, biter);
      else place.burst(f.fish.root.position.x, f.fish.root.position.y, '#a9f1ff', 80, 7, 1.3);
      f.life = next;
      f.trap = PAUSE;
      f.track.clear();
      return hud.say(`${f.card.name} ${biter ? 'was eaten' : colds ? 'froze' : 'swam into a snap flower'}! Stay alive until they are back.`, 4);
    }
    if (caught) land();
    life = next;
    trap = PAUSE;
    world.steering = false;
    world.kick = 0.25;
    world.air = world.flop = world.hopping = world.dash = you.stun = 0;
    you.v.set(0, 0);
    sound.play('hurt');
    hud.say(`${biter ? 'You were eaten' : colds ? 'You froze' : 'The snap flower got you'}! You will be back soon.`, 3.5);
    caught = { by: biter, left: biter ? LAST_SIGHT : 0.6, back: () => void setLamp(world.yourLamp, 0, 0) };
    if (!biter) return place.burst(you.root.position.x, you.root.position.y, '#a9f1ff', 90, 7, 1.4);
    you.caught = 0;
    you.from.copy(you.root.position);
  }
  function cameBack({ id, x, y, life: next }: Extract<ToPlayer, { k: 'back' }>): void {
    place.burst(x, y, '#a9f1ff', 70, 6, 1.2);
    const f = friends.all.get(id);
    if (f) {
      f.life = next;
      f.trap = 0;
      f.track.clear();
      return hud.say(`${f.card.name} is back!`, 2.5);
    }
    if (id !== me.id) return;
    if (caught) land();
    trap = 0;
    grown = stepFor(begin);
    arrive(next, lives, x, y);
    sound.play('leap');
    hud.say('You are back, as small as you began. Eat and grow!', 3.5);
  }
  function freed({ id, by }: Extract<ToPlayer, { k: 'free' }>): void {
    const f = fishById(id);
    if (f) place.burst(f.root.position.x, f.root.position.y, '#a9f1ff', 90, 8, 1.2);
    if (id === me.id) {
      trap = 0;
      sound.play('leap');
      hud.say(by === null ? 'The bubble popped. You are free!' : `${nameOf(by)} freed you!`);
    } else if (by === me.id) {
      sound.play('pearl');
      hud.say(`You freed ${nameOf(id)}!`);
    }
  }
  function shrunk({ id, on: tiny }: Extract<ToPlayer, { k: 'tiny' }>): void {
    if (id !== me.id) return tiny ? hud.say(`${nameOf(id)} is tiny now, and fits through the cracks.`) : undefined;
    sound.play(tiny ? 'dive' : 'grow');
    hud.say(tiny ? 'You are tiny! Now you fit through the cracks.' : 'You are big again.', 3);
  }
  /** You hang in your bubble until somebody comes. */
  function wait(dt: number, t: number): void {
    world.steering = false;
    you.v.set(0, 0);
    you.stun = 0;
    you.shut = Math.max(you.shut, 0.1);
    you.root.position.y += Math.cos(t * 1.7) * 0.12 * dt;
    pose(you, dt);
  }
  const held = (): Held[] => hunts ? [] : [...(trap > 0 ? [{ fish: you, left: trap }] : []), ...[...friends.all.values()].filter((f) => f.trap > 0 && f.fish.root.visible).map((f) => ({ fish: f.fish, left: f.trap }))];
  /** What got you, and what happens after you have seen it. */
  let caught: { by: Fish | undefined; left: number; readonly back: () => void } | undefined;
  /** The hunter whose mouth is nearest. */
  function hunterAt(p: THREE.Vector3): Fish | undefined {
    const m = new THREE.Vector3();
    const gap = (f: Fish): number => mouthAt(f, m).distanceTo(p);
    return hunters.things.map((h) => h.fish).filter((f) => f.root.visible).sort((a, b) => gap(a) - gap(b))[0];
  }
  function arrive(next: number, rest: number, x: number, y: number): void {
    life = next;
    lives = rest;
    if (rest <= 0) return goOut();
    you.root.position.set(x, y, 0);
    you.v.set(0, 0);
    you.shown = 0.01;
    world.air = world.flop = world.hopping = 0;
    eye.set(x, y, eye.z);
  }
  function land(): void {
    const { back } = caught!;
    caught = undefined;
    you.caught = null;
    back();
    blink.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' });
  }
  /** Into the mouth, then a moment with whoever ate you. */
  function beEaten(dt: number): void {
    const { by } = caught!;
    if (by && you.caught !== null) {
      if (pullIn(by, you, dt * PULL)) {
        crunch({ place }, by, mine, true);
        sound.play('chomp');
        world.kick = 0.2;
        you.caught = null;
        you.root.visible = false;
        setLamp(world.yourLamp, 0, 0);
      }
    } else if (by) you.root.position.copy(by.root.position);
    pose(you, dt);
    if ((caught!.left -= dt) <= 0) land();
  }
  function ate({ by, what, i, turn }: Extract<ToPlayer, { k: 'ate' }>): void {
    const eater = by === me.id ? you : friends.all.get(by)?.fish;
    if (what === 'pearl') {
      const at = extras.pearlsAt.find((p) => p.id === i);
      if (at) place.burst(at.x, at.y, '#ffd98a', 70, 6, 1.3);
      if (by === me.id) {
        sound.play('pearl');
        hud.say('You got the golden pearl!');
      } else if (names.has(by)) hud.say(`${names.get(by)} got the golden pearl.`);
      extras.pearls(extras.pearlsAt.filter((p) => p !== at));
    } else if (by === me.id || !eater) return;
    else if (what === 'crab' || what === 'flyer') critters.taken(what, i, turn, eater);
    else (what === 'prey' ? small : hunters).taken(i, turn, eater);
  }

  /** A predator eats too. */
  function gulped({ id, i, turn }: Extract<ToPlayer, { k: 'gulp' }>): void {
    const by = hunters.things[id]?.fish;
    if (by?.root.visible) small.taken(i, turn, by);
  }

  const swimming = (): Friend[] => [...friends.all.values()].filter((f) => f.lives > 0 && f.track.at(Infinity));
  function goOut(): void {
    you.root.visible = false;
    world.steering = false;
    world.air = 0;
    you.v.set(0, 0);
    you.stun = 0;
    wear(null, 0);
    setLamp(world.yourLamp, 0, 0);
    hud.watching();
  }
  /** Out of the round, the big button shows you the next one who still swims. */
  function press(): void {
    if (match.covered || caught || trap > 0) return;
    if (lives > 0 || !mode.lives) {
      if (you.stun > 0) return;
      const before = world.dash;
      dash(world);
      if (boost === 'freeze' && world.dash > before) on.say({ k: 'use' });
      return;
    }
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
  const fighter = (f: Fish): Fighter => ({ x: f.root.position.x, dir: f.dir, size: f.size });

  /** Your mouth opens near a friend you can bite, and the bite counts if the host agrees. */
  function bite(f: Friend): void {
    if (team) return;
    const q = f.fish.root.position;
    const p = you.root.position;
    if (f.taken || (!f.fish.root.visible && !f.safe)) return;
    if (f.safe || world.safe > 0 || world.air > 0 || !world.steering || you.stun > 0 || (q.x - p.x) * you.dir <= -0.3 * you.size) return;
    const [a, b] = [fighter(you), fighter(f.fish)];
    if (!canBite(mode, a, b) && !(boost === 'jaws' && jawsBite(a, b))) return nip(f);
    const gap = Math.hypot(q.x - world.lips.x, q.y - world.lips.y);
    const reach = you.size + f.fish.size;
    you.want = Math.max(you.want, 1 - THREE.MathUtils.smoothstep(gap, 1.1 * reach, 3.4 * reach));
    if (you.shut > 0 || !headReaches(p, you.dir, you.inner.rotation.z, you.size, bodyFor(f.fish))) return;
    on.say({ k: 'bite', what: 'friend', i: f.card.id, turn: f.life });
    relish(world, f.color, true);
    you.shut = 0.5;
  }

  /** Somebody bigger: with a friend's help you can bite its tail. */
  function nip(f: Friend): void {
    if (swimming().length + 1 < TEAM_FROM || !canNip(fighter(you), fighter(f.fish))) return;
    const q = f.fish.root.position;
    const gap = Math.hypot(q.x - f.fish.dir * f.fish.shown * TAIL - world.lips.x, q.y - world.lips.y);
    const reach = you.size + 0.45;
    you.want = Math.max(you.want, 1 - THREE.MathUtils.smoothstep(gap, reach, 2.6 * reach));
    if (gap > reach || you.shut > 0) return;
    on.say({ k: 'bite', what: 'friend', i: f.card.id, turn: f.life });
    you.chomp = 1;
    you.shut = NIP_EVERY;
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
    // Where flying animals are hunted, you see what goes on above you.
    const lift = level?.quarry?.kind === 'bird' || level?.quarry?.kind === 'shoal' ? SKYWARD : 0;
    const high = map.surface + lift + (world.air > 0 ? Math.max(2.5, p.y - map.surface - 2.5) : -2.7);
    eye.x += (clamp(p.x + you.v.x * 0.25, west + side, right - side) - eye.x) * k;
    eye.y += (clamp(p.y + you.v.y * 0.2 + 0.7 + lift * Math.max(0, Math.min(1, (p.y + 8) / 8)), bottom + floor, high + up) - eye.y) * k;
    // A little farther away than alone, so you see your friends come.
    eye.z += (standAt((18 + you.size * 6.5) * (caught ? CLOSER : 1), w, h) - eye.z) * k;
    stage.look(eye.x, eye.y, eye.z, Math.min(1, place.field.daylight(eye.x, Math.min(eye.y, 2)) + 0.1) * (1 - night * DARK), CALM ? 0 : world.kick, t);
  }
  const aura = new THREE.Color(mine);
  function shine(dt: number): void {
    const p = you.root.position;
    const { yourLamp: l } = world;
    l.color.lerp(aura, Math.min(1, dt * 2.5));
    l.p.set(p.x + you.dir * 0.4, p.y + 0.2, 1.5);
    setLamp(l, 1.7 + you.size + you.flash * 1.6, 1.2 + you.size * 1.5 + you.flash * 0.5);
    if (Math.random() < dt * you.v.length() * 6) place.spark(p.x - you.dir * you.shown * 1.7, p.y + (Math.random() - 0.5) * 0.8 * you.shown, 0, -you.v.x * 0.1, Math.random() - 0.5, boost ? boostOf(boost).color : mine, 0.07 + Math.random() * 0.1, 0.6 + Math.random() * 0.8);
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
    if (you.stun > 0) {
      world.wish.set(0, 0);
      you.shut = Math.max(you.shut, 0.1);
    }
    night += Math.sign((event === 'dark' ? 1 : 0) - night) * Math.min(Math.abs((event === 'dark' ? 1 : 0) - night), real * DUSK);
    place.day = daylight * (1 - night * DARK);
    const out = mode.lives > 0 && lives <= 0;
    if (caught) beEaten(real);
    else if (out) follow();
    else if (trap > 0) hunts ? follow() : wait(real, t);
    else swimYou(world, dt);
    mouthAt(you, world.lips);
    const show = clock.show(now);
    // A fish in somebody's mouth eats nothing.
    const steering = world.steering;
    if (caught || trap > 0) world.steering = false;
    small.step(world, real, show, (i, turn) => on.say({ k: 'bite', what: 'prey', i, turn }), (f) => relish(world, f.color, f.size > you.size * 0.8));
    hunters.step(world, real, show, (i, turn) => on.say({ k: 'bite', what: 'hunter', i, turn }), (f) => {
      relish(world, f.color, true);
      hud.say('You ate a hunter!');
    });
    critters.step(real, show, !out && !caught && trap <= 0 && !match.covered, (what, i, turn) => on.say({ k: 'bite', what, i, turn }));
    if (caught) world.steering = steering;
    friends.step(real, t, show, out || caught ? undefined : you);
    team?.step(real, t, show, held());
    if (!out && !caught && trap <= 0) {
      for (const f of friends.all.values()) bite(f);
      keepSolid(world, friends.all.values(), team ? [...hunters.things, ...team.giant] : hunters.things, small.things);
    }
    if (!caught) you.root.visible = !out && !(hunts && trap > 0) && (world.safe <= 0 || trap > 0 || Math.sin(t * 28) > -0.5);
    extras.step(real, t);
    if (!out && !caught && !(hunts && trap > 0)) shine(dt);
    if ((sentIn -= real) <= 0 && life >= 0 && !out && !caught) {
      sentIn = TELL;
      const p = you.root.position;
      on.say({ k: 'me', n: n++, life, x: p.x, y: p.y, vx: you.v.x, vy: you.v.y, dir: you.dir, seen: show }, false);
    }
    look(real, t);
    sound.track('open');
    sound.surface(world.air > 0);
    place.update(real, t, you.root.position.x, you.root.position.y);
    friends.pin(stage.camera, out ? undefined : you, { crown, dark: event === 'dark', team: team !== undefined });
    if (team) {
      signs?.pin(stage.camera, team.hints());
      health.pin(stage.camera, team.hurt());
    }
    extras.crown(stage.camera, crown === me.id && !out && !caught ? you : undefined);
    hud.tick(real, (out || (canDash(world) && you.stun <= 0 && trap <= 0)) && !match.covered, dashCharge(world));
    hud.stick(controls.knob());
    const lost = now - heard > SILENCE;
    if (lost) hud.say('Waiting for the host…', 0.5);
    else if (waiting) hud.say('Back again!', 1);
    waiting = lost;
    if ((chartIn -= real) > 0) return;
    chartIn = 0.15;
    const dots = [...friends.all.values()].filter((f) => f.lives > 0 && !f.hidden && event !== 'dark').map((f) => ({ at: [f.fish.root.position.x, f.fish.root.position.y] as Point, color: f.color, crown: f.card.id === crown }));
    chart.draw([you.root.position.x, you.root.position.y], extras.pearlsAt.map((p) => [p.x, p.y] as Point), team ? [...team.marks(), ...dots] : dots);
    rank();
  }

  const key = (e: KeyboardEvent): void => {
    if (e.code === 'Escape' && !e.repeat) return on.menu();
    if (e.code !== 'Space' || match.covered) return;
    e.preventDefault();
    press();
  };
  window.addEventListener('keydown', key);

  const match: Match = {
    world, ui, frame, color: mine, friends: friends.all, small: small.things, hunters: hunters.things, critters, team, get trapped() { return trap > 0; }, get bubbles() { return extras.bubblesAt; }, covered: false, steerTo: controls.pointAt,
    hear(m) {
      if (m.k === 'ate') return ate(m);
      if (m.k === 'bitten') return bitten(m);
      if (m.k === 'boost') return took(m);
      if (m.k === 'zap') return zapped(m);
      if (m.k === 'nip') return nipped(m);
      if (m.k === 'pinch') return pinched(m);
      if (m.k === 'gulp') return gulped(m);
      if (m.k === 'trap') return trapped(m);
      if (m.k === 'free') return freed(m);
      if (m.k === 'back') return cameBack(m);
      if (m.k === 'tiny') return shrunk(m);
      // Quick messages may overtake each other.
      if (m.k !== 'sea' || m.t <= newest) return;
      newest = m.t;
      heard = performance.now();
      clock.hear(m.t, heard);
      left = m.left;
      small.hear(m.prey, m.t, m.half);
      if (m.crabs) critters.hearCrabs(m.crabs, m.t);
      if (m.flyers) critters.hearFlyers(m.flyers, m.t);
      hunters.hear(m.hunters, m.t);
      for (const s of m.swimmers) {
        if (s.id !== me.id) friends.hear(s, m.t);
        else if (s.life === life && !caught) {
          world.safe = s.safe ? 1 : 0;
          grow(s.points);
          wear(s.lives > 0 ? s.boost : null, s.boostFor);
          you.stun = s.stun;
          // Whether you are caught comes with the news above, which always arrives. This only counts down.
          if (trap > 0 && s.trap > 0) trap = s.trap;
        }
      }
      if (m.team && team) {
        const had = team.skillOf(me.id);
        team.hear(m.team, m.t);
        const skill = team.skillOf(me.id);
        if (skill !== had) world.own = ownOf(skill);
        hud.skill(skill);
      }
      happen(m.event);
      crowned(m.crown);
      if (m.pearls.length && !extras.pearlsAt.length && event !== 'pearls') hud.say('A golden pearl! Be the first to get it.');
      extras.pearls(m.pearls);
      extras.bubbles(m.bubbles);
    },
    seat(list) {
      dress(list);
      friends.seat(list, me.id, colors);
    },
    dispose() {
      controls.dispose();
      hud.dispose();
      extras.dispose();
      team?.dispose();
      window.removeEventListener('keydown', key);
      ui.remove();
      place.dispose();
    },
  };
  return match;
}
