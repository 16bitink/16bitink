/** The story of the open sea: something goes thump, and everybody has an idea what it is. Who tells it, what they miss, and what comes next. Plain data and rules, no graphics.
 *  Nobody may give away what the thump really is before the end. */
import type { Point } from '../levels/types';
import { HEART_MARKS, WOKE } from './warmTale';
import { put, roomAt } from './wide';
import { LAIRS, type BossId, type Lair } from './lairs';

export interface Missing { readonly key: 'horn' | 'seed' | 'pipe' | 'hand'; readonly name: string; readonly at: Point; readonly tall: number; readonly light: string; /** Where it is, and the size you need to get there. */ readonly where: string; readonly need: number }
export interface Teller {
  /** The figure is `npc_<id>`, and `item_<key>` what they miss: see `figures/shapes.ts`. */
  readonly id: 'shelly' | 'moss' | 'pebble' | 'tock';
  readonly region: number;
  readonly name: string;
  readonly where: string;
  /** Stands on the ground below this spot. */
  readonly at: Point;
  readonly tall: number;
  readonly light: string;
  readonly item: Missing;
  readonly boss: BossId;
  readonly says: {
    readonly hello: readonly string[];
    /** While you look for it: too small to get there, or not. */
    readonly small: string;
    readonly waits: string;
    /** You brought it before you were asked. */
    readonly early: string;
    readonly thanks: readonly string[];
    /** Then where to go, or what is new when that giant is awake already. */
    readonly giant: readonly string[];
    readonly awake: readonly string[];
    readonly after: string;
    /** Once you have found out what it is. */
    readonly knows: string;
  };
  /** Said to everyone once this giant is awake. */
  readonly louder: string;
  readonly points: number;
}
const PLAN: readonly Teller[] = [
  {
    id: 'shelly', region: 0, name: 'Shelly', where: 'in the Nursery', at: [15.6, 1.6], tall: 1.75, light: '#ffa04a', boss: 'reefback',
    item: { key: 'horn', name: 'shell horn', at: [27, -30.5], tall: 1, light: '#ffb45a', where: 'by the Snail House', need: 3 },
    says: {
      hello: ['Did you hear that? Thump! It never stops.', 'It is thunder, I think. Or my neighbour.', 'With my shell horn I could ask it! But the horn is at my house, deep down behind the crystals.'],
      small: 'My horn is at the Snail House, deep down. Eat a little and grow first, small one!',
      waits: 'My horn is at the Snail House, right below us. I left the light on.',
      early: 'You found my horn? You clever little fish!',
      thanks: ['My horn! Now be very quiet...'],
      giant: ['It answered me! Thunder does not do that.', 'It is loudest at the Sunny Arches, where the Reef Giant sleeps. Wake it. Maybe it knows!'],
      awake: ['It answered me! Thunder does not do that.', 'And it is louder since the Reef Giant is awake. How odd!'],
      after: 'Thump, thump. So it is not my neighbour.',
      knows: 'So the thump is somebody! Good morning, somebody!',
    },
    louder: 'THUMP! Now the whole reef can feel it. And something answers, far away in the Drowned Forest...', points: 200,
  },
  {
    id: 'moss', region: 1, name: 'Moss', where: 'under the Old Trees', at: [443, -1.2], tall: 2.2, light: '#7dff9a', boss: 'oldeel',
    item: { key: 'seed', name: 'singing seed', at: [566.5, -37], tall: 1.8, light: '#a8ff3a', where: 'by the Seed Ring', need: 5 },
    says: {
      hello: ['Hmmm... hello, little one. Do you feel it? Thump.', 'It is the trees. They grow, and they stomp their roots.', 'My singing seed could call them. But it rolled away, down to the Seed Ring.'],
      small: 'The Seed Ring lies deep below the roots. Eat well first. I have time. I always have time.',
      waits: 'My seed is by the Seed Ring, down in the Deep Roots. It hums when it is lonely.',
      early: 'Oh! My seed. I was just about to look for it. Since last spring.',
      thanks: ['Thank you. Now listen... slowly...'],
      giant: ['It sang back! Trees cannot sing. I have asked them.', 'It came from the Tangled Bay, where the Old Eel sleeps. Go and wake it. Gently.'],
      awake: ['It sang back! Trees cannot sing. I have asked them.', 'And it grew louder when the Old Eel woke. Hmmm.'],
      after: 'Thump. I take a nap between two of them now.',
      knows: 'Hmmm. All these years I thought I was the old one here.',
    },
    louder: 'THUMP! The roots are shaking. And far away, in the Frozen Sea, the ice begins to crack...', points: 400,
  },
  {
    id: 'pebble', region: 2, name: 'Pebble', where: 'at the Broken Cliffs', at: [829.3, -5.5], tall: 2.4, light: '#8ae0ff', boss: 'hailback',
    item: { key: 'pipe', name: 'ice pipe', at: [1060.5, -30.8], tall: 2.3, light: '#6ad0ff', where: 'by the Ice Organ', need: 6 },
    says: {
      hello: ['Hi! Hi! Did you hear it? THUMP! So cool!', 'I know what it is. The ice is snoring!', 'I want to wake it with my ice pipe! But it slid away, all the way to the Ice Organ.'],
      small: 'It is far down in the dark. Get bigger first! Eat, eat, eat!',
      waits: 'My pipe is by the Ice Organ, down in the dark passage. Please, please, please!',
      early: 'My pipe! How did you know? You are the best fish ever!',
      thanks: ['Okay. Watch this! One, two...'],
      giant: ['It piped back! Ice does not do that. Does it?', 'I bet the Hailback knows! It sleeps at the Blue Fjord. Go and wake it! I will wait here.'],
      awake: ['It piped back! Ice does not do that. Does it?', 'And it is louder since the Hailback woke up. This is the best day!'],
      after: 'Thump! Hihi. It tickles my belly.',
      knows: 'We live on somebody? That is the coolest thing ever! Hello down there!',
    },
    louder: 'THUMP! The ice cracks from end to end. And in the Sunken City, the old bells begin to ring...', points: 700,
  },
  {
    id: 'tock', region: 3, name: 'Tock', where: 'in the Lamp Streets', at: [1197, -12], tall: 2.4, light: '#ffc85a', boss: 'warden',
    item: { key: 'hand', name: 'clock hand', at: [1377.5, -39.5], tall: 2.3, light: '#ffd06a', where: 'by the Star Clock', need: 8 },
    says: {
      hello: ['You are late. Or early. My clock has lost a hand, so who can tell?', 'That thump? My clock makes it. Every nine seconds. I built it well.', 'Bring me the clock hand and I will prove it. It fell down by the Star Clock.'],
      small: 'The Star Clock is deep under the streets. Come back when you are bigger. Any time will do.',
      waits: 'The hand lies by the Star Clock, in the Old Halls. Tick, tock!',
      early: 'The hand of my clock! And I have not even asked yet. How punctual!',
      thanks: ['Good. Now I stop the clock, and it will be quiet. Watch.'],
      giant: ['The clock stands still. And it still goes thump!', 'So my clock runs on the thump! The Warden must know more. Wake it in the Throne Room.'],
      awake: ['The clock stands still. And it still goes thump!', 'So my clock runs on the thump! And since the Warden woke, it is a little fast.'],
      after: 'Every nine seconds. The best clock in the sea, and I did not even build it.',
      knows: 'A clock that is alive. No wonder I never found a key to wind it up.',
    },
    louder: 'THUMP! The whole sea shakes, from end to end. Whatever it is, it knows you are here now...', points: 1000,
  },
];
/** Laid out in the sea. */
export const TELLERS: readonly Teller[] = PLAN.map((q) => ({ ...q, at: put(q.at), tall: q.tall * roomAt(q.at[0]), item: { ...q.item, at: put(q.item.at), tall: q.item.tall * roomAt(q.item.at[0]) } }));
/** Said at the very end, by the one who knows. */
export const LAST_WORDS = ['Oh! Hello, small one.', 'I was a small fish once, too. I ate, and I grew.', 'A reef grew on my back. Then a forest. Then a whole city!', 'So eat well. Who knows how big you will be?'] as const;
export const HEARD = 'Thump... What was that?';

