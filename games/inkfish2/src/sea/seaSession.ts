/** The open sea: one fish that is kept, on one long map that comes and goes around it. */
import * as THREE from 'three';
import { limitFor, limitGoal, limitNews, limitOpens, limitTag, type Limit } from './limits';
import { sound } from '../audio/sound';
import { hasBiome, pictureUrl } from '../engine/assets';
import { biomeOf } from '../engine/biomes';
import { makeFish, mouthAt } from '../engine/fish';
import { createPlace } from '../engine/place';
import type { Stage } from '../engine/stage';
import { floorBelow } from '../levels/field';
import type { Point } from '../levels/types';
import { ABILITIES, dealAtSea, take, type AbilityId } from '../logic/evolve';
import { force, sizeOf, standFor } from '../logic/growth';
import { HALF, margins, standAt } from '../logic/view';
import { keepApart } from '../play/apart';
import { makePearls, makeSprings } from '../play/cast';
import { makeControls } from '../play/controls';
import { makeDoors } from '../play/doors';
import { edible, gain, placeAtSea, type Morsel } from '../play/food';
import { makeSecrets } from '../play/secrets';
import { ABILITY_TINT, HEARTS, isFull, isGrown, maxHearts, setLamp, speedOf, type Sight, type World } from '../play/world';
import { canDash, dash, dashCharge, swimYou } from '../play/you';
import { LIMP } from '../logic/sting';
import { showCards } from '../ui/cards';
import { makeChart } from '../ui/chart';
import { button, el, isTouch } from '../ui/dom';
import { showEnding } from '../ui/ending';
import { makeHud } from '../ui/hud';
import { makeHealthBars } from '../play/health';
import { daylightAt, DAY, isNight, nightAt } from '../logic/day';
import { FRIGHT } from '../logic/foodChain';
import { showSeaBook } from '../ui/seaBook';
import { showTravel } from '../ui/travel';
import { PAGES, pageOf } from './book';
import { makeEvents, type EventKind, type SeaEvents as Happenings } from './events';
import { makeGiants, type Giants } from './giants';
import { LAIRS, type BossId, type Lair } from './lairs';
import { shareOf, areaAt, type Area, HOMES, OPEN_SEA, REGIONS, STORIES } from './openSea';
import { makeGates, type Gates } from './gates';
import { LAST_WORDS, MARKS, nextLine, nextSpot, tellerNow } from './tale';
import { makeTalk, timeFor, type Talk } from './talk';
import { clipOf } from './voices';
import { gateMiddle, GATES, isAwake, RUNES, runesOf, SIGHTS, waysFrom } from './sights';
import { wakeRegion, type RegionLife } from './region';
import { makeTenants } from './tenants';
import { makeWarmHeart, type WarmHeart } from './warmHeart';
import { heartLine, heartSpot, WOKE } from './warmTale';
import { showSeaPause } from './seaPause';
import { makeMend } from '../play/mend';
import { cellOf, spotOf, type SeaSave } from './seaSave';
import { makeSeaStream, type SeaStream } from './stream';

export interface SeaSession {
  readonly world: World;
  readonly stream: SeaStream;
  readonly seconds: number;
  paused: boolean;
  /** The water around the fish is there and the game runs. */
  readonly ready: boolean;
  frame(real: number, t: number): void;
  pick(id: AbilityId): void;
  steerTo(x: number, y: number): void;
  /** For the bots: puts the fish somewhere else. */
  moveTo(x: number, y: number): void;
  /** For the bots as well: the giants, what goes on, the clock, and the way through the gates. */
  readonly giants: Giants;
  readonly events: Happenings;
  readonly gates: Gates;
  readonly talk: Talk;
  readonly heart: WarmHeart;
  readonly tale: ReadonlySet<string>;
  clock: number;
  begin(kind: EventKind): void;
  travel(gate: number): void;
  dispose(): void;
}
export interface SeaEvents { save(fish: SeaSave): void; leave(): void; /** Begin again with a new fish. */ anew(): void }

