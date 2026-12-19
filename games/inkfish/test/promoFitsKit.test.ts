import { describe, expect, it } from 'vitest';
import { eyeOf, FANG_LEN, lipTips, mouthFrame, onFang, texScale, type FangLook } from '../dev/promo/fitsornot/fang';
import { CARD_WORDS, cardAt, cardSlots, LABEL_SIZE, labelY, LUNGE_S, silhouetteScale, type NextCard } from '../dev/promo/fitsornot/nextCard';
import { SEASON_MEALS, TAG_BOX, TAG_FONT_SIZE, tagText } from '../dev/promo/fitsornot/tag';
import { captionAlpha, fitsOrNot } from '../dev/promo/fitsornot/words';

/** The area Shorts, Reels and TikTok leave clear: below their top bar, above their captions and buttons. */
const SAFE = { top: 270, bottom: 1250, width: 1080 } as const;

const fang = (jaw: number): FangLook => ({ x: 0, y: 800, length: FANG_LEN, tilt: 0, jaw, eyes: null, beat: 0, effort: 0 });

describe('promo kit: Fits Or Not? (the series tag, the next-meal card, Fang)', () => {
  it('tags every episode "FANG · MEAL n/10", small, in the top-left corner of the safe area, above the captions', () => {
    expect(tagText(1)).toBe('FANG · MEAL 1/10');
    expect(tagText(3)).toBe('FANG · MEAL 3/10');
    expect(SEASON_MEALS).toBe(10);
    expect(TAG_BOX.y).toBeGreaterThanOrEqual(SAFE.top);
    expect(TAG_BOX.x).toBeGreaterThan(40);
    // Readable on a phone (1080 px wide shown ~390 pt wide: 46 px is ~17 pt) but well under a caption's size.
    expect(TAG_FONT_SIZE).toBeGreaterThanOrEqual(40);
    expect(TAG_FONT_SIZE).toBeLessThan(fitsOrNot().size / 2);
    // Its bottom is above the top of the first caption line (Caveat's capitals rise about 0.7 of the size).
    expect(TAG_BOX.y + TAG_BOX.h).toBeLessThan(fitsOrNot().y - 0.7 * fitsOrNot().size);
  });

  it('shows "fits or not?" at full strength on frame 1 and takes it down before the fight', () => {
    const c = fitsOrNot(1.3);
    expect(captionAlpha(c, 0)).toBe(1);
    expect(captionAlpha(c, 1.0)).toBe(1);
    expect(captionAlpha(c, 1.31)).toBe(0);
    // It never wraps round the loop: the card holds the end alone.
    expect(captionAlpha(c, 11.9)).toBe(0);
  });

  it('fades the card in, holds it to the loop point and cuts back to frame 1 with nothing of it left', () => {
    for (const mode of ['mystery', 'vote'] as const) {
      const card: NextCard = { mode, from: 10.4, loopS: 12 };
      expect(cardAt(card, 10.39)).toBe(0);
      expect(cardAt(card, 10.7)).toBe(1);
      expect(cardAt(card, 12 - 1e-6)).toBe(1);
      expect(cardAt(card, 0)).toBe(0);
      expect(cardAt(card, 12)).toBe(0);
      // The silhouettes pop in, then lunge closer just before the cut.
      expect(silhouetteScale(card, 10.4, 0)).toBeGreaterThanOrEqual(0.7);
      expect(silhouetteScale(card, 12 - 1e-6, 0)).toBeGreaterThan(silhouetteScale(card, 12 - LUNGE_S - 0.01, 0) + 0.05);
    }
    expect(CARD_WORDS.mystery).toBe('next: ???');
    expect(CARD_WORDS.vote).toBe('you pick');
  });

  it('puts one silhouette in the middle for "next: ???" and two side by side for a vote, all inside the safe area', () => {
    expect(cardSlots('mystery')).toHaveLength(1);
    expect(cardSlots('vote')).toHaveLength(2);
    for (const mode of ['mystery', 'vote'] as const) {
      for (const s of cardSlots(mode)) {
        // The lunge grows them by up to ~25%.
        const [w, h] = [s.w * 1.25, s.h * 1.25];
        expect(s.x - w / 2).toBeGreaterThanOrEqual(0);
        expect(s.x + w / 2).toBeLessThanOrEqual(SAFE.width);
        expect(s.y - h / 2).toBeGreaterThan(470);
        expect(s.y + h / 2).toBeLessThan(1190);
      }
    }
    const [a, b] = cardSlots('vote');
    expect(a!.x + a!.w / 2).toBeLessThanOrEqual(b!.x - b!.w / 2 + 1);
  });

  it("names a vote card's silhouettes under them, readable and above the credit", () => {
    expect(LABEL_SIZE).toBeGreaterThanOrEqual(60);
    for (const s of cardSlots('vote')) {
      const y = labelY(s);
      // Below the silhouette even at its lunge, and clear of the credit (y 1228).
      expect(y - LABEL_SIZE / 2).toBeGreaterThan(s.y + s.h / 2);
      expect(y + LABEL_SIZE / 2).toBeLessThan(1190);
    }
  });

  it("finds Fang's lips, mouth and eye on his drawing", () => {
    for (const jaw of [0, 1.5, 3]) {
      const f = fang(jaw);
      const m = mouthFrame(f);
      const { upper, lower, gape } = lipTips(f);
      // The mouth's frame sits halfway between the lips, and the lips part as the jaw opens.
      expect(m.origin.x).toBeCloseTo((upper.x + lower.x) / 2, 6);
      expect(m.origin.y).toBeCloseTo((upper.y + lower.y) / 2, 6);
      expect(m.k).toBeCloseTo(texScale(f), 9);
      if (jaw > 0) expect(gape).toBeGreaterThan(jaw * 80);
      // His eye is behind his lips and above them.
      const eye = eyeOf(f);
      expect(eye.at.x).toBeLessThan(upper.x - eye.r);
      expect(eye.at.y).toBeLessThan(upper.y + 1e-6 + (jaw === 0 ? 30 : 0));
    }
    expect(gapeOf(3)).toBeGreaterThan(gapeOf(1.5));
    // Texture px map straight on: his centre is his drawing's centre.
    expect(onFang(fang(0), { x: 128, y: 128 })).toEqual({ x: 0, y: 800 });
  });
});

const gapeOf = (jaw: number): number => lipTips(fang(jaw)).gape;
