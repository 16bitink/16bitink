import { describe, expect, it } from 'vitest';
import { creditAt } from '../dev/promo/credit';
import { lanePath } from '../dev/promo/hermitline/layout';
import {
  ARRIVE, type CrabPose, crabsAt, LEAVE, NEWCOMER_IN, shellsAt, SHELL_LANDS, SLOT_SIZES, SLOT_X, SLOTS, waveAt,
} from '../dev/promo/hermitline/queue';
import { SOUNDS } from '../dev/promo/hermitline/sounds';
import {
  boilAt, BOIL_STEPS, captionAt, chainArcAt, clockAt, dimAt, heartsAt, LINE_TEXTS, LINES, LOOP_S, rulerAt, said, sunShows, ticketAt, ticketsAt, waitAt,
} from '../dev/promo/hermitline/story';
import { TEMPO, WORDS } from '../dev/promo/hermitline/words';
import { BOIL_FPS } from '../dev/promo/sprites';
import { BOIL } from '../src/art/palette';

const END = LOOP_S - 1e-7;
const FRAME = 1 / 30;
const SCRIPT = 'A BIG new shell just turned up… and the hermit crabs form a LINE. Biggest to smallest! They wait… sometimes for HOURS. '
  + "The moment the right crab moves in, everyone swaps up! One shell… and the whole line gets a new home! Honestly, better than any queue I've ever been in. "
  + 'So watch closely, because';
const PROPS = [ticketsAt, rulerAt, waitAt, sunShows, dimAt, clockAt, heartsAt, ticketAt, (t: number) => chainArcAt(1, t)];

const inShell = (t: number): Map<number, Extract<CrabPose, { mode: 'in' }>> =>
  new Map(crabsAt(t).flatMap((c) => (c.mode === 'in' ? [[c.slot, c] as const] : [])));

