import { MUSIC_TRACKS } from '../../../src/audio/tracks';
import type { TrackId } from '../../../src/audio/musicPlan';
import { ambience, offlineMix, wavOf } from '../audioKit';
import type { SceneModule } from './contract';
import { hudSounds } from './hudCues';
import { LAST_WORD_S, sceneClock, spanOf, SPANS, VIDEO_S } from './timeline';

/** The soundtrack: the narrator, the scenes' own sounds under him, the HUD's, and InkFish's own music very low. record.mjs brings it to −14 LUFS. */

const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const MASTER = 3;
const VOICE_GAIN = 0.8;
const SFX_GAIN = 0.14;
const MUSIC_GAIN = 0.1;
/** Louder where nobody speaks: the end screen. */
const MUSIC_END_GAIN = 0.3;
const MUSIC_FADE = 1.5;
/** InkFish's own calm music, very low, changing at the game card and the close. */
const MUSIC: readonly (readonly [scene: number, track: TrackId])[] = [[1, 'reef'], [4, 'twilight'], [6, 'theme'], [7, 'reef'], [9, 'open'], [10, 'sunlit']];

async function decoded(ctx: OfflineAudioContext, url: string): Promise<AudioBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return ctx.decodeAudioData(await response.arrayBuffer());
}

/** One looping track from scene to scene, faded in and out. */
async function playMusic(ctx: OfflineAudioContext): Promise<void> {
  await Promise.all(MUSIC.map(async ([scene, id], i) => {
    const from = spanOf(scene).from;
    const next = MUSIC[i + 1];
    const to = next ? spanOf(next[0]).from + MUSIC_FADE : VIDEO_S;
    const { url, loopStart, loopEnd } = MUSIC_TRACKS[id];
    const source = ctx.createBufferSource();
    source.buffer = await decoded(ctx, url);
    Object.assign(source, { loop: true, loopStart, loopEnd });
    const level = ctx.createGain();
    level.gain.setValueAtTime(0, from);
    level.gain.linearRampToValueAtTime(MUSIC_GAIN, from + MUSIC_FADE);
    if (!next) {
      level.gain.setValueAtTime(MUSIC_GAIN, LAST_WORD_S);
      level.gain.linearRampToValueAtTime(MUSIC_END_GAIN, LAST_WORD_S + 1);
    }
    level.gain.setValueAtTime(next ? MUSIC_GAIN : MUSIC_END_GAIN, to - MUSIC_FADE);
    level.gain.linearRampToValueAtTime(0, to);
    source.connect(level).connect(ctx.destination);
    source.start(from, loopStart);
    source.stop(to);
  }));
}

export async function renderGotoutAudio(scenes: ReadonlyMap<number, SceneModule>, start = 0): Promise<Blob> {
  if (start !== 0) throw new Error('The long-form soundtrack starts at 0: it doesn’t loop');
  const { ctx, play } = offlineMix(VIDEO_S, MASTER);
  const cues = [
    ...SPANS.flatMap((s) => scenes.get(s.id)!.sounds(sceneClock(s.id, s.from)).map((c) => ({ ...c, at: s.from + c.at }))),
    ...hudSounds(),
  ];
  for (const c of cues) if (c.at >= 0 && c.at < VIDEO_S) play(c.sfx, c.at, 1, c.gain ?? SFX_GAIN, 0);
  await playMusic(ctx);
  const voice = ctx.createBufferSource();
  voice.buffer = await decoded(ctx, VOICE_URL);
  const gain = ctx.createGain();
  gain.gain.value = VOICE_GAIN;
  voice.connect(gain).connect(ctx.destination);
  voice.start(0);
  const mix = await ctx.startRendering();
  const hum = ambience(mix.length, Math.round(VIDEO_S / 12));
  return wavOf([0, 1].map((c) => mix.getChannelData(c).map((v, i) => v + 0.1 * hum[c]![i]!)));
}
