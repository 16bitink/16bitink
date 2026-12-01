import { describe, expect, it } from 'vitest';
import { LEVELS } from '../dev/promo/puffin/audio';
import { FRINGE, RECORD, ROCKLING_INDEX, USUAL } from '../dev/promo/puffin/fringe';
import { captionAt, CREDIT, LINES, SOUNDS, TEXT } from '../dev/promo/puffin/script';
import {
  AT, BOIL_STEPS, boilAt, camAt, cliffPuffinAt, countAt, CUTS, DIVE_LOAD, diveAt, drinksAt, hookClock, LOOP_S, moodAt, ringAt, said, sceneAt, shotAt, spinesAt, tagAt, varietyAt, wrap,
} from '../dev/promo/puffin/story';
import { TEMPO, WORDS } from '../dev/promo/puffin/words';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';

const END = LOOP_S - 1e-7;
const FRAME = 1 / 30;

describe('promo short: this puffin carried 62 fish in its beak (narrated)', () => {
  it('loops: the shot, the camera, the puffin, its load and the light at the loop point equal their start', () => {
    expect(wrap(END)).toBeCloseTo(LOOP_S, 5);
    expect(shotAt(0)).toBe('hook');
    expect(shotAt(END)).toBe('hook');
    const [c0, c1] = [camAt(0), camAt(END)];
    for (const k of ['zoom', 'cx', 'cy'] as const) expect(c1[k], k).toBeCloseTo(c0[k], 3);
    const [p0, p1] = [cliffPuffinAt(0), cliffPuffinAt(END)];
    for (const k of ['x', 'y', 'k', 'breath'] as const) expect(p1[k], k).toBeCloseTo(p0[k], 2);
    for (const k of ['dx', 'dy', 'a'] as const) expect(p1.head[k], k).toBeCloseTo(p0.head[k], 2);
    expect(p1.look.gape).toBeCloseTo(p0.look.gape, 2);
    expect(p1.look.lid).toBe(0);
    expect(countAt(END)).toBe(countAt(0));
    expect(hookClock(END)).toBeCloseTo(hookClock(0), 5);
    const [m0, m1] = [moodAt(0), moodAt(END)];
    for (const k of ['flash', 'warm', 'cool'] as const) expect(m1[k], k).toBeCloseTo(m0[k], 3);
    expect(tagAt(0).alpha).toBe(0);
    expect(tagAt(END).alpha).toBe(0);
  });

  it('the hook clock runs on through the seam: the camera and the puffin move smoothly across it', () => {
    for (let t = CUTS.hook + FRAME; t < LOOP_S; t += FRAME) {
      const a = camAt(t);
      const b = camAt(t + FRAME);
      expect(Math.abs(a.zoom - b.zoom), `t=${t}`).toBeLessThan(0.002);
      expect(Math.abs(cliffPuffinAt(t).head.a - cliffPuffinAt(t + FRAME).head.a)).toBeLessThan(0.01);
    }
  });

  it('opens on frame 1: the puffin on the cliff with all 62 fish (61 sand eels and one rockling), nothing written but the caption', () => {
    expect(FRINGE).toHaveLength(RECORD);
    expect(FRINGE.filter((f) => f.kind === 'rockling')).toHaveLength(1);
    expect(FRINGE.filter((f) => f.kind === 'eel')).toHaveLength(RECORD - 1);
    expect(ROCKLING_INDEX).toBeGreaterThanOrEqual(USUAL);
    for (const t of [0, 0.5, 1.5, 2.5]) {
      expect(sceneAt(t)).toBe('cliff');
      expect(shotAt(t)).toBe('hook');
      expect(countAt(t)).toBeGreaterThanOrEqual(RECORD);
      expect(tagAt(t).alpha + ringAt(t) + varietyAt(t)).toBe(0);
    }
    expect(camAt(0).zoom).toBeGreaterThanOrEqual(1);
    expect(captionAt(0.3)!.line.words.map((w) => w.text).join(' ')).toBe('62 fish,');
  });

  it('puts every noun on screen as it is said', () => {
    // "A puffin usually carries about 10.": ten fish, the "10" tag.
    expect(countAt(AT.puffin)).toBe(USUAL);
    expect(tagAt(AT.ten + 0.2)).toMatchObject({ alpha: 1, value: USUAL });
    expect(tagAt(AT.ten - 0.3).alpha).toBe(0);
    // "the British record is 62!": the rosette on "record", the counter at 62 and the bill full by the end of "62!".
    expect(tagAt(AT.record + 0.25).medal).toBe(1);
    expect(tagAt(AT.r62 + 0.6).value).toBe(RECORD);
    expect(countAt(AT.r62 + 0.6)).toBeGreaterThanOrEqual(RECORD);
    expect(countAt(AT.record + 0.3)).toBeGreaterThan(USUAL);
    expect(moodAt(AT.r62 + 0.1).flash).toBeGreaterThan(0.3);
    // "one rockling, for variety": the ring and the note, a wink.
    expect(shotAt(AT.rockling)).toBe('rockling');
    expect(ringAt(AT.rockling + 0.4)).toBe(1);
    expect(varietyAt(AT.variety + 0.15)).toBe(1);
    expect(cliffPuffinAt(AT.variety + 0.2).look.lid).toBe(1);
    // "tongue against tiny SPINES in its mouth": the diagram, the tongue pressing, both labelled.
    expect(sceneAt(AT.pins)).toBe('spines');
    expect(spinesAt(AT.tongue + 0.25).tongueLabel).toBe(1);
    expect(spinesAt(AT.against + 0.15).press).toBeGreaterThan(0.9);
    expect(spinesAt(AT.spines + 0.2).spinesLabel).toBe(1);
    expect(spinesAt(AT.tongue - 0.3).tongueLabel).toBe(0);
    // "catches the next one… without dropping the rest": under water, one more in the bill, the rest kept.
    expect(sceneAt(AT.catches)).toBe('dive');
    expect(diveAt(AT.catches - 0.3).count).toBe(DIVE_LOAD);
    expect(diveAt(AT.next).count).toBe(DIVE_LOAD + 1);
    expect(diveAt(AT.rest).count).toBe(DIVE_LOAD + 1);
    expect(diveAt(AT.catches + 0.05).pose.look.gape).toBeGreaterThan(0.2);
    // "four drinks without a tray": the glasses from the cut, the tray on "tray", struck out.
    expect(sceneAt(AT.four)).toBe('drinks');
    expect(drinksAt(AT.you).cups).toBe(1);
    expect(drinksAt(AT.tray - 0.3).tray).toBe(0);
    expect(drinksAt(AT.tray + 0.4)).toMatchObject({ tray: 1, strike: 1 });
    // "Meanwhile, this puffin carried": back to frame 1.
    expect(shotAt(AT.meanwhile)).toBe('hook');
    expect(countAt(AT.puffin2)).toBeGreaterThanOrEqual(RECORD);
  });

  it('cuts on single frames, in the order the story is told', () => {
    const order = [CUTS.ten, CUTS.record, CUTS.rockling, CUTS.spines, CUTS.dive, CUTS.drinks, CUTS.hook];
    for (let i = 1; i < order.length; i++) expect(order[i]!).toBeGreaterThan(order[i - 1]!);
    const shots = ['ten', 'record', 'rockling', 'spines', 'dive', 'drinks', 'hook'];
    order.forEach((t, i) => {
      expect(shotAt(t + 1e-6)).toBe(shots[i]);
      expect(shotAt(t - 1e-6)).not.toBe(shots[i]);
    });
    expect(CUTS.hook).toBeGreaterThan(said('tray.'));
    expect(CUTS.hook).toBeLessThan(said('Meanwhile,'));
  });

  it('finishes the voice just before the loop point, so the next loop finishes its sentence', () => {
    const last = WORDS[WORDS.length - 1]!;
    expect(last.text).toBe('carried');
    expect(LOOP_S - last.end / TEMPO).toBeGreaterThanOrEqual(0.2);
    expect(LOOP_S - last.end / TEMPO + WORDS[0]!.start / TEMPO).toBeLessThan(0.6);
  });

  it('writes only the numbers 62 and 10 as digits', () => {
    const digits = WORDS.map((w) => w.text).filter((w) => /\d/.test(w)).map((w) => w.replace(/\D/g, ''));
    expect(new Set(digits)).toEqual(new Set(['62', '10']));
    for (let t = 0; t < LOOP_S; t += FRAME) {
      const tag = tagAt(t);
      if (tag.alpha > 0.5 && sceneAt(t) === 'cliff' && shotAt(t) === 'ten') expect(tag.value).toBe(USUAL);
    }
  });

  it('captions every spoken word in short phrases, the right one at each moment', () => {
    expect(LINES.flatMap((l) => l.words)).toEqual(WORDS);
    for (const l of LINES) {
      expect(l.words.length).toBeLessThanOrEqual(4);
      expect(l.words.map((w) => w.text).join(' ').length).toBeLessThanOrEqual(19);
    }
    for (const w of WORDS) {
      const now = captionAt(w.start / TEMPO + 0.01)!;
      expect(now.line.words[now.word]).toBe(w);
    }
    for (let t = 0; t < LOOP_S; t += FRAME) expect(captionAt(t), `t=${t}`).not.toBeNull();
  });

  it('keeps every text line inside the area the apps leave clear (y 270 to 1250); the credit small under the caption', () => {
    for (const [name, line] of Object.entries(TEXT)) {
      expect(line.y, name).toBeGreaterThanOrEqual(270);
      expect(line.y, name).toBeLessThanOrEqual(1250);
      expect(line.y - line.size * 0.78, name).toBeGreaterThanOrEqual(270);
    }
    expect(CREDIT.size).toBeLessThanOrEqual(48);
    expect(CREDIT.y).toBeGreaterThan(TEXT.caption.y);
    expect(CREDIT.text).toBe('InkFish · 16bit.ink');
  });

  it('lasts a whole number of video frames and line-boil cycles, with every word and sound inside the loop', () => {
    expect(LOOP_S % 1.5).toBeCloseTo(0, 9);
    expect(Math.abs(Math.round(LOOP_S * 30) - LOOP_S * 30)).toBeLessThan(1e-6);
    expect(BOIL_STEPS % BOIL_FRAMES).toBe(0);
    expect(BOIL_STEPS / LOOP_S).toBe(BOIL_FPS);
    expect(boilAt(0)).toBe(0);
    expect(boilAt(END) % BOIL_FRAMES).toBe(BOIL_FRAMES - 1);
    for (const w of WORDS) {
      expect(w.start / TEMPO).toBeGreaterThanOrEqual(0);
      expect(w.end / TEMPO).toBeLessThan(LOOP_S);
    }
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    for (const l of LEVELS) {
      expect(l.to).toBeGreaterThan(l.from);
      expect(l.db).toBeLessThanOrEqual(3);
    }
  });

  it('changes the sound with the mood: pops as the counter rolls, a clang on "62!", a snap on "catches", a buzz on the tray', () => {
    expect(SOUNDS.filter((s) => s.id === 'eat' && s.t >= AT.record && s.t <= AT.r62 + 0.5).length).toBeGreaterThanOrEqual(10);
    expect(SOUNDS.some((s) => s.id === 'clang' && Math.abs(s.t - AT.r62) < 0.1)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'eatBig' && Math.abs(s.t - AT.catches) < 0.2)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'yuck' && Math.abs(s.t - AT.tray) < 0.3)).toBe(true);
  });
});
