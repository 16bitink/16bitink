import { describe, expect, it } from 'vitest';
import { OUT_GAIN, VOICE_GAIN } from '../dev/promo/octodream/audio';
import { creditAt } from '../dev/promo/credit';
import { captionAt, CREDIT, KEY_WORDS, LINES, SOUNDS, TEXT } from '../dev/promo/octodream/script';
import {
  AT, boilAt, BOIL_STEPS, brainAt, bubbleAt, busyAt, catAt, crabAt, CURTAIN, curtainAt, CUTS, FRAME1, inkSince, LOOP_S, moodFlash, octoAt, panelAt, said, sceneAt,
  sharkAt, shockAt, skinAt, washAt, waveAt, wrap,
} from '../dev/promo/octodream/story';
import { TEMPO, WORDS } from '../dev/promo/octodream/words';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';

const END = LOOP_S - 1e-7;
const FRAME = 1 / 30;

describe('promo short: the dreaming octopus (narrated)', () => {
  it('loops: the pose, the skin and the scene at the loop point equal their start', () => {
    expect(wrap(END)).toBeCloseTo(LOOP_S, 5);
    expect(sceneAt(0)).toBe('den');
    expect(sceneAt(END)).toBe('stage');
    const [a, b] = [octoAt(0), octoAt(END)];
    for (const k of ['x', 'y', 'scale', 'angle', 'reach', 'lid'] as const) expect(b[k], k).toBeCloseTo(a[k], 2);
    const [s0, s1] = [skinAt(0), skinAt(END)];
    expect(s1.pattern).toBe(s0.pattern);
    expect(s1.amount).toBeCloseTo(s0.amount, 2);
    expect(s1.drift).toBeCloseTo(s0.drift, 1);
    expect(curtainAt(END)).toBe(1);
    expect(washAt(END)).toBe(washAt(0));
  });

  it('opens on frame 1: the octopus huge, eyes shut, mid-flash with a bold pattern, nothing written but the caption', () => {
    expect(FRAME1.scale).toBeGreaterThanOrEqual(2.5);
    expect(FRAME1.lid).toBe(1);
    for (const t of [0, 0.5, 1.5, 3]) {
      const s = skinAt(t);
      expect(s.pattern, `t=${t}`).toBe('bands');
      expect(s.amount).toBeGreaterThan(0.8);
      expect(octoAt(t).lid).toBe(1);
      expect(sceneAt(t)).toBe('den');
    }
    expect(captionAt(0.3)!.line.words[0]!.text).toBe('Watch');
  });

  it('hits every colour beat on its word: near white on "Pale", deep red-brown on "dark", fast new patterns on "flashing patterns"', () => {
    expect(skinAt(AT.pale + 0.5).pale).toBe(1);
    expect(skinAt(AT.pale - 0.1).pale).toBe(0);
    expect(washAt(AT.pale + 0.5)).toBe('pale');
    expect(skinAt(AT.dark + 0.2).dark).toBe(1);
    expect(skinAt(AT.dark + 0.2).pale).toBe(0);
    expect(washAt(AT.dark + 0.2)).toBe('dark');
    const kinds = new Set<string>();
    for (let t = AT.flashing; t < AT.patterns + 0.3; t += 0.05) kinds.add(skinAt(t).pattern);
    expect(kinds.size).toBeGreaterThanOrEqual(3);
    // a new pattern about every 0.1 s
    const changes = [...Array(12).keys()].filter((i) => skinAt(AT.flashing + 0.04 + i * 0.1).pattern !== skinAt(AT.flashing + 0.04 + (i + 1) * 0.1).pattern);
    expect(changes.length).toBeGreaterThanOrEqual(9);
    expect(moodFlash(AT.pale + 0.02)).toBeGreaterThan(0.15);
  });

  it('shows the brain and a brain wave that goes from slow to busy ("almost awake")', () => {
    expect(sceneAt(AT.brain)).toBe('brain');
    expect(panelAt(AT.scientists + 0.5)).toBe(1);
    expect(brainAt(AT.brain - 0.2).pop).toBe(0);
    expect(brainAt(AT.brain + 0.4).pop).toBeGreaterThan(0.9);
    expect(brainAt(AT.awake).glow).toBeGreaterThan(brainAt(AT.brain).glow);
    expect(busyAt(AT.scientists + 0.2)).toBe(0);
    expect(busyAt(AT.almost + 0.4)).toBe(1);
    const roughness = (busy: number): number => {
      let sum = 0;
      for (let i = 1; i <= 200; i++) sum += Math.abs(waveAt(i / 200, busy, 3) - waveAt((i - 1) / 200, busy, 3));
      return sum;
    };
    expect(roughness(1)).toBeGreaterThan(roughness(0) * 3);
  });

  it('dreams: a bubble on "maybe", a crab on "crabs", a shark and a shiver on "not sharks!", then an ink burst', () => {
    expect(sceneAt(AT.maybe)).toBe('dream');
    expect(bubbleAt(AT.maybe - 0.2)).toBe(0);
    expect(bubbleAt(AT.dreaming)).toBe(1);
    expect(crabAt(AT.crabs + 0.4).show).toBe(1);
    expect(crabAt(AT.crabs + 0.4).out).toBe(0);
    expect(sharkAt(AT.crabs + 0.4).come).toBe(0);
    expect(sharkAt(AT.sharks + 0.3).come).toBe(1);
    expect(crabAt(AT.sharks + 0.2).out).toBe(1);
    expect(shockAt(AT.not)).toBe(0);
    expect(shockAt(AT.sharks + 0.3)).toBe(1);
    expect(octoAt(AT.sharks).x).not.toBe(octoAt(AT.crabs).x);
    expect(skinAt(AT.sharks + 0.1).pattern).not.toBe('none');
    expect(inkSince(AT.sharks)).toBe(-1);
    expect(inkSince(AT.sharks + 0.5)).toBeGreaterThan(0);
    expect(washAt(AT.not + 0.1)).toBe('nightmare');
    expect(washAt(AT.crabs)).toBe('dream');
  });

  it('shows the cat when it is said, twitching on "twitches"', () => {
    expect(sceneAt(AT.cat)).toBe('cat');
    expect(sceneAt(CUTS.cat - 1e-6)).toBe('dream');
    const strong = Math.max(...[...Array(20).keys()].map((i) => Math.abs(catAt(AT.twitches + i * 0.02).paw)));
    expect(strong).toBeGreaterThan(0.4);
    expect(Math.abs(catAt(CUTS.cat + 0.25).paw)).toBeLessThan(0.05);
    expect(catAt(AT.twitches + 0.15).whisk).toBeGreaterThan(0.5);
  });

  it('ends with the curtains parting on frame 1: shut on "remember", parting on "for the real show", gone before the loop point', () => {
    expect(sceneAt(AT.remember)).toBe('stage');
    expect(curtainAt(AT.remember)).toBe(0);
    expect(curtainAt(CURTAIN.open - 0.01)).toBe(0);
    expect(curtainAt(CURTAIN.open + 0.4)).toBeGreaterThan(0.2);
    expect(curtainAt(CURTAIN.gone)).toBe(1);
    expect(CURTAIN.gone).toBeLessThan(LOOP_S - 0.2);
    expect(CURTAIN.open).toBe(AT.forThe);
  });

  it('cuts on single frames, in the order the story is told', () => {
    const order = [CUTS.brain, CUTS.dream, CUTS.cat, CUTS.stage];
    const scenes = ['brain', 'dream', 'cat', 'stage'];
    for (let i = 1; i < order.length; i++) expect(order[i]!).toBeGreaterThan(order[i - 1]!);
    order.forEach((t, i) => {
      expect(sceneAt(t + 1e-6)).toBe(scenes[i]);
      expect(sceneAt(t - 1e-6)).not.toBe(scenes[i]);
    });
    expect(CUTS.brain).toBeGreaterThan(said('patterns!'));
    expect(CUTS.cat).toBeGreaterThan(said('sharks!'));
  });

  it('finishes the voice just before the loop point, so the next loop finishes its sentence', () => {
    const last = WORDS[WORDS.length - 1]!;
    expect(last.text).toBe('show,');
    expect(WORDS[0]!.text).toBe('Watch');
    expect(LOOP_S - last.end / TEMPO).toBeGreaterThanOrEqual(0.2);
    expect(LOOP_S - last.end / TEMPO + WORDS[0]!.start / TEMPO).toBeLessThan(0.7);
    const spoken = WORDS.map((w) => w.text.toLowerCase()).join(' ');
    expect(spoken).not.toMatch(/prove|proven|definitely/);
    expect(spoken).toContain('maybe');
  });

  it('captions every spoken word in short phrases, the right one at each moment', () => {
    expect(LINES.flatMap((l) => l.words)).toEqual(WORDS);
    for (const l of LINES) {
      expect(l.words.length).toBeLessThanOrEqual(4);
      expect(l.words.map((w) => w.text).join(' ').length).toBeLessThanOrEqual(18);
    }
    for (const w of WORDS) {
      const now = captionAt(w.start / TEMPO + 0.01)!;
      expect(now.line.words[now.word]).toBe(w);
    }
    for (let t = 0; t < LOOP_S; t += FRAME) expect(captionAt(t), `t=${t}`).not.toBeNull();
    for (const k of KEY_WORDS) expect(WORDS.some((w) => w.text === k), k).toBe(true);
  });

  it('keeps the caption inside the area the apps leave clear (y 270 to 1250); the credit small under it, timed from 40% to 0.6 s before the loop point', () => {
    expect(TEXT.caption.y).toBeLessThanOrEqual(1250);
    expect(TEXT.caption.y - TEXT.caption.size * 0.82).toBeGreaterThanOrEqual(270);
    expect(CREDIT.size).toBeLessThanOrEqual(48);
    expect(CREDIT.y).toBeGreaterThan(TEXT.caption.y);
    expect(CREDIT.text).toBe('InkFish · 16bit.ink');
    expect(creditAt(0.4 * LOOP_S - 0.01, LOOP_S)).toBe(0);
    expect(creditAt(0.4 * LOOP_S + 1, LOOP_S)).toBeGreaterThan(0.7);
    expect(creditAt(LOOP_S - 0.6, LOOP_S)).toBe(0);
    expect(creditAt(0, LOOP_S)).toBe(0);
  });

  it('lasts a whole number of video frames and line-boil cycles, with every word and sound inside the loop', () => {
    expect(LOOP_S % 1.5).toBeCloseTo(0, 9);
    expect(Math.abs(Math.round(LOOP_S * 30) - LOOP_S * 30)).toBeLessThan(1e-6);
    expect(BOIL_STEPS % BOIL_FRAMES).toBe(0);
    expect(BOIL_STEPS / LOOP_S).toBe(BOIL_FPS);
    expect(boilAt(0)).toBe(0);
    for (let i = 1; i < WORDS.length; i++) expect(WORDS[i]!.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.end);
    for (const w of WORDS) {
      expect(w.start / TEMPO).toBeGreaterThanOrEqual(0);
      expect(w.end / TEMPO).toBeLessThan(LOOP_S);
    }
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
      expect(s.gain).toBeLessThanOrEqual(0.12);
    }
    expect(VOICE_GAIN * OUT_GAIN).toBeLessThan(1);
  });

  it('changes the sound with the mood: a ding on "Pale", a thud on "dark", ticks for the flashing, pops for the crab, a boom for the shark', () => {
    expect(SOUNDS.some((s) => s.id === 'win' && Math.abs(s.t - AT.pale) < 0.1)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'boom' && Math.abs(s.t - AT.dark) < 0.1)).toBe(true);
    expect(SOUNDS.filter((s) => s.id === 'click' && s.t >= AT.then2 && s.t <= AT.patterns + 0.4).length).toBeGreaterThanOrEqual(8);
    expect(SOUNDS.filter((s) => s.id === 'eat' && s.t >= AT.crabs && s.t < AT.not).length).toBeGreaterThanOrEqual(3);
    expect(SOUNDS.some((s) => s.id === 'boom' && Math.abs(s.t - AT.not) < 0.1)).toBe(true);
    expect(SOUNDS.filter((s) => s.id === 'drop' && s.t >= AT.twitches).length).toBeGreaterThanOrEqual(3);
  });
});
