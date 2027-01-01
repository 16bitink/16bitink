/** The sea that all friends share. It runs only on the host's device, and has the last word on who ate what. No graphics and no network here. */
import type { CoopLevel } from '../coop/levels';
import { GROUND } from '../coop/pack';
import { isAtHome, SQUEEZES, swimAfter, withinLeash } from '../coop/scent';
import { makeTeam, type Mate, type Team, type TeamNews } from '../coop/team';
import { makeField, type Field } from '../levels/field';
import { pushFishOut, pushOut } from '../levels/push';
import { bodyOf, lipsOf, reached } from '../logic/bodies';
import { makeTrack } from './motion';
import { lean, spread } from './crowd';
import { BOOSTS, BUBBLE_EVERY, BUBBLES, canNip, CHILLED, CROWN_WORTH, crownFor, FREEZE_REACH, jawsBite, NIP_EVERY, SHOCKED, SPARED, TEAM_FROM, TEAM_IN, TEAM_REST, TEAM_WORTH } from './boosts';
import { eventAt, EVENT_LASTS, FRENZY_WIDE, FRENZY_WORTH, HUNGRY, planEvents, RAIN, type Planned } from './events';
import type { Bubble, Food, HunterAt, Morsel, PearlAt, Swimmer, ToPlayer } from './messages';
import type { MapSize, PartyMap } from './maps';
import { emptiest, mostCrowded, outOfSight } from './larder';
import { canBite, modeOf, type Mode } from './modes';
import { CRAB_MIDDLE, makeWildlife, shockCrab, type HostCrab } from './wildlife';
import { afterBite, ASLEEP, bites, CRAB_WORTH, FLYER_WORTH, HUNTER_BACK, HUNTER_WORTH, isMeal, partySize, PEARL_EVERY, PEARL_WORTH, preyWorth, ROUND, SAFE } from './rules';

const SCHOOLS: Readonly<Record<MapSize, readonly [tiny: number, middle: number, big: number]>> = { small: [32, 16, 10], medium: [44, 21, 14], large: [66, 31, 20] };
/** Sizes of the small fish: many tiny ones, some for size 2, a few for size 3 and up. Every screen knows them, so they are never sent. */
export function preySizes(size: MapSize): readonly number[] {
  const [tiny, middle, big] = SCHOOLS[size];
  return [...Array.from({ length: tiny }, (_, i) => 0.18 + (i % 8) * 0.022), ...Array.from({ length: middle }, (_, i) => 0.38 + (i % 4) * 0.035), ...Array.from({ length: big }, (_, i) => 0.52 + (i % 5) * 0.035)];
}
/** News is always a little old, so the host is generous about distance. */
const SLACK = 3.2;
const SIGHT = 7;
const RANGE = 9;
/** Seconds a hunter lingers where it lost a Sweet scent, and how long it tries to swim home. */
const LOOKS_ROUND = 2.5;
const TOO_LONG = 9;
/** Guards go after each other from this near. */
const PACK = 24;
const PEARL_REACH = 0.8;
/** Small fish never appear this close to a player. */
const APART = 6;
/** A screen may lag this far, in milliseconds, and still be believed about where the hunters were. */
const LATE = 400;
/** A bite from behind still counts when the other turned round this long ago, in seconds: news travels slowly. */
const TURNED = 0.4;
/** In a round you can lose, somebody who walked away does not keep the others waiting longer than this. */
const WALKED_AWAY = 15;
/** Pictures may still be loading before the first word. */
const LOADING = 45;
/** Who comes in later than this watches until the next round. */
const TOO_LATE = 25;
/** A moment to see the last bite. */
const LAST_LOOK = 2.5;
/** In a feeding frenzy one of so many small fish comes. The rest stay where they are, so nobody's water is empty. */
const GATHER = 3;
/** Where flying animals are hunted, small fish keep this far under the surface, and swim from whoever is this near, this fast. */
const HERDED = { deep: 6.5, shy: 5, flees: 5.4, sinks: 0.55 } as const;
/** Small fish flee from a predator this near to its middle, for size 1. It is a little faster. */
const SCATTER = { near: 2.6, flees: 3.6 } as const;
/** One of so many small fish has no ground on a hunt. */
const ROAMS = 4;
/** How many open places are compared for a new fish, and how often a crowd is thinned out, in seconds. */
const CHOICES = 16;
const TIDY_EVERY = 0.3;
/** After a pinch nothing gets you for so many seconds. */
const SPARE = 2;
/** Who took a life, when it was not a friend: a hunter, or nobody because the player walked away. */
export const BY_HUNTER = -1;
export const BY_NOBODY = -2;
const NO_FISH = { x: 0, y: 0, vx: 0, vy: 0 } as const;