describe('promo short: hermit crabs line up for a new shell (narrated)', () => {
  it('lasts a whole number of video frames, line-boil cycles and 1.5 s beats', () => {
    expect(Math.abs(Math.round(LOOP_S * 30) - LOOP_S * 30)).toBeLessThan(1e-6);
    expect((LOOP_S * BOIL_FPS) % BOIL).toBe(0);
    expect(BOIL_STEPS).toBe(LOOP_S * BOIL_FPS);
    expect(LOOP_S % 1.5).toBe(0);
    expect(boilAt(LOOP_S - 1e-6)).toBe(BOIL_STEPS - 1);
  });

  it('has the script word for word, sorted and inside the loop, ending about 0.3 s before the loop point', () => {
    expect(WORDS.map((w) => w.text).join(' ')).toBe(SCRIPT);
    WORDS.forEach((w, i) => {
      expect(w.end).toBeGreaterThan(w.start);
      if (i > 0) expect(w.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.end);
    });
    expect(WORDS[0]!.start).toBeGreaterThanOrEqual(0);
    expect(WORDS[WORDS.length - 1]!.end).toBeCloseTo(LOOP_S - 0.3, 1);
    expect(TEMPO).toBeGreaterThanOrEqual(1.05);
    expect(TEMPO).toBeLessThanOrEqual(1.13);
  });

  it('captions: lines of at most 4 words and 18 characters, covering every word, one at a time through the loop', () => {
    expect(LINES.flatMap((l) => l.words)).toHaveLength(WORDS.length);
    for (const text of LINE_TEXTS) {
      expect(text.split(' ').length).toBeLessThanOrEqual(4);
      expect(text.length).toBeLessThanOrEqual(18);
    }
    for (let t = 0; t < LOOP_S; t += FRAME) expect(captionAt(t)).not.toBeNull();
    expect(captionAt(0)!.line.words[0]!.text).toBe('A');
    expect(captionAt(END)!.line.words.map((w) => w.text)).toEqual(['because']);
  });

  it('loops: the line and every mark at the loop point are as they were at the start', () => {
    const [a, b] = [inShell(END), inShell(0)];
    expect([...a.keys()].sort()).toEqual([...b.keys()].sort());
    for (const [slot, c] of b) {
      const d = a.get(slot)!;
      expect(d.size).toBeCloseTo(c.size, 3);
      expect(d.dx).toBeCloseTo(c.dx, 2);
      expect(d.dy).toBeCloseTo(c.dy, 2);
    }
    expect(crabsAt(END).some((c) => c.mode === 'naked')).toBe(false);
    expect(crabsAt(0).some((c) => c.mode === 'naked')).toBe(false);
    const [s0, s1] = [shellsAt(0), shellsAt(END)];
    expect(s1.length).toBe(s0.length);
    for (const s of s0) {
      const e = s1.find((x) => x.slot === s.slot)!;
      expect(e.dx).toBeCloseTo(s.dx, 2);
      expect(e.rotation).toBeCloseTo(0, 4);
      expect(e.highlight).toBeCloseTo(s.highlight, 3);
    }
    for (const f of PROPS) expect(f(END)).toBeCloseTo(f(0), 4);
    expect(waveAt(0).alpha).toBe(0);
    expect(waveAt(END).alpha).toBe(0);
  });

  it('frame 1 shows the big empty shell and six crabs in a line, biggest to smallest', () => {
    const crabs = inShell(0);
    expect(crabs.size).toBe(SLOTS - 1);
    expect(crabs.has(0)).toBe(false);
    for (let slot = 2; slot < SLOTS; slot++) expect(crabs.get(slot - 1)!.size).toBeGreaterThan(crabs.get(slot)!.size);
    expect(SLOT_SIZES[0]).toBeGreaterThan(SLOT_SIZES[1]!);
    expect(shellsAt(0).find((s) => s.slot === 0)!.highlight).toBe(1);
    // Every crab fits across the frame.
    for (const slot of crabs.keys()) expect(SLOT_X[slot]).toBeGreaterThan(0);
  });

  it('never jumps: crabs and shells move on smoothly, frame to frame and across the loop point', () => {
    for (let t = -FRAME; t < LOOP_S; t += FRAME) {
      const [a, b] = [(t + LOOP_S) % LOOP_S, (t + FRAME + LOOP_S) % LOOP_S];
      const [ca, cb] = [inShell(a), inShell(b)];
      for (const [slot, c] of ca) {
        const d = cb.get(slot);
        if (d && slot !== 0) expect(Math.abs(d.dx - c.dx) + Math.abs(d.dy - c.dy)).toBeLessThan(40);
        if (d) expect(Math.abs(d.size - c.size)).toBeLessThan(0.3);
      }
    }
  });

  it('the chain: each crab leaves its shell after the one ahead and lands in the next one up, in order, before the new home', () => {
    for (let i = 2; i < SLOTS; i++) expect(LEAVE[i]!).toBeGreaterThan(LEAVE[i - 1]!);
    for (let i = 1; i < SLOTS; i++) expect(ARRIVE[i]!).toBeGreaterThan(LEAVE[i]!);
    // The first crab goes on "the right crab moves in".
    expect(LEAVE[1]!).toBeCloseTo(said('right'), 2);
    expect(NEWCOMER_IN).toBeGreaterThan(ARRIVE[SLOTS - 1]!);
    expect(SHELL_LANDS).toBeLessThan(LOOP_S);
  });

  it('every sound effect falls inside the loop', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
  });

  it('the credit fades in at 40% of the loop and is gone 0.6 s before the loop point', () => {
    expect(creditAt(0.39 * LOOP_S, LOOP_S)).toBe(0);
    expect(creditAt(0.6 * LOOP_S, LOOP_S)).toBeGreaterThan(0.5);
    expect(creditAt(LOOP_S - 0.6, LOOP_S)).toBeCloseTo(0, 5);
    expect(creditAt(LOOP_S - 0.01, LOOP_S)).toBe(0);
  });

  it('the size ruler lane stays on the screen', () => {
    for (const p of lanePath()) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(1080);
    }
  });
});
