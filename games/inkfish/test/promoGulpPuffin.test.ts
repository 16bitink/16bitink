import { describe, expect, it } from 'vitest';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';
import { SOUNDS } from '../dev/promo/gulppuffin/sounds';
import {
  alarmAt, ARRIVE_AT, ARRIVE_FROM, BITE_AT, birdAt, birdGone, bulgeAt, captionAlpha, fishAt, fishJaw, fishToScreen, GULP_AT, HEAVES, LOOP_S, LUNGE_AT, slideAt, SURFACE_AT, WATER_Y,
} from '../dev/promo/gulppuffin/story';
import { CAPTIONS } from '../dev/promo/gulppuffin/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;

describe('promo short: how did that fit (a whole puffin)', () => {
  it('loops: the last frame is the first, the fish, the puffin, the words and the belly alike', () => {
    const [a, b] = [fishAt(0), fishAt(END)];
    for (const k of ['x', 'y', 'tilt', 'jaw', 'sway', 'bulge', 'lure', 'look'] as const) expect(b[k]).toBeCloseTo(a[k], 2);
    const [p, q] = [birdAt(0)!, birdAt(END)!];
    for (const k of ['x', 'y', 'a', 'dip', 'gape'] as const) expect(q[k]).toBeCloseTo(p[k], 2);
    expect(p.held).toBe(false);
    expect(q.held).toBe(false);
    expect(bulgeAt(0)).toBe(0);
    expect(bulgeAt(END)).toBe(0);
    expect(alarmAt(0)).toBe(0);
    expect(alarmAt(END)).toBe(0);
    for (const c of CAPTIONS) expect(captionAlpha(c, END)).toBeCloseTo(captionAlpha(c, 0), 3);
  });

  it('opens on both animals large in frame and "fits or not?": the puffin afloat at the surface, the goosefish under it with its mouth shut', () => {
    const f = fishAt(0);
    const b = birdAt(0)!;
    expect(CAPTIONS[0]!.text).toBe('fits or not?');
    expect(captionAlpha(CAPTIONS[0]!, 0)).toBe(1);
    expect(f.jaw).toBe(0);
    expect(b.y).toBeGreaterThan(WATER_Y - 200);
    expect(b.y).toBeLessThan(WATER_Y + 30);
    // The goosefish is a long way below the waterline and well inside the frame.
    const nose = fishToScreen(f, { x: 0, y: 0 });
    const tail = fishToScreen(f, { x: -985, y: 0 });
    expect(nose.y).toBeGreaterThan(WATER_Y + 80);
    expect(nose.x).toBeLessThan(1080);
    expect(tail.x).toBeGreaterThan(0);
    expect(nose.x - tail.x).toBeGreaterThan(700);
    expect(CAPTIONS[0]!.y).toBeGreaterThanOrEqual(270);
  });

  it('swallows it head first, a heave at a time: the puffin goes in deeper at each heave and never back out', () => {
    expect(fishJaw(BITE_AT)).toBeGreaterThan(0.9);
    const marks = [BITE_AT, ...HEAVES.map((h) => h + 0.3), GULP_AT];
    for (let i = 1; i < marks.length; i++) expect(slideAt(marks[i]!)).toBeGreaterThan(slideAt(marks[i - 1]!));
    for (let t = BITE_AT; t < GULP_AT; t += 0.05) expect(slideAt(t + 0.05)).toBeGreaterThanOrEqual(slideAt(t) - 1e-6);
    for (const h of HEAVES) expect(fishJaw(h)).toBeLessThan(fishJaw(h - 0.45));
    expect(birdAt(BITE_AT + 0.1)!.held).toBe(true);
    expect(birdAt(LUNGE_AT - 0.1)!.held).toBe(false);
  });

  it('shows the orange feet last, outside the lips until the last slurp, then gone with the gulp and a bulge in the belly', () => {
    // Feet still outside the mouth's tip before the final heave is done (slide < 0 = outside).
    expect(slideAt(HEAVES[2]! - 0.2)).toBeLessThan(0);
    expect(slideAt(GULP_AT - 0.2)).toBeLessThan(0);
    expect(birdGone(GULP_AT - 0.05)).toBe(false);
    expect(birdGone(GULP_AT + 0.2)).toBe(true);
    expect(birdAt(GULP_AT + 0.2)).toBeNull();
    expect(fishJaw(GULP_AT - 0.01)).toBeGreaterThan(0.3);
    expect(fishJaw(GULP_AT + 0.3)).toBeLessThan(0.02);
    expect(bulgeAt(GULP_AT - 0.01)).toBe(0);
    expect(bulgeAt(GULP_AT + 0.5)).toBeGreaterThan(0.9);
    expect(bulgeAt(12)).toBeGreaterThan(0.9);
    expect(bulgeAt(END)).toBe(0);
  });

  it('brings the next puffin in from the right to the same spot, with the fish back where it waits', () => {
    expect(birdGone(ARRIVE_FROM - 0.1)).toBe(true);
    expect(birdAt(ARRIVE_FROM + 0.5)!.x).toBeGreaterThan(birdAt(ARRIVE_AT)!.x);
    expect(birdAt(ARRIVE_AT)!.x).toBeCloseTo(birdAt(0)!.x, 1);
    expect(fishAt(18).bulge).toBeLessThan(0.2);
    expect(fishAt(14).jaw).toBe(0);
  });

  it('moves smoothly: no frame jumps the fish, the puffin or the belly further than a lunge', () => {
    for (let t = 0; t < LOOP_S - FRAME / 2; t += FRAME) {
      const next = (t + FRAME) % LOOP_S;
      const [f, g] = [fishAt(t), fishAt(next)];
      expect(Math.hypot(f.x - g.x, f.y - g.y)).toBeLessThan(110);
      expect(Math.abs(f.tilt - g.tilt)).toBeLessThan(0.18);
      const [a, b] = [birdAt(t), birdAt(next)];
      if (a && b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(110);
      expect(Math.abs(bulgeAt(t) - bulgeAt(next))).toBeLessThan(0.2);
    }
  });

  it('keeps every word in y 270-1250, one at a time, with the fact in the middle of the loop', () => {
    expect(CAPTIONS.map((c) => c.text)).toEqual([
      'fits or not?', 'how did THAT fit', 'puffins flap up to 400 times\na minute: fast enough to fly\n55 mph (88 km/h)',
    ]);
    for (const c of CAPTIONS) {
      const rows = c.text.split('\n').length;
      expect(c.y - c.size / 2).toBeGreaterThan(250);
      expect(c.y + (rows - 1) * c.size * 1.02 + c.size / 2).toBeLessThan(1250);
    }
    for (let t = 0; t < LOOP_S; t += 0.05) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length).toBeLessThanOrEqual(1);
    expect(captionAlpha(CAPTIONS[1]!, GULP_AT + 1)).toBe(1);
    expect(captionAlpha(CAPTIONS[2]!, 16)).toBe(1);
    // No teaser lines.
    expect(CAPTIONS.map((c) => c.text).join(' ')).not.toMatch(/wait|stay|remember|hold on/i);
  });

  it('lasts a whole number of video frames and line-boil cycles, with every sound inside the loop', () => {
    expect((LOOP_S * 30) % 1).toBe(0);
    expect((LOOP_S * BOIL_FPS) % BOIL_FRAMES).toBe(0);
    expect(LOOP_S).toBeGreaterThanOrEqual(20);
    expect(LOOP_S).toBeLessThanOrEqual(30);
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
      expect(s.gain).toBeLessThanOrEqual(1);
    }
    for (const [id, at] of [['eatBig', GULP_AT], ['splash', SURFACE_AT], ['eat', BITE_AT]] as const) {
      expect(SOUNDS.some((c) => c.id === id && Math.abs(c.t - at) < 0.05)).toBe(true);
    }
  });
});
