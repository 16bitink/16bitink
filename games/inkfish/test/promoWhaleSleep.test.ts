import { describe, expect, it } from 'vitest';
import { OUT_GAIN, VOICE_GAIN } from '../dev/promo/whalesleep/audio';
import { captionAt, CREDIT, KEY_WORDS, LINES, SOUNDS, TEXT } from '../dev/promo/whalesleep/script';
import {
  A, alarmAt, AT, B, boatAt, BOIL_STEPS, BUMP_T, bonkAt, bubblesAt, C, cameraAt, clockAt, eyeAt, fishAt, forestAt, jawAt, LOOP_S, measureAt, moodAt, plumbAt,
  said, sleeperAt, toScreen, wrap,
} from '../dev/promo/whalesleep/story';
import { TEMPO, WORDS } from '../dev/promo/whalesleep/words';
import { BOIL_FPS } from '../src/art/textures';

const END = LOOP_S - 1e-7;
const FRAME = 1 / 30;

describe('promo short: sleeping sperm whales (narrated)', () => {
  it('loops: camera, whales, fish, eye and mood at the loop point equal their start', () => {
    expect(wrap(END)).toBeCloseTo(LOOP_S, 5);
    const [c0, c1] = [cameraAt(0), cameraAt(END)];
    for (const k of ['x', 'y', 'zoom'] as const) expect(c1[k], k).toBeCloseTo(c0[k], 2);
    for (const s of [A, B, C]) {
      const [p0, p1] = [sleeperAt(s, 0), sleeperAt(s, END)];
      for (const k of ['x', 'y', 'rot'] as const) expect(p1[k], `${s.id}.${k}`).toBeCloseTo(p0[k], 1);
    }
    const [f0, f1] = [fishAt(0), fishAt(END)];
    expect(f1.x).toBeCloseTo(f0.x, 1);
    expect(f1.y).toBeCloseTo(f0.y, 1);
    expect(eyeAt(B, END)).toBe(eyeAt(B, 0));
    expect(forestAt(0) + forestAt(END)).toBe(0);
    const [m0, m1] = [moodAt(0), moodAt(END)];
    for (const k of ['warm', 'bright', 'dusk', 'flash'] as const) expect(m1[k], k).toBeCloseTo(m0[k], 3);
    expect(boatAt(0).x).toBeGreaterThan(1340);
    expect(boatAt(END).x).toBeGreaterThan(1340);
  });

  it('eases into the seam: the camera barely moves over the last and first frames', () => {
    for (const t of [END - FRAME, FRAME]) {
      const a = cameraAt(t);
      const b = cameraAt(t + FRAME);
      expect(Math.abs(a.zoom - b.zoom), `t=${t}`).toBeLessThan(0.02);
      expect(Math.abs(a.y - b.y), `t=${t}`).toBeLessThan(25);
    }
  });

  it('opens on frame 1: the sperm whales big, heads up and eyes shut, screen-filling', () => {
    expect(toScreen(cameraAt(0), { x: A.x, y: A.y }).y).toBeGreaterThan(270);
    expect(sleeperAt(B, 0).k).toBeGreaterThanOrEqual(0.6);
    for (const s of [A, B, C]) expect(eyeAt(s, 0)).toBe(0);
    expect(cameraAt(0).zoom).toBe(1);
    expect(captionAt(0.3)!.line.words[0]!.text).toBe('These');
    expect(bubblesAt(0).length).toBeGreaterThan(10);
  });

  it('puts every noun on screen as it is said', () => {
    // "boat": the boat is on its way in; "bumped": the hull rests on the whale's head.
    expect(boatAt(AT.boat).x).toBeGreaterThan(-340);
    expect(boatAt(AT.boat).x).toBeLessThan(0);
    expect(boatAt(BUMP_T).x).toBeCloseTo(270, 0);
    // "fifteen minutes": the clock bubble up with the wedge.
    expect(clockAt(AT.ten).pop).toBe(1);
    expect(clockAt(AT.ten + 0.15).minutes).toBeCloseTo(10, 0);
    expect(clockAt(AT.minutes + 0.4).minutes).toBeCloseTo(15, 0);
    expect(clockAt(AT.minutes).wedge).toBeGreaterThan(0.9);
    // "huge": the measure in both systems.
    expect(measureAt(AT.pillars)).toBe(1);
    // "hanging straight up and down": the plumb line settles.
    expect(plumbAt(AT.hanging).show).toBe(1);
    expect(Math.abs(plumbAt(AT.down).angle)).toBeLessThan(0.05);
    // "wake-up call": the alarm clock.
    expect(alarmAt(AT.wake + 0.3).pop).toBe(1);
    // "forest": the whole forest.
    expect(forestAt(AT.forest)).toBeGreaterThan(0.9);
  });

  it('wakes only the bumped whale, with a flash and a BONK', () => {
    expect(eyeAt(B, BUMP_T - 0.01)).toBe(0);
    expect(eyeAt(B, BUMP_T + 0.2)).toBe(1);
    expect(eyeAt(A, BUMP_T + 0.2)).toBe(0);
    expect(jawAt(B, AT.imagine)).toBeGreaterThan(0.3);
    expect(moodAt(BUMP_T + 0.02).flash).toBeGreaterThan(0.6);
    expect(bonkAt(BUMP_T + 0.2)).toBe(1);
    expect(boatAt(BUMP_T + 0.3).gull).toBeGreaterThan(0.5);
    expect(boatAt(AT.react).y).toBeLessThan(80);
    // The hull passes over the first whale with room to spare: "they didn't react".
    expect(sleeperAt(A, AT.react).y).toBeGreaterThan(boatAt(AT.react).y + 62 + 40);
  });

  it('finishes the voice just before the loop point, so the next loop finishes its sentence', () => {
    const last = WORDS[WORDS.length - 1]!;
    expect(last.text).toBe('worry,');
    expect(WORDS[0]!.text).toBe('These');
    expect(LOOP_S - last.end / TEMPO).toBeGreaterThanOrEqual(0.2);
    expect(LOOP_S - last.end / TEMPO + WORDS[0]!.start / TEMPO).toBeLessThan(0.7);
    expect(said('ASLEEP.')).toBeGreaterThan(1);
  });


  it('captions every spoken word in short phrases, the right one at each moment', () => {
    expect(LINES.flatMap((l) => l.words)).toEqual(WORDS);
    for (const l of LINES) {
      expect(l.words.length).toBeLessThanOrEqual(4);
      expect(l.words.map((w) => w.text).join(' ').length).toBeLessThanOrEqual(18);
    }
    for (const w of WORDS) {
      const now = captionAt(w.start / TEMPO + 0.01)!;
      expect(now.line.words[now.word]).toBe(w);
    }
    for (let t = 0; t < LOOP_S; t += FRAME) expect(captionAt(t), `t=${t}`).not.toBeNull();
    for (const k of KEY_WORDS) expect(WORDS.some((w) => w.text === k), k).toBe(true);
  });

  it('keeps every text line inside the area the apps leave clear (y 270 to 1250); the credit small under the caption', () => {
    for (const [name, line] of Object.entries(TEXT)) {
      expect(line.y, name).toBeGreaterThanOrEqual(270);
      expect(line.y, name).toBeLessThanOrEqual(1250);
      expect(line.y - line.size * 0.82, name).toBeGreaterThanOrEqual(270);
    }
    expect(CREDIT.size).toBeLessThanOrEqual(48);
    expect(CREDIT.y).toBeGreaterThan(TEXT.caption.y);
    expect(CREDIT.text).toBe('InkFish · 16bit.ink');
  });

  it('lasts a whole number of video frames and line-boil cycles, with every word and sound inside the loop', () => {
    expect(LOOP_S % 1.5).toBeCloseTo(0, 9);
    expect(Math.abs(Math.round(LOOP_S * 30) - LOOP_S * 30)).toBeLessThan(1e-6);
    expect(BOIL_STEPS / LOOP_S).toBe(BOIL_FPS);
    for (let i = 1; i < WORDS.length; i++) expect(WORDS[i]!.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.end);
    for (const w of WORDS) {
      expect(w.start / TEMPO).toBeGreaterThanOrEqual(0);
      expect(w.end / TEMPO).toBeLessThan(LOOP_S);
    }
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
      expect(s.gain).toBeLessThanOrEqual(0.14);
    }
    expect(VOICE_GAIN * OUT_GAIN).toBeLessThan(1);
  });

  it('changes the sound with the mood: a thud for the beam, ticks for the clock, a smash for the bump', () => {
    expect(SOUNDS.some((s) => s.id === 'smash' && Math.abs(s.t - AT.pillars) < 0.4)).toBe(true);
    expect(SOUNDS.filter((s) => s.id === 'click' && s.t > AT.just && s.t < AT.time).length).toBeGreaterThanOrEqual(8);
    expect(SOUNDS.some((s) => s.id === 'smash' && Math.abs(s.t - BUMP_T) < 0.05)).toBe(true);
  });
});
