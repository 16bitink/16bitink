import type { SfxId } from '../../../src/audio/recipes';
import { ambience, offlineMix, wavOf } from '../audioKit';
import { EXTRA, type Extra } from '../swallowyou/audio';
import { GHOSTS, GULPS, TAGS } from './facts';
import { STEPS } from './ladder';
import { PANELS } from './panels';
import { T, VIDEO_S } from './timeline';

/**
 * The soundtrack (whalesize's): the narrator straight through; under him,
 * quiet: a whoosh and a low swell on every step's zoom (deeper as the prey
 * grows), a thump on every stamp, a whoosh on every card, the orca's gulps,
 * splashes on the tail slap, the beach charge and the wave, ticks on
 * Starboard's stopwatch, and the room's hum as the bed.
 */

interface Cue {
  readonly id: SfxId | Extra;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan?: number;
}

const cue = (id: Cue['id'], t: number, pitch: number, gain: number, pan = 0): Cue => ({ id, t, pitch, gain, pan });
const many = (id: Cue['id'], from: number, n: number, gap: number, pitch: number, gain: number): Cue[] => Array.from({ length: n }, (_, k) => cue(id, from + k * gap, pitch, gain, (k % 2) - 0.5));

const spaced = (times: readonly number[], gap: number): number[] =>
  [...times].sort((a, b) => a - b).reduce<number[]>((acc, t) => (acc.length && t - acc[acc.length - 1]! < gap ? acc : [...acc, t]), []);

function ladderCues(): Cue[] {
  return [
    ...STEPS.flatMap((s, i) => [cue('dash', s.from, 1.3 - i * 0.05, 0.14, 0.4), cue('swell', s.from + 0.1, 1.25 - i * 0.06, 0.16), cue('thump', s.from + 1.1, 1.05, 0.18)]),
    ...spaced([...TAGS.filter((tg) => tg.stamp).map((tg) => tg.at + 0.35), ...GHOSTS.filter((g) => g.stamp).map((g) => g.from + 0.35)], 0.25).map((t) => cue('thump', t, 1.15, 0.16)),
    ...GHOSTS.map((g) => cue('shimmer', g.from, 0.9, 0.1)),
    ...PANELS.map((p) => cue('dash', p.from, 1.2, 0.1, -0.5)),
    ...GULPS.flatMap((g) => [cue('lunge', g.at - 0.5, 1.2, 0.12), cue('eat', g.at, 1.3, 0.2)]),
    cue('thump', T.inference, 0.9, 0.2),
    cue('swell', T.bigger4, 1.4, 0.14),
    cue('dash', T.shark5, 0.7, 0.14),
    cue('boom', T.next7 + 0.2, 0.6, 0.14),
    cue('ding', T.firstPrey, 1.1, 0.12),
    cue('swell', T.until2019, 0.45, 0.2),
  ];
}

function sceneCues(): Cue[] {
  return [
    cue('swell', 0.05, 0.5, 0.22), cue('lunge', 0.2, 0.9, 0.18), cue('boing', T.you0, 1, 0.1),
    ...many('ding', T.twelve0, 12, 0.12, 0.8, 0.05),
    ...many('thump', T.source0 + 0.1, 4, 0.18, 1.1, 0.16),
    cue('dash', T.white0 - 0.2, 0.9, 0.14), cue('splash', T.seals0, 1.2, 0.12), cue('click', T.except0, 0.8, 0.14), cue('boom', T.smallest0, 1.1, 0.18),
    cue('splash', T.whack, 0.8, 0.22), cue('boom', T.whack, 1.3, 0.14), cue('eat', T.stunned + 0.6, 1.5, 0.14), cue('ding', T.nuggets, 1.4, 0.1),
    cue('click', T.silent + 0.3, 1.2, 0.18),
    ...many('tick', T.starboard, 10, 0.4, 0.6, 0.1), cue('ding', T.over6 + 1.2, 1, 0.14), cue('ding', T.burrito + 0.4, 1.6, 0.12),
    cue('swell', T.gansbaai, 0.6, 0.14), cue('splash', T.onBeach, 1, 0.12),
    cue('splash', T.charge, 0.9, 0.18), cue('splash', T.snatch, 0.7, 0.24), cue('splash', T.wriggle, 1.1, 0.14),
    cue('swell', T.notBeach, 0.5, 0.2), cue('smash', T.onIce, 1.2, 0.12), cue('dash', T.swimAt, 0.8, 0.16),
    cue('splash', T.wave, 0.6, 0.26), cue('swell', T.wave, 0.7, 0.2), cue('splash', T.knocks + 0.5, 1.2, 0.2),
    ...(['hours', 'attacks', 'fourWaves', 'halfHour', 'washed'] as const).map((k) => cue('thump', T[k], 1.1, 0.16)),
    cue('heart', T.favorite, 1, 0.14), cue('swell', T.afraid, 0.45, 0.2),
    cue('powerup', T.game + 3.2, 1, 0.16), cue('eat', T.eat9, 1.4, 0.2), cue('grow', T.eat9 + 0.8, 1, 0.18), cue('boom', T.backOff, 0.6, 0.16),
    cue('dash', T.humpbacks, 0.7, 0.18), cue('splash', T.crash, 0.8, 0.14), cue('boing', T.bodyguards, 1.1, 0.1),
    cue('dash', T.chased, 0.9, 0.16), ...many('splash', T.porpoising, 6, 0.45, 1.4, 0.06), cue('boing', T.running, 1.3, 0.1),
    cue('swell', T.ring, 0.5, 0.16), cue('swell', T.notSave, 0.8, 0.12),
    cue('swell', T.howDo, 0.45, 0.2), cue('boom', T.offScreen, 0.6, 0.16), cue('thump', T.seventy + 0.2, 0.9, 0.18), cue('click', T.crowd, 0.8, 0.14),
    cue('swell', T.lookAgain, 0.5, 0.22), cue('boom', T.you15, 0.8, 0.2), cue('thump', T.noConfirmed + 0.6, 0.9, 0.18), cue('heart', T.fish15, 1.1, 0.12),
    cue('clang', T.rudders, 0.9, 0.16), cue('thump', T.unproven, 0.9, 0.18),
    ...many('ding', T.notPeople + 0.7, 13, 0.08, 0.9, 0.05), cue('powerup', T.inkfish2, 1, 0.14),
  ];
}

export const CUES: readonly Cue[] = [...ladderCues(), ...sceneCues()];

const isExtra = (id: Cue['id']): id is Extra => id in EXTRA;

const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const MASTER = 3;
const VOICE_GAIN = 0.8;

export async function renderOrcahuntAudio(start = 0): Promise<Blob> {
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
  gain.gain.value = VOICE_GAIN;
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
