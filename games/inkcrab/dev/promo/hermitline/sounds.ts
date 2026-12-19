import type { SfxId } from '../../../src/audio/recipes';
import { SLOT_X } from './layout';
import { ARRIVE, CRABS, GROW_FROM, LEAVE, NEWCOMER_FROM, NEWCOMER_IN, SHELL_LANDS, WALK_FROM, WAVE_FROM } from './queue';
import { BIGGEST_AT, FORM_AT, HOME_AT, HOURS_AT, LAUGH_FROM, QUEUE_AT, SOMETIMES_AT, TURNED_AT } from './story';

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

/** Screen x to stereo pan, gently. */
const panAt = (x: number): number => Math.max(-0.6, Math.min(0.6, (x - 540) / 900));

/**
 * Quiet under the voice, a new sound for every mood: the shell's bump as it
 * lands (excited), shuffling feet and a pen click per ticket (the line forms),
 * the ruler's tick, slow clock ticks through the wait (tense), then a tok as
 * each crab pops out and the game's "movein" as it takes the next shell, like
 * dominoes (happy), the game's win and a grow for the new homes, little hops
 * for the laugh, a ticket click on "queue", and the tide that brings the next
 * big shell.
 */
export const SOUNDS: readonly SoundCue[] = [
  { id: 'place', t: TURNED_AT, pitch: 0.8, gain: 0.3, pan: 0 },
  { id: 'dig', t: FORM_AT + 0.1, pitch: 1.4, gain: 0.1, pan: 0.2 },
  { id: 'dig', t: FORM_AT + 0.5, pitch: 1.6, gain: 0.1, pan: 0.1 },
  { id: 'dig', t: FORM_AT + 0.9, pitch: 1.5, gain: 0.1, pan: 0.15 },
  ...CRABS.map((i): SoundCue => ({ id: 'click', t: FORM_AT + 0.3 + 0.12 * i, pitch: 1.2 + 0.08 * i, gain: 0.12, pan: panAt(SLOT_X[i]!) })),
  { id: 'jump', t: BIGGEST_AT, pitch: 1.1, gain: 0.12, pan: -0.3 },
  { id: 'hide', t: SOMETIMES_AT - 0.4, pitch: 1.2, gain: 0.12, pan: 0 },
  ...[0, 1, 2, 3, 4, 5].map((k): SoundCue => ({ id: 'click', t: SOMETIMES_AT + 0.05 + 0.3 * k, pitch: 0.7, gain: 0.18, pan: 0.4 })),
  { id: 'hide', t: HOURS_AT + 0.4, pitch: 0.9, gain: 0.1, pan: 0 },
  ...CRABS.flatMap((i): SoundCue[] => [
    { id: 'tok', t: LEAVE[i]!, pitch: 0.7 + 0.1 * i, gain: 0.32, pan: panAt(SLOT_X[i]!) },
    { id: 'movein', t: ARRIVE[i]! - 0.05, pitch: 0.7 + 0.1 * i, gain: i === 1 ? 0.5 : 0.32, pan: panAt(SLOT_X[i - 1]!) },
  ]),
  { id: 'win', t: ARRIVE[CRABS.length]! + 0.15, pitch: 1, gain: 0.16, pan: 0 },
  { id: 'grow', t: GROW_FROM, pitch: 0.9, gain: 0.22, pan: 0 },
  { id: 'dig', t: WALK_FROM + 0.1, pitch: 1.1, gain: 0.08, pan: -0.5 },
  { id: 'jump', t: NEWCOMER_FROM + 0.1, pitch: 1.6, gain: 0.1, pan: -0.5 },
  { id: 'movein', t: NEWCOMER_IN - 0.05, pitch: 1.5, gain: 0.3, pan: panAt(SLOT_X[CRABS.length]!) },
  { id: 'join', t: HOME_AT, pitch: 1, gain: 0.12, pan: 0 },
  ...[0, 1, 2, 3].map((k): SoundCue => ({ id: 'jump', t: LAUGH_FROM + 0.18 * k, pitch: 1.0 + 0.15 * k, gain: 0.12, pan: -0.2 + 0.15 * k })),
  { id: 'click', t: QUEUE_AT - 0.1, pitch: 1.5, gain: 0.25, pan: 0.4 },
  { id: 'tide', t: WAVE_FROM, pitch: 1, gain: 0.32, pan: -0.4 },
  { id: 'place', t: SHELL_LANDS, pitch: 0.75, gain: 0.26, pan: 0 },
];