type Loose<T> = { -readonly [K in keyof T]: T[K] };
interface Player extends Loose<Swimmer> { skill: Mate['skill']; rest: number; quiet: number; seq: number; /** Seconds since it last turned round. */ turned: number; /** When it was out of the round. */ outAt: number; /** Who bit its tail, and when. */ nips: readonly { readonly by: number; readonly at: number }[]; /** When it last bit a tail itself, and until when its own is left alone. */ nipAt: number; toughTill: number }
interface Small extends Loose<Morsel> { readonly i: number; readonly size: number; dir: number; speed: number; bob: number }
interface Hunter extends Loose<HunterAt> { readonly size: number; readonly home: { readonly x: number; readonly y: number }; dir: number; back: number; shut: number; stun: number; /** On its way after a Sweet scent or home from it, and for how long it has smelled nothing. */ out: boolean; lost: number; /** It has the scent itself, and does not only go after its mate. */ scents: boolean; /** Where it last smelled something. */ last: { readonly x: number; readonly y: number } | null }
type News = Extract<ToPlayer, { k: 'ate' | 'bitten' | 'boost' | 'zap' | 'nip' | 'pinch' | 'gulp' }> | TeamNews;

export interface Sea {
  readonly field: Field;
  /** `atMost`: the lives somebody had who left this round and comes back. */
  join(id: number, atMost?: number): void;
  /** Says how many lives were left. */
  leave(id: number): number | undefined;
  /** Where a player's own device says it is. */
  moved(id: number, m: { readonly n: number; readonly life: number; readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly dir: number; /** The moment of this sea it had on its screen. */ readonly seen: number }): void;
  /** A player says it bit something. Nothing happens if that cannot be true. */
  claim(id: number, what: Food | 'friend', i: number, turn: number): void;
  /** A player dashed with a Cold burst. */
  use(id: number): void;
  step(dt: number): void;
  /** What happened since the last call. */
  news(): readonly News[];
  /** Remembers where the hunters are, as every screen is about to hear with the time `t`. */
  mark(t: number): void;
  view(t: number): Extract<ToPlayer, { k: 'sea' }>;
  /** Best first. A tie shares a place. */
  scores(): readonly { readonly id: number; readonly points: number; readonly place: number }[];
  readonly left: number;
  /** Set when friends play a level together. */
  readonly team: Team | undefined;
  /** Seconds since the start. */
  readonly time: number;
  hurry(seconds: number): void;
  /** Jumps ahead in the round. For the bots in dev/. */
  skip(seconds: number): void;
  /** Sets somebody's points. For the bots in dev/. */
  give(id: number, points: number): void;
}

