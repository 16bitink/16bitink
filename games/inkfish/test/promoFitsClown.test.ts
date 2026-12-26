import { describe, expect, it } from 'vitest';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';
import { creditAt } from '../dev/promo/credit';
import { throughView, viewAt } from '../dev/promo/fitsclown/camera';
import { eyeOf, lipTips } from '../dev/promo/fitsornot/fang';
import { captionAlpha } from '../dev/promo/fitsornot/words';
import { TAG_BOX, tagText } from '../dev/promo/fitsornot/tag';
import { SOUNDS } from '../dev/promo/fitsclown/audio';
import {
  AT_LIPS, camAt, CLOWN_LEN, clownAt, DREAM, dreamAt, fangAt, fangEyes, FREE_AT, HIDDEN_AT, LOOP_S, LOUNGE_AT, moodAt, peekAt, POP_AT, puffyAt, STROLL_AT, sulk, ZAP_AT, zapped,
} from '../dev/promo/fitsclown/story';
import { CAPTIONS, FACT, FACT_TEXT, NOPE, PICKED, SCORE } from '../dev/promo/fitsclown/words';

const FRAME = 1 / 30;

describe('promo short: Fits Or Not? episode 3, the clownfish', () => {
  it('lasts 12 to 15 s, a multiple of 1.5 s, every sound inside the loop', () => {
    expect(LOOP_S).toBeGreaterThanOrEqual(12);
    expect(LOOP_S).toBeLessThanOrEqual(15);
    expect(LOOP_S % 1.5).toBe(0);
    expect((LOOP_S * BOIL_FPS) % BOIL_FRAMES).toBe(0);
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((c) => c.id === 'zap' && Math.abs(c.t - ZAP_AT) < 0.05)).toBe(true);
  });

  it('opens on the clownfish gripped by the tail, bigger than his gape, its face inside the frame', () => {
    const c = clownAt(0);
    const lips = lipTips(fangAt(0));
    expect(c.part).toBe('gripped');
    expect(c.length).toBe(CLOWN_LEN);
    expect(c.length).toBeGreaterThan(2 * lips.gape);
    expect(c.at.x - c.length / 2).toBeLessThan(lips.upper.x);
    expect(c.at.x + c.length / 2).toBeLessThan(1080);
    expect(c.at.x + c.length / 2).toBeGreaterThan(900);
    expect(c.eyes).toBeNull();
  });

  it('flows from the last frame into the first', () => {
    const end = LOOP_S - 1e-4;
    const [a, b] = [clownAt(end), clownAt(0)];
    expect(a.part).toBe(b.part);
    expect(Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y)).toBeLessThan(3);
    expect(a.length).toBeCloseTo(b.length, 0);
    expect(a.tilt).toBeCloseTo(b.tilt, 2);
    const [f, g] = [fangAt(end), fangAt(0)];
    expect(Math.hypot(f.x - g.x, f.y - g.y)).toBeLessThan(3);
    expect(f.jaw).toBeCloseTo(g.jaw, 1);
    expect(Math.sin(f.beat)).toBeCloseTo(Math.sin(g.beat), 2);
    expect(camAt(end)).toBeCloseTo(camAt(0), 1);
    expect(puffyAt(end)).toBeCloseTo(0, 2);
    expect(moodAt(end).press.amount).toBeCloseTo(0, 2);
  });

  it('frames the beats: closer in the reef, his face and lips at NOPE, back to frame 1 at the loop', () => {
    expect(viewAt(0)).toEqual({ zoom: 1, x: 540, y: 960 });
    expect(viewAt(LOOP_S - 1e-4).zoom).toBeCloseTo(1, 3);
    for (let t = 2.8; t < 11.75; t += FRAME) expect(viewAt(t).zoom, `at ${t.toFixed(2)}`).toBeGreaterThan(1.33);
    for (let t = 5.1; t < 5.9; t += FRAME) {
      const [v, f] = [viewAt(t), fangAt(t)];
      const width = throughView(v, { x: lipTips(f).upper.x + 95, y: 0 }).x - Math.max(0, throughView(v, { x: eyeOf(f).at.x - 100, y: 0 }).x);
      expect(width, `at ${t.toFixed(2)}`).toBeGreaterThan(0.45 * 1080);
    }
    for (let t = LOUNGE_AT + 0.4; t < LOOP_S; t += FRAME) {
      const c = clownAt(t);
      const nose = throughView(viewAt(t), { x: c.at.x + (c.length / 2) * Math.cos(c.tilt), y: 0 }).x;
      expect(nose, `nose at ${t.toFixed(2)}`).toBeLessThan(1075);
    }
  });

  it('never jumps while it can be seen', () => {
    for (let t = FRAME; t < LOOP_S; t += FRAME) {
      const [a, b] = [clownAt(t - FRAME), clownAt(t)];
      if (a.part === 'hidden' || b.part === 'hidden') continue;
      expect(Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y), `at ${t.toFixed(2)}`).toBeLessThan(75);
      expect(Math.abs(a.tilt - b.tilt), `tilt at ${t.toFixed(2)}`).toBeLessThan(0.3);
    }
  });

  it('pops out, hides with only its face up, and Fang gets stung, puffy and sulky', () => {
    expect(FREE_AT).toBeGreaterThan(POP_AT);
    expect(clownAt(HIDDEN_AT + 0.5).part).toBe('hidden');
    expect(peekAt(3.3).up).toBeGreaterThan(0.7);
    expect(peekAt(ZAP_AT + 0.2).up).toBe(0);
    expect(zapped(ZAP_AT - 0.1)).toBe(0);
    expect(zapped(ZAP_AT + 0.2)).toBe(1);
    expect(fangEyes(ZAP_AT + 0.2)).toBe('squeeze');
    expect(puffyAt(ZAP_AT)).toBe(0);
    expect(puffyAt(6)).toBeGreaterThan(0.85);
    expect(sulk(7)).toBe(1);
    expect(clownAt(LOUNGE_AT + 1).eyes).toBe('happy');
    expect(dreamAt((DREAM.from + DREAM.to) / 2)).toBe(1);
    expect(clownAt(STROLL_AT + 0.5).part).toBe('free');
    expect(clownAt(AT_LIPS).part).toBe('gripped');
  });

  it('keeps the words in the safe area, one at a time, and the credit clear of the hook and the loop point', () => {
    for (const c of CAPTIONS) {
      const rows = c.text.split('\n').length;
      expect(c.y - c.size * 0.75).toBeGreaterThan(TAG_BOX.y + TAG_BOX.h);
      expect(c.y + (rows - 1) * c.size).toBeLessThan(1250);
    }
    for (let t = 0; t < LOOP_S; t += 0.05) {
      expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length + (dreamAt(t) > 0 ? 1 : 0)).toBeLessThanOrEqual(1);
    }
    expect(captionAlpha(CAPTIONS[0]!, 0)).toBe(1);
    expect(CAPTIONS[0]!.text).toBe('fits or not?');
    expect([NOPE.text, SCORE.text, FACT.text]).toEqual(['NOPE.', 'anemone 1, Fang 0', FACT_TEXT]);
    expect(NOPE.from).toBeGreaterThan(ZAP_AT);
    expect(FACT.to - FACT.from).toBeGreaterThan(2.5);
    expect([tagText(3), PICKED]).toEqual(['FANG · MEAL 3/10', 'you picked it']);
    expect(creditAt(0.4 * LOOP_S, LOOP_S)).toBe(0);
    expect(creditAt(8, LOOP_S)).toBeGreaterThan(0.7);
    expect(creditAt(LOOP_S - 0.6, LOOP_S)).toBe(0);
  });
});
