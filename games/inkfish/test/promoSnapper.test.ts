import { describe, expect, it } from 'vitest';
import { creditAt } from '../dev/promo/credit';
import { HERO } from '../dev/promo/snapper/art/geometry';
import { lureSpines } from '../dev/promo/snapper/art/lure';
import { captionAt, KILOS_TEXT, LINES, POUNDS_TEXT, SIGN_TEXT, SOUNDS, TEXT } from '../dev/promo/snapper/script';
import {
  amazedAt, AT, BOIL_STEPS, boilAt, BURSTS, burstAge, cameraAt, chalkAt, fishAt, HOLD, HOOK_CAM, kilosAt, LOOP_S, lureAt, moodAt, needleAt, poundsAt,
  RIVER_BACK, sceneAt, shakeAt, shutAt, signAt, SIZE_CUT, SNAP_T, toScreen, wrap,
} from '../dev/promo/snapper/story';
import { TEMPO, WORDS } from '../dev/promo/snapper/words';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';

const END = LOOP_S - 1e-7;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) + 1 }, (_, i) => i * FRAME - FRAME);
const angleGap = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

describe('promo short: this turtle goes fishing with its tongue (narrated)', () => {
  it('loops: the camera, the jaws, the lure, the fish and the mood at the loop point equal their start', () => {
    expect(wrap(END)).toBeCloseTo(LOOP_S, 5);
    const [c1, c0] = [cameraAt(END), cameraAt(0)];
    expect(c1.x).toBeCloseTo(c0.x, 3);
    expect(c1.y).toBeCloseTo(c0.y, 3);
    expect(c1.zoom).toBeCloseTo(c0.zoom, 4);
    expect(c0).toEqual(HOOK_CAM);
    expect(shakeAt(END)).toEqual(shakeAt(0));
    expect(shutAt(END)).toBe(false);
    expect(sceneAt(END)).toBe('river');
    const [l1, l0] = [lureAt(END), lureAt(0)];
    expect(angleGap(l1.phase, l0.phase)).toBeLessThan(1e-4);
    expect(l1.wiggle).toBeCloseTo(l0.wiggle, 4);
    const [f1, f0] = [fishAt(END), fishAt(0)];
    expect(f1).toHaveLength(1);
    expect(f0).toHaveLength(1);
    expect(Math.hypot(f1[0]!.x - f0[0]!.x, f1[0]!.y - f0[0]!.y)).toBeLessThan(0.5);
    expect(f1[0]!.facing).toBe(f0[0]!.facing);
    expect(f1[0]!.nibble).toBeCloseTo(f0[0]!.nibble, 3);
    expect(angleGap(f1[0]!.beat, f0[0]!.beat)).toBeLessThan(0.01);
    expect(moodAt(END).to).toBe(moodAt(0).to);
    expect(moodAt(END).u).toBeCloseTo(1, 4);
    expect(signAt(END)).toBe(0);
    for (const b of BURSTS) expect(burstAge(b, END)).toBe(burstAge(b, 0));
    expect(creditAt(END, LOOP_S)).toBe(creditAt(0, LOOP_S));
  });

  it('never jumps in the river: the camera and the fish move on smoothly, frame to frame and across the loop point', () => {
    for (const t of FRAMES) {
      const q = t + FRAME;
      if (sceneAt(t) !== sceneAt(q) || sceneAt(t) !== 'river') continue;
      const [a, b] = [cameraAt(t), cameraAt(q)];
      const zoom = Math.max(a.zoom, b.zoom);
      expect(Math.hypot(a.x - b.x, a.y - b.y) * zoom, `t=${t}`).toBeLessThan(60);
      expect(Math.abs(a.zoom - b.zoom), `t=${t}`).toBeLessThan(0.09);
      const [fa, fb] = [fishAt(t), fishAt(q)];
      if (fa.length === fb.length) {
        fa.forEach((f, i) => {
          const g = fb[i]!;
          expect(Math.hypot(f.x - g.x, f.y - g.y) * zoom, `t=${t}`).toBeLessThan(80);
        });
      }
    }
  });

  it('opens on frame 1: the open jaws filling the frame, the lure wriggling on the tongue, a bluegill at the mouth, no text but the caption', () => {
    for (const t of [0, 0.3, 1]) {
      expect(sceneAt(t)).toBe('river');
      expect(shutAt(t)).toBe(false);
      expect(lureAt(t).alpha).toBe(1);
      expect(signAt(t) + chalkAt(t) + poundsAt(t)).toBe(0);
      const cam = cameraAt(t);
      // The head (the eyes' span plus the cheeks) is wider than most of the frame.
      expect((HERO.eyes[1]!.x - HERO.eyes[0]!.x) * cam.zoom).toBeGreaterThan(400);
      const mouthTop = toScreen(cam, { x: HERO.mouth.x, y: HERO.mouth.y - HERO.mouthRy });
      const mouthBottom = toScreen(cam, { x: HERO.mouth.x, y: HERO.mouth.y + HERO.mouthRy });
      expect(mouthBottom.y - mouthTop.y).toBeGreaterThan(650);
      const lure = toScreen(cam, HERO.lureRoot);
      expect(lure.x).toBeGreaterThan(200);
      expect(lure.x).toBeLessThan(880);
      expect(lure.y).toBeLessThan(TEXT.caption.y - 120);
      const fish = fishAt(t);
      expect(fish).toHaveLength(1);
      expect(Math.hypot(fish[0]!.x - HOLD.x, fish[0]!.y - HOLD.y)).toBeLessThan(12);
      expect(fish[0]!.facing).toBe(1);
      const f = toScreen(cam, fish[0]!);
      expect(f.x + (fish[0]!.length * cam.zoom) / 2).toBeLessThan(1080 + 40);
    }
    expect(captionAt(0.3)!.line.words.map((w) => w.text).join(' ')).toBe('This turtle goes');
  });

  it('puts every noun on screen as it is said', () => {
    // "TONGUE!": the lure wriggling harder; "river bottom": the whole turtle on the riverbed.
    expect(lureAt(AT.tongue + 0.3).wiggle).toBeGreaterThan(lureAt(0.3).wiggle);
    expect(cameraAt(AT.bottom).zoom).toBeLessThan(1.1);
    // "mouth wide open": in on the mouth; "worm": close on the lure, wriggling hardest.
    expect(cameraAt(AT.open + 0.1).zoom).toBeGreaterThan(1.7);
    expect(cameraAt(AT.worm).zoom).toBeGreaterThan(3);
    expect(lureAt(AT.worm).wiggle).toBeCloseTo(1, 2);
    // "PART of its tongue!": the chalk round the tongue.
    expect(chalkAt(AT.tongue2)).toBe(1);
    expect(chalkAt(AT.part - 0.2)).toBe(0);
    // "A fish swims in for a snack…": a fish on screen, swimming in, its nose at the worm just before the snap.
    expect(fishAt(AT.fish)).toHaveLength(1);
    const lastFish = fishAt(SNAP_T - 0.01)[0]!;
    const nose = lastFish.x - lastFish.length / 2;
    expect(Math.abs(nose - HERO.lureRoot.x)).toBeLessThan(60);
    // "SNAP!": the jaws shut, the lure and the fish gone, silt bursting.
    expect(shutAt(AT.snap + 0.05)).toBe(true);
    expect(lureAt(AT.snap + 0.05).alpha).toBe(0);
    expect(fishAt(AT.snap + 0.05)).toHaveLength(0);
    expect(BURSTS.some((b) => burstAge(b, AT.snap + 0.1) !== null)).toBe(true);
    // "two hundred pounds": the studio, the needle up, the weight in both systems, the man amazed.
    expect(sceneAt(AT.turtle2)).toBe('size');
    expect(needleAt(AT.two + 0.6)).toBeCloseTo(1, 1);
    expect(poundsAt(AT.two + 0.2)).toBe(1);
    expect(kilosAt(AT.hundred + 0.2)).toBe(1);
    expect(amazedAt(AT.pounds + 0.05)).toBe(true);
    expect(amazedAt(AT.two)).toBe(false);
    // "Free worm, they said.": back on the riverbed, jaws open, the sign.
    expect(sceneAt(AT.free)).toBe('river');
    expect(shutAt(AT.free)).toBe(false);
    expect(signAt(AT.worm3)).toBe(1);
  });

  it('cuts to the studio and back on single frames, in the pauses', () => {
    expect(SIZE_CUT).toBeGreaterThan(WORDS.find((w) => w.text === 'dinner.')!.end);
    expect(SIZE_CUT).toBeLessThan(AT.and2);
    expect(RIVER_BACK).toBeGreaterThan(WORDS.find((w) => w.text === 'pounds!')!.end);
    expect(RIVER_BACK).toBeLessThan(AT.free);
    expect(sceneAt(SIZE_CUT - 1e-6)).toBe('river');
    expect(sceneAt(SIZE_CUT + 1e-6)).toBe('size');
    expect(sceneAt(RIVER_BACK + 1e-6)).toBe('river');
  });

  it('writes the weight in both systems, and only after the hook', () => {
    expect(POUNDS_TEXT).toMatch(/lb/);
    expect(KILOS_TEXT).toMatch(/kg/);
    expect(SIGN_TEXT).toBe('FREE WORM');
    for (let t = 0; t < 3; t += FRAME) expect(poundsAt(t) + kilosAt(t) + signAt(t)).toBe(0);
  });

  it('keeps the lure rooted on the tongue while it wriggles', () => {
    for (let t = 0; t < LOOP_S; t += 0.37) {
      const { stem, arms } = lureSpines(HERO.lureRoot, lureAt(t));
      expect(stem[0]).toEqual(HERO.lureRoot);
      for (const arm of arms) {
        expect(arm[0]).toEqual(stem[stem.length - 1]);
        // The arms stay inside the mouth.
        const tip = arm[arm.length - 1]!;
        expect(Math.abs(tip.x - HERO.mouth.x)).toBeLessThan(HERO.mouthRx);
        expect(tip.y).toBeGreaterThan(HERO.mouth.y - HERO.mouthRy);
      }
    }
  });

  it('finishes the voice just before the loop point, so the next loop finishes its sentence', () => {
    expect(TEMPO).toBe(1);
    const last = WORDS[WORDS.length - 1]!;
    expect(last.text).toBe('out');
    expect(LOOP_S - last.end).toBeGreaterThanOrEqual(0.2);
    expect(LOOP_S - last.end + WORDS[0]!.start).toBeLessThan(0.7);
    expect(LOOP_S % 1.5).toBe(0);
  });

  it('captions phrases from the words, inside the safe area', () => {
    expect(LINES.flatMap((l) => l.words)).toEqual(WORDS);
    for (const l of LINES) expect(l.words.length).toBeLessThanOrEqual(4);
    expect(TEXT.caption.y).toBeLessThanOrEqual(1250);
    for (const k of ['pounds', 'kilos'] as const) {
      expect(TEXT[k].y - TEXT[k].size).toBeGreaterThanOrEqual(270);
      expect(TEXT[k].y).toBeLessThanOrEqual(1250);
    }
    expect(captionAt(AT.snap + 0.05)!.line.words.map((w) => w.text)).toEqual(['SNAP!']);
  });

  it('keeps one fixed yellow key word per line, so frame 0 and the seam show the same caption', () => {
    const keyText = (l: (typeof LINES)[number]): string => l.words[l.key]!.text;
    for (const l of LINES) expect(l.key).toBeGreaterThanOrEqual(0);
    expect(keyText(LINES[0]!)).toBe('turtle');
    expect(keyText(LINES.find((l) => l.words.some((w) => w.text === 'WAS'))!)).toBe('WAS');
    expect(keyText(LINES.find((l) => l.words.some((w) => w.text === 'TONGUE!'))!)).toBe('TONGUE!');
    expect(captionAt(0)!.line).toBe(captionAt(0.3)!.line);
    expect(captionAt(LOOP_S - 0.02)!.line.key).toBe(captionAt(LOOP_S - 0.5)!.line.key);
  });

  it('times its sounds inside the loop, quiet under the voice, with the snap on "SNAP!"', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
      expect(s.gain).toBeLessThanOrEqual(0.35);
    }
    expect(SOUNDS.some((s) => s.id === 'eatBig' && Math.abs(s.t - SNAP_T) < 0.05)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'burp')).toBe(true);
  });

  it('boils whole cycles a loop', () => {
    expect(BOIL_STEPS).toBe(LOOP_S * BOIL_FPS);
    expect(BOIL_STEPS % BOIL_FRAMES).toBe(0);
    expect(boilAt(END)).toBe(BOIL_STEPS - 1);
    expect(boilAt(LOOP_S)).toBe(0);
  });
});
