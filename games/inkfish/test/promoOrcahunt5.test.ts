import { describe, expect, it } from 'vitest';
import { CUES_5 } from '../dev/promo/orcahunt/cut5/audio';
import { GAME, SCENES } from '../dev/promo/orcahunt/cut5/scenes';
import { C, full, KEPT_STEPS, LAST_WORD_S, said, SEGMENTS, SKIPPED_STEPS, VIDEO_S } from '../dev/promo/orcahunt/cut5/timeline';
import { SECTIONS, VOICE_S, WORDS } from '../dev/promo/orcahunt/cut5/words';
import { STEPS, stepAt } from '../dev/promo/orcahunt/ladder';
import { T } from '../dev/promo/orcahunt/timeline';

describe('long-form #12, the ~4.5-minute cut (orcahunt5)', () => {
  it('has ten sections in order that cover the voice track', () => {
    expect(SECTIONS).toHaveLength(10);
    expect(SECTIONS[0]!.start).toBe(0);
    SECTIONS.forEach((s, i) => {
      expect(s.end, `section ${i + 1}`).toBeGreaterThan(s.start);
      if (i > 0) expect(s.start, `section ${i + 1}`).toBeGreaterThanOrEqual(SECTIONS[i - 1]!.end);
    });
    expect(SECTIONS[9]!.end).toBeCloseTo(VOICE_S, 1);
    expect(VOICE_S).toBeGreaterThan(260);
    expect(VOICE_S).toBeLessThan(280);
    for (const w of WORDS) {
      const s = SECTIONS[w.section]!;
      expect(w.start, w.text).toBeGreaterThanOrEqual(s.start - 0.01);
      expect(w.end, w.text).toBeLessThanOrEqual(s.end + 0.01);
    }
  });

  it('ends at least 1.5 s after the last word, the end card holding', () => {
    expect(VIDEO_S - WORDS[WORDS.length - 1]!.end).toBeGreaterThanOrEqual(1.5);
    expect(VIDEO_S).toBeGreaterThan(LAST_WORD_S);
    expect(GAME.to).toBeLessThan(VIDEO_S);
  });

  it('keeps every beat, scene and sound inside the video, scenes in order', () => {
    for (const [name, t] of Object.entries(C)) {
      expect(t, name).toBeGreaterThanOrEqual(0);
      expect(t, name).toBeLessThan(LAST_WORD_S);
    }
    SCENES.forEach((s, i) => {
      expect(s.to, `scene ${i}`).toBeGreaterThan(s.from);
      expect(s.from, `scene ${i}`).toBeGreaterThanOrEqual(0);
      expect(s.to, `scene ${i}`).toBeLessThan(VIDEO_S);
      if (i > 0) expect(s.from, `scene ${i}`).toBeGreaterThanOrEqual(SCENES[i - 1]!.from);
    });
    for (const c of CUES_5) {
      expect(c.t, c.id).toBeGreaterThanOrEqual(0);
      expect(c.t, c.id).toBeLessThan(VIDEO_S);
    }
  });

  it("maps the cut's clock onto #12's forward only, each straight piece after the last", () => {
    SEGMENTS.forEach((s, i) => {
      expect(s.b5, `piece ${i}`).toBeGreaterThan(s.a5);
      expect(s.b12, `piece ${i}`).toBeGreaterThan(s.a12);
      if (i > 0) {
        expect(s.a5, `piece ${i}`).toBeCloseTo(SEGMENTS[i - 1]!.b5, 6);
        expect(s.a12, `piece ${i}`).toBeGreaterThanOrEqual(SEGMENTS[i - 1]!.b12 - 1e-6);
      }
    });
  });

  it("draws #12's words on the cut's same words", () => {
    const pairs: readonly [number, number][] = [
      [said('mid-lunge'), T.lunge],
      [said('step one'), T.step1],
      [said('step two'), T.step4],
      [said('starboard', C.step3), T.starboard],
      [said('step four'), T.step7],
      [said('antarctica'), T.antarctica],
      [said('step five'), T.step11],
      [said('step six'), T.step12],
      [said('bremer'), T.bremer],
      [said('you', C.which + 8), T.you15],
      [said('which hunt'), T.which16],
    ];
    for (const [cut, at] of pairs) expect(full(cut), `${at}`).toBeCloseTo(at, 1);
  });

  it('climbs the six kept steps in order, HUNT 1/6 to 6/6, never a skipped one', () => {
    const cues = [C.step1, C.step2, C.step3, C.step4, C.step5, C.step6];
    cues.forEach((cue, n) => expect(stepAt(full(cue + 1.5), SKIPPED_STEPS), `step ${n + 1}`).toBe(KEPT_STEPS[n]));
    expect(KEPT_STEPS.map((i) => STEPS[i]!.id)).toEqual(['herring', 'harbourSeal', 'greatWhite', 'stellerBull', 'minke', 'blue']);
    for (let t = 0; t < VIDEO_S; t += 0.25) {
      const i = stepAt(full(t), SKIPPED_STEPS);
      expect(i === -1 || KEPT_STEPS.includes(i), `t=${t}`).toBe(true);
    }
  });

  it('plays six dings for "six real hunts", not twelve', () => {
    const dings = CUES_5.filter((c) => c.id === 'ding' && c.t >= C.six - 0.01 && c.t < C.six + 2);
    expect(dings).toHaveLength(6);
  });
});
