import { describe, expect, it } from 'vitest';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';
import { causeOfBite, deathText } from '../src/logic/deaths';
import { SPECIES_INFO } from '../src/levels/species';
import { inMouth, lipTips, mouthFrame } from '../dev/promo/fitsornot/fang';
import { cardAt } from '../dev/promo/fitsornot/nextCard';
import { captionAlpha } from '../dev/promo/fitsornot/words';
import { SOUNDS } from '../dev/promo/fitsurchin/sounds';
import {
  BITE_AT, CARD, fangAt, fangEyes, fangJaw, FREE_AT, GRIP_JAW, LOOP_S, puff, SPIKED_AT, SPIT_AT, sulk, tears, urchinAt, urchinFree, urchinReach,
} from '../dev/promo/fitsurchin/story';
import { TEST_R } from '../dev/promo/fitsurchin/urchin';
import { CAPTIONS, FACT, NOPE } from '../dev/promo/fitsurchin/words';

/** The urchin's centre on screen. */
function onScreen(t: number): { x: number; y: number } {
  const u = urchinAt(t);
  return urchinFree(t) ? u.at : inMouth(mouthFrame(fangAt(t)), u.at);
}

describe('promo short: Fits Or Not? episode 2, the sea urchin', () => {
  it('lasts 12 to 15 s, a whole number of video frames and line-boil cycles, every sound inside the loop', () => {
    expect(LOOP_S).toBeGreaterThanOrEqual(12);
    expect(LOOP_S).toBeLessThanOrEqual(15);
    expect((LOOP_S * 30) % 1).toBe(0);
    expect((LOOP_S * BOIL_FPS) % BOIL_FRAMES).toBe(0);
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((c) => c.id === 'hurt' && Math.abs(c.t - SPIKED_AT) < 0.1)).toBe(true);
    expect(SOUNDS.some((c) => c.id === 'lunge' && c.t > LOOP_S - 0.4)).toBe(true);
  });

  it('opens on the urchin already gripped in his jaws, the ball between his lips', () => {
    expect(fangJaw(0)).toBeGreaterThan(GRIP_JAW - 0.1);
    expect(urchinFree(0)).toBe(false);
    const u = urchinAt(0);
    // Its centre just out of his lips, so a good part of the ball is inside them.
    expect(u.at.x).toBeGreaterThan(0);
    expect(u.at.x).toBeLessThan(TEST_R * u.k * 0.6);
    // The jaws about as wide as the ball.
    const gape = lipTips(fangAt(0)).gape;
    expect(gape).toBeGreaterThan(1.7 * TEST_R * u.k);
    expect(gape).toBeLessThan(2.2 * TEST_R * u.k);
  });

  it('bites down, is spiked (a jolt, puffed cheeks, squeezed then watering eyes), spits it out and pouts', () => {
    expect(fangJaw(BITE_AT + 0.15)).toBeLessThan(fangJaw(0) - 0.15);
    expect(urchinAt(BITE_AT + 0.15).look.squash).toBeLessThan(1);
    expect(fangEyes(SPIKED_AT + 0.1)).toBe('squeeze');
    expect(puff(SPIKED_AT + 0.3)).toBe(1);
    expect(tears(SPIT_AT + 1)).toBe(1);
    expect(fangJaw(SPIT_AT + 0.15)).toBeGreaterThan(2.5);
    expect(urchinFree(SPIT_AT + 0.5)).toBe(true);
    expect(sulk(5)).toBe(1);
    expect(fangJaw(5)).toBeLessThan(0.3);
    expect(fangEyes(5)).toBeNull();
  });

  it('flies out without a jump, then drifts away whole and unharmed, inside the frame', () => {
    const a = onScreen(FREE_AT - 1 / 120);
    const b = onScreen(FREE_AT);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(30);
    for (let t = FREE_AT; t < LOOP_S; t += 1 / 30) {
      const u = urchinAt(t);
      const r = urchinReach(u);
      expect(u.look.squash).toBe(1);
      if (t > SPIT_AT + 0.5) {
        expect(u.at.x - r).toBeGreaterThan(fangAt(t).x);
        expect(u.at.x + r).toBeLessThan(1080);
        expect(u.at.y + r).toBeLessThan(1250);
      }
    }
  });

  it('is faithful to the game: urchins are spiky, and a prick is "Spiked!"', () => {
    expect(SPECIES_INFO.urchin.spiky).toBe(true);
    expect(SPECIES_INFO.urchin.note).toContain('Never bite one');
    expect(causeOfBite('urchin')).toBe('spiked');
    expect(deathText({ cause: 'spiked' }).title).toBe('Spiked!');
  });

  it('keeps the words in the safe area, one at a time: "NOPE." after the spit, the otter fact, then the vote', () => {
    for (const c of CAPTIONS) {
      const rows = c.text.split('\n').length;
      expect(c.y - c.size * 0.75).toBeGreaterThan(350);
      expect(c.y + (rows - 1) * c.size).toBeLessThan(560);
      expect(c.to).toBeLessThanOrEqual(CARD.from);
    }
    for (let t = 0; t < LOOP_S; t += 0.05) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length).toBeLessThanOrEqual(1);
    expect(captionAlpha(CAPTIONS[0]!, 0)).toBe(1);
    expect(NOPE.text).toBe('NOPE.');
    expect(NOPE.from).toBeGreaterThan(SPIT_AT);
    expect(FACT.text).toContain('sea otters eat these');
    expect(CARD.mode).toBe('vote');
    expect(cardAt(CARD, LOOP_S - 0.01)).toBe(1);
  });
});
