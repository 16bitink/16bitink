import { AT, BONK, CUT, FREEZE, LOOP_S, wrap } from './story';
import { type Word, WORDS } from './words';
import type { SfxId } from '../../../src/audio/recipes';

/** The captions and the sounds, timed from the words. */
export interface Line {
  readonly words: readonly Word[];
  readonly from: number;
  readonly to: number;
}
export const MAX_WORDS = 4;
export const MAX_LETTERS = 18;

/** How many words each caption line holds, in order. */
export const LINE_WORDS: readonly number[] = [3, 2, 2, 2, 1, 2, 3, 2, 1, 2, 2, 3, 4, 2, 3, 3, 2, 2, 3, 3, 4, 3, 3];

export const LINES: readonly Line[] = (() => {
  let at = 0;
  const groups = LINE_WORDS.map((n) => WORDS.slice(at, (at += n)));
  return groups.map((words, i) => ({ words, from: i === 0 ? 0 : words[0]!.start - 0.03, to: i + 1 < groups.length ? groups[i + 1]![0]!.start - 0.03 : LOOP_S }));
})();

export const lineAt = (t: number): Line => LINES.find((l) => wrap(t) >= l.from && wrap(t) < l.to)!;

/** The words that carry the story: always in the hot colour, never dimmed. */
export const KEY_WORDS: ReadonlySet<string> = new Set(['NOT', 'again.', 'FAKE!', 'pattern.', 'CATERPILLAR!', 'scares', 'back', 'legs,', 'flips', 'over,', 'puffs', "snake's", 'head!', 'strikes!', 'fangs.', 'bird', 'twice…']);

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}
const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t: wrap(t), pitch, gain, pan });

/** Quiet under the voice: menace for the "snake", squeaks and pops for the caterpillar. */
export const SOUNDS: readonly SoundCue[] = [
  cue('growl', 0.05, 0.6, 0.16),
  cue('dive', AT.look - 0.04, 1.7, 0.2),
  cue('dive', 2.86, 1.4, 0.14),
  cue('click', AT.fake, 0.8, 0.34),
  cue('bump', AT.fake + 0.01, 1.3, 0.3),
  cue('appear', AT.just, 1.4, 0.16),
  cue('steps', 5.75, 1.6, 0.1),
  cue('steps', 6.0, 1.8, 0.1),
  cue('dive', AT.caterpillar - 0.06, 2.1, 0.24),
  cue('squeak', AT.caterpillar + 0.34, 1.9, 0.2),
  cue('squeak', AT.caterpillar + 0.6, 2.2, 0.12),
  cue('flap', AT.scares - 0.28, 0.6, 0.3, -0.4),
  cue('flap', AT.scares - 0.06, 0.6, 0.34),
  cue('flap', AT.scares + 0.16, 0.6, 0.26, 0.4),
  cue('squeak', AT.scares + 0.22, 2.4, 0.2),
  cue('plop', AT.hangs - 0.04, 0.9, 0.26),
  cue('dive', AT.hangs + 0.02, 0.9, 0.18),
  cue('tick', AT.back, 1.6, 0.14),
  cue('dive', AT.flips, 1.5, 0.2),
  cue('squeeze', AT.puffs, 1.5, 0.22),
  cue('gulp', AT.puffs + 0.24, 1.5, 0.2),
  cue('gulp', AT.puffs + 0.5, 1.3, 0.22),
  cue('gulp', AT.puffs + 0.72, 1.1, 0.26),
  cue('growl', AT.snakes - 0.2, 0.5, 0.24),
  cue('strike', AT.strikes - 0.03, 1, 0.3),
  cue('bump', BONK, 0.8, 0.6),
  cue('plop', BONK + 0.02, 0.6, 0.4),
  cue('squeak', 15.14, 0.8, 0.16),
  cue('appear', AT.no, 1.5, 0.14),
  cue('lose', AT.fangs + 0.22, 1.6, 0.14),
  cue('steps', 16.42 + 0.26, 1.2, 0.2, -0.3),
  cue('steps', 16.78 + 0.26, 1.3, 0.2, -0.3),
  cue('caw', AT.hungry - 0.06, 1.5, 0.1, -0.3),
  cue('cry', FREEZE.from, 1.9, 0.1, -0.3),
  cue('tick', FREEZE.to + 0.18, 2, 0.16, -0.3),
  cue('tick', FREEZE.to + 0.33, 2.1, 0.16, -0.4),
  cue('tick', FREEZE.to + 0.48, 2.2, 0.16, -0.5),
  cue('dive', CUT.face, 1.1, 0.2),
];
