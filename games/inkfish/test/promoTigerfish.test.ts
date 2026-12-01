import { describe, expect, it } from 'vitest';
import { birdPoint } from '../dev/promo/tigerfish/art/swallow';
import { fishPoint, mouthOf } from '../dev/promo/tigerfish/art/tigerfish';
import { captionAt, LINES, SOUNDS, TEXT } from '../dev/promo/tigerfish/script';
import {
  AT, bangAt, BIRD1, birdAt, birdInMouthAt, CUTS, F1, filmAt, fishAt, fishTagAt, flashAt, lakeShadowAt, LOOP_S, moodAt, placeAt, shotAt, SPLASHES, splashesAt,
  SURFACE_Y, tallyAt, wrap,
} from '../dev/promo/tigerfish/story';
import { TEMPO, WORDS } from '../dev/promo/tigerfish/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const overlays = (t: number): number[] => [placeAt(t), fishTagAt(t), filmAt(t).pop, filmAt(t).rec, filmAt(t).stamp, tallyAt(t).page, bangAt(t).alpha, flashAt(t)];

describe('promo short: this fish hunts birds in the air (tigerfish, narrated)', () => {
  it('is a whole number of frames and line-boil cycles long, and the voice ends about 0.3 s before the loop point', () => {
    expect((LOOP_S / 1.5) % 1).toBe(0);
    const last = WORDS[WORDS.length - 1]!.end / TEMPO;
    expect(LOOP_S - last).toBeGreaterThan(0.2);
    expect(LOOP_S - last).toBeLessThan(0.5);
  });

  it('loops: the last frame flows into frame 1 (fish, swallow, mood and marks)', () => {
    expect(shotAt(0)).toBe('hook');
    expect(shotAt(END)).toBe('back');
    const [a, b] = [fishAt(0)!, fishAt(END)!];
    for (const k of ['x', 'y', 'k', 'tilt', 'jaw', 'sweep', 'wet'] as const) expect(b[k], k).toBeCloseTo(a[k], 2);
    const [p, q] = [birdAt(0)!, birdAt(END)!];
    expect(p.held && q.held).toBe(true);
    for (const k of ['x', 'y', 'k', 'rot', 'spread'] as const) expect(q.bird[k], k).toBeCloseTo(p.bird[k], 2);
    const [m0, m1] = [moodAt(0), moodAt(END)];
    for (const k of ['warm', 'cool', 'vignette', 'dark'] as const) expect(m1[k], k).toBeCloseTo(m0[k], 2);
    for (const v of [...overlays(0), ...overlays(END)]) expect(v).toBeCloseTo(0, 3);
    // The burst's splashes carry on over the seam.
    expect(splashesAt(END).length).toBe(splashesAt(0).length);
  });

  it('opens on frame 1: the fish out of the water, big, the swallow held in its jaws, back up, nothing written but the caption', () => {
    for (let t = 0; t < CUTS.lake; t += FRAME) {
      expect(shotAt(t)).toBe('hook');
      expect(overlays(t).every((v) => v === 0), `t=${t}`).toBe(true);
      expect(birdAt(t)!.held).toBe(true);
    }
    const f = fishAt(0)!;
    const pts = [{ x: 500, y: 12 }, { x: -505, y: -200 }, { x: -505, y: 200 }, { x: 0, y: -122 }, { x: 0, y: 112 }].map((q) => fishPoint(f, q));
    const xs = pts.map((p) => p.x);
    expect((Math.max(...xs) - Math.min(...xs)) / 1080).toBeGreaterThan(0.6);
    for (const p of pts) {
      expect(p.x).toBeGreaterThan(-20);
      expect(p.x).toBeLessThan(1100);
      expect(p.y, 'the whole fish is out of the water').toBeLessThan(SURFACE_Y + 60);
    }
    // The swallow: its belly sunk a little way between the lips' tips, its back the way out of the mouth (up), in the frame.
    const bird = birdAt(0)!.bird;
    const m = mouthOf(f);
    const belly = birdPoint(bird, { x: 0, y: 13 });
    const back = birdPoint(bird, { x: 0, y: -11 });
    expect(Math.hypot(belly.x - m.at.x, belly.y - m.at.y)).toBeLessThan(35);
    expect(back.y).toBeLessThan(belly.y);
    expect((back.x - belly.x) * m.out.x + (back.y - belly.y) * m.out.y).toBeGreaterThan(0);
    for (const q of [{ x: 56, y: 2 }, { x: -90, y: -20 }, { x: -36, y: 0 }]) {
      const p = birdPoint(bird, q);
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(1080);
      expect(p.y).toBeGreaterThan(270);
    }
    expect(birdInMouthAt(0)).toBe(true);
    expect(captionAt(0.3)!.line.words.map((w) => w.text).join(' ')).toBe('This fish hunts');
  });

  it('runs the beats in order, each cut between two words', () => {
    const cuts = [0, CUTS.lake, CUTS.leap, CUTS.film, CUTS.tally, CUTS.swerve, CUTS.back, LOOP_S];
    for (let i = 1; i < cuts.length; i++) expect(cuts[i]!).toBeGreaterThan(cuts[i - 1]!);
    expect(shotAt(AT.swallows)).toBe('lake');
    expect(shotAt(AT.launches)).toBe('leap');
    expect(shotAt(AT.y2014)).toBe('film');
    expect(shotAt(AT.counted)).toBe('tally');
    expect(shotAt(AT.flying)).toBe('swerve');
    expect(shotAt(AT.down)).toBe('back');
    // The fish breaks the surface on "LAUNCHES", with a flash.
    expect(Math.abs(SPLASHES[0]!.at - AT.launches)).toBeLessThan(0.15);
    expect(flashAt(SPLASHES[0]!.at + 0.05)).toBeGreaterThan(0.3);
    // Caught on "grabs", in the air through "mid-flight", back in the lake by the cut.
    expect(birdAt(AT.grabs + 0.1)!.held).toBe(true);
    const mid = fishAt(AT.mid + 0.2)!;
    expect(fishPoint(mid, { x: -505, y: 0 }).y).toBeLessThan(SURFACE_Y);
    expect(SPLASHES[2]!.at).toBeLessThan(CUTS.film);
    // The mood changes every beat.
    const moods = [0.5, 4, 7, 10, 13, 16.5, 18.8].map((t) => JSON.stringify(moodAt(t)));
    for (let i = 1; i < moods.length; i++) expect(moods[i]).not.toBe(moods[i - 1]);
  });

  it('puts every noun on screen as it is said', () => {
    expect(placeAt(AT.south + 0.25)).toBe(1);
    expect(lakeShadowAt(AT.tigerfish + 0.1).alpha).toBeGreaterThan(0.4);
    expect(fishTagAt(AT.tigerfish + 0.2)).toBe(1);
    expect(fishAt(AT.launches + 0.2)).not.toBeNull();
    expect(filmAt(AT.y2014).pop).toBe(1);
    expect(filmAt(AT.filmed + 0.05).rec).toBe(1);
    expect(filmAt(AT.first + 0.25).stamp).toBe(1);
    const tally = tallyAt(AT.n300 + 0.55);
    expect(tally.count).toBe(300);
    expect(tally.marks).toBe(60);
    expect(tallyAt(AT.catches + 0.2).catches).toBe(1);
    expect(tallyAt(AT.days + 0.8).days).toBe(15);
    // "Flying low over water?": the swallow low over the lake; "Bad idea": it swerves up with a "!".
    const low = birdAt(AT.flying + 0.4)!.bird;
    expect(low.y).toBeGreaterThan(950);
    expect(low.y).toBeLessThan(SURFACE_Y);
    expect(bangAt(AT.bad + 0.3).alpha).toBe(1);
    expect(birdAt(AT.bad + 0.6)!.bird.y).toBeLessThan(low.y - 200);
    // "down there": the fish under the dark water.
    const lurk = fishAt(AT.down + 0.1)!;
    expect(fishPoint(lurk, { x: 500, y: 12 }).y).toBeGreaterThan(SURFACE_Y);
    expect(moodAt(AT.down + 0.1).dark).toBeGreaterThan(0.8);
  });

  it('shows only the script\'s numbers: the count ends on 300, the days are 15', () => {
    for (let t = CUTS.tally; t < CUTS.swerve; t += FRAME) {
      const c = tallyAt(t).count;
      expect(c).toBeGreaterThanOrEqual(0);
      expect(c).toBeLessThanOrEqual(300);
    }
  });

  it('keeps text inside the area the apps leave clear, captions as short phrases', () => {
    for (const k of ['place', 'fishTag', 'stamp', 'count', 'catches', 'days', 'caption'] as const) {
      const { y, size } = TEXT[k];
      expect(y - size * 0.75, k).toBeGreaterThanOrEqual(270);
      expect(y, k).toBeLessThanOrEqual(1250);
    }
    for (let t = 0; t < LOOP_S; t += FRAME) {
      const b = bangAt(t);
      if (b.alpha > 0) expect(b.at.y).toBeGreaterThan(200);
    }
    for (const l of LINES) {
      expect(l.words.length).toBeLessThanOrEqual(4);
      expect(l.to).toBeGreaterThan(l.from);
    }
    expect(LINES[LINES.length - 1]!.to).toBe(LOOP_S);
  });

  it('times sounds inside the loop and keeps them quiet under the voice', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
      expect(s.gain).toBeLessThanOrEqual(0.1);
    }
  });

  it('never holds the swallow anywhere but at the jaws, and keeps frame 1 pose constants consistent', () => {
    expect(F1.jaw).toBeGreaterThan(0.2);
    for (let t = 0; t < LOOP_S; t += FRAME) {
      const b = birdAt(t);
      if (!b?.held) continue;
      const f = fishAt(t)!;
      const m = mouthOf(f);
      const belly = birdPoint(b.bird, { x: 0, y: 13 });
      expect(Math.hypot(belly.x - m.at.x, belly.y - m.at.y), `t=${t}`).toBeLessThan(35);
    }
    expect(BIRD1.face).toBe(-1);
    expect(wrap(LOOP_S + 1)).toBeCloseTo(1, 6);
  });
});