/** A region wakes when you are this near. */
const WAKE = 56;
/** Exploring feeds you far better than small fish do, and more in each region: from the reef to the city. */
const PEARL_POINTS = [40, 90, 160, 240, 340] as const;
/** For each of the four great pearls in the Warm Deep. */
const GREAT_POINTS = 500;
const STORY_POINTS = [150, 400, 700, 1000] as const;
const SIGHT_POINTS = [25, 60, 110, 160, 240] as const;
const RUNE_POINTS = [30, 70, 130, 190, 260] as const;
/** A sight is found from this near, beside its own size. */
const SEES = 3.5;
/** What the giants leave you: how far your roar is heard, how many lives, how far eel sense reaches on the map, and the gold of a ruler. */
const ROAR = 10;
const ARMOUR = 2;
const SENSE = 70;
const GOLD = '#ffd23a';
/** The dot for what a pearl rain shows you. The story has the gold one. */
const SHOWN = '#ff8af0';
/** How long news of a gate stays, in seconds. */
const TELLS = 5.5;
/** Seconds for the gift of a giant. */
const READS_GIFT = 7;
/** The dark between two gates, in milliseconds. */
const VEIL = 550;
/** And the light before the end of the story. */
const DAWN = 1300;
/** You have to be this long in an area before its name is shown, in seconds, so its border does not chatter. */
const SETTLED = 1.2;
const CHART_EVERY = 0.2;
/** How much farther back you look from in the last region. */
const ROOMY = 0.3;
/** You reach a coral home from this near. */
const HOME = 2.6;
/** The fish is written down at least this often while something changed, in seconds. */
const SAVE_EVERY = 1.5;
/** This near to a part of the job of a region, its line is shown. */
const AT_JOB = 13;
/** How much brighter the sea gets with the strongest thump. */
const THUMP = 0.45;
const LAST_BITE = 0.9;
const LAST_BITE_SPEED = 0.35;
const WAKE_SAFE = 3;
const SKYWARD = 3.4;
const DEEP = -26;
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createSeaSession(stage: Stage, host: HTMLElement, had: SeaSave, on: SeaEvents): SeaSession {
  const level = OPEN_SEA;
  const stream = makeSeaStream(stage, level, had.secrets);
  const place = createPlace(stage, level, level.number, false, stream);
  const { player, aura } = biomeOf('reef');
  const you = makeFish(place.group, player, player, sizeOf(had.step, level.sizes));
  const glow = you.base;
  const homeAt = (i: number): Point => [HOMES[i]![0], floorBelow(place.field, ...HOMES[i]!) + 1.6];
  let home = had.home;
  const [startX, startY] = homeAt(home);
  you.root.position.set(startX, startY, 0);
  makeSprings(place, level);

  // Never the class `sea`: that is the canvas, and this layer would lie over it and take the mouse.
  const ui = el('div', `play open${isTouch() ? ' touch' : ''}`);
  const health = makeHealthBars(ui);
  host.append(ui);
  const chart = makeChart(level, place.field, place.biome.chart, false, true);
  const been = new Set(had.been);
  chart.recall(had.been.map(spotOf));
  place.onDig = (x, r) => chart.dug(x - r - 1, x + r + 1);
  const hud = makeHud(ui, chart, Array.from({ length: level.full - 2 }, (_, i) => (i + 1) / (level.full - 1)), { dash: () => !session.paused && push(), pause: () => pause() });

  /** The crystals of the sea first, by number. A fight adds its own at the end and takes them away again. */
  const doors = makeDoors(place, level);
  for (const i of had.doors) {
    const d = doors[i]!;
    d.broken = true;
    d.mesh.visible = false;
    setLamp(d.lamp, 0, 0);
  }
  const pearls = makePearls(place, level, []);
  for (const i of had.pearls) {
    const q = pearls[i]!;
    q.taken = true;
    q.mesh.visible = false;
    setLamp(q.lamp, 0, 0);
  }
  const regions: (RegionLife | undefined)[] = REGIONS.map(() => undefined);
  const regionOf = (x: number): number => Math.max(0, REGIONS.findIndex((r) => x < r.to));
  const awake = (): RegionLife[] => regions.filter((r) => r !== undefined);
  const stories = new Set(had.stories);
  const met = new Set(had.met);
  const bosses = new Set<BossId>(had.bosses);
  const runes = new Set(had.runes);
  const tale = new Set(had.tale);
  let { clock } = had;

  const sight: Sight = { x: startX, y: startY, across: 0, up: 0 };
  const limit = (): Limit => limitFor(bosses);
  /** An older fish may have stored up food at its limit. */
  const atLimit = (step: number, points: number): number => (limit().wake && step === limit().most ? Math.min(points, level.points![step - 1]!) : points);
  const world: World = {
    level, eels: [], rising: 0, place, you, yourLamp: place.lamp(0, 0, 0, aura, 2, 2, { always: true, shine: 0.45, behind: 2.3 }),
    get shoal() {
      return awake().flatMap((r) => r.shoal);
    },
    get predators() {
      return awake().flatMap((r) => r.near);
    },
    sizesAt: (x, y) => areaAt(x, y).sizes, sight,
    get most() {
      return limit().most;
    },
    doors, pearls, found: new Set(had.secrets), plates: [], mirror: 0, surge: 0,
    lips: new THREE.Vector3(), wish: new THREE.Vector2(), pinned: 0, progress: 0, headway: 0, was: new THREE.Vector2(startX, startY), steering: false, air: 0, ice: [], chill: 0, iced: false, sliding: 0, flop: 0, pushing: 0, hopping: 0, leaptFrom: new THREE.Vector2(startX, startY), skipped: false, rays: 0,
    armour: bosses.has('hailback') ? ARMOUR : 0, feast: 1, met: (page) => meet(page),
    step: had.step, points: atLimit(had.step, had.points), hearts: HEARTS + had.own.life + (bosses.has('hailback') ? ARMOUR : 0), own: had.own, eaten: 0,
    safe: WAKE_SAFE, springs: level.springs ?? [], dash: 0, grew: 0, pending: had.pending, hold: 0, kick: 0, say: (text, seconds) => tip(text, seconds), changed: () => refresh(),
  };
  dress();
  const secrets = makeSecrets(world);
  const giants = makeGiants(world, doors, bosses, { won });
  const events = makeEvents(world, {
    golden: (seconds) => regions[regionOf(you.root.position.x)]?.guests?.golden(seconds),
    useful: (kind) => kind === 'pearls' || !isGrown(world) || (kind === 'gold' && !met.has('gold')),
    thanks() {
      const hurt = world.hearts < maxHearts(world);
      if (hurt) world.hearts++;
      hint = hidden();
      you.flash = 1;
      place.ring(you.root.position.x, you.root.position.y, GOLD, 8);
      sound.play('win');
      tell(`${hurt ? 'A life back! ' : ''}${hint ? 'The sea shows you something hidden: follow the big pink dot on your map.' : 'You have found everything the sea can show you.'}`);
      refresh();
    },
  });
  /** What the pearl rain showed you, until you have found it. */
  let hint: { readonly at: Point; found(): boolean } | undefined;
  /** The nearest thing you have not found yet, best of all in this region. */
  function hidden(): typeof hint {
    const p = you.root.position;
    const here = regionOf(p.x);
    const far = (at: Point): number => Math.hypot(at[0] - p.x, at[1] - p.y) + (regionOf(at[0]) === here ? 0 : 2000);
    const all = [
      ...pearls.map((q) => ({ at: [q.x, q.y] as Point, found: () => q.taken })),
      ...level.secrets!.map((s, i) => ({ at: [s.x, s.y] as Point, found: () => world.found.has(i) })),
      ...GATES.flatMap((g, i) => g.runes.map((at, k) => ({ at, found: () => runes.has(i * RUNES + k) }))),
      ...SIGHTS.map((s) => ({ at: s.at, found: () => met.has(`sight-${s.key}`) })),
    ].filter((x) => !x.found());
    return all.sort((a, b) => far(a.at) - far(b.at))[0];
  }
  const gates = makeGates(world, runes, {
    reached(i) {
      const { key, name } = GATES[i]!;
      meet(key);
      const have = runesOf(i, runes);
      if (have < RUNES) tell(`${name} sleeps. Rune stones: ${have} of ${RUNES}. See your map!`);
      else if (!waysFrom(i, runes).length) tell(`${name} is awake. Wake another gate to travel!`);
      save();
    },
    rune(i) {
      const { name } = GATES[i]!;
      const awakeNow = isAwake(i, runes);
      sound.play(awakeNow ? 'win' : 'lantern');
      if (awakeNow) place.ring(...gateMiddle(place.field, i), GATES[i]!.light, 12);
      tell(awakeNow ? `The last rune stone! ${name} awakens.` : `A rune stone! ${runesOf(i, runes)} of ${RUNES} for ${name.replace('The', 'the')}.`);
      gain(world, RUNE_POINTS[i]!);
      save();
    },
  });
  const talk = makeTalk(world, ui, tale, bosses, {
    tell: (text) => tell(text),
    say: (text) => tip(text, 4),
    marked(q) {
      if (tale.has(`${q.id}-met`)) meet(`npc-${q.id}`);
      refresh();
      save();
    },
    thanked: (q) => gain(world, q.points),
    carries: (things) => hud.carry(things.map(({ key, name, light }) => ({ picture: pictureUrl(`fig_icon_${key}`), name, light }))),
    thumped(usual) {
      heart.thump();
      return heart.every(usual);
    },
  });
  const heart = makeWarmHeart(world, tale, () => !tellerNow(tale, bosses), {
    tell: (text) => tell(text),
    marked() {
      refresh();
      save();
    },
    pearl: () => gain(world, GREAT_POINTS),
    light: () => finale(),
  });
  let tenants = tale.has(WOKE) ? makeTenants(place, you) : undefined;
  const gateButton = button('use-gate main', 'Travel', () => openTravel());
  gateButton.hidden = true;
  const veil = el('div', 'veil');
  ui.append(gateButton, veil);

  /** Until this many seconds are over, news of the gates may be read: names of places and new fish keep quiet. */
  let telling = 0;
  /** A tip that came meanwhile. It is said only once, so it waits. */
  let held: (() => void) | undefined;
  function tip(text: string, seconds?: number): void {
    if (telling > 0 || talk.busy) held = () => hud.say(text, seconds);
    else hud.say(text, seconds);
  }
  function tell(text: string): void {
    hud.say(text, TELLS);
    telling = TELLS - 1;
  }
  /** Somebody new for the sea book. */
  function meet(page: string): void {
    if (met.has(page) || !pageOf(page)) return;
    met.add(page);
    // The first small fish of a new sea are met without a word: there is enough to read then.
    if (met.size > 4 && telling <= 0 && !talk.busy) hud.say(`${pageOf(page)!.name}: new in your sea book! ${met.size} of ${PAGES.length}.`, 3.5);
    if (met.size === PAGES.length) hud.say('Your sea book is full. You know the whole sea!', 7);
  }
  /** A giant's light is on its way to you. What it changes is said when the light has reached you. */
  let shines = false;
  function receive(): void {
    if (!shines || giants.fight) return;
    shines = false;
    for (const far of [5, 9]) place.ring(you.root.position.x, you.root.position.y, GOLD, far + you.size * 2);
    you.flash = 1;
    tell(limitOpens(limit()));
  }
  function won(lair: Lair): void {
    bosses.add(lair.id);
    met.add(`boss-${lair.id}`);
    if (lair.id === 'hailback') world.armour = ARMOUR;
    world.hearts = maxHearts(world);
    dress();
    you.flash = 0.3;
    place.ring(you.root.position.x, you.root.position.y, GOLD, 9);
    sound.play('win');
    hud.say(lair.id === 'warden' ? 'The Warden bows to you. You are the Ruler of the Sea!' : `${lair.name} gives you a gift: ${lair.gift.name}. ${lair.gift.does}`, READS_GIFT);
    telling = READS_GIFT;
    shines = true;
    save();
  }
  /** A dash, and with the gift of the Reef Giant a roar that hunters run from. */
  function push(): void {
    const before = world.dash;
    dash(world);
    if (world.dash <= before || !bosses.has('reefback')) return;
    const p = you.root.position;
    const heard = world.predators.filter((f) => f.away <= 0 && !edible(world, f) && Math.hypot(f.root.position.x - p.x, f.root.position.y - p.y) < ROAR + f.size);
    if (!heard.length) return;
    for (const f of heard) Object.assign(f, { fright: FRIGHT, quarry: undefined });
    place.ring(p.x, p.y, '#ff9a5a', ROAR);
    sound.play('growl', { pitch: 1.2, gain: 0.7 });
  }
  /** The next giant of this region that you could wake now. */
  const sleeper = (region: number): Lair | undefined => LAIRS.find((l) => l.region === region && !bosses.has(l.id) && world.step >= l.need);

  /** As big as your body can be now: said once, when you get there. */
  function grown(): void {
    const now = limit();
    if (world.step !== now.most || limits.has(now.most)) return;
    limits.add(now.most);
    if (had.step >= now.most) return;
    const { x, y } = you.root.position;
    for (const far of [5, 9, 14]) place.ring(x, y, GOLD, far + you.size * 2);
    place.burst(x, y, GOLD, 120, 9, 1.6);
    tip(limitNews(now), 7);
  }
  const limits = new Set<number>();
  function label(): string {
    const { fight } = giants;
    if (fight && !fight.won) return `${fight.lair.hits}: ${fight.giant.hits} of ${fight.lair.count}`;
    if (events.label) return events.label;
    const stuck = stopped();
    if (stuck) return limitGoal(stuck)!;
    const now = tellerNow(tale, bosses);
    if (now && !sideJob()) return nextLine(now, tale, bosses, world.step + force(world.own));
    const last = heart.job()?.line ?? heartLine(heart.step, tale);
    if (last && !sideJob()) return last;
    const region = regionOf(you.root.position.x);
    const r = regions[region];
    if (r?.story && !stories.has(r.story.def.id)) return r.story.goal.label(world);
    const giant = sleeper(region);
    if (giant) return `Wake ${giant.the} ${giant.where}`;
    const way = shutWay();
    if (way) return world.step + force(world.own) < way.need ? `Grow to size ${way.need - force(world.own)} to open the way to ${way.next}` : `Break the crystal in the dark passage to ${way.next}`;
    if (!isGrown(world)) return `Grow to size ${world.most}`;
    const other = LAIRS.find((l) => !bosses.has(l.id));
    if (other) return `Wake ${other.the} ${other.where}`;
    return `${bosses.has('warden') ? 'The sea is yours' : 'Your sea book'}: ${met.size} of ${PAGES.length} found`;
  }
  /** Only a giant can help you grow now. */
  function stopped(): Limit | undefined {
    const now = limit();
    return now.wake && world.step >= now.most ? now : undefined;
  }
  /** The job of this region shows while you are at it. Else the story comes first. */
  function sideJob(): boolean {
    const p = you.root.position;
    const story = regions[regionOf(p.x)]?.story;
    return story !== undefined && !stories.has(story.def.id) && story.goal.finds(world).some(({ at: [x, y] }) => Math.hypot(x - p.x, y - p.y) < AT_JOB);
  }
  /** The first passage onwards from here that is still shut. */
  function shutWay(): { readonly at: Point; readonly need: number; readonly next: string } | undefined {
    for (let i = regionOf(you.root.position.x); i < REGIONS.length - 1; i++) {
      const { pass } = REGIONS[i]!;
      if (!pass) continue;
      const d = doors[pass.door]!;
      if (!d.broken) return { at: [d.x, d.y], need: pass.need, next: REGIONS[i + 1]!.name };
    }
    return undefined;
  }
  /** Every size is an equal part of the tube, or the first ones would not show. */
  function growth(): number {
    const [from, to] = [level.points![world.step - 1]!, level.points![world.step] ?? Infinity];
    return (world.step - 1 + Math.min(1, (world.points - from) / (to - from))) / (level.full - 1);
  }
  function refresh(): void {
    hud.show({
      hearts: world.hearts, maxHearts: maxHearts(world), step: world.step, full: level.full, most: world.most, tag: limitTag(limit()), growth: growth(),
      goal: label(), goalDone: met.size === PAGES.length, pearls: pearls.filter((p) => p.taken).length, maxPearls: pearls.length, own: world.own,
    });
  }

  const written = (): SeaSave => ({
    version: 4, points: Math.floor(world.points), step: world.step, pending: world.pending, own: world.own, home,
    doors: doors.slice(0, level.crystals.length).flatMap((d, i) => (d.broken ? [i] : [])), secrets: [...world.found].sort((a, b) => a - b), pearls: pearls.flatMap((p, i) => (p.taken ? [i] : [])),
    stories: [...stories], been: [...been].sort((a, b) => a - b),
    met: [...met], bosses: LAIRS.map((l) => l.id).filter((id) => bosses.has(id)), runes: [...runes].sort((a, b) => a - b), tale: MARKS.filter((m) => tale.has(m)), clock: Math.floor(clock), born: had.born,
  });
  let kept = JSON.stringify(had);
  let saveIn = SAVE_EVERY;
  function save(): void {
    const now = written();
    const text = JSON.stringify(now);
    if (text === kept) return;
    kept = text;
    on.save(now);
  }

  function dress(): void {
    you.fin.value = world.own.fins * 0.3;
    you.base = glow + world.own.glow * 0.7;
    you.mark.value.set('#fff');
    for (const [k, color] of Object.entries(ABILITY_TINT)) if (world.own[k as AbilityId]) you.mark.value.lerp(new THREE.Color(color), 0.45);
    if (!bosses.has('warden')) return;
    you.mark.value.lerp(new THREE.Color(GOLD), 0.7);
    you.base += 0.5;
  }
  function offer(): void {
    // Written down first: a page closed with the cards open still owes them.
    save();
    session.paused = true;
    world.pending--;
    // Each region teaches its own skills.
    showCards(ui, dealAtSea(place.biome.fish, world.own), world.own, world.step - world.pending, (id) => session.pick(id));
  }
  function pick(id: AbilityId): void {
    ui.querySelector('.evolve')?.remove();
    world.own = take(world.own, id);
    session.paused = false;
    if (id === 'life') world.hearts = maxHearts(world);
    you.flash = 1;
    world.safe = 1.5;
    dress();
    place.burst(you.root.position.x, you.root.position.y, '#5fe3ff', 80, 8, 1.4);
    hud.say(`${ABILITIES[id].name}!`);
    refresh();
    if (world.pending > 0) offer();
    else save();
  }

  let closeMenu: (() => void) | undefined;
  function pause(): void {
    // Also while the sea is still filling, or nobody could leave when it never does.
    if (session.paused || travelling || heart.ending) return;
    session.paused = true;
    openPause();
  }
  function openPause(): void {
    closeMenu = showSeaPause(ui, { goal: label(), where: REGIONS[regionOf(you.root.position.x)]!.name, pages: [met.size, PAGES.length] }, { resume, book: openBook, leave: on.leave, anew: on.anew });
  }
  /** The book takes the place of the menu, and gives it back. */
  function openBook(): void {
    closeMenu?.();
    closeMenu = showSeaBook(ui, met, {
      back() {
        closeMenu?.();
        openPause();
      },
    });
  }
  /** The gates you could go to from here, right now. */
  const waysNow = (): number[] => (gates.at === undefined || giants.fight || travelling ? [] : waysFrom(gates.at, runes));
  /** What the map shows of the gate of this region: where it is, and once you were there, its rune stones. */
  function gateDots(i: number): { readonly at: Point; readonly color: string }[] {
    const g = GATES[i]!;
    if (isAwake(i, runes)) return [];
    return (met.has(g.key) ? g.runes.filter((_, k) => !runes.has(i * RUNES + k)) : [g.at]).map((at) => ({ at, color: g.light }));
  }
  function openTravel(): void {
    if (session.paused || !ready) return;
    const to = waysNow();
    if (!to.length) return;
    session.paused = true;
    closeMenu = showTravel(ui, to.map((i) => ({ region: REGIONS[i]!.name, go: () => travel(i) })), { close: resume });
  }
  /** Into the light of one gate, and out of the other. */
  function travel(gate: number): void {
    resume();
    travelling = true;
    gateButton.hidden = true;
    veil.classList.remove('gold');
    veil.classList.add('on');
    sound.play('dive', { pitch: 0.7 });
    setTimeout(() => {
      if (over) return;
      const [x, y] = gateMiddle(place.field, gate);
      moveTo(x, y);
      world.safe = WAKE_SAFE;
      travelling = false;
      area = next = areaAt(x, y);
      hud.say(`${area.name}. ${who(area.sizes)}`, 4);
      place.ring(x, y, GATES[gate]!.light, 8);
    }, VEIL);
  }
  let travelling = false;
  /** The end of the story: all you have seen of the sea, and whose back it is. */
  function finale(): void {
    travelling = true;
    veil.classList.add('gold', 'on');
    setTimeout(() => {
      if (over) return;
      save();
      session.paused = true;
      closeMenu = undefined;
      const close = showEnding(ui, {
        map: chart.water(), at: you.root.position.x / level.world.right,
        before: [{ from: 0.6, text: 'This is your whole sea.' }, { from: 5.5, text: 'And your whole sea... is somebody.' }],
        lines: LAST_WORDS.map((text) => ({ text, seconds: timeFor(text) + 0.8, voice: () => sound.speak(clipOf(text)!) })),
      }, () => {
        close();
        travelling = false;
        session.paused = false;
        meet('the-heart');
        world.safe = WAKE_SAFE;
        tenants ??= makeTenants(place, you);
        veil.classList.remove('on');
        tell('A tiny coral grows on your back. And look: somebody has moved in!');
        refresh();
        save();
      });
    }, DAWN);
  }
  function resume(): void {
    if (!closeMenu) return;
    closeMenu();
    closeMenu = undefined;
    session.paused = false;
    world.safe = Math.max(world.safe, 1);
  }

  let ready = false;
  let over = false;
  /** Waits until the water around the fish is there. */
  function gather(then: () => void): void {
    ready = false;
    const note = el('div', 'loading-note', 'The sea is filling…');
    note.setAttribute('role', 'status');
    ui.append(note);
    void stream.settle(you.root.position.x).then(() => {
      if (over) return;
      note.remove();
      ready = true;
      wake();
      for (const r of awake()) r.finish();
      for (const f of world.shoal) {
        placeAtSea(world, f, true);
      }
      then();
    });
  }
  function wake(): void {
    const { x } = you.root.position;
    REGIONS.forEach((r, i) => {
      if (regions[i] || x < r.from - WAKE || x > r.to + WAKE || !hasBiome(r.biome)) return;
      regions[i] = wakeRegion(world, i, { stories, night: () => isNight(clock), known: (page) => met.has(page) });
    });
  }
  function moveTo(x: number, y: number): void {
    you.root.position.set(x, y, 0);
    you.v.set(0, 0);
    Object.assign(world, { air: 0, flop: 0, hopping: 0, pushing: 0, iced: false, sliding: 0, dash: 0 });
    world.was.set(x, y);
    world.leaptFrom.set(x, y);
    eye.set(x, y, eye.z);
    see();
    giants.end();
    if (!stream.stands(x)) gather(() => undefined);
  }

  let ending: number | undefined;
  const lose = (): void => void (ending ??= LAST_BITE);
  /** The last life is gone. You keep everything and wake up at home. */
  function sleep(): void {
    ending = undefined;
    moveTo(...homeAt(home));
    world.hearts = maxHearts(world);
    world.safe = WAKE_SAFE;
    you.stun = 0;
    hud.say('You wake up at your coral home. You kept everything.', 4.5);
    place.burst(you.root.position.x, you.root.position.y, '#7dffd9', 80, 6, 1.3);
    refresh();
  }

  function visitHomes(): void {
    const p = you.root.position;
    for (const r of awake()) {
      for (const [i, h] of r.homes) {
        h.full.value = i === home ? 1 : 0.15;
        if (world.air > 0 || Math.hypot(p.x - h.at[0], p.y - h.at[1]) > HOME + you.size) continue;
        const hurt = world.hearts < maxHearts(world);
        if (i === home && !hurt) continue;
        if (i !== home) hud.say('This coral is your home now.', 3.5);
        else hud.say('Home! All your lives are back.');
        home = i;
        world.hearts = maxHearts(world);
        you.flash = 1;
        sound.play('lantern');
        place.burst(h.at[0], h.at[1], '#7dffd9', 60, 5);
        refresh();
      }
    }
  }
  function takePearls(): void {
    const p = you.root.position;
    for (const q of pearls) {
      if (q.taken || Math.hypot(q.x - p.x, q.y - p.y) > 0.6 + you.size) continue;
      q.taken = true;
      q.mesh.visible = false;
      setLamp(q.lamp, 0, 0);
      you.flash = 1;
      place.burst(q.x, q.y, '#fff0c8', 70, 6, 1.3);
      sound.play('pearl');
      hud.say(`A pearl! ${pearls.filter((o) => o.taken).length} of ${pearls.length}.`);
      gain(world, PEARL_POINTS[regionOf(q.x)]!);
    }
  }
  function follow(): void {
    for (const r of awake()) {
      if (r.story && !stories.has(r.story.def.id) && r.story.goal.done(world)) {
        stories.add(r.story.def.id);
        hud.say(r.story.def.cheer, 4);
        sound.play('win');
        gain(world, STORY_POINTS[r.story.def.region]!);
      }
      const p = you.root.position;
      for (const { sight: s, y } of r.sights) {
        const page = `sight-${s.key}`;
        if (met.has(page) || world.air > 0 || Math.hypot(p.x - s.at[0], p.y - y) > SEES + s.tall * 0.5) continue;
        met.add(page);
        hud.say(`${s.name}. ${s.line}`, 5.5);
        sound.play('lantern', { pitch: 0.8 });
        place.ring(s.at[0], y, s.light, s.tall);
        gain(world, SIGHT_POINTS[regionOf(s.at[0])]!);
      }
    }
  }
  let dark = isNight(clock);
  /** The sun goes round, and other fish come out. */
  function pass(dt: number): void {
    clock = (clock + dt) % DAY;
    place.day = daylightAt(clock) * (CALM ? 1 : 1 + THUMP * talk.beat);
    place.night(nightAt(clock));
    if (isNight(clock) === dark) return;
    dark = !dark;
    if (!giants.fight) hud.say(dark ? 'Night falls. Other fish come out now.' : 'A new morning in the sea.', 4);
  }

  const controls = makeControls(stage, {
    steer(touch) {
      world.steering = true;
      if (touch) ui.classList.add('touch');
    },
    click: () => !session.paused && push(),
  });

  let trail = 0;
  const tint = new THREE.Color();
  function shine(dt: number): void {
    const p = you.root.position;
    const [a, b] = bosses.has('warden') ? [GOLD, '#fff0b0'] : place.biome.wake;
    const spread = (r: number): number => (Math.random() - 0.5) * 2 * r;
    for (trail += world.air > 0 ? 0 : dt * you.v.length() * 6; trail > 1; trail--) {
      place.spark(p.x - you.dir * you.shown * 1.7 + spread(0.2), p.y + spread(0.4) * you.shown, spread(0.25), -you.v.x * 0.1, spread(0.3), Math.random() < 0.5 ? a : b, (0.07 + Math.random() * 0.1) * Math.max(1, you.size), 0.6 + Math.random() * 0.8);
    }
    const { yourLamp: l, own } = world;
    l.color.lerp(tint.set(place.biome.aura), Math.min(1, dt * 0.5));
    l.p.set(p.x + you.dir * 0.4, p.y + 0.2, 1.5);
    setLamp(l, 1.7 + you.size + own.glow * 3.4 + you.flash * 1.6, 1.2 + you.size * 1.5 + own.glow * 1.1 + you.flash * 0.5);
    for (const q of pearls) if (!q.taken) q.mesh.position.y = q.y + Math.sin(q.x * 0.2 + performance.now() / 600) * 0.12;
  }

  const eye = new THREE.Vector3(startX, startY, standAt(standFor(you.size), window.innerWidth, window.innerHeight));
  /** The camera looks a little down. */
  const DROOP = 0.7;
  function see(): void {
    const up = eye.z * HALF;
    Object.assign(sight, { x: eye.x, y: eye.y - DROOP, up, across: (up * window.innerWidth) / window.innerHeight });
  }
  see();
  function look(dt: number, t: number): void {
    const p = you.root.position;
    const { left, right, bottom } = level.world;
    const { innerWidth: w, innerHeight: h } = window;
    const { side, floor, up } = margins(eye.z, w, h);
    const high = level.surface + (world.air > 0 ? Math.max(2.5, p.y - level.surface - 2.5) : -2.7 + SKYWARD * (1 - THREE.MathUtils.smoothstep(level.surface - p.y, 1, 4.5)));
    const { clamp } = THREE.MathUtils;
    const k = Math.min(1, dt * 3.2);
    eye.x += (clamp(p.x + you.v.x * 0.25, left + side, right - side) - eye.x) * k;
    eye.y += (clamp(p.y + you.v.y * 0.2 + 0.7, bottom + floor, high + up) - eye.y) * k;
    // It steps back slowly, so you can watch the sea become smaller.
    // The last halls are great rooms, and want to be seen.
    const wide = 1 + ROOMY * shareOf(REGIONS.length - 1, p.x);
    eye.z += (standAt(standFor(you.size), w, h) * wide - eye.z) * Math.min(1, dt * 1.6);
    see();
    stage.look(eye.x, eye.y, eye.z, Math.min(1, (place.field.daylight(eye.x, Math.min(eye.y, 2)) + 0.1) * place.day), CALM ? 0 : world.kick, t);
  }

  const heal = makeMend(world, () => {
    hud.say('A life back!');
    refresh();
  });
  function live(dt: number, t: number): void {
    controls.read(world.wish, you.root.position, speedOf(world));
    if (you.stun > 0) world.wish.multiplyScalar(LIMP);
    // The pearls sing now, so your fish stays and listens.
    if (heart.ending) world.wish.set(...heart.rests([you.root.position.x, you.root.position.y]));
    swimYou(world, dt);
    mouthAt(you, world.lips);
    takePearls();
    wake();
    const here = regionOf(you.root.position.x);
    regions.forEach((r, i) => r?.step(world, dt, t, i === here, lose));
    heal(dt);
    pass(dt);
    giants.step(dt, t, (i) => regions[i] !== undefined, lose);
    receive();
    events.step(dt, here, giants.fight !== undefined || world.air > 0 && events.kind === undefined);
    gates.step(dt, t);
    talk.step(dt, t, giants.fight !== undefined || heart.ending);
    heart.tick(dt, t);
    tenants?.(dt, t);
    grown();
    secrets.step(dt);
    visitHomes();
    follow();
    keepApart(world, giants.fight?.solid ? giants.fight.giant : undefined, dt);
    you.root.visible = world.safe <= 0 || world.grew > 0 || Math.sin(t * 28) > -0.5;
    shine(dt);
  }

  let chartIn = 0;
  let area: Area | undefined;
  let next: Area | undefined;
  let settled = 0;
  let lastLabel = '';
  function paper(real: number): void {
    if ((chartIn -= real) > 0) return;
    chartIn = CHART_EVERY;
    const p = you.root.position;
    if (ready) {
      been.add(cellOf([p.x, p.y]));
    }
    const r = regions[regionOf(p.x)];
    if (hint?.found()) hint = undefined;
    const part = tellerNow(tale, bosses);
    const spot = stopped()?.wake?.wake ?? (part ? nextSpot(part, tale, bosses) : heart.job()?.at ?? heartSpot(heart.step, tale, [p.x, p.y]));
    const hunted = giants.fight && !giants.fight.won ? giants.fight.giant.target?.() ?? [] : undefined;
    const job = hunted ?? (r?.story && !stories.has(r.story.def.id) ? r.story.goal.finds(world).map((f) => f.at) : sleeper(regionOf(p.x)) ? [sleeper(regionOf(p.x))!.wake] : shutWay() ? [shutWay()!.at] : LAIRS.filter((l) => !bosses.has(l.id)).slice(0, 1).map((l) => l.wake));
    const sensed = bosses.has('oldeel') ? [...pearls.filter((q) => !q.taken), ...level.secrets!.filter((_, i) => !world.found.has(i))].filter((q) => Math.abs(q.x - p.x) < SENSE).map((q): Point => [q.x, q.y]) : [];
    const shut = doors.filter((d) => !d.broken && d.look !== 'block').map((d) => ({ at: [d.x, d.y] as Point, color: d.color }));
    const beds = HOMES.map((at, i) => ({ at, color: i === home ? '#7dffd9' : '#3fae96' }));
    chart.draw([p.x, p.y], [...job, ...secrets.heard(), ...sensed], [...pearls.filter((q) => !q.taken).map((q) => ({ at: [q.x, q.y] as Point, color: '#fff0c8' })), ...shut, ...beds, ...GATES.map((g, i) => ({ at: g.at, color: isAwake(i, runes) ? g.light : '#8a8fc0' }))], [...gateDots(regionOf(p.x)), ...(hint ? [{ at: hint.at, color: SHOWN, big: true }] : []), ...(spot && !hunted ? [{ at: spot, color: GOLD, big: true }] : [])]);
    gateButton.hidden = !waysNow().length;
    const now = label();
    const shows = `${now} ${limitTag(limit())} ${world.most}`;
    if (shows !== lastLabel) refresh();
    lastLabel = shows;
    const there = areaAt(p.x, p.y);
    settled = there === next ? settled + CHART_EVERY : 0;
    next = there;
    if (there === area || settled < SETTLED || giants.fight || telling > 0 || talk.busy) return;
    area = there;
    if (heart.ending || heart.step === 'touch') return;
    hud.say(`${there.name}. ${who(there.sizes)}`, 4);
  }
  /** Who swims here, seen with your eyes. */
  function who([least, most]: readonly [number, number]): string {
    if (edible(world, { size: most } as Morsel)) return most < you.size * 0.4 ? 'The fish here are tiny for you. Bigger ones feed you better.' : 'You can eat every small fish here.';
    return edible(world, { size: least } as Morsel) ? 'Some fish here are still too big for you.' : 'The fish here are too big for you!';
  }

  let seconds = 0;
  function frame(real: number, t: number): void {
    // Should the next piece ever come late, the sea holds its breath instead of showing its edge.
    if (ready && !stream.stands(you.root.position.x)) gather(() => undefined);
    let dt = session.paused || !ready || travelling ? 0 : real;
    if (ready && !travelling) veil.classList.remove('on');
    seconds += dt;
    telling -= dt;
    if (held && telling <= 0 && !talk.busy) {
      held();
      held = undefined;
    }
    if (ending !== undefined && dt) {
      if ((ending -= dt) <= 0) {
        sleep();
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
    look(real, t);
    const { fight } = giants;
    health.pin(stage.camera, fight && !fight.won ? [{ fish: fight.giant.fish, left: 1 - fight.giant.hits / fight.lair.count }] : []);
    sound.track(giants.fight && !giants.fight.won ? 'chase' : you.root.position.y < DEEP ? 'deep' : 'open');
    sound.surface(world.air > 0);
    sound.hush(session.paused);
    place.update(dt, t, you.root.position.x, you.root.position.y);
    hud.tick(real, canDash(world) && !session.paused, dashCharge(world));
    hud.stick(controls.knob());
    paper(real);
    if ((saveIn -= real) <= 0) {
      saveIn = SAVE_EVERY;
      if (!session.paused) save();
    }
    if (!session.paused && ready && ending === undefined && world.pending > 0 && world.hold <= 0 && world.grew <= 0) offer();
  }

  const key = (e: KeyboardEvent): void => {
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) return closeMenu ? resume() : pause();
    if (e.code === 'KeyR' && !e.repeat && !gateButton.hidden) return openTravel();
    if (e.code !== 'Space' || session.paused) return;
    e.preventDefault();
    push();
  };
  const leave = (): void => {
    controls.release();
    pause();
    if (!ui.querySelector('.evolve')) save();
  };
  const away = (): void => {
    if (document.hidden) leave();
  };
  window.addEventListener('keydown', key);
  window.addEventListener('blur', leave);
  document.addEventListener('visibilitychange', away);

  const session: SeaSession = {
    world, stream, frame, pick, moveTo, giants, events, gates, talk, heart, tale, travel, begin: events.begin, paused: false,
    get clock() {
      return clock;
    },
    set clock(to) {
      clock = to;
    },
    steerTo: controls.pointAt,
    get ready() {
      return ready;
    },
    get seconds() {
      return seconds;
    },
    dispose() {
      over = true;
      // A hand of cards on the screen is still owed to the fish.
      if (ui.querySelector('.evolve')) world.pending++;
      save();
      controls.dispose();
      hud.dispose();
      window.removeEventListener('keydown', key);
      window.removeEventListener('blur', leave);
      document.removeEventListener('visibilitychange', away);
      heart.dispose();
      sound.silence();
      ui.remove();
      place.dispose();
    },
  };
  refresh();
  gather(() => hud.say(had.points ? 'Welcome back! Your fish is as big as you left it.' : 'Eat, explore, and rest at glowing coral. Your fish is kept for good.', 6));
  return session;
}
