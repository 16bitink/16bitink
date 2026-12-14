import { describe, expect, it } from 'vitest';
import { captionAt, LINES, SOUNDS, TEXT } from '../dev/promo/octogull/script';
import {
  askAt, AT, BOIL_STEPS, boilAt, camAt, CUTS, darkAt, flashAt, LOOP_S, placeAt, printAt, riseAt, shotAt, sinkAt, splashAt, struggleAt, wrap,
} from '../dev/promo/octogull/story';
import { TEMPO, WORDS } from '../dev/promo/octogull/words';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';

const END = LOOP_S - 1e-7;
const FRAME = 1 / 30;

describe('promo short: this octopus caught a seagull (narrated)', () => {
  it('loops: the shot, the struggle, the camera and the writing at the loop point equal their start', () => {
    expect(shotAt(0).name).toBe('hook');
    expect(shotAt(END).name).toBe('photo');
    // The print has zoomed into the full frame by the loop point, and shows the hook as it plays on.
    const p = printAt(END)!;
    expect(p.k).toBeCloseTo(1, 6);
    expect(p.rot).toBeCloseTo(0, 6);
    expect(p.x).toBeCloseTo(540, 6);
    expect(p.y).toBeCloseTo(960, 6);
    const [s0, s1] = [struggleAt(0), struggleAt(-1e-7)];
    for (const k of ['dx', 'dy', 'rot', 'flap'] as const) expect(s1[k], k).toBeCloseTo(s0[k], 4);
    expect(camAt(0)).toEqual(camAt(END));
    for (const f of [placeAt, askAt, flashAt, darkAt, sinkAt, splashAt]) {
      expect(f(0)).toBeCloseTo(0, 3);
      expect(f(END)).toBeCloseTo(0, 3);
    }
  });

  it('opens on the octopus and the gull fighting, with nothing written but the caption', () => {
    for (let t = 0; t < CUTS.harbour; t += FRAME) {
      expect(shotAt(t).name).toBe('hook');
      expect(placeAt(t) + askAt(t) + flashAt(t) + sinkAt(t), `t=${t}`).toBe(0);
    }
    expect(captionAt(0.3)!.line.words.map((w) => w.text).join(' ')).toBe('An OCTOPUS…');
  });

  it('is alive from the first frame: the gull flaps and the pair shakes', () => {
    let [lo, hi, dx] = [Infinity, -Infinity, 0];
    for (let t = 0; t < 1; t += FRAME) {
      const s = struggleAt(t);
      lo = Math.min(lo, s.flap);
      hi = Math.max(hi, s.flap);
      dx = Math.max(dx, Math.abs(s.dx));
    }
    expect(hi - lo).toBeGreaterThan(0.3);
    expect(dx).toBeGreaterThan(3);
  });

  it('puts every noun on screen as it is said', () => {
    expect(shotAt(AT.victoria + 0.1).name).toBe('harbour');
    expect(placeAt(AT.victoria + 0.4)).toBe(1);
    expect(shotAt(AT.gull + 0.1).name).toBe('float');
    expect(shotAt(AT.breakwater + 0.1).name).toBe('float');
    // "an arm came up from below": the octopus rising under the gull, the water darkening.
    expect(shotAt(AT.arm).name).toBe('arm');
    expect(riseAt(AT.arm)).toBeGreaterThan(0.2);
    expect(riseAt(AT.below + 0.2)).toBe(1);
    expect(darkAt(AT.below)).toBeGreaterThan(0.5);
    // "A giant Pacific octopus": close on it; "wrapped it up": the whole fight.
    expect(shotAt(AT.giant).name).toBe('grab');
    expect(camAt(AT.pacific).zoom).toBeGreaterThan(1.3);
    expect(camAt(AT.wrapped + 0.6).zoom).toBeLessThan(1.1);
    // "pulled it UNDER!": sinking, a splash; then only rings.
    expect(sinkAt(AT.under + 0.3)).toBeGreaterThan(sinkAt(AT.pulled + 0.1));
    expect(splashAt(AT.under + 0.2)).toBeGreaterThan(0);
    expect(shotAt(AT.under + 0.7).name).toBe('gone');
    expect(shotAt(AT.steal).name).toBe('steal');
    expect(shotAt(AT.fought).name).toBe('fought');
    expect(shotAt(AT.nobody + 0.1).name).toBe('doubt');
    expect(askAt(AT.nobody + 0.4)).toBe(1);
    // "the photos": the flash, then the print.
    expect(shotAt(AT.saw).name).toBe('photo');
    expect(flashAt(AT.photos + 0.05)).toBeGreaterThan(0.5);
    expect(printAt(AT.photos - 0.1)).toBeNull();
    expect(printAt(AT.of)).not.toBeNull();
  });

  it('cuts away while it goes under: the sink only goes down, and nothing is left at the surface after', () => {
    let last = -Infinity;
    for (let t = AT.pulled; t < CUTS.gone; t += FRAME) {
      expect(sinkAt(t), `t=${t}`).toBeGreaterThanOrEqual(last);
      last = sinkAt(t);
    }
    for (let t = CUTS.gone; t < CUTS.steal; t += FRAME) expect(sinkAt(t)).toBe(0);
  });

  it('finishes the voice just before the loop point, so the next loop finishes its sentence', () => {
    expect(TEMPO).toBe(1);
    const last = WORDS[WORDS.length - 1]!;
    expect(last.text).toBe('of');
    expect(LOOP_S - last.end).toBeGreaterThanOrEqual(0.2);
    expect(LOOP_S - last.end + WORDS[0]!.start).toBeLessThan(0.7);
  });

  it('captions every spoken word in phrases, never a word alone, the right one at each moment', () => {
    expect(LINES.flatMap((l) => l.words)).toEqual(WORDS);
    for (const l of LINES) {
      expect(l.words.length).toBeGreaterThanOrEqual(2);
      expect(l.words.length).toBeLessThanOrEqual(6);
      expect(l.words.map((w) => w.text).join(' ').length).toBeLessThanOrEqual(24);
    }
    for (const w of WORDS) {
      const now = captionAt(w.start + 0.01)!;
      expect(now.line.words[now.word]).toBe(w);
    }
    for (let t = 0; t < LOOP_S; t += FRAME) expect(captionAt(t), `t=${t}`).not.toBeNull();
  });

  it('keeps every text line inside the area the apps leave clear (y 270 to 1250)', () => {
    for (const [name, line] of Object.entries(TEXT)) {
      expect(line.y, name).toBeLessThanOrEqual(1250);
      expect(line.y - line.size * 0.72, name).toBeGreaterThanOrEqual(270);
    }
  });

  it('lasts a whole number of video frames and line-boil cycles, with every word and sound inside the loop', () => {
    expect(LOOP_S % 1.5).toBeCloseTo(0, 9);
    expect(BOIL_STEPS % BOIL_FRAMES).toBe(0);
    expect(BOIL_STEPS / LOOP_S).toBe(BOIL_FPS);
    expect(boilAt(0)).toBe(0);
    for (const w of WORDS) {
      expect(w.start).toBeGreaterThanOrEqual(0);
      expect(w.end).toBeLessThan(LOOP_S);
      expect(w.end).toBeGreaterThan(w.start);
    }
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(wrap(LOOP_S + 1)).toBeCloseTo(1, 9);
  });

  it('changes the sound with the mood: thumps as the arm rises, a splash under, the shutter on "photos"', () => {
    expect(SOUNDS.filter((s) => s.id === 'boom' && s.t >= CUTS.arm && s.t < CUTS.grab)).toHaveLength(2);
    expect(SOUNDS.some((s) => s.id === 'splash' && Math.abs(s.t - AT.under) < 0.1)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'click' && Math.abs(s.t - AT.photos) < 0.1)).toBe(true);
  });
});
