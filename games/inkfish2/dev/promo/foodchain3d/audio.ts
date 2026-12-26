import { soundtrack, type Bed, type Cue } from '../soundtrack';
import { window01 } from '../timing';
import { BEAT, LOOP_S } from './beats';

const CUES: readonly Cue[] = [
  // The lantern fish: a small, light bite, and the player's delight.
  { id: 'bite1', at: BEAT.snap1 - 0.02, gain: 1, pitch: 1.05 },
  { id: 'bite2', at: BEAT.snap1, gain: 0.8, pitch: 0.95 },
  { id: 'pearl', at: BEAT.snap1 + 0.2, gain: 0.55 },
  { id: 'dash', at: 0.95, gain: 0.45, pitch: 1.1 },
  // The hunter: a growl from the left, a grip, a deep crunch.
  { id: 'growl', at: 1.65, gain: 0.55, pitch: 1.3, pan: -0.5 },
  { id: 'charge', at: 2.05, gain: 0.45, pitch: 1.15, pan: -0.3 },
  { id: 'knock', at: BEAT.grip2, gain: 0.8, pitch: 1.1 },
  { id: 'chomp', at: BEAT.snap2 - 0.03, gain: 1.15, pitch: 0.85 },
  { id: 'growl', at: BEAT.proud + 0.25, gain: 0.5, pitch: 1.55 },
  // The light goes. Something comes up.
  { id: 'dive', at: BEAT.dark, gain: 0.5, pitch: 0.6 },
  { id: 'growl', at: 5.15, gain: 1, pitch: 0.55 },
  { id: 'dash', at: 5.85, gain: 0.5, pitch: 0.9 },
  { id: 'charge', at: 5.75, gain: 0.7, pitch: 0.7 },
  { id: 'chomp', at: BEAT.snap3 - 0.04, gain: 1.3, pitch: 0.55 },
  { id: 'thunder', at: BEAT.snap3, gain: 0.5, pitch: 0.8 },
  { id: 'growl', at: 7.15, gain: 0.95, pitch: 0.75 },
  { id: 'chomp', at: BEAT.engulf - 0.08, gain: 1.1, pitch: 0.45 },
  { id: 'dive', at: BEAT.engulf + 0.05, gain: 0.7, pitch: 0.7 },
  { id: 'lantern', at: 8.85, gain: 0.45, pitch: 0.8 },
  { id: 'fry', at: 9.9, gain: 0.4, pitch: 1.1, pan: 0.2 },
  { id: 'fry', at: BEAT.spot + 0.08, gain: 0.7, pitch: 1.45, pan: 0.15 },
  { id: 'dash', at: LOOP_S - 0.55, gain: 0.45, pitch: 1.2, pan: -0.2 },
];
const inDeep = (t: number): number => window01(t, BEAT.dark, 9.7, 0.7);
const BEDS: readonly Bed[] = [
  { track: 'open', from: 14, gain: (t) => 0.42 * (1 - inDeep(t)) },
  { track: 'deep', from: 20, gain: (t) => 0.5 * inDeep(t) },
  { track: 'water', from: 1, gain: () => 0.3 },
];
/** About -3 dB, with a little room for the encoder. */
const PEAK = 0.7;
export const audio = (): Promise<Blob> => soundtrack(LOOP_S, CUES, BEDS, PEAK);
