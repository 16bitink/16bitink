import type { SfxId } from '../../../src/audio/recipes';
import { ambience, offlineMix, wavOf } from '../audioKit';
import { EXTRA, type Extra } from '../swallowyou/audio';
import { BUBBLENET } from './bubblenet';
import { GHOSTS, TAGS } from './facts';
import { STEPS } from './ladder';
import { LINEUP } from './lineup';
import { PANELS } from './panels';
import { SPECTACLE } from './spectacle';
import { said, T, VIDEO_S } from './timeline';
import { TWIST } from './twist';
import { WORDS } from './words';

/**
 * The soundtrack: the narrator straight through (the quiet vaquita line,
 * "And it's very, very rare.", lifted ~+6 dB: it measured ~6.9 LU under the
 * track); under him, quiet: a whoosh and a low swell on every step's zoom
 * (deeper as the whales grow), the game's gulp on every meal, a stamp's
 * thump on every stamp, a click on every cross-out, the bubbles, the sperm
 * whale's clicks and dive, and the room's hum.
 */

interface Cue {
  readonly id: SfxId | Extra;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan?: number;
}

const cue = (id: Cue['id'], t: number, pitch: number, gain: number, pan = 0): Cue => ({ id, t, pitch, gain, pan });

const spaced = (times: readonly number[], gap: number): number[] =>
  [...times].sort((a, b) => a - b).reduce<number[]>((acc, t) => (acc.length && t - acc[acc.length - 1]! < gap ? acc : [...acc, t]), []);

function stepCues(): Cue[] {
  return STEPS.flatMap((s, i) => [
    cue('dash', s.from, 1.3 - i * 0.05, 0.14, 0.4),
    cue('swell', s.from + 0.1, 1.25 - i * 0.06, 0.16),
    cue('thump', s.from + 0.9, 1.05, 0.18),
    ...(s.meal.id === 'giantSquid' ? [] : [cue('lunge', s.meal.at - 0.5, 1.4 - i * 0.05, 0.12), cue('eat', s.meal.at, 1.3 - i * 0.05, 0.2)]),
  ]);
}

function stampCues(): Cue[] {
  const stamps = spaced([
    ...TAGS.filter((tg) => tg.stamp).map((tg) => tg.at + 0.35),
    ...GHOSTS.map((g) => g.stampAt),
    ...GHOSTS.flatMap((g) => (g.shrink ? [g.shrink.at + 0.6] : [])),
  ], 0.25);
  const crosses = [...TAGS.flatMap((tg) => (tg.cross !== undefined ? [tg.cross] : [])), ...GHOSTS.flatMap((g) => (g.cross !== undefined ? [g.cross] : []))];
  return [
    ...stamps.map((t) => cue('thump', t, 1.15, 0.16)),
    ...crosses.map((t) => cue('click', t, 0.8, 0.16, -0.2)),
    ...GHOSTS.map((g) => cue('shimmer', g.from, 0.9, 0.1)),
    ...GHOSTS.flatMap((g) => (g.shrink ? [cue('swell', g.shrink.at, 1.4, 0.12)] : [])),
  ];
}

