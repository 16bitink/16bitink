import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import {
  ALL_AT, alarmAt, BITE_AT, captionAt, caughtAt, CUT, dropAt, endOf, flipAt, HAND_AT, headUpAt, HOOK_LINES, hookAlpha, hookClock, hookPose, irisAt, IRIS_AT, LAST_END, LINE_WORDS, LINES,
  LOOP_S, LUNCH_AT, NOT_AT, sceneAt, SCORPION_AT, shrinkAt, snapAt, snippedAt, SOUNDS, startOf, stateAt, STINGER_AT, TEXT, THEM_AT, threatAt, tipFallAt, wrap,
} from '../dev/promo/meerkat/story';
import { TEMPO, WORDS } from '../dev/promo/meerkat/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);
const text = (i: number): string => LINES[i]!.words.map((w) => w.text).join(' ');

describe('promo short: the real Timon eats scorpions (narrated, InkSnake)', () => {
  it('is 21 s, a multiple of 1.5 s, and the voice ends about 0.3 s before the loop point', () => {
    expect(LOOP_S).toBe(21);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
    expect(TEMPO).toBe(1);
    expect(WORDS[WORDS.length - 1]!.text).toBe('because');
    expect(LOOP_S - LAST_END).toBeCloseTo(0.3, 1);
  });

  it('has its words in order, and the script as voiced', () => {
    for (let i = 1; i < WORDS.length; i++) {
      expect(WORDS[i]!.start, WORDS[i]!.text).toBeGreaterThanOrEqual(WORDS[i - 1]!.end - 1e-9);
      expect(WORDS[i]!.end).toBeGreaterThan(WORDS[i]!.start);
    }
    expect(WORDS.map((w) => w.text).join(' ')).toBe(
      'The real Timon eats SCORPIONS! In the Kalahari, meerkats hunt them for lunch. But a baby meerkat can\'t handle one yet… so the grown-ups bite off the STINGER, and hand it over, still alive, to practise on! Scorpion school. And it works: pups that practised on live ones ALL handled a fresh scorpion later! Hakuna matata? Not for the scorpion, because',
    );
  });

  it('loops: the state at t = 0 equals the state at t = LOOP_S, frame 1 opening out of the last shot', () => {
    const [start, end] = [stateAt(0), stateAt(END)];
    expect(Object.keys(end)).toEqual(Object.keys(start));
    for (const key of Object.keys(start)) expect(end[key], key).toBeCloseTo(start[key]!, 3);
    expect(stateAt(LOOP_S)).toEqual(stateAt(0));
    expect(sceneAt(0)).toBe('hook');
    expect(irisAt(END)).toBe(1);
    expect(irisAt(IRIS_AT - 0.01)).toBe(0);
    expect(hookClock(END)).toBeCloseTo(0, 4);
    expect(hookAlpha(END)).toBeCloseTo(1, 2);
  });

  it('runs the hook on its own clock through the loop point, so nothing jumps', () => {
    for (const t of FRAMES.filter((f) => f < CUT.hunt - FRAME || f >= IRIS_AT)) {
      const [a, b] = [hookPose(t), hookPose(t + FRAME)];
      expect(Math.abs(b.tug - a.tug), `tug at ${t}`).toBeLessThan(0.03);
      expect(Math.abs(b.zoom - a.zoom), `zoom at ${t}`).toBeLessThan(0.02);
    }
  });

  it('opens on the hook alone, in two lines, with nothing else written but the small credit', () => {
    expect(hookAlpha(0)).toBe(1);
    expect([text(0), text(1)]).toEqual(['The real Timon', 'eats SCORPIONS!']);
    expect(captionAt(0)).toBeNull();
    expect(LINE_WORDS.reduce((s, n) => s + n, 0)).toBe(WORDS.length);
  });

  it('cuts to each beat just before its first word, in story order', () => {
    expect(sceneAt(startOf(5))).toBe('hunt');
    expect(sceneAt(startOf(13))).toBe('pup');
    expect(sceneAt(startOf(21))).toBe('snip');
    expect(sceneAt(startOf(37))).toBe('school');
    expect(sceneAt(startOf(39))).toBe('pups');
    expect(sceneAt(startOf(48))).toBe('fresh');
    expect(sceneAt(startOf(54))).toBe('hakuna');
    const cuts = [CUT.hunt, CUT.pup, CUT.snip, CUT.school, CUT.pups, CUT.fresh, CUT.hakuna, IRIS_AT];
    for (let i = 1; i < cuts.length; i++) expect(cuts[i]!).toBeGreaterThan(cuts[i - 1]!);
  });

  it('tells it in order: the catch, the wary pup, the snip, the handover, the flip, the heads', () => {
    expect(caughtAt(THEM_AT)).toBe(false);
    expect(caughtAt(LUNCH_AT + 0.05)).toBe(true);
    expect(shrinkAt(startOf(15))).toBe(0);
    expect(shrinkAt(startOf(19))).toBeGreaterThan(0.9);
    expect(threatAt(endOf(20))).toBe(1);
    expect(snapAt(BITE_AT - 0.1)).toBe(0);
    expect(snapAt(STINGER_AT)).toBe(1);
    expect(snippedAt(STINGER_AT - 0.1)).toBe(false);
    expect(snippedAt(STINGER_AT)).toBe(true);
    expect(tipFallAt(STINGER_AT + 0.5)).toBe(1);
    expect(dropAt(HAND_AT - 0.1)).toBe(0);
    expect(dropAt(endOf(31) + 0.05)).toBe(1);
    expect(flipAt(ALL_AT - 0.1)).toBe(0);
    expect(flipAt(SCORPION_AT)).toBe(1);
    expect(alarmAt(NOT_AT - 0.05)).toBe(false);
    expect(headUpAt(NOT_AT - 0.1, 0)).toBe(0);
    for (let n = 0; n < 5; n++) expect(headUpAt(NOT_AT + 1, n), `head ${n}`).toBeCloseTo(1, 2);
  });

  it('keeps its text between y 270 and 1250, the captions as phrases of a few words', () => {
    for (const y of [TEXT.hook.y - TEXT.hook.size / 2, TEXT.hook.y + TEXT.hook.gap + TEXT.hook.size / 2, TEXT.line.y, TEXT.credit.y - TEXT.credit.size / 2]) {
      expect(y).toBeGreaterThanOrEqual(270);
      expect(y).toBeLessThanOrEqual(1250);
    }
    for (const n of LINE_WORDS.slice(HOOK_LINES, -1)) {
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(4);
    }
  });

  it('never writes "immune" or any number on screen, and "Timon" only in the spoken line', () => {
    const shown = [...WORDS.map((w) => w.text), TEXT.credit.text].join(' ');
    expect(shown.toLowerCase()).not.toContain('immune');
    expect(WORDS.map((w) => w.text).join(' ')).not.toMatch(/\d/);
    expect(WORDS.filter((w) => w.text.includes('Timon'))).toHaveLength(1);
    expect(TEXT.credit.text).toBe('InkSnake · 16bit.ink');
  });

  it('puts every sound inside the loop', () => {
    for (const s of SOUNDS) {
      expect(s.t, s.id).toBeGreaterThanOrEqual(0);
      expect(s.t, s.id).toBeLessThan(LOOP_S);
    }
  });
});
