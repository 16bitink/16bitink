import { describe, expect, it } from 'vitest';
import { billTipAt, bulgeOf, eyeAt } from '../dev/promo/gullrabbit/art/gull';
import { LIFTS } from '../dev/promo/gullrabbit/audio';
import { captionAt, LINES, SOUNDS, TEXT } from '../dev/promo/gullrabbit/script';
import {
  askAt, AT, BOIL_STEPS, boilAt, camAt, castAt, CUTS, depthAt, flashAt, GONE_DEPTH, HOOK_CAM, HOOK_DEPTH, LOOP_S, moodAt, placeAt, puffAt, shotAt, wrap,
} from '../dev/promo/gullrabbit/story';
import { WORDS } from '../dev/promo/gullrabbit/words';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';

const END = LOOP_S - 1e-7;
const FRAME = 1 / 30;

describe('promo short: this seagull swallowed a whole rabbit (narrated)', () => {
  it('loops: the camera, the gull, the rabbit, the mood and the writing at the loop point equal their start', () => {
    expect(shotAt(0).name).toBe('hook');
    expect(shotAt(END).name).toBe('hook');
    const [c0, c1] = [camAt(0), camAt(END)];
    for (const k of ['zoom', 'cx', 'cy'] as const) expect(c1[k], k).toBeCloseTo(c0[k], 3);
    expect(c0).toEqual(HOOK_CAM);
    const [g0, g1] = [castAt(0).gull!, castAt(END).gull!];
    expect(g1.depth!).toBeCloseTo(g0.depth!, 3);
    for (const k of ['lean', 'crop', 'puff'] as const) expect(g1[k], k).toBeCloseTo(g0[k], 3);
    for (const k of ['x', 'y', 'a', 'gape', 'squint'] as const) expect(g1.head[k], k).toBeCloseTo(g0.head[k], 3);
    const [m0, m1] = [moodAt(0), moodAt(END)];
    for (const k of ['cold', 'warm', 'drama'] as const) expect(m1[k], k).toBeCloseTo(m0[k], 3);
    expect(flashAt(END)).toBeCloseTo(flashAt(0), 3);
    for (const f of [placeAt, askAt, puffAt]) {
      expect(f(0)).toBeCloseTo(0, 3);
      expect(f(END)).toBeCloseTo(0, 3);
    }
  });

  it('opens on the hook: head tipped back, the rabbit half in the bill, the throat bulging, nothing written but the caption', () => {
    for (let t = 0; t < CUTS.island; t += FRAME) {
      const g = castAt(t).gull!;
      expect(g.head.a, `t=${t}`).toBeLessThan(-0.9);
      expect(g.head.gape).toBeGreaterThan(0.6);
      expect(g.depth!).toBeGreaterThan(HOOK_DEPTH - 1);
      expect(g.depth!).toBeLessThan(HOOK_DEPTH + 10);
      expect(bulgeOf(g.depth).amount).toBeGreaterThan(0.5);
      expect(placeAt(t) + askAt(t) + puffAt(t), `t=${t}`).toBe(0);
    }
    // The bill points up past the eye: the tip above and right of it.
    const g = castAt(0).gull!;
    expect(billTipAt(g).y).toBeLessThan(eyeAt(g).y - 60);
    expect(billTipAt(g).x).toBeGreaterThan(eyeAt(g).x);
    expect(captionAt(0.3)!.line.words.map((w) => w.text).join(' ')).toBe('This seagull swallowed');
  });

  it('is alive from the first frame: the head gulps', () => {
    let [lo, hi] = [Infinity, -Infinity];
    for (let t = 0; t < 2; t += FRAME) {
      lo = Math.min(lo, castAt(t).gull!.head.y);
      hi = Math.max(hi, castAt(t).gull!.head.y);
    }
    expect(hi - lo).toBeGreaterThan(5);
  });

  it('puts every noun on screen as it is said', () => {
    // "Skomer Island, in Wales": the island, named.
    expect(shotAt(AT.skomer + 0.1).name).toBe('island');
    expect(placeAt(AT.wales)).toBe(1);
    // "the biggest gull": beside a herring gull, puffed up.
    expect(castAt(AT.biggest + 0.4).herring).not.toBeNull();
    expect(castAt(AT.biggest + 0.4).gull!.puff).toBe(1);
    // "grabbed a rabbit": the rabbit on the grass, then in the bill.
    expect(castAt(AT.grabbed + 0.05).prey).not.toBeNull();
    expect(castAt(AT.rabbit2 + 0.2).gull!.depth).not.toBeNull();
    expect(castAt(AT.rabbit2 + 0.2).prey).toBeNull();
    // Carried up as it sat until it is clear of the grass: never both, never neither.
    for (let t = AT.grabbed; t < CUTS.tip; t += FRAME) expect((castAt(t).prey ? 1 : 0) + (castAt(t).gull!.depth !== null ? 1 : 0), `t=${t}`).toBe(1);
    // "tipped its head back": the bill swings from down to up.
    expect(castAt(AT.tipped).gull!.head.a).toBeGreaterThan(1);
    expect(castAt(AT.back + 0.15).gull!.head.a).toBeLessThan(-1);
    // "and down it went, HEADFIRST!": deeper with each gulp, gone, the bulge low on the neck.
    expect(depthAt(AT.went)).toBeGreaterThan(depthAt(AT.down - 0.1));
    expect(depthAt(AT.headfirst + 0.45)).toBe(GONE_DEPTH);
    expect(bulgeOf(GONE_DEPTH).u).toBe(1);
    expect(flashAt(AT.headfirst + 0.05)).toBeGreaterThan(0.2);
    // "Weird? Not for this gull.": a "?", then a smug squint.
    expect(askAt(AT.weird + 0.1)).toBe(1);
    expect(castAt(AT.gull2).gull!.head.squint).toBeGreaterThan(0.7);
    // "black-backed gulls hunt rabbits there": the colony.
    expect(castAt(AT.rabbits).colony).toBe(true);
    // "a gull stares at you": close on its eye, cold.
    expect(shotAt(AT.stares).name).toBe('stare');
    expect(camAt(AT.stares).zoom).toBeGreaterThan(5);
    expect(moodAt(AT.stares).cold).toBeGreaterThan(0.5);
    // "you're not a rabbit": back on the frame-1 swallow.
    expect(shotAt(AT.rabbit3).name).toBe('hook');
    expect(castAt(AT.rabbit3).gull!.depth!).toBeGreaterThan(HOOK_DEPTH - 1);
  });

  it('never shows the rabbit hurt: the meal only goes in, once in it stays gone until the replay', () => {
    let last = -Infinity;
    for (let t = CUTS.down; t < CUTS.smug; t += FRAME) {
      const d = castAt(t).gull!.depth!;
      expect(d, `t=${t}`).toBeGreaterThanOrEqual(last - 1e-9);
      last = d;
    }
  });

  it('finishes the voice just before the loop point, so the next loop finishes its sentence', () => {
    const last = WORDS[WORDS.length - 1]!;
    expect(last.text).toBe('because');
    expect(LOOP_S - last.end).toBeGreaterThanOrEqual(0.2);
    expect(LOOP_S - last.end + WORDS[0]!.start).toBeLessThan(0.6);
  });

  it('captions every spoken word in phrases, never a word alone, the right one at each moment', () => {
    expect(LINES.flatMap((l) => l.words)).toEqual(WORDS);
    for (const l of LINES) {
      expect(l.words.length).toBeGreaterThanOrEqual(2);
      expect(l.words.length).toBeLessThanOrEqual(6);
      for (const row of l.rows) expect(row.map((w) => w.text).join(' ').length).toBeLessThanOrEqual(24);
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

  it('lasts a whole number of video frames and line-boil cycles, with every word, sound and lift inside the loop', () => {
    expect(LOOP_S % 1.5).toBeCloseTo(0, 9);
    expect(BOIL_STEPS % BOIL_FRAMES).toBe(0);
    expect(BOIL_STEPS / LOOP_S).toBe(BOIL_FPS);
    expect(boilAt(0)).toBe(0);
    expect(boilAt(END) % BOIL_FRAMES).toBe(BOIL_FRAMES - 1);
    for (const w of WORDS) {
      expect(w.start).toBeGreaterThanOrEqual(0);
      expect(w.end).toBeLessThan(LOOP_S);
      expect(w.end).toBeGreaterThan(w.start);
    }
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    for (let i = 0; i < LIFTS.length; i++) {
      expect(LIFTS[i]!.to).toBeGreaterThan(LIFTS[i]!.from);
      if (i > 0) expect(LIFTS[i]!.from - 0.03).toBeGreaterThan(LIFTS[i - 1]!.to);
    }
    expect(wrap(LOOP_S + 1)).toBeCloseTo(1, 9);
  });

  it('changes the sound with the mood: a crash on "HEADFIRST!", gulps on the swallow, thumps for the stare', () => {
    expect(SOUNDS.some((s) => s.id === 'smash' && Math.abs(s.t - AT.headfirst) < 0.1)).toBe(true);
    expect(SOUNDS.filter((s) => s.id === 'suck' && s.t > CUTS.tip && s.t < CUTS.smug).length).toBeGreaterThanOrEqual(3);
    expect(SOUNDS.filter((s) => s.id === 'boom' && s.t > CUTS.stare && s.t < CUTS.back)).toHaveLength(3);
  });
});
