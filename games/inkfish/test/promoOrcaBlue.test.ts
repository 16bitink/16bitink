import { describe, expect, it } from 'vitest';
import { captionAt, CREDIT, LINES, SOUNDS, TEXT } from '../dev/promo/orcablue/script';
import {
  AT, arrivalOf, bellAt, BOIL_STEPS, boilAt, camAt, CUTS, cutInAt, DINNER_GUESTS, diveAt, earthAt, guestsAt, LOOP_S, mapAt, moodAt, packAt, sceneAt,
  shotAt, stampAt, tongueGlowAt, whaleLitAt, wrap, yearAt,
} from '../dev/promo/orcablue/story';
import { TEMPO, WORDS } from '../dev/promo/orcablue/words';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';

const END = LOOP_S - 1e-7;
const FRAME = 1 / 30;

describe('promo short: 14 orcas vs the biggest animal that ever lived (narrated)', () => {
  it('loops: the shot, the camera, the pack and the light at the loop point equal their start', () => {
    expect(shotAt(0)).toBe('hook');
    expect(sceneAt(END)).toBe('swarm');
    const [c0, c1] = [camAt(0), camAt(END)];
    for (const k of ['zoom', 'cx', 'cy'] as const) expect(c1[k], k).toBeCloseTo(c0[k], 3);
    expect(packAt(0)).toBe(1);
    expect(packAt(END)).toBeCloseTo(1, 5);
    const [m0, m1] = [moodAt(0), moodAt(END)];
    for (const k of ['dread', 'gold', 'flash'] as const) expect(m1[k], k).toBeCloseTo(m0[k], 3);
    expect(earthAt(END)).toBe(0);
  });

  it('eases the camera and the pack across the seam: no jump frame to frame', () => {
    for (let t = CUTS.back; t < LOOP_S + 1; t += FRAME) {
      const a = camAt(t);
      const b = camAt(t + FRAME);
      expect(Math.abs(a.zoom - b.zoom), `t=${t}`).toBeLessThan(0.01);
      expect(Math.abs(packAt(t) - packAt(t + FRAME)), `t=${t}`).toBeLessThan(0.08);
    }
    for (const stagger of [0, 0.25, 0.5]) expect(arrivalOf(packAt(END), stagger)).toBeCloseTo(1, 3);
  });

  it('opens on frame 1: the whale swarmed by the pack, nothing written but the caption', () => {
    for (const t of [0, 0.3, 1, 1.5]) {
      expect(sceneAt(t)).toBe('swarm');
      expect(packAt(t)).toBe(1);
      expect(moodAt(t).dread + moodAt(t).gold + moodAt(t).flash).toBe(0);
      expect(earthAt(t) + mapAt(t) + yearAt(t) + stampAt(t) + cutInAt(t)).toBe(0);
    }
    expect(camAt(0).zoom).toBeGreaterThanOrEqual(1);
    expect(captionAt(0.3)!.line.words.map((w) => w.text).join(' ')).toBe('FOURTEEN orcas!');
  });

  it('puts every noun on screen as it is said, one scene a mood', () => {
    expect(shotAt(AT.biggest)).toBe('against');
    expect(moodAt(AT.lived).dread).toBeGreaterThan(0.9);
    expect(sceneAt(AT.bremer)).toBe('coast');
    expect(mapAt(AT.australia)).toBe(1);
    expect(yearAt(AT.year + 0.2)).toBe(1);
    expect(yearAt(AT.year - 0.3)).toBe(0);
    expect(sceneAt(AT.pack)).toBe('chase');
    expect(whaleLitAt(AT.blue)).toBeGreaterThan(0.5);
    expect(sceneAt(AT.scientists)).toBe('boat');
    expect(cutInAt(AT.ever + 0.2)).toBe(1);
    expect(stampAt(AT.confirmed + 0.2)).toBe(1);
    expect(moodAt(AT.confirmed + 0.12).flash).toBeGreaterThan(0.5);
    expect(sceneAt(AT.orca)).toBe('maw');
    expect(diveAt(AT.orca)).toBeLessThan(-0.3);
    expect(diveAt(AT.mouth + 0.2)).toBeGreaterThan(0);
    expect(tongueGlowAt(AT.tongue + 0.1)).toBe(1);
    expect(sceneAt(AT.fifty)).toBe('dinner');
    expect(guestsAt(AT.came + 0.05)).toBe(DINNER_GUESTS);
    expect(DINNER_GUESTS).toBe(50);
    expect(bellAt(AT.dinner + 0.15)).toBe(1);
    expect(shotAt(AT.biggest2)).toBe('alone');
    expect(packAt(AT.biggest2)).toBe(0);
    expect(moodAt(AT.biggest2 + 0.3).gold).toBe(1);
    expect(earthAt(AT.earth + 0.2)).toBe(1);
    expect(shotAt(AT.upAgainst)).toBe('back');
  });

  it('cuts on single frames, in the order the story is told', () => {
    const order = [CUTS.against, CUTS.coast, CUTS.chase, CUTS.boat, CUTS.maw, CUTS.dinner, CUTS.alone, CUTS.back];
    for (let i = 1; i < order.length; i++) expect(order[i]!).toBeGreaterThan(order[i - 1]!);
    const shots = ['against', 'coast', 'chase', 'boat', 'maw', 'dinner', 'alone', 'back'];
    order.forEach((t, i) => {
      expect(shotAt(t + 1e-6)).toBe(shots[i]);
      expect(shotAt(t - 1e-6)).not.toBe(shots[i]);
    });
  });

  it('finishes the voice just before the loop point, so the next loop finishes its sentence', () => {
    const last = WORDS[WORDS.length - 1]!;
    expect(last.text).toBe('against');
    expect(LOOP_S - last.end / TEMPO).toBeGreaterThanOrEqual(0.2);
    expect(LOOP_S - last.end / TEMPO + WORDS[0]!.start / TEMPO).toBeLessThan(0.6);
  });

  it('writes only the year as digits', () => {
    const digits = WORDS.map((w) => w.text).filter((w) => /\d/.test(w)).map((w) => w.replace(/\D/g, ''));
    expect(digits).toEqual(['2019']);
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
    expect(BOIL_STEPS % BOIL_FRAMES).toBe(0);
    expect(BOIL_STEPS / LOOP_S).toBe(BOIL_FPS);
    expect(boilAt(0)).toBe(0);
    expect(boilAt(END) % BOIL_FRAMES).toBe(BOIL_FRAMES - 1);
    expect(wrap(LOOP_S + 1)).toBeCloseTo(1, 9);
    for (const w of WORDS) {
      expect(w.start / TEMPO).toBeGreaterThanOrEqual(0);
      expect(w.end / TEMPO).toBeLessThan(LOOP_S);
    }
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
  });

  it('changes the sound with the mood: a deep hit on frame 1, shutter clicks on "confirmed!", the dinner bell', () => {
    expect(SOUNDS.some((s) => s.id === 'boom' && Math.abs(s.t - AT.fourteen) < 0.1)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'click' && Math.abs(s.t - AT.confirmed) < 0.2)).toBe(true);
    expect(SOUNDS.filter((s) => s.id === 'clang' && s.t >= AT.dinner - 0.05 && s.t < CUTS.alone)).toHaveLength(2);
  });
});
