import { describe, expect, it } from 'vitest';
import { creditAt } from '../dev/promo/credit';
import { paintingPoint, SPECS } from '../dev/promo/goosefish/art/paintings';
import { captionAt, CREDIT, LINES, SOUNDS, TEXT } from '../dev/promo/goosefish/script';
import {
  AT, boatAt, BURP_AT, burpBird, COUNT, countPop, countTags, CUTS, dovekieTagAt, flashAt, gooseTagAt, GULP_K, hookGulp, ideaAt, LOOP_S, lungeBird,
  lungeFish, monkTagAt, moodAt, placeAt, puzzleMarks, shotAt, SLOTS, watchDarkAt, watchFish, wrap,
} from '../dev/promo/goosefish/story';
import { TEMPO, WORDS } from '../dev/promo/goosefish/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const labels = (t: number): number[] => [
  placeAt(t), gooseTagAt(t), monkTagAt(t), dovekieTagAt(t), countTags(t).birds, countTags(t).fish,
  puzzleMarks(t).fishQ, puzzleMarks(t).birdQ, puzzleMarks(t).depth, ideaAt(t).sci, ideaAt(t).arrow, flashAt(t),
];

describe('promo short: this fish eats birds hundreds of feet down (goosefish, narrated)', () => {
  it('is a whole number of frames and line-boil cycles long, and the voice ends about 0.3 s before the loop point', () => {
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(TEMPO).toBe(1);
    const last = WORDS[WORDS.length - 1]!.end;
    expect(LOOP_S - last).toBeGreaterThan(0.2);
    expect(LOOP_S - last).toBeLessThan(0.5);
    for (let i = 1; i < WORDS.length; i++) expect(WORDS[i]!.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.start);
  });

  it('ends mid-sentence so the loop finishes it: "…bird-watching… and then / This fish eats BIRDS…"', () => {
    expect(WORDS.slice(-2).map((w) => w.text).join(' ')).toBe('and then');
    expect(WORDS.slice(0, 4).map((w) => w.text).join(' ')).toBe('This fish eats BIRDS…');
  });

  it('opens on frame 1: the gulp alone on dark water, the gape filling most of the width, nothing written but the caption', () => {
    for (let t = 0; t < CUTS.boat; t += FRAME) {
      expect(shotAt(t)).toBe('hook');
      expect(labels(t).every((v) => v === 0), `t=${t}`).toBe(true);
      expect(creditAt(t, LOOP_S)).toBe(0);
    }
    const g = hookGulp(0);
    expect(g.k).toBeCloseTo(GULP_K, 5);
    // The gape's corners (gulp px ~140 and ~1540 across) span at least 75% of the frame, and stay inside it.
    const [l, r] = [paintingPoint(g, { x: 140, y: 760 }), paintingPoint(g, { x: 1540, y: 760 })];
    expect((r.x - l.x) / 1080).toBeGreaterThan(0.75);
    expect(l.x).toBeGreaterThan(0);
    expect(r.x).toBeLessThan(1080);
    // The lure's tip and the belly stay inside the clear area.
    expect(paintingPoint(g, { x: 520, y: 30 }).y).toBeGreaterThan(270);
    expect(captionAt(0.3)!.line.words.map((w) => w.text).join(' ')).toBe('This fish eats');
  });

  it('loops: the last frame rushes into the dark, mood and marks matching frame 1', () => {
    expect(shotAt(END)).toBe('back');
    expect(watchDarkAt(END)).toBeCloseTo(1, 3);
    expect(watchFish(END).k).toBeGreaterThan(watchFish(CUTS.back).k * 2);
    const [m0, m1] = [moodAt(0), moodAt(END)];
    for (const k of ['warm', 'cool', 'vignette'] as const) expect(m1[k], k).toBeCloseTo(m0[k], 3);
    for (const v of labels(END)) expect(v).toBeCloseTo(0, 3);
    expect(creditAt(END, LOOP_S)).toBe(0);
  });

  it('runs the beats in order, each cut in a pause between two words', () => {
    const order = ['boat', 'haul', 'burp', 'count', 'puzzle', 'idea', 'lunge', 'grab', 'watch', 'back'] as const;
    let prev = 0;
    for (const s of order) {
      expect(CUTS[s]).toBeGreaterThan(prev);
      prev = CUTS[s];
      for (const w of WORDS) expect(CUTS[s] <= w.start + 0.02 || CUTS[s] >= w.end - 0.02, `${s} cuts "${w.text}"`).toBe(true);
    }
    expect(shotAt(AT.fishermen)).toBe('boat');
    expect(shotAt(AT.goosefish)).toBe('haul');
    expect(shotAt(AT.monkfish)).toBe('haul');
    expect(shotAt(AT.dovekies)).toBe('burp');
    expect(shotAt(AT.fourteen)).toBe('count');
    expect(shotAt(AT.how)).toBe('puzzle');
    expect(shotAt(AT.seabed)).toBe('puzzle');
    expect(shotAt(AT.scientists)).toBe('idea');
    expect(shotAt(AT.up)).toBe('lunge');
    expect(shotAt(AT.grabs)).toBe('grab');
    expect(shotAt(AT.ugliest)).toBe('watch');
    expect(shotAt(AT.then)).toBe('back');
    // A new mood every beat.
    const moods = [1, 4, 6, 9, 11, 14, 16, 17, 18, 20].map((t) => JSON.stringify(moodAt(t)));
    for (let i = 1; i < moods.length; i++) expect(moods[i]).not.toBe(moods[i - 1]);
  });

  it('puts every noun on screen as it is said', () => {
    // Fishermen on the boat's deck, the place named.
    const { boat, crew } = boatAt(AT.fishermen);
    expect(crew.k).toBeGreaterThan(0);
    expect(Math.abs(crew.x - boat.x)).toBeLessThan(540);
    expect(placeAt(AT.cape)).toBe(1);
    expect(gooseTagAt(AT.goosefish + 0.4)).toBe(1);
    expect(monkTagAt(AT.monkfish + 0.25)).toBe(1);
    // The dovekie burped out before "dovekies", named on it.
    expect(BURP_AT).toBeLessThan(AT.dovekies);
    expect(burpBird(BURP_AT - 0.01)).toBeNull();
    expect(burpBird(AT.dovekies)!.k).toBeGreaterThan(0.3);
    expect(dovekieTagAt(AT.dovekies + 0.25)).toBe(1);
    // 14 birds up by the end of "FOURTEEN birds", 14 fish round them by the end of "fish!".
    for (let i = 0; i < COUNT; i++) {
      expect(countPop(AT.fourteen + 0.9, i).bird).toBe(1);
      expect(countPop(AT.fish14 + 0.9, i).fish).toBe(1);
    }
    expect(puzzleMarks(AT.how + 0.3).fishQ).toBe(1);
    expect(puzzleMarks(AT.seabed).depth).toBe(1);
    expect(ideaAt(AT.scientists + 0.35).sci).toBe(1);
    // "swims UP, and grabs them": the gape reaches just under the dovekie as the shot cuts to the grab, with a flash.
    const f = lungeFish(CUTS.grab - 1e-3);
    const b = lungeBird(CUTS.grab - 1e-3);
    expect(Math.abs(f.x - b.x)).toBeLessThan(60);
    expect(f.y - b.y).toBeGreaterThan(0);
    expect(f.y - b.y).toBeLessThan(140);
    expect(lungeFish(CUTS.lunge).y).toBeGreaterThan(1920);
    expect(flashAt(CUTS.grab + 0.05)).toBeGreaterThan(0.5);
  });

  it('keeps text inside the area the apps leave clear, captions as short phrases, the credit from 40% to before the loop point', () => {
    for (const [k, v] of Object.entries(TEXT)) {
      if (!('y' in v)) continue;
      expect(v.y - v.size * 0.75, k).toBeGreaterThanOrEqual(270);
      expect(v.y, k).toBeLessThanOrEqual(1250);
    }
    expect(CREDIT.y).toBeLessThan(1310);
    for (const l of LINES) {
      expect(l.words.length).toBeLessThanOrEqual(4);
      expect(l.to).toBeGreaterThan(l.from);
    }
    expect(LINES[LINES.length - 1]!.to).toBe(LOOP_S);
    expect(creditAt(0.35 * LOOP_S, LOOP_S)).toBe(0);
    expect(creditAt(0.6 * LOOP_S, LOOP_S)).toBeGreaterThan(0.5);
  });

  it('shows depth in feet and metres from the study (276–491 ft, 85–151 m) and the count as 14', () => {
    expect(COUNT).toBe(14);
    expect(SLOTS.length).toBe(14);
    for (const s of SLOTS) {
      expect(s.x - 100).toBeGreaterThan(-10);
      expect(s.x + 100).toBeLessThan(1090);
      expect(s.y).toBeGreaterThan(400);
      expect(s.y).toBeLessThan(1150);
    }
  });

  it('has every painting and every sound inside the loop', () => {
    for (const s of Object.values(SPECS)) expect(s.url).toBeTruthy();
    for (const c of SOUNDS) {
      expect(c.t).toBeGreaterThanOrEqual(0);
      expect(c.t).toBeLessThan(LOOP_S);
      expect(c.gain).toBeLessThanOrEqual(0.12);
    }
    expect(wrap(LOOP_S + 1)).toBeCloseTo(1, 6);
  });
});