/** What is done is kept as words: `<id>-met`, `<id>-item`, `<id>-done`, `<id>-louder`. */
export const MARKS: readonly string[] = TELLERS.flatMap(({ id }) => ['met', 'item', 'done', 'louder'].map((m) => `${id}-${m}`)).concat(HEART_MARKS);
export type Step = 'ask' | 'fetch' | 'bring' | 'giant' | 'louder' | 'over';
export function stepOf({ id, boss }: Teller, marks: ReadonlySet<string>, awake: ReadonlySet<BossId>): Step {
  if (marks.has(`${id}-louder`)) return 'over';
  if (marks.has(`${id}-done`)) return awake.has(boss) ? 'louder' : 'giant';
  if (marks.has(`${id}-item`)) return 'bring';
  return marks.has(`${id}-met`) ? 'fetch' : 'ask';
}
/** The one whose part of the story you are in. */
export const tellerNow = (marks: ReadonlySet<string>, awake: ReadonlySet<BossId>): Teller | undefined => TELLERS.find((q) => stepOf(q, marks, awake) !== 'over');
export const lairOf = ({ boss }: Teller): Lair => LAIRS.find((l) => l.id === boss)!;

/** The one line that says what comes next. */
export function nextLine(q: Teller, marks: ReadonlySet<string>, awake: ReadonlySet<BossId>, size: number): string {
  const lair = lairOf(q);
  switch (stepOf(q, marks, awake)) {
    case 'ask': return `What goes thump? Ask ${q.name} ${q.where}`;
    case 'fetch': return size < q.item.need ? `Grow to size ${q.item.need} to fetch ${q.name}'s ${q.item.name}` : `Find ${q.name}'s ${q.item.name} ${q.item.where}`;
    case 'bring': return `Bring the ${q.item.name} to ${q.name} ${q.where}`;
    case 'giant': return size < lair.need ? `Grow to size ${lair.need} to wake ${lair.the}` : `Wake ${lair.the} ${lair.where}`;
    default: return 'Listen...';
  }
}
/** Where that is. */
export function nextSpot(q: Teller, marks: ReadonlySet<string>, awake: ReadonlySet<BossId>): Point | undefined {
  const step = stepOf(q, marks, awake);
  return step === 'fetch' ? q.item.at : step === 'giant' ? lairOf(q).wake : step === 'louder' || step === 'over' ? undefined : q.at;
}
/** What they say when you come by, line after line. */
export function linesFor(q: Teller, marks: ReadonlySet<string>, awake: ReadonlySet<BossId>, size: number): readonly string[] {
  const { says } = q;
  switch (stepOf(q, marks, awake)) {
    case 'ask': return says.hello;
    case 'fetch': return [size < q.item.need ? says.small : says.waits];
    case 'bring': return marks.has(`${q.id}-met`) ? says.thanks : [says.early, ...says.thanks];
    case 'giant': return says.giant.slice(-1);
    default: return [marks.has(WOKE) ? says.knows : says.after];
  }
}
/** Long enough to read it, in seconds. */
export const readTime = (line: string): number => 1.8 + line.length * 0.055;

/** Seconds from thump to thump. A later character will say that his clock runs on it. */
export const EVERY = 9;
/** How strong it is, 0 to 1: every giant awake makes it stronger. */
export const strength = (awake: number): number => 0.28 + 0.18 * Math.min(4, awake);
/** From here on it is heard as two beats, one soft and one softer. */
export const DOUBLE = 3;
/** The light of one thump, so many seconds after it: up at once, then slowly down. */
export const swell = (since: number): number => (since < 0 ? 0 : Math.min(1, since / 0.12) * Math.exp(-Math.max(0, since - 0.12) * 1.9));
