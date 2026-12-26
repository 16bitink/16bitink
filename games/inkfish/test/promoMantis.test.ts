import { describe, expect, it } from 'vitest';
import { creditAt } from '../dev/promo/credit';
import { clawAt } from '../dev/promo/mantis/body';
import { clubAt, FIST } from '../dev/promo/mantis/face';
import { HOLE, HOLE_EDGE } from '../dev/promo/mantis/glass';
import { limitLoop } from '../dev/promo/mantis/limiter';
import { captionAt, KEY_WORDS, LINES, SOUNDS, TEXT } from '../dev/promo/mantis/script';
import {
  AT, BOIL_STEPS, boilAt, boilingAt, crackedAge, CUTS, flashAt, gazeAt, LOOP_S, punchAt, sceneAt, shakeAt, smashAge, smashedAge, strikeAt, viewAt,
} from '../dev/promo/mantis/story';
import { VOICE_TEMPO, WORDS } from '../dev/promo/mantis/words';
import { BOIL_FRAMES } from '../src/art/textures';

const END = LOOP_S - 1 / 30;

describe('promo short: the mantis shrimp that punched a hole in his aquarium (narrated)', () => {
  it('is a whole number of frames and line-boil cycles long, tempo in range, the voice ending about 0.3 s before the loop point', () => {
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(LOOP_S).toBeLessThanOrEqual(22.5);
    expect(BOIL_STEPS % BOIL_FRAMES).toBe(0);
    expect(boilAt(0)).toBe(0);
    expect(VOICE_TEMPO).toBeGreaterThanOrEqual(1.05);
    expect(VOICE_TEMPO).toBeLessThanOrEqual(1.13);
    const gap = LOOP_S - WORDS[WORDS.length - 1]!.end;
    expect(gap).toBeGreaterThan(0.2);
    expect(gap).toBeLessThan(0.5);
  });

  it('has its words in order, inside the loop, ending mid-sentence', () => {
    WORDS.forEach((w, i) => {
      expect(w.end, w.text).toBeGreaterThan(w.start);
      expect(w.end).toBeLessThanOrEqual(LOOP_S);
      if (i > 0) expect(w.start, w.text).toBeGreaterThanOrEqual(WORDS[i - 1]!.end - 0.001);
    });
    expect(WORDS.slice(-2).map((w) => w.text).join(' ')).toBe('tank, because');
    expect(WORDS.slice(0, 5).map((w) => w.text).join(' ')).toBe('This shrimp punched a HOLE');
  });

  it('opens with the club already through the glass, the caption up, nothing whited out', () => {
    expect(smashAge(0)).toBe(0);
    expect(punchAt(0)).toBeCloseTo(1, 3);
    expect(gazeAt(0).angry).toBe(1);
    expect(flashAt(0)).toBe(0);
    expect(captionAt(0)!.words.map((w) => w.text).join(' ')).toBe('This shrimp');
    // The club is big, inside the hole, and in the area the apps leave clear.
    const club = clubAt(1);
    expect(club.r * 2 * viewAt(0).z).toBeGreaterThan(400);
    expect(Math.hypot(540 + club.x - HOLE.x, 520 + club.y - HOLE.y)).toBeLessThan(60);
    for (const p of HOLE_EDGE) expect(Math.hypot(p.x - HOLE.x, p.y - HOLE.y)).toBeGreaterThan(FIST.r);
  });

  it('loops: the last frame is the punch on its way, from the same camera, still behind whole glass', () => {
    expect(sceneAt(END).scene).toBe('tough');
    expect(smashAge(END)).toBeNull();
    const [a, b] = [viewAt(END), viewAt(0)];
    expect(a.z).toBeCloseTo(b.z, 2);
    expect(a.x).toBeCloseTo(b.x, 0);
    expect(a.y).toBeCloseTo(b.y, 1);
    expect(punchAt(END)).toBeGreaterThan(0.2);
    expect(gazeAt(END).angry).toBeCloseTo(1, 3);
    expect(creditAt(END, LOOP_S)).toBe(0);
  });

  it('cuts between words, and lands each beat on its word', () => {
    for (const c of CUTS.slice(1)) for (const w of WORDS) expect(c.at <= w.start + 0.02 || c.at >= w.end - 0.02, `${c.scene} cuts "${w.text}"`).toBe(true);
    expect(sceneAt(AT.tyson).scene).toBe('name');
    expect(sceneAt(AT.ten).scene).toBe('size');
    expect(sceneAt(AT.snails).scene).toBe('snail');
    expect(sceneAt(AT.crabs).scene).toBe('crab');
    expect(sceneAt(AT.year).scene).toBe('england');
    expect(sceneAt(AT.bam).scene).toBe('bam');
    expect(sceneAt(AT.tougher).scene).toBe('tough');
    expect(smashedAge(AT.snails)).toBeLessThan(0);
    expect(smashedAge(AT.smashed + 0.1)).toBeGreaterThan(0);
    expect(crackedAge(AT.cracked + 0.1)).toBeGreaterThan(0);
  });

  it('boils the water only once the club gets there', () => {
    expect(boilingAt(AT.fast).grow).toBe(0);
    expect(strikeAt(AT.boils)).toBeCloseTo(1, 2);
    expect(boilingAt(AT.bubbles).grow).toBeGreaterThan(0.7);
  });

  it('strikes club first: folded back under him, then out in front', () => {
    const pose = { rear: 0, sway: 0 };
    const [folded, out] = [clawAt(pose, 0), clawAt(pose, 1)];
    expect(folded.club.x).toBeLessThan(folded.wrist.x);
    expect(out.club.x).toBeGreaterThan(out.wrist.x + 100);
  });

  it('winds up before each punch at the glass', () => {
    expect(punchAt(AT.bam - 0.2)).toBeLessThan(-0.2);
    expect(punchAt(LOOP_S - 0.2)).toBeLessThan(-0.2);
    expect(shakeAt(AT.bam + 0.02).x).not.toBe(0);
    expect(shakeAt(AT.ten)).toEqual({ x: 0, y: 0 });
  });

  it('writes every word in short lines, inside the clear area, the credit only in the middle', () => {
    expect(LINES.flatMap((l) => l.words)).toEqual(WORDS);
    for (const l of LINES) {
      expect(l.words.length).toBeLessThanOrEqual(4);
      expect(l.words.map((w) => w.text).join(' ').length).toBeLessThanOrEqual(18);
      expect(l.to).toBeGreaterThan(l.from);
    }
    for (const k of KEY_WORDS) expect(WORDS.some((w) => w.text === k), k).toBe(true);
    for (const [name, v] of Object.entries(TEXT)) {
      expect(v.y - v.size * 0.75, name).toBeGreaterThanOrEqual(270);
      expect(v.y, name).toBeLessThanOrEqual(1250);
    }
    expect(creditAt(0.35 * LOOP_S, LOOP_S)).toBe(0);
    expect(creditAt(0.6 * LOOP_S, LOOP_S)).toBeGreaterThan(0.5);
    expect(creditAt(LOOP_S - 0.6, LOOP_S)).toBe(0);
  });

  it('keeps every sound inside the loop', () => {
    for (const c of SOUNDS) {
      expect(c.t).toBeGreaterThanOrEqual(0);
      expect(c.t).toBeLessThan(LOOP_S);
    }
  });

  it('masters under the ceiling, leaves quiet parts alone, and keeps the loop point smooth', () => {
    const n = 4800;
    const wave = Float32Array.from({ length: n }, (_, i) => Math.sin((i / n) * Math.PI * 2 * 40) * (i > 2000 && i < 2400 ? 0.9 : 0.1));
    const [out] = limitLoop([wave], 2, 0.8, 288);
    expect(Math.max(...out!.map(Math.abs))).toBeLessThanOrEqual(0.8 + 1e-6);
    expect(out![500]).toBeCloseTo(wave[500]! * 2, 5);
    expect(Math.abs(out![0]! - out![n - 1]!)).toBeLessThan(0.03);
  });
});
