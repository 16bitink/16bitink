import { describe, expect, it } from 'vitest';
import { EAGLE_FISH_SPAN, SPOTS, spotOnScreen } from '../dev/promo/eaglethief/art/birds';
import { captionAt, CREDIT, KEY_WORDS, LINES, SOUNDS, TEXT } from '../dev/promo/eaglethief/script';
import {
  AT, BOIL_STEPS, boilAt, chaseSprites, CUTS, DROP_AT, flashAt, franklinAt, GRAB_AT, hookSprites, LOOP_S, looseFish, moodAt, officialAt, shotAt,
  sweepAt, SWEEP_AT, wrap,
} from '../dev/promo/eaglethief/story';
import { TEMPO, WORDS } from '../dev/promo/eaglethief/words';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';

const END = LOOP_S - 1e-7;
const FRAME = 1 / 30;

describe("promo short: America's national bird is a thief (narrated)", () => {
  it('loops: the last frame is frame 1 swept fully in, with the same birds, mood and flash', () => {
    expect(wrap(END)).toBeCloseTo(LOOP_S, 5);
    expect(shotAt(0).name).toBe('hook');
    expect(shotAt(END).name).toBe('palm');
    expect(sweepAt(0)).toBe(0);
    expect(sweepAt(SWEEP_AT - 0.01)).toBe(0);
    expect(sweepAt(END)).toBeCloseTo(1, 4);
    const [a, b] = [hookSprites(0), hookSprites(END)];
    a.forEach((s, i) => {
      expect(b[i]!.key).toBe(s.key);
      for (const k of ['x', 'y', 'k', 'a', 'beat'] as const) expect(b[i]!.p[k] ?? 0, `${s.key}.${k}`).toBeCloseTo(s.p[k] ?? 0, 1);
    });
    const [m0, m1] = [moodAt(0), moodAt(END)];
    for (const k of ['drain', 'warm', 'vignette', 'dark'] as const) expect(m1[k], k).toBeCloseTo(m0[k], 2);
    expect(flashAt(END)).toBeCloseTo(flashAt(0), 3);
  });

  it('opens on frame 1: the eagle big with the fish in its talons, the osprey beside it, until "This osprey"', () => {
    for (let t = 0; t < CUTS.catch - 0.01; t += FRAME) expect(shotAt(t).name, `t=${t}`).toBe('hook');
    const [osprey, eagle] = hookSprites(0.3);
    expect(eagle!.key).toBe('eagleFish');
    expect(osprey!.key).toBe('ospreyCry');
    // The eagle fills about three quarters of the frame's width; its head and the fish are in the clear area, above the caption.
    expect(eagle!.p.k * EAGLE_FISH_SPAN).toBeGreaterThan(0.7 * 1080);
    const head = spotOnScreen('eagleFish', eagle!.p, SPOTS.eagleFish.head);
    const fish = spotOnScreen('eagleFish', eagle!.p, SPOTS.eagleFish.fish);
    for (const p of [head, fish]) {
      expect(p.x).toBeGreaterThan(80);
      expect(p.x).toBeLessThan(1000);
      expect(p.y).toBeGreaterThan(270);
      expect(p.y).toBeLessThan(TEXT.caption.y - 90);
    }
    // The osprey is beside and above it, its screaming head clear of the eagle's.
    const oHead = spotOnScreen('ospreyCry', osprey!.p, SPOTS.ospreyCry.head);
    expect(oHead.y).toBeLessThan(head.y - 100);
    expect(captionAt(0.3)!.line.words.map((w) => w.text).join(' ')).toBe("America's national");
  });

  it('shows the drop and the grab in the chase: the fish falls loose between them, then rides in the talons', () => {
    expect(shotAt(AT.drops).name).toBe('chase');
    expect(DROP_AT).toBeGreaterThan(AT.drops);
    expect(GRAB_AT).toBeGreaterThan(AT.snatches);
    expect(GRAB_AT).toBeLessThan(AT.midair);
    expect(looseFish(DROP_AT - 0.02)).toBeNull();
    expect(looseFish(DROP_AT + 0.1)).not.toBeNull();
    expect(looseFish(GRAB_AT + 0.02)).toBeNull();
    expect(chaseSprites(DROP_AT - 0.02).map((s) => s.key)).toEqual(['ospreyFish', 'eagleReach']);
    expect(chaseSprites(DROP_AT + 0.1).map((s) => s.key)).toEqual(['ospreyCry', 'eagleReach']);
    expect(chaseSprites(GRAB_AT + 0.05).map((s) => s.key)).toEqual(['ospreyCry', 'eagleFish']);
    // The falling fish stays above the caption.
    for (let t = DROP_AT + 1e-6; t < GRAB_AT; t += FRAME) expect(looseFish(t)!.y, `t=${t}`).toBeLessThan(TEXT.caption.y - 60);
    expect(flashAt(GRAB_AT + 0.05)).toBeGreaterThan(0.2);
  });

  it('puts every noun on screen as it is said', () => {
    expect(shotAt(AT.osprey).name).toBe('catch');
    expect(shotAt(AT.bald).name).toBe('menace');
    expect(shotAt(AT.ben).name).toBe('franklin');
    // "1784": the letter is in and its date written; the quote is written by the end of "character".
    expect(franklinAt(AT.year + 0.1).letter).toBe(1);
    expect(franklinAt(AT.year + 0.8).date).toBe(1);
    expect(franklinAt(AT.quote - 0.1).quote).toBe(0);
    expect(franklinAt(AT.quoteEnd).quote).toBe(1);
    // "2024": the year on screen; "OFFICIAL": the banner and the rosette.
    expect(shotAt(AT.y2024).name).toBe('official');
    expect(officialAt(AT.y2024 + 0.3).year).toBe(1);
    expect(officialAt(AT.official + 0.3).banner).toBe(1);
    expect(officialAt(AT.official).rosette).toBe(1);
    expect(shotAt(AT.ben2).name).toBe('palm');
  });

  it('changes the mood every beat, with matching sounds', () => {
    expect(moodAt(AT.fish).warm).toBeGreaterThan(0.2);
    expect(moodAt(AT.eagle).dark).toBeGreaterThan(0.3);
    expect(moodAt(AT.eagle).vignette).toBeGreaterThan(0.5);
    expect(moodAt(AT.official).warm).toBeGreaterThan(0.15);
    expect(moodAt(AT.ben2).drain).toBeGreaterThan(0.3);
    const near = (id: string, at: number, d = 0.2): boolean => SOUNDS.some((s) => s.id === id && Math.abs(s.t - at) < d);
    expect(near('smash', AT.thief)).toBe(true);
    expect(near('powerup', AT.fish)).toBe(true);
    expect(near('boom', AT.bald)).toBe(true);
    expect(near('smash', GRAB_AT)).toBe(true);
    expect(near('win', AT.y2024)).toBe(true);
    expect(near('lose', AT.ben2)).toBe(true);
  });

  it('captions every spoken word in short phrases, the right one at each moment, the key words in red', () => {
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
    for (const k of KEY_WORDS) expect(WORDS.some((w) => w.text === k), k).toBe(true);
    // The script ends mid-sentence and the first line finishes it.
    expect(WORDS[WORDS.length - 1]!.text).toBe('but');
    expect(WORDS[0]!.text).toBe("America's");
  });

  it('keeps every text line inside the area the apps leave clear (y 270 to 1250); the credit small under the caption', () => {
    for (const [name, line] of [['caption', TEXT.caption], ['banner', TEXT.banner], ['year2024', TEXT.year2024]] as const) {
      expect(line.y, name).toBeLessThanOrEqual(1250);
      expect(line.y - line.size * 0.78, name).toBeGreaterThanOrEqual(270);
    }
    expect(CREDIT.size).toBeLessThanOrEqual(48);
    expect(CREDIT.y).toBeGreaterThan(TEXT.caption.y);
    expect(CREDIT.text).toBe('InkFish · 16bit.ink');
  });

  it('draws everything in code with the pen: no image files are loaded at runtime', () => {
    const all = {
      ...(import.meta.glob('../dev/promo/eaglethief/*.ts', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>),
      ...(import.meta.glob('../dev/promo/eaglethief/art/*.ts', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>),
    };
    // art/painted.ts (the old cut-outs' loader) stays on disk, unused.
    const sources = Object.fromEntries(Object.entries(all).filter(([f]) => !f.endsWith('art/painted.ts')));
    expect(Object.keys(sources).length).toBeGreaterThan(8);
    for (const [f, src] of Object.entries(sources)) {
      expect(src, f).not.toMatch(/\.(png|jpe?g|webp)(\?url)?['"]/);
      expect(src, f).not.toMatch(/art\/painted/);
    }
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
      expect(w.end).toBeGreaterThan(w.start);
      expect(w.end / TEMPO).toBeLessThan(LOOP_S - 0.25);
    }
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
  });
});
