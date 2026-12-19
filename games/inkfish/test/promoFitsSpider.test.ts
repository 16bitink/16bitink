import { describe, expect, it } from 'vitest';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';
import { PLAYER_ABILITY } from '../src/logic/abilities';
import { causeOfBite, deathText } from '../src/logic/deaths';
import { relationTo, scoreFor } from '../src/logic/sizing';
import { SPECIES_INFO } from '../src/levels/species';
import { lipTips } from '../dev/promo/fitsornot/fang';
import { cardAt } from '../dev/promo/fitsornot/nextCard';
import { captionAlpha } from '../dev/promo/fitsornot/words';
import { VIPER_SIZE } from '../dev/promo/slurp/story';
import { foldedCrab, squirm } from '../dev/promo/fitsspider/belly';
import { SHELL_BACK, SHELL_FRONT } from '../dev/promo/fitsspider/crab';
import { SOUNDS } from '../dev/promo/fitsspider/sounds';
import {
  armOverLip, CARD, crabDepth, crabGone, crabPlace, fangAt, fangBelly, fangEyes, fangJaw, fold, GRIP_JAW, GULP_AT, HEAVES, lastLeg, legOverFace, LOOP_S, PINCH_AT, pinchHold,
  POKE_POP, SCORE_TEXT, SPIDER_SIZE, tears,
} from '../dev/promo/fitsspider/story';
import { CAPTIONS, FACT, FIT } from '../dev/promo/fitsspider/words';

