/** The end of the story, in the Warm Deep: how the waves go, where they carry you, and what comes next. Plain rules, no graphics. */
import type { Point } from '../levels/types';
import { PETALS, SONGS, SOURCE, VEINS } from './warmDeep';
import { EDGES } from './wide';

export type SongKey = (typeof SONGS)[number]['key'];
export const songMark = (key: SongKey): string => `heart-${key}`;
/** What is done here is kept with the rest of the story. */
export const WAY = 'heart-way';
export const WOKE = 'heart-woke';
export const HEART_MARKS: readonly string[] = [WAY, ...SONGS.map((s) => songMark(s.key)), WOKE];

/** Nothing of a wave is felt before this: a little way into the city, where the first petals are. */
export const FELT_FROM = EDGES[4] - 46;
/** Units a second. Fast enough that a wave has passed you before the next one starts. */
export const WAVE = 110;
const fromSource = (x: number, y: number): number => Math.hypot(x - SOURCE[0], y - SOURCE[1]);
/** Seconds from thump to thump. It gets quicker the nearer you come. */
const QUICK = 4.8;
const SLOWER = 3.4;
const SLOW_AT = 500;
export const everyAt = (x: number, y: number, usual: number): number => (x < FELT_FROM ? usual : QUICK + SLOWER * Math.min(1, fromSource(x, y) / SLOW_AT));
/** Whether the wave has reached this place between two moments, in seconds after its thump. */
export const passes = ([x, y]: Point, before: number, now: number): boolean => {
  const at = fromSource(x, y) / WAVE;
  return before < at && now >= at;
};

/** Which way a wave carries you here, as a direction. Nothing away from the ways it runs along. */
export function carries(x: number, y: number): Point | undefined {
  let best: { readonly d: number; readonly way: Point } | undefined;
  for (const { path, r } of VEINS) for (let i = 1; i < path.length; i++) {
    const [[ax, ay], [bx, by]] = [path[i - 1]!, path[i]!];
    const long = Math.hypot(bx - ax, by - ay);
    const [ux, uy] = [(bx - ax) / long, (by - ay) / long];
    const k = Math.max(0, Math.min(long, (x - ax) * ux + (y - ay) * uy));
    const d = Math.hypot(x - ax - ux * k, y - ay - uy * k);
    if (d < r && (!best || d < best.d)) best = { d, way: [ux, uy] };
  }
  return best?.way;
}

export type HeartStep = 'before' | 'way' | 'songs' | 'last' | 'touch' | 'woke';
/** `over`: everybody else's part of the story is told. `lastOpen`: the last petals have opened. */
export function heartStep(marks: ReadonlySet<string>, over: boolean, lastOpen: boolean): HeartStep {
  if (marks.has(WOKE)) return 'woke';
  if (!over) return 'before';
  if (!marks.has(WAY)) return 'way';
  if (SONGS.some((s) => !marks.has(songMark(s.key)))) return 'songs';
  return lastOpen ? 'touch' : 'last';
}
export const songsHeard = (marks: ReadonlySet<string>): number => SONGS.filter((s) => marks.has(songMark(s.key))).length;
export function heartLine(step: HeartStep, marks: ReadonlySet<string>): string | undefined {
  switch (step) {
    case 'way': return 'Swim where the thump comes from, behind the Throne Room';
    case 'songs': return `Find the four songs in the Warm Deep: ${songsHeard(marks)} of ${SONGS.length}`;
    case 'last': return 'Follow the waves to the last petals';
    case 'touch': return 'Swim to the light';
    default: return undefined;
  }
}
/** Where that is, seen from here. */
export function heartSpot(step: HeartStep, marks: ReadonlySet<string>, [x, y]: Point): Point | undefined {
  const at = (c: { readonly x: number; readonly y: number }): Point => [c.x, c.y];
  switch (step) {
    case 'way': return at(PETALS[0]!);
    case 'songs': return SONGS.filter((s) => !marks.has(songMark(s.key))).map((s) => s.at).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0];
    case 'last': return at(PETALS[PETALS.length - 1]!);
    case 'touch': return SOURCE;
    default: return undefined;
  }
}
/** Petals open for good when a wave comes by. The first wait for the rest of the story, the last for all four songs. */
export const mayOpen = (petals: number, step: HeartStep): boolean => (petals === 0 ? step !== 'before' : petals < PETALS.length - 1 || step === 'last' || step === 'touch' || step === 'woke');