/** `firstLife` differs from round to round, so what was sent in the last one cannot count in this one. */
export function makeSea(map: PartyMap, random: () => number = Math.random, firstLife = 0, mode: Mode = modeOf('feast')): Sea {
  const rock = makeField(map);
  const { left: west, right: east, bottom } = map.world;
  const players = new Map<number, Player>();
  let told: News[] = [];
  let left = ROUND;
  let time = 0;
  let most = 0;
  let ending = LAST_LOOK;
  const alive = (): Player[] => [...players.values()].filter((p) => p.lives > 0);
  let pearls: readonly PearlAt[] = [];
  let pearlId = 0;
  let bubbles: readonly Bubble[] = [];
  let bubbleIn = BUBBLE_EVERY / 2;
  let crown: number | null = null;
  const team = mode.team ? makeTeam(map as CoopLevel, rock, () => [...players.values()] satisfies Mate[], (n) => void told.push(n), random) : undefined;
  /** For a team, shut doors are rock to everything that swims. */
  const field = team?.field ?? rock;
  const plan = mode.team ? [] : planEvents(random);
  let event: Planned | undefined;
  /** Where the food is in a feeding frenzy. */
  let feast: { readonly x: number; readonly y: number } | undefined;
  let pearlIn = PEARL_EVERY / 2;
  const between = (a: number, b: number): number => a + random() * (b - a);
  const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
  const herded = (map as CoopLevel).quarry?.kind === 'bird';
  const room = (x: number, y: number): number => (y > map.surface - (herded ? HERDED.deep : 0.8) ? -1 : field.solid(x, y));

  /** Open water, away from every player if there is any. `near` keeps it around one place. */
  function openSpot(r: number, near?: { readonly x: number; readonly y: number }, wide = FRENZY_WIDE): { x: number; y: number } {
    let found: { x: number; y: number } | undefined;
    for (let i = 0; i < 90; i++) {
      const spot = near ? { x: near.x + between(-wide, wide), y: near.y + between(-wide, wide) * 0.6 } : { x: between(west + 3, east - 3), y: between(bottom + 2, map.surface - 1) };
      if (room(spot.x, spot.y) < r) continue;
      found = spot;
      if (alive().every((p) => Math.hypot(p.x - spot.x, p.y - spot.y) > APART)) break;
    }
    return found ?? { x: map.start[0], y: map.start[1] };
  }
  /** On a hunt most of the small fish live where a predator keeps watch. Only the tiniest swim about. */
  const grounds = mode.hunts && !(map as CoopLevel).quarry ? [...map.predators, ...((map as CoopLevel).giant ? [{ x: (map as CoopLevel).giant!.nest[0], y: (map as CoopLevel).giant!.nest[1] }] : [])] : [];
  const groundOf = (f: Pick<Small, 'i'>): { readonly x: number; readonly y: number } | undefined => (f.i % ROAMS === 0 ? undefined : grounds[f.i % grounds.length]);
  /** Where a small fish starts: among the feast, or where the sea is emptiest. */
  function startOf(f: Small): { readonly x: number; readonly y: number } {
    if (feast && f.i % GATHER === 0) return openSpot(0.6 + f.size, feast);
    const ground = groundOf(f);
    if (ground) return openSpot(0.6 + f.size, ground, GROUND);
    return emptiest(Array.from({ length: CHOICES }, () => openSpot(0.6 + f.size)), f.size, prey.filter((o) => o !== f && o.turn > 0))!;
  }
  const place = (f: Small, { x, y } = startOf(f)): void => {
    Object.assign(f, { x, y });
    f.dir = random() < 0.5 ? -1 : 1;
    f.speed = between(0.9, 1.9);
    f.turn++;
  };
  const prey = preySizes(map.size).map((size, i): Small => ({ ...NO_FISH, i, size, dir: 1, speed: 1, bob: random() * 6, turn: 0 }));
  const hunters = map.predators.map(({ x, y, size }, i): Hunter => ({ ...NO_FISH, x, y, size, home: { x, y }, dir: i % 2 ? 1 : -1, turn: 0, away: false, want: 0, back: 0, shut: 0, stun: 0, out: false, lost: 0, scents: false, last: null }));
  for (const f of prey) place(f);
  /** Where the hunters were in the last messages. Every screen draws them from the same numbers. */
  const seenAt = hunters.map(() => makeTrack());
  let marked = -Infinity;
  /** Hunters bite what they reach on the victim's own screen, not here: news of both is on its way, and nobody likes to be eaten from afar. */
  function snap(p: Player, seen: number): void {
    const size = partySize(p.points);
    if (!canBeBitten(p) || p.boost === 'cloak' || team?.calm) return;
    const body = bodyOf(p, p.dir, lean(p), size);
    const t = clamp(seen, marked - LATE, marked + LATE);
    const h = hunters.find((o, i) => {
      // On a Sweet scent it wants nobody else, so the others can slip past.
      const busy = o.out && o.lost < LOOKS_ROUND && p.skill !== 'lure';
      const at = o.away || busy || !bites(o.size, size) || o.shut > 0 || o.stun > 0 ? undefined : seenAt[i]!.at(t);
      return at && reached(lipsOf(at, Math.abs(at.vx) > 0.2 ? Math.sign(at.vx) : o.dir, lean(at), o.size, 0.95), body, o.size);
    });
    if (!h) return;
    h.shut = 1.5;
    if (team) {
      if (team.bite(p)) team.fed(hunters.indexOf(h));
    }
    else if (!shocks(p, h)) sendHome(p, BY_HUNTER);
  }

  /** The home farthest from every fish that could bite you. */
  function homeFor(id: number): { x: number; y: number } {
    const others = [...alive().filter((p) => p.id !== id), ...hunters.filter((h) => !h.away)];
    const gap = ([x, y]: readonly [number, number]): number => Math.min(60, ...others.map((o) => Math.hypot(o.x - x, o.y - y)));
    const [x, y] = map.homes.reduce((best, h) => (gap(h) > gap(best) ? h : best));
    return { x, y };
  }
  const canBeBitten = (p: Player): boolean => p.lives > 0 && p.trap <= 0 && p.rest <= 0 && p.quiet < ASLEEP && p.y < map.surface + 0.2;
  function sendHome(p: Player, by: number): void {
    p.points = afterBite(p.points);
    p.life++;
    p.rest = SAFE;
    p.safe = true;
    p.stun = 0;
    p.boost = null;
    p.nips = [];
    // Hunters only cost you a size: friends decide who stays.
    if (mode.lives && by !== BY_HUNTER && --p.lives <= 0) p.outAt = time;
    Object.assign(p, homeFor(p.id), { vx: 0, vy: 0 });
    told.push({ k: 'bitten', id: p.id, by, x: p.x, y: p.y, life: p.life, lives: p.lives });
  }

  /** Shock skin stops one bite. Says whether it did. */
  function shocks(p: Player, biter: Player | Hunter | HostCrab): boolean {
    if (p.boost !== 'shock') return false;
    p.boost = null;
    p.rest = SPARED;
    p.safe = true;
    if ('track' in biter) shockCrab(biter);
    else biter.stun = SHOCKED;
    told.push({ k: 'zap', by: p.id, boost: 'shock', x: p.x, y: p.y, hit: 'id' in biter ? [biter.id] : [] });
    return true;
  }
  /** A bite in the tail of somebody bigger. The second one within a moment takes a size off it. */
  function nip(p: Player, q: Player): void {
    const size = { mine: partySize(p.points), theirs: partySize(q.points) };
    const behind = [q.dir, ...(q.turned < TURNED ? [-q.dir] : [])].some((dir) => canNip({ x: p.x, dir: p.dir, size: size.mine }, { x: q.x, dir, size: size.theirs }, 1));
    if (!behind || alive().length < TEAM_FROM || time < p.nipAt + NIP_EVERY || time < q.toughTill || shocks(q, p)) return;
    p.nipAt = time;
    const helper = q.nips.find((n) => n.by !== p.id && time - n.at < TEAM_IN && players.has(n.by))?.by ?? null;
    told.push({ k: 'nip', id: q.id, by: p.id, helper });
    if (helper === null) return void (q.nips = [{ by: p.id, at: time }]);
    q.nips = [];
    q.toughTill = time + TEAM_REST;
    q.points = afterBite(q.points);
    for (const one of [p, players.get(helper)!]) one.points += TEAM_WORTH;
  }

  /** On a hunt small fish scatter before a predator. Where flying animals are hunted, friends below drive them up too, and left alone they sink back. */
  function herd(f: Small): void {
    const beast = hunters.find((h) => !h.away && Math.hypot(h.x - f.x, h.y - f.y) < SCATTER.near * h.size + 1);
    const near = beast ? [beast] : !herded ? [] : alive().filter((p) => p.trap <= 0 && p.quiet < ASLEEP && Math.hypot(p.x - f.x, p.y - f.y) < HERDED.shy);
    const [x, y] = near.reduce(([a, b], p) => [a + f.x - p.x, b + f.y - p.y], [0, 0]);
    const l = Math.hypot(x, y);
    if (l > 0.01) {
      const fast = beast ? SCATTER.flees : HERDED.flees;
      // Only friends bring bait to the surface.
      const up = beast && herded && f.y > map.surface - HERDED.deep ? 0 : Infinity;
      [f.vx, f.vy] = [(x / l) * fast, Math.min(up, (y / l) * fast)];
      if (Math.abs(f.vx) > 1) f.dir = Math.sign(f.vx);
    } else if (herded && f.y > map.surface - HERDED.deep) f.vy -= HERDED.sinks;
  }
  /** Something of the sea has eaten small fish `i`. */
  function lose(i: number, beast?: number): void {
    const f = prey[i]!;
    if (beast !== undefined) told.push({ k: 'gulp', id: beast, i, turn: f.turn });
    place(f);
  }
  function drift(f: Small, dt: number): void {
    f.vx = f.dir * f.speed;
    f.vy = Math.sin(time * 0.8 + f.bob) * 0.5;
    if (field.solid(f.x + f.dir * (0.9 + f.size), f.y) < 0.25) f.dir *= -1;
    const ground = groundOf(f);
    if (ground && (f.x - ground.x) * f.dir > GROUND) f.dir *= -1;
    if (mode.hunts) herd(f);
    f.x += f.vx * dt;
    f.y = Math.min(map.surface - 0.6 - f.size, f.y + f.vy * dt);
    pushOut(field.solid, f, 0, 0, 0.2 + f.size * 0.7);
  }
  const sees = (a: { x: number; y: number }, b: { x: number; y: number }): boolean => {
    for (let i = 1; i < 6; i++) if (field.solid(a.x + ((b.x - a.x) * i) / 6, a.y + ((b.y - a.y) * i) / 6) < 0.1) return false;
    return true;
  };
  /** Two or three friends meet fewer hunters than six. */
  const guards = team ? ((map as CoopLevel).guards ?? 0) : 0;
  const comes = (h: Hunter): boolean => !team || players.size > 3 || hunters.indexOf(h) < guards + (map as CoopLevel).few;
  /** For the hunters of a team: after whoever smells sweet, and home again afterwards. Says whether it did. */
  function follows(h: Hunter, dt: number): boolean {
    if (!team || h.shut > 0) return false;
    const scent = withinLeash(h) ? team.scentAt(h.x, h.y, (to) => sees(h, to)) : undefined;
    // Guards hunt together: where one goes, the other goes after it.
    const mate = scent || !withinLeash(h) || hunters.indexOf(h) >= guards ? undefined : hunters.slice(0, guards).find((o) => o !== h && o.scents && !o.away && Math.hypot(o.x - h.x, o.y - h.y) < PACK && sees(h, o));
    h.scents = scent !== undefined;
    const bait = scent ?? mate;
    if (bait) {
      h.lost = 0;
      h.out = true;
      h.last = { x: bait.x, y: bait.y };
      swimAfter(h, bait, dt, field, map.surface, h.size, true);
      return true;
    }
    if (!h.out) return false;
    h.lost += dt;
    // It swims on to where the smell was and looks around for a moment, before it goes home.
    if (h.lost <= LOOKS_ROUND && h.last && withinLeash(h)) swimAfter(h, h.last, dt, field, map.surface, h.size, false);
    else if (h.lost > LOOKS_ROUND) swimAfter(h, h.home, dt, field, map.surface, h.size, false);
    if (isAtHome(h)) h.out = false;
    // The way back may be round a corner: once nobody sees it, it is home.
    else if (h.lost > TOO_LONG && alive().every((p) => Math.hypot(p.x - h.x, p.y - h.y) > APART && Math.hypot(p.x - h.home.x, p.y - h.home.y) > APART)) {
      Object.assign(h, { ...h.home, out: false, away: true, back: 0.5 });
    }
    return true;
  }
  /** On a hunt the pack works out what each predator does. */
  function obey(h: Hunter, i: number): void {
    const b = team!.pack![i]!;
    Object.assign(h, { x: b.at.x, y: b.at.y, vx: b.at.vx, vy: b.at.vy, dir: b.at.dir, want: b.at.want, away: b.gone || (h.away && b.wounds.left <= 0) });
    h.shut = b.wounds.left > 0 ? b.rests : 1;
  }
  function hunt(h: Hunter, dt: number): void {
    if (!comes(h)) return void (h.away = true);
    if (h.away) {
      if ((h.back -= dt) > 0) return;
      h.away = false;
      Object.assign(h, h.home);
    }
    h.shut = Math.max(0, h.shut - dt);
    h.stun = Math.max(0, h.stun - dt);
    if (h.stun > 0) return void (h.vx = h.vy = h.want = 0);
    if (follows(h, dt)) return;
    const hungry = event?.id === 'hunt' ? HUNGRY : { speed: 1, sight: event?.id === 'dark' ? 0.6 : 1 };
    const mouth = { x: h.x + h.dir * h.size * 1.75, y: h.y };
    const meals = h.shut > 0 ? [] : [...players.values()].filter((p) => canBeBitten(p) && p.boost !== 'cloak' && bites(h.size, partySize(p.points)));
    const gapTo = (p: Player): number => Math.hypot(p.x - mouth.x, (p.y - mouth.y) * 1.5);
    const meal = meals.filter((p) => gapTo(p) < SIGHT * hungry.sight && sees(h, p)).sort((a, b) => gapTo(a) - gapTo(b))[0];
    h.want = 0;
    h.vx = h.dir * 1.1 * hungry.speed;
    h.vy = Math.sin(time * 0.6 + h.home.x) * 0.35 + (h.home.y - h.y) * 0.25;
    if (Math.abs(h.x - h.home.x) > RANGE && Math.sign(h.x - h.home.x) === h.dir) h.dir *= -1;
    const blocked = field.solid(h.x + h.dir * h.size * 2.1, h.y) < 0.4;
    // It turns before rock, unless it is after somebody: then the rock stops it.
    if (blocked && !(meal && (meal.x - mouth.x) * h.dir >= 0)) h.dir = Math.sign(h.home.x - h.x) || -h.dir;
    else if (meal) {
      const size = partySize(meal.points);
      const gap = gapTo(meal);
      if ((meal.x - mouth.x) * h.dir < -size) h.dir = Math.sign(meal.x - h.x) || h.dir;
      else {
        h.want = clamp(1 - (gap - 1.7) / 3.3, 0, 1);
        h.vx += h.dir * h.want * 2.9 * hungry.speed;
        h.vy += Math.sign(meal.y - h.y) * h.want * 1.5;
      }
    }
    h.x += h.vx * dt;
    h.y = Math.min(map.surface - 0.3 - h.size, h.y + h.vy * dt);
    pushFishOut(field.solid, h, h.dir, lean(h), h.size);
  }
  function tendPearl(dt: number): void {
    if (!pearls.length) {
      if ((pearlIn -= dt) <= 0) addPearl();
      return;
    }
    for (const at of pearls) {
      const by = taker(at);
      if (!by) continue;
      by.points += PEARL_WORTH;
      told.push({ k: 'ate', by: by.id, what: 'pearl', i: at.id, turn: 0 });
      pearls = pearls.filter((o) => o !== at);
      pearlIn = PEARL_EVERY;
    }
  }
  const addPearl = (): void => void (pearls = [...pearls, { id: pearlId++, ...openSpot(1.6) }]);
  const taker = ({ x, y }: { readonly x: number; readonly y: number }): Player | undefined => alive().find((p) => p.quiet < ASLEEP && Math.hypot(p.x - x, p.y - y) < PEARL_REACH + partySize(p.points));
  function tendBubbles(dt: number): void {
    if (bubbles.length < BUBBLES[map.size] && (bubbleIn -= dt) <= 0) {
      const kinds = BOOSTS.filter((b) => !bubbles.some((o) => o.boost === b.id));
      bubbles = [...bubbles, { ...openSpot(1.6), boost: kinds[Math.min(kinds.length - 1, Math.floor(random() * kinds.length))]!.id }];
      bubbleIn = BUBBLE_EVERY;
    }
    bubbles = bubbles.filter((b) => {
      const by = taker(b);
      if (by) {
        by.boost = b.boost;
        by.boostFor = BOOSTS.find((o) => o.id === b.boost)!.lasts;
        told.push({ k: 'boost', id: by.id, boost: b.boost, x: b.x, y: b.y });
      }
      return !by;
    });
  }
  function tendEvent(): void {
    const now = eventAt(plan, time);
    if (now === event) return;
    event = now;
    feast = now?.id === 'frenzy' ? openSpot(2.4) : undefined;
    if (feast) for (const f of prey) if (f.i % GATHER === 0) place(f);
    if (now?.id === 'pearls') for (let i = 0; i < RAIN; i++) addPearl();
  }
  /** Moves one fish out of the thickest crowd that nobody sees to where the sea is emptiest. After a frenzy the sea is even again in a moment. */
  let tidyIn = TIDY_EVERY;
  function tidy(dt: number): void {
    if ((tidyIn -= dt) > 0) return;
    tidyIn = TIDY_EVERY;
    const all = alive();
    const f = mostCrowded(prey, (o) => outOfSight(o, all) && !groundOf(o) && !(feast && o.i % GATHER === 0));
    if (!f) return;
    const spots = Array.from({ length: CHOICES }, () => openSpot(0.6 + f.size)).filter((s) => outOfSight(s, all));
    const to = emptiest(spots, f.size, prey.filter((o) => o !== f));
    if (to) place(f, to);
  }
  const wild = makeWildlife(map, field);
  /** A crab's claws: a size smaller, but you stay where you are. */
  function pinch(id: number, i: number): void {
    const p = players.get(id)!;
    if (shocks(p, wild.crabs[i]!)) return;
    // In a team a crab costs a moment, never a size.
    if (!team) p.points = afterBite(p.points);
    p.rest = SPARE;
    p.safe = true;
    told.push({ k: 'pinch', id, i });
  }
  function tendWild(dt: number): void {
    const all = alive();
    const open = all.filter((p) => canBeBitten(p) && p.boost !== 'cloak').map((p) => ({ id: p.id, x: p.x, y: p.y, size: partySize(p.points) }));
    wild.step(dt, time, all, open, pinch);
  }
  /** Whoever eats grows, in a team too. */
  function reward(p: Player, worth: number): void {
    if (team) team.eat(p, worth);
    else p.points += worth;
  }
  /** A bite at a crab or a flying animal. */
  function claimWild(p: Player, what: 'crab' | 'flyer', i: number, turn: number): void {
    const f = what === 'crab' ? wild.crabs[i] : wild.flyers[i];
    const up = what === 'crab' && f ? CRAB_MIDDLE * f.size : 0;
    if (!f || f.away || f.turn !== turn || !isMeal(f.size, partySize(p.points)) || !reaches(p, { x: f.x, y: f.y + up }, f.size)) return;
    reward(p, what === 'crab' ? CRAB_WORTH : FLYER_WORTH);
    wild.eat(f);
    told.push({ k: 'ate', by: p.id, what, i, turn });
  }
  /** Those who walked away do not keep the others waiting. */
  function tire(p: Player): void {
    if (!mode.lives || p.lives <= 0) return;
    const gone = p.quiet > (p.seq < 0 && p.life === firstLife ? LOADING : WALKED_AWAY);
    if (!gone) return;
    p.lives = 1;
    sendHome(p, BY_NOBODY);
  }
  /** One fish left of more than one, or none at all. */
  function settleRound(dt: number): void {
    most = Math.max(most, players.size);
    const swim = alive().length;
    if (!mode.lives || swim > 1 || (swim === 1 && most < 2)) return void (ending = LAST_LOOK);
    if ((ending -= dt) <= 0) left = 0;
  }
  const ranked = (a: Player, b: Player): number => (mode.lives ? b.lives - a.lives || b.outAt - a.outAt : 0) || b.points - a.points;
  const settle = (f: { x: number; y: number; vx: number; vy: number; dir: number }, size: number): void => {
    f.y = Math.min(f.y, map.surface - 0.6 - size);
    // One on its way through a narrow den stays slim when somebody bumps into it, or the rock would shoot it out.
    if ('home' in f) pushFishOut(field.solid, f, f.dir, lean(f), 'out' in f && f.out ? size * SQUEEZES : size);
    else pushOut(field.solid, f, 0, 0, 0.2 + size * 0.7);
  };
  /** Whether `p` may bite `q` now, or could a moment ago. */
  const mayBite = (p: Player, q: Player): boolean => {
    const [mine, theirs] = [partySize(p.points), partySize(q.points)];
    return [q.dir, ...(q.turned < TURNED ? [-q.dir] : [])].some((dir) => [p.dir, ...(p.turned < TURNED ? [-p.dir] : [])].some((own) => canBite(mode, { x: p.x, dir: own, size: mine }, { x: q.x, dir, size: theirs }, 1))) || (p.boost === 'jaws' && jawsBite({ x: p.x, dir: p.dir, size: mine }, { x: q.x, dir: q.dir, size: theirs }));
  };
  const reaches = (p: Player, q: { x: number; y: number }, size: number): boolean => Math.hypot(p.x - q.x, p.y - q.y) < partySize(p.points) * 2.8 + size * 1.5 + SLACK;

  return {
    field,
    join(id, atMost = Infinity) {
      players.set(id, { ...NO_FISH, ...(team?.homeFor(id) ?? homeFor(id)), skill: null, trap: 0, tiny: 0, boost: null, boostFor: 0, stun: 0, nips: [], nipAt: -9, toughTill: 0, id, dir: 1, points: 0, safe: true, life: firstLife, rest: SAFE, quiet: 0, seq: -1, turned: 9, outAt: -1, lives: !mode.lives ? 1 : time > TOO_LATE ? 0 : Math.min(mode.lives, atMost) });
      const p = players.get(id)!;
      told.push({ k: 'bitten', id, by: id, x: p.x, y: p.y, life: firstLife, lives: p.lives });
    },
    leave(id) {
      const lives = players.get(id)?.lives;
      players.delete(id);
      return lives;
    },
    moved(id, m) {
      const p = players.get(id);
      // Old news, or sent before it heard that it was bitten.
      if (!p || p.lives <= 0 || m.life !== p.life || m.n <= p.seq) return;
      p.seq = m.n;
      p.quiet = 0;
      // In a bubble you stay where it is.
      if (p.trap > 0) return;
      p.x = clamp(m.x, west, east);
      p.y = clamp(m.y, bottom, map.sky ?? map.surface);
      p.vx = m.vx;
      p.vy = m.vy;
      if (m.dir !== p.dir) p.turned = 0;
      p.dir = m.dir;
      snap(p, m.seen);
      team?.snap(p, m.seen);
    },
    claim(id, what, i, turn) {
      const p = players.get(id);
      if (!p || p.lives <= 0 || p.quiet >= ASLEEP || p.stun > 0 || p.trap > 0) return;
      const size = partySize(p.points);
      if (what === 'prey') {
        const f = prey[i];
        if (!f || f.turn !== turn || !isMeal(f.size, size) || !reaches(p, f, f.size)) return;
        reward(p, preyWorth(f.size) * (event?.id === 'frenzy' ? FRENZY_WORTH : 1));
        told.push({ k: 'ate', by: id, what, i, turn });
        place(f);
      } else if (what === 'hunter') {
        const h = hunters[i];
        if (!h || h.away || h.turn !== turn || !bites(size, h.size) || !reaches(p, h, h.size)) return;
        reward(p, HUNTER_WORTH);
        team?.hunted(i);
        h.away = true;
        h.back = HUNTER_BACK;
        h.turn++;
        told.push({ k: 'ate', by: id, what, i, turn });
      } else if (what !== 'friend') claimWild(p, what, i, turn);
      else if (!team) {
        const q = players.get(i);
        if (!q || q === p || q.life !== turn || p.rest > 0 || !canBeBitten(q) || !reaches(p, q, partySize(q.points))) return;
        if (!mayBite(p, q)) return nip(p, q);
        if (shocks(q, p)) return;
        p.points += mode.worth + (q.id === crown ? CROWN_WORTH : 0);
        sendHome(q, id);
      }
    },
    use(id) {
      const p = players.get(id);
      if (!p || p.lives <= 0 || p.boost !== 'freeze') return;
      p.boost = null;
      const near = (f: { x: number; y: number }, size: number): boolean => Math.hypot(f.x - p.x, f.y - p.y) < FREEZE_REACH + size && sees(p, f);
      const hit = alive().filter((q) => q !== p && canBeBitten(q) && near(q, partySize(q.points)));
      for (const f of [...hit, ...hunters.filter((h) => !h.away && near(h, h.size))]) f.stun = CHILLED;
      told.push({ k: 'zap', by: id, boost: 'freeze', x: p.x, y: p.y, hit: hit.map((q) => q.id) });
    },
    step(dt) {
      time += dt;
      tendEvent();
      // A team has all the time it wants.
      left = team ? (team.over ? 0 : ROUND) : Math.max(0, left - dt);
      for (const p of players.values()) {
        p.rest = Math.max(0, p.rest - dt);
        p.quiet += dt;
        p.turned += dt;
        p.stun = Math.max(0, p.stun - dt);
        p.boostFor = p.boost ? Math.max(0, p.boostFor - dt) : 0;
        if (p.boostFor <= 0) p.boost = null;
        p.safe = p.rest > 0 || p.quiet >= ASLEEP;
      }
      for (const f of prey) drift(f, dt);
      if (team?.pack) hunters.forEach(obey);
      else for (const h of hunters) hunt(h, dt);
      spread({ prey, hunters: hunters.filter((h) => !h.away), players: alive().filter((p) => p.rest <= 0 && p.quiet < ASLEEP).map((p) => ({ ...p, size: partySize(p.points) })), settle });
      for (const p of alive()) tire(p);
      tendWild(dt);
      tidy(dt);
      if (team) return team.step(dt, time, hunters.filter((h) => !h.away), mode.hunts ? prey : [], lose);
      settleRound(dt);
      tendPearl(dt);
      tendBubbles(dt);
      crown = crownFor(alive().filter((p) => p.quiet < ASLEEP), crown);
    },
    news() {
      const out = told;
      told = [];
      return out;
    },
    mark(t) {
      marked = t;
      team?.mark(t);
      hunters.forEach((h, i) => (h.away ? seenAt[i]!.clear() : seenAt[i]!.push(t, { x: h.x, y: h.y, vx: h.vx, vy: h.vy })));
    },
    view: (t) => ({ k: 'sea', t, left: team ? Math.min(3600, time) : left, swimmers: [...players.values()], half: null, prey, flyers: wild.flyers, crabs: wild.crabs, hunters, pearls, bubbles, crown, event: event ? { id: event.id, left: event.at + EVENT_LASTS - time } : null, team: team?.view ?? null }),
    scores() {
      const all = [...players.values()].sort(ranked);
      return all.map((p) => ({ id: p.id, points: p.points, place: all.findIndex((q) => ranked(q, p) === 0) + 1 }));
    },
    skip(seconds) {
      time += seconds;
      left = Math.max(1, left - seconds);
    },
    give(id, points) {
      const p = players.get(id);
      if (team) team.give(points);
      else if (p) p.points = points;
    },
    hurry: (seconds) => void (left = Math.min(left, seconds)),
    team,
    get time() {
      return time;
    },
    get left() {
      return left;
    },
  };
}