export const CUES: readonly Cue[] = [
  ...stepCues(),
  ...stampCues(),
  // The cold open: the lunge's swell, the flukes flicking past, the slam down.
  cue('swell', 0.05, 0.5, 0.22),
  cue('boing', T.you0, 1, 0.1),
  ...Array.from({ length: 13 }, (_, k) => cue('ding', T.thirteen0 + k * 0.12, 0.8 + k * 0.05, 0.05)),
  cue('boom', T.smallest0, 1.1, 0.18),
  // The panels and the cut-ins.
  ...PANELS.map((p) => cue('dash', p.from, 1.2, 0.1, -0.5)),
  cue('click', T.giant3, 0.6, 0.1),
  cue('ding', T.toothache, 1.4, 0.1),
  cue('dash', BUBBLENET.from, 0.9, 0.14),
  ...Array.from({ length: 14 }, (_, k) => cue('splash', T.net + k * 0.45, 1.5, 0.05, (k % 2) - 0.5)),
  cue('suck', T.gulp9 - 0.2, 0.8, 0.18),
  cue('swell', SPECTACLE.from, 0.6, 0.2),
  ...Array.from({ length: 10 }, (_, k) => cue('tick', T.first8 + 0.3 + k * 0.55, 0.6, 0.1, -0.4)),
  cue('swell', T.deep8, 0.45, 0.2),
  cue('heart', T.past, 0.8, 0.14),
  cue('ding', T.beaked + 1.6, 0.9, 0.1),
  cue('thump', T.brain8 + 0.4, 0.9, 0.18),
  cue('boom', T.giant8 + 0.25, 0.7, 0.18),
  cue('powerup', T.giant8 + 0.4, 1.1, 0.12),
  cue('powerup', T.game + 3.2, 1, 0.16),
  cue('eat', T.eat9, 1.4, 0.2),
  cue('grow', T.eat9 + 0.8, 1, 0.18),
  cue('ding', T.happy + 0.8, 1.3, 0.1),
  cue('swell', T.notOnLadder, 0.5, 0.16),
  cue('heart', T.heart + 0.4, 1, 0.16),
  // The twist.
  cue('swell', TWIST.from, 0.5, 0.22),
  cue('boom', T.tons375, 0.6, 0.2),
  cue('swell', T.y2024 + 0.4, 1.4, 0.12),
  cue('swell', T.y2025b + 0.4, 1.6, 0.12),
  cue('boing', T.sweater, 1.2, 0.12),
  cue('powerup', T.heaviestKnown, 0.9, 0.14),
  cue('boom', T.dinos, 0.8, 0.14),
  cue('grow', T.gains, 0.9, 0.14),
  ...Array.from({ length: 13 }, (_, k) => cue('ding', LINEUP.from + k * 0.08, 0.9 + k * 0.05, 0.05)),
  cue('powerup', T.inkfish2, 1, 0.14),
];

const isExtra = (id: Cue['id']): id is Extra => id in EXTRA;

const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const MASTER = 3;
const VOICE_GAIN = 0.8;

/** The quiet vaquita line, "And it's very, very rare.", lifted ×2 (~+6 dB). */
const LIFT_FROM = said("and it's very very rare");
export const VAQUITA_LIFT = { from: LIFT_FROM - 0.08, to: WORDS[WORDS.findIndex((w) => w.start === LIFT_FROM) + 4]!.end + 0.12, gain: 2 } as const;

export async function renderWhalesizeAudio(start = 0): Promise<Blob> {
  if (start !== 0) throw new Error('The long-form soundtrack starts at 0: it doesn’t loop');
  const { ctx, master, play } = offlineMix(VIDEO_S, MASTER);
  for (const c of CUES) {
    if (c.t < 0 || c.t >= VIDEO_S) continue;
    if (!isExtra(c.id)) {
      play(c.id, c.t, c.pitch, c.gain, c.pan);
      continue;
    }
    const level = ctx.createGain();
    level.gain.value = c.gain;
    const pan = ctx.createStereoPanner();
    pan.pan.value = c.pan ?? 0;
    level.connect(pan).connect(master);
    EXTRA[c.id](ctx, level, c.t, c.pitch);
  }
  const response = await fetch(VOICE_URL);
  if (!response.ok) throw new Error(`voice.mp3: ${response.status}`);
  const voice = ctx.createBufferSource();
  voice.buffer = await ctx.decodeAudioData(await response.arrayBuffer());
  const gain = ctx.createGain();
  const { from, to, gain: lift } = VAQUITA_LIFT;
  gain.gain.setValueAtTime(VOICE_GAIN, 0);
  gain.gain.setValueAtTime(VOICE_GAIN, from - 0.06);
  gain.gain.linearRampToValueAtTime(VOICE_GAIN * lift, from);
  gain.gain.setValueAtTime(VOICE_GAIN * lift, to);
  gain.gain.linearRampToValueAtTime(VOICE_GAIN, to + 0.06);
  voice.connect(gain).connect(ctx.destination);
  voice.start(0);
  const mix = await ctx.startRendering();
  const frames = mix.length;
  const hum = ambience(frames, Math.round(VIDEO_S / 12));
  const channels = [0, 1].map((c) => {
    const out = mix.getChannelData(c).slice();
    const h = hum[c]!;
    for (let i = 0; i < frames; i++) out[i] = out[i]! + 0.1 * h[i]!;
    return out;
  });
  return wavOf(channels);
}
