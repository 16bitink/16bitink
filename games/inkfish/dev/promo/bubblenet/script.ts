import type { SfxId } from '../../../src/audio/recipes';
import { INK_BG } from '../kraken/scenery';
import type { TextInk } from '../captions';
import { AT, CUTS, GAPE_END, LOOP_S, wrap } from './story';
import { TEMPO, WORDS, type Word } from './words';

/** What's written over the picture (positions) and the sound effects under the voice. */
export const GOLD_INK: TextInk = { fill: '#f5c84a', halo: INK_BG };

/** Every text on the picture: baseline y and size, inside the area the apps leave clear (y 270 to 1250). */
export const TEXT = {
  caption: { y: 1205, size: 112 },
  tag: { y: 362, size: 92 },
  call: { y: 520, size: 210 },
} as const;
export const CREDIT = { text: 'InkFish · 16bit.ink', y: 1292, size: 46 } as const;
export const TAG = 'up to 100 ft (30 m) wide';

export interface Line {
  readonly words: readonly Word[];
  readonly from: number;
  readonly to: number;
}

/** The voiceover cut into short phrases: at most four words and 18 letters, broken after punctuation. */
export const LINES: readonly Line[] = (() => {
  const groups: Word[][] = [];
  for (const w of WORDS) {
    const last = groups[groups.length - 1];
    const prev = last?.[last.length - 1];
    const full = !last || last.length >= 4 || /[.,!?…]$/.test(prev!.text) || [...last, w].map((x) => x.text).join(' ').length > 18;
    if (full) groups.push([w]);
    else last.push(w);
  }
  return groups.map((g, i) => ({
    words: g,
    from: i === 0 ? 0 : g[0]!.start / TEMPO,
    // Nothing over the chuckle before "Dinner".
    to: i + 1 < groups.length ? (g.some((w) => w.text === 'open!') ? GAPE_END : groups[i + 1]![0]!.start / TEMPO) : LOOP_S,
  }));
})();

export function captionAt(t: number): Line | null {
  const u = wrap(t);
  return LINES.find((l) => u >= l.from && u < l.to) ?? null;
}

/** Words in the key colour whenever they are on screen. */
export const KEY_WORDS = new Set(['TRAP…', 'bubbles!', 'dives', 'ring,', 'HATE', 'tighter…', 'loud', 'call…', 'WIDE', 'open!', 'ten.', 'hands.', 'net.', 'air.']);

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}
const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });
const cut = (id: string): number => CUTS.find((c) => c.id === id)!.from;

/** Bubbles popping as the ring is blown, left and right with the whale. */
const BLOWS: readonly SoundCue[] = Array.from({ length: 14 }, (_, i) => cue('free', AT.blows + i * 0.145, 1.1 + 0.12 * (i % 4), 0.035, 0.5 * Math.sin(i * 1.1)));
const BOBS: readonly SoundCue[] = Array.from({ length: 5 }, (_, i) => cue('drop', 17.05 + i * 0.12, 0.9 + i * 0.14, 0.06, -0.4 + i * 0.2));

/** One mood a sentence, quiet under the voice. */
export const SOUNDS: readonly SoundCue[] = [
  cue('splash', 0.02, 0.6, 0.13, -0.2), cue('splash', 0.22, 0.8, 0.09, 0.3), cue('boom', 0.02, 0.32, 0.12),
  cue('smash', AT.trap, 0.6, 0.07), cue('free', AT.bubbles - 0.1, 1.2, 0.07, -0.3), cue('free', AT.bubbles + 0.15, 1.5, 0.06, 0.3),
  cue('dash', AT.dives, 0.6, 0.1, -0.3), ...BLOWS, cue('win', AT.ring + 0.1, 1.3, 0.05),
  cue('spotted', AT.hate - 0.02, 1.2, 0.09, -0.2), cue('squawk', AT.hate + 0.15, 1.8, 0.045, -0.3),
  cue('suck', AT.bunch, 0.8, 0.08), cue('clang', AT.tighter, 0.7, 0.045), cue('suck', AT.tighter, 1, 0.08), cue('clang', AT.tighter2, 0.9, 0.05), cue('suck', AT.tighter2, 1.25, 0.09),
  cue('lash', AT.loud, 0.35, 0.1, 0.1), cue('powerup', AT.loud + 0.05, 0.45, 0.1, 0.2), cue('powerup', AT.call, 0.6, 0.08, 0.3),
  cue('lunge', cut('rush') + 0.1, 0.5, 0.12), cue('dash', AT.shoots - 0.1, 0.8, 0.11), cue('dash', AT.shoots + 0.15, 1, 0.08, 0.3),
  cue('boom', AT.wide, 0.3, 0.13), cue('lunge', AT.wide, 0.35, 0.12), cue('eatBig', 16.72, 0.5, 0.13), cue('splash', 16.85, 0.6, 0.12),
  ...BOBS, cue('win', AT.ten, 1, 0.07),
  cue('drop', AT.hands + 0.12, 0.8, 0.09), cue('yuck', AT.hands + 0.16, 1, 0.05),
  cue('dash', cut('net'), 1.4, 0.07), cue('clang', AT.net + 0.12, 0.6, 0.06),
  cue('suck', cut('air'), 1.4, 0.07), cue('free', AT.air, 0.7, 0.1), cue('rustle', AT.air + 0.1, 0.8, 0.08),
  cue('rustle', AT.and, 0.5, 0.07), cue('boom', 21.6, 0.26, 0.09), cue('splash', 21.95, 0.5, 0.12), cue('lunge', 22.0, 0.4, 0.1),
];