describe('promo short: Fits Or Not? episode 1, the spider crab', () => {
  it('lasts 12 to 15 s, a whole number of video frames and line-boil cycles, every sound inside the loop', () => {
    expect(LOOP_S).toBeGreaterThanOrEqual(12);
    expect(LOOP_S).toBeLessThanOrEqual(15);
    expect((LOOP_S * 30) % 1).toBe(0);
    expect((LOOP_S * BOIL_FPS) % BOIL_FRAMES).toBe(0);
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((c) => c.id === 'click' && c.t === PINCH_AT)).toBe(true);
    expect(SOUNDS.some((c) => c.id === 'eatBig' && c.t === GULP_AT)).toBe(true);
    // A lunge leads across the cut into frame 1.
    expect(SOUNDS.some((c) => c.id === 'lunge' && c.t > LOOP_S - 0.4)).toBe(true);
  });

  it('opens on the crab already gripped in his jaws: its shell between his lips, its legs splayed', () => {
    expect(fangJaw(0)).toBeGreaterThan(GRIP_JAW - 0.1);
    expect(fangJaw(0)).toBeLessThan(GRIP_JAW + 0.1);
    expect(crabGone(0)).toBe(false);
    const place = crabPlace(0);
    // The back of the shell inside his lips, its front (eyes, rostrum) out in the water.
    expect(place.at.x + SHELL_BACK * place.k).toBeLessThan(-30);
    expect(place.at.x + SHELL_FRONT * place.k).toBeGreaterThan(100);
    // The jaws as wide as the shell at the lips (it is about 42 units across there).
    expect(lipTips(fangAt(0)).gape).toBeGreaterThan(36 * place.k);
    expect(lipTips(fangAt(0)).gape).toBeLessThan(50 * place.k);
    expect(fold(0)).toBe(0);
    expect(legOverFace(0, 3, 0)).toBe(true);
    expect(legOverFace(1, 3, 0)).toBe(true);
    expect(legOverFace(0, 0, 0)).toBe(false);
  });

  it("keeps Fang's head big and well inside the frame, never pushed to an edge", () => {
    for (let t = 0; t < LOOP_S; t += 1 / 30) {
      const f = fangAt(t);
      const { upper, lower } = lipTips(f);
      expect(upper.x).toBeGreaterThan(380);
      expect(upper.x).toBeLessThan(840);
      expect(upper.y).toBeGreaterThan(600);
      expect(lower.y).toBeLessThan(1150);
      expect(f.length).toBeGreaterThan(700);
    }
  });

  it('pinches his lip: "Pinched!", eyes squeezed and watering, then lets go at the first heave', () => {
    expect(pinchHold(PINCH_AT + 0.1)).toBe(1);
    expect(armOverLip(PINCH_AT + 0.1)).toBe(true);
    expect(fangEyes(PINCH_AT + 0.1)).toBe('squeeze');
    expect(tears(PINCH_AT + 0.6)).toBe(1);
    expect(pinchHold(HEAVES[0] + 0.3)).toBe(0);
    expect(legOverFace(0, 3, HEAVES[0] + 0.4)).toBe(false);
    expect(tears(4)).toBe(0);
  });

  it('goes down shell first, the legs last; one leg slurped in like spaghetti after the gulp', () => {
    expect(crabDepth(HEAVES[1] + 0.3)).toBeLessThan(crabDepth(HEAVES[0] - 0.1));
    expect(crabDepth(HEAVES[2] + 0.3)).toBeLessThan(crabDepth(HEAVES[1] + 0.3));
    expect(crabGone(GULP_AT)).toBe(true);
    expect(fangJaw(GULP_AT)).toBeLessThan(0.05);
    expect(lastLeg(GULP_AT + 0.1)).not.toBeNull();
    expect(lastLeg(POKE_POP - 0.1)!.out).toBeLessThan(lastLeg(GULP_AT + 0.1)!.out * 0.4);
    expect(lastLeg(POKE_POP)).toBeNull();
    expect(fangEyes(6)).toBe('happy');
  });

  it('is faithful to the game: a crab that pinches, a meal the viperfish can take, scored as the game scores it', () => {
    expect(PLAYER_ABILITY.viperfish).toBe('gape');
    expect(SPECIES_INFO.spidercrab.pinches).toBe(true);
    expect(SPECIES_INFO.spidercrab.note).toContain('Legs longer than you are');
    expect(causeOfBite('spidercrab')).toBe('pinched');
    expect(deathText({ cause: 'pinched' }).title).toBe('Pinched!');
    expect(relationTo(VIPER_SIZE, SPIDER_SIZE)).toBe('peer');
    expect(SCORE_TEXT).toBe(`+${scoreFor(SPIDER_SIZE, 1)}`);
  });

  it('keeps the words in the safe area, one caption at a time, the fact true and in both units, and ends on "next: ???"', () => {
    for (const c of CAPTIONS) {
      const rows = c.text.split('\n').length;
      expect(c.y - c.size * 0.75).toBeGreaterThan(350);
      expect(c.y + (rows - 1) * c.size).toBeLessThan(560);
      expect(c.to).toBeLessThanOrEqual(CARD.from);
    }
    for (let t = 0; t < LOOP_S; t += 0.05) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length).toBeLessThanOrEqual(1);
    expect(captionAlpha(CAPTIONS[0]!, 0)).toBe(1);
    expect(FIT.text).toBe('how did THAT fit');
    expect(FIT.from).toBeGreaterThanOrEqual(GULP_AT);
    expect(FACT.text).toContain('12 ft (3.7 m)');
    expect(FACT.to - FACT.from).toBeGreaterThanOrEqual(2.8);
    expect(CARD.mode).toBe('mystery');
    expect(LOOP_S - CARD.from).toBeGreaterThanOrEqual(1.3);
    expect(LOOP_S - CARD.from).toBeLessThanOrEqual(1.8);
    expect(cardAt(CARD, LOOP_S - 0.01)).toBe(1);
  });

  it('keeps the swallowed crab in a big belly through the fact, squirming then settling', () => {
    for (let t = GULP_AT + 0.4; t < CARD.from; t += 0.1) expect(fangBelly(t).size).toBeGreaterThan(1.2);
    expect(squirm(0)).toBe(1);
    expect(squirm(6)).toBeLessThan(0.3);
    const pose = foldedCrab(1);
    expect(pose.legs).toHaveLength(2);
    expect(pose.legs[0]).toHaveLength(4);
  });
});
