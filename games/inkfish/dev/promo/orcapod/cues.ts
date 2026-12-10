import type { Cue } from './audio';
import { sectionStart, T } from './timeline';

/**
 * Every sound under the narration, by beat: quiet, so the voice leads. A
 * power-up on every LEVEL UP!, a whoosh on every banner and card, thumps on
 * stamps that matter, splashes and blows at the surface, chimes on unlocks
 * and the crown. Block 8 (Tahlequah) gets only a low swell: no gags.
 */

const cue = (id: Cue['id'], t: number, pitch: number, gain: number, pan = 0): Cue => ({ id, t, pitch, gain, pan });
const many = (id: Cue['id'], from: number, n: number, gap: number, pitch: number, gain: number): Cue[] =>
  Array.from({ length: n }, (_, k) => cue(id, from + k * gap, pitch, gain, (k % 2) - 0.5));

const LEVEL_UPS = [T.lvl1, T.lvl2, T.lvl3pre, T.lvl4, T.lvl5, T.lvl6pre];
const BANNERS = [T.lvl1, T.lvl2b, T.lvl3, T.lvl4, T.lvl5, T.lvl6];
const CARDS_IN = [T.born + 0.4, T.lvl2b + 2.6, T.boy6, T.lvl4 + 2.8, T.lvl5 + 2.8, T.lvl6 + 2.8];

export const CUES: readonly Cue[] = [
  // Cold open.
  cue('splash', 0.05, 0.8, 0.22), cue('swell', 0.1, 0.5, 0.2), cue('thump', T.tall0 + 0.5, 1, 0.16), cue('dash', T.bull0, 0.8, 0.14),
  cue('powerup', T.game0, 0.9, 0.12), ...many('ding', T.six0, 6, (T.runs0 - T.six0) / 5.2, 0.9, 0.06),
  ...many('thump', T.source0 + 0.5, 4, 0.22, 1.1, 0.15), cue('thump', T.notBiggest0 + 0.4, 0.8, 0.2), cue('shimmer', T.notBiggest0 + 0.3, 1.2, 0.1),
  cue('dash', T.levelOne0, 0.7, 0.16),
  // Levels.
  ...LEVEL_UPS.map((t) => cue('powerup', t, 1, 0.15)),
  ...BANNERS.map((t) => cue('swell', t, 0.9, 0.12)),
  ...CARDS_IN.map((t) => cue('dash', t, 1.2, 0.1, 0.5)),
  // Level 1.
  cue('ding', T.months + 1.1, 1.2, 0.1), cue('swell', T.born, 0.7, 0.14), cue('splash', T.breathe + 0.3, 1.3, 0.14), cue('boing', T.tutorial, 1, 0.1),
  cue('powerup', T.milk + 0.2, 1.3, 0.1), cue('boing', T.orange, 1.2, 0.1), cue('shimmer', T.bw + 0.2, 1, 0.1),
  cue('boing', T.packaging, 0.9, 0.1), cue('thump', T.hardest, 0.7, 0.18), cue('thump', T.study3 + 0.35, 1.1, 0.14), cue('thump', T.other3 + 0.35, 0.9, 0.16),
  // Level 2.
  ...many('tick', T.dialect, 6, 0.5, 1.4, 0.05), cue('boing', T.accents, 1.3, 0.1), cue('ding', T.trends, 1.4, 0.1),
  cue('clang', T.never5, 1, 0.12), cue('eat', T.dinner + 2, 1.3, 0.12), cue('splash', T.hat1987 + 0.5, 1, 0.14), cue('boing', T.hat, 1.1, 0.12),
  cue('splash', T.months5 + 0.4, 1.1, 0.12), cue('splash', T.months5 + 1.2, 1.2, 0.12), cue('shimmer', T.faded, 0.8, 0.1), cue('click', T.blackberry, 1, 0.14),
  // Level 3: the fork.
  cue('smash', T.splits, 0.9, 0.12), ...[T.grow6 + 0.6, T.thirteen, T.keeps6, T.keeps6 + 2.2].map((t) => cue('grow', t, 1, 0.12)),
  cue('boing', T.sprouter, 1.3, 0.1), cue('dash', T.ladies + 0.2, 0.9, 0.14),
  // Level 4.
  ...many('ding', T.every5 + 0.3, 5, 0.4, 1.1, 0.06), cue('boing', T.dad, 0.9, 0.08), ...many('tick', T.j1, 10, 0.07, 1.2, 0.04), cue('heart', T.dating, 1, 0.1),
  cue('swell', T.hardest8, 0.45, 0.2), cue('swell', T.finally, 0.4, 0.16),
  cue('swell', T.phoenix + 1, 0.9, 0.12), cue('powerup', T.games + 3, 1, 0.14), cue('eat', T.eat9, 1.4, 0.18), cue('grow', T.eat9 + 0.8, 1, 0.16), cue('boom', T.remember9, 0.6, 0.14),
  cue('grow', T.remember9 + 1.2, 0.9, 0.12), cue('grow', T.remember9 + 1.9, 0.8, 0.12),
  // Level 5.
  cue('shimmer', T.record10, 0.7, 0.1), cue('splash', T.flex, 0.7, 0.16), cue('click', T.tell10, 1, 0.14), cue('ding', T.boss10, 1.5, 0.1), cue('boing', T.notClose, 0.7, 0.12),
  cue('eat', T.shares11 + 2.3, 1.2, 0.12), cue('ding', T.room + 0.5, 1.6, 0.12), cue('thump', T.fourteen, 0.8, 0.18), cue('swell', T.lost12, 0.5, 0.16),
  ...[T.northern12 + 0.4, T.thirtyFour, T.fortyOne].map((t) => cue('thump', t, 1, 0.14)), cue('shimmer', T.giant, 1, 0.12), cue('boing', T.whoIs, 1, 0.1),
  // Level 6.
  cue('thump', T.stop13 + 0.5, 0.8, 0.14), ...many('ding', T.five13 + 0.3, 5, 0.6, 1, 0.05), cue('boing', T.retire, 1.2, 0.1), cue('shimmer', T.unlock13, 1, 0.1),
  cue('powerup', T.lead, 1.2, 0.14), cue('swell', T.scarce, 0.6, 0.12), cue('thump', T.past14, 0.9, 0.12), cue('heart', T.net, 1, 0.1), cue('ding', T.seventySix, 1.2, 0.12),
  cue('thump', T.seventyFour + 0.5, 0.9, 0.16), cue('swell', T.thin, 0.45, 0.16), cue('swell', T.answer, 0.6, 0.16), cue('ding', T.grandma15 + 0.6, 1.5, 0.16), cue('shimmer', T.grandma15 + 0.6, 1.2, 0.12),
  // The close.
  ...[T.newborn16, T.learner16, T.teen16, T.mother16, T.bull16, T.top16].map((t, i) => cue('ding', t, 0.8 + i * 0.1, 0.07)),
  cue('dash', T.twoPaths, 1, 0.12), cue('click', T.pick, 0.9, 0.14), cue('powerup', T.play, 1, 0.14),
].filter((c) => c.t >= 0 && c.t > sectionStart(0) - 1);
