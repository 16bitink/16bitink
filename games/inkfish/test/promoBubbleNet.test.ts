import { describe, expect, it } from 'vitest';
import { OUT_GAIN, VOICE_GAIN } from '../dev/promo/bubblenet/audio';
import { captionAt, CREDIT, KEY_WORDS, LINES, SOUNDS, TAG, TEXT } from '../dev/promo/bubblenet/script';
import {
  AT, BOIL_STEPS, burstGape, burstThroat, burstZoom, CUTS, DINERS, dinerUp, diverAt, GAPE_END, gapeScale, gulpFoam, LOOP_S, packAt, riseAt, sceneAt, tagAt,
} from '../dev/promo/bubblenet/story';
import { TEMPO, WORDS } from '../dev/promo/bubblenet/words';
import { creditAt } from '../dev/promo/credit';
import { BOIL_FPS } from '../src/art/textures';

const FRAME = 1 / 30;

describe('promo short: the bubble net (narrated)', () => {
  it('lasts a whole number of video frames and line-boil cycles', () => {
    expect(LOOP_S % 1.5).toBeCloseTo(0, 9);
    expect(LOOP_S).toBeLessThanOrEqual(22.5);
    expect(BOIL_STEPS / LOOP_S).toBe(BOIL_FPS);
    expect(BOIL_STEPS % 3).toBe(0);
  });

  it('loops: the burst runs straight through the loop point', () => {
    const last = sceneAt(LOOP_S - FRAME);
    expect(last.id).toBe('burst');
    expect(last.since).toBeCloseTo(-FRAME, 6);
    expect(sceneAt(0)).toEqual({ id: 'burst', since: 0 });
    for (const f of [riseAt, burstGape, burstThroat, burstZoom]) expect(Math.abs(f(0) - f(-FRAME))).toBeLessThan(0.06);
  });

  it('opens on wide open mouths, high out of the water and still rising', () => {
    expect(riseAt(0)).toBeGreaterThan(0.85);
    expect(riseAt(0.2)).toBeGreaterThan(riseAt(0));
    expect(burstGape(0)).toBe(1);
    expect(captionAt(0)!.words[0]!.text).toBe('These');
  });

  it('cuts scenes in order, each with its words', () => {
    for (let i = 1; i < CUTS.length; i++) expect(CUTS[i]!.from).toBeGreaterThan(CUTS[i - 1]!.from);
    const at: readonly (readonly [number, string])[] = [
      [AT.dives, 'dive'], [AT.hate, 'hate'], [AT.tighter, 'ball'], [AT.call, 'call'], [AT.shoots, 'rush'], [AT.wide, 'gape'], [AT.ten, 'dinner'],
      [AT.hands, 'hands'], [AT.net, 'net'], [AT.air, 'air'], [AT.how, 'burst'],
    ];
    for (const [t, id] of at) expect(sceneAt(t).id, id).toBe(id);
  });

  it('follows the story: the whale circles, the ball tightens, the mouth fills the frame, ten whales come up', () => {
    const fronts = new Set(Array.from({ length: 60 }, (_, i) => diverAt(AT.blows + (i * (AT.herring - AT.blows)) / 60).front));
    expect(fronts.size).toBe(2);
    expect(tagAt(AT.round + 0.2)).toBe(1);
    expect(TAG).toContain('100 ft (30 m)');
    expect(packAt(AT.tighter2 + 0.5)).toBeCloseTo(1, 5);
    expect(packAt(AT.tighter)).toBeLessThan(packAt(AT.tighter2));
    expect(gapeScale(AT.open)).toBeGreaterThan(0.9);
    expect(gulpFoam(GAPE_END)).toBe(1);
    expect(DINERS).toBe(10);
    for (let k = 0; k < DINERS; k++) expect(dinerUp(1, k)).toBeCloseTo(1, 5);
  });

  it('keeps words sorted inside the loop, ending just before the loop point', () => {
    for (let i = 1; i < WORDS.length; i++) expect(WORDS[i]!.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.end);
    for (const w of WORDS) expect(w.end).toBeGreaterThan(w.start);
    const last = WORDS[WORDS.length - 1]!;
    expect(last.text).toBe('how');
    expect(LOOP_S - last.end / TEMPO).toBeCloseTo(0.3, 1);
  });

  it('captions every word in short phrases inside the clear area, and clears them for the chuckle', () => {
    expect(LINES.flatMap((l) => l.words)).toEqual(WORDS);
    for (const l of LINES) {
      expect(l.words.length).toBeLessThanOrEqual(4);
      expect(l.words.map((w) => w.text).join(' ').length).toBeLessThanOrEqual(18);
    }
    for (const w of WORDS) expect(captionAt(w.start / TEMPO + 0.01)!.words).toContain(w);
    expect(captionAt(17.3)).toBeNull();
    for (const k of KEY_WORDS) expect(WORDS.some((w) => w.text === k), k).toBe(true);
    for (const [name, line] of Object.entries(TEXT)) {
      expect(line.y, name).toBeLessThanOrEqual(1250);
      expect(line.y - line.size * 0.82, name).toBeGreaterThanOrEqual(270);
    }
  });

  it('shows the credit from 40% of the loop, gone 0.6 s before the loop point', () => {
    expect(creditAt(0.39 * LOOP_S, LOOP_S)).toBe(0);
    expect(creditAt(0.5 * LOOP_S, LOOP_S)).toBeGreaterThan(0.5);
    expect(creditAt(LOOP_S - 0.59, LOOP_S)).toBe(0);
    expect(CREDIT.y).toBeGreaterThan(TEXT.caption.y);
  });

  it('keeps every sound inside the loop and quiet under the voice', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
      expect(s.gain).toBeLessThanOrEqual(0.14);
    }
    expect(VOICE_GAIN * OUT_GAIN).toBeLessThan(1);
  });
});
