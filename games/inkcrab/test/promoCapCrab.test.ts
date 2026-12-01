import { describe, expect, it } from 'vitest';
import {
  AT, CROWD, crowdCrabAt, GREY_CRAB, greyAt, HOOK_ROWS, homeCrab, LINES, LOOP_S, ROW_SKY, ROW_WALL, said, shotAt, spokenAt, TRIO, trioAt, WALK_K, walkAt,
} from '../dev/promo/capcrab/story';
import { WORDS } from '../dev/promo/capcrab/words';
import { creditAt } from '../dev/promo/credit';
import { BOIL_FPS } from '../dev/promo/sprites';
import { BOIL } from '../src/art/palette';

const FRAME = 1 / 30;
const SCRIPT = 'This hermit crab moved into a bottle CAP! In 2024, scientists searched beach photos from all over the world… '
  + 'and found nearly 400 hermit crabs living in our trash. Most of it… plastic. Caps, cans, bits of glass. Home sweet home. '
  + 'So if you see a shell walking on the beach, look again, because';
const TEXT_TOP = 270;
const TEXT_BOTTOM = 1250;
/** The game's crab in its cap spans about 140 game units, nose of the cap to claw tip. */
const CAP_CRAB_UNITS = 140;

describe('promo short #168: this hermit crab lives in a bottle cap (narrated)', () => {
  it('lasts a whole number of video frames, line-boil cycles and 1.5 s beats', () => {
    expect(Math.abs(Math.round(LOOP_S * 30) - LOOP_S * 30)).toBeLessThan(1e-6);
    expect((LOOP_S * BOIL_FPS) % BOIL).toBe(0);
    expect(LOOP_S % 1.5).toBe(0);
  });

  it('has the script word for word, in order, ending about 0.3 s before the loop point', () => {
    expect(WORDS.map((w) => w.text).join(' ')).toBe(SCRIPT);
    WORDS.forEach((w, i) => {
      expect(w.end).toBeGreaterThan(w.start);
      if (i > 0) expect(w.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.end);
    });
    expect(WORDS[0]!.start).toBeGreaterThanOrEqual(0);
    expect(WORDS[WORDS.length - 1]!.end).toBeCloseTo(LOOP_S - 0.3, 1);
    expect(LINES.flat()).toHaveLength(WORDS.length);
  });

  it('loops: the last frame flows into frame 1, nothing jumps', () => {
    expect(shotAt(LOOP_S - 1e-6)).toBe('walk');
    expect(shotAt(0)).toBe('walk');
    const [a, b] = [walkAt(LOOP_S - 1e-6), walkAt(0)];
    expect(a.camX).toBeCloseTo(b.camX, 2);
    expect(a.cap.x).toBeCloseTo(b.cap.x, 2);
    expect(a.cap.y).toBeCloseTo(b.cap.y, 2);
    expect(a.cap.rot ?? 0).toBeCloseTo(b.cap.rot ?? 0, 3);
    expect(a.wash).toBeCloseTo(b.wash, 3);
    // Moving at the same speed either side of the seam.
    const before = walkAt(LOOP_S - FRAME).camX - a.camX;
    const after = b.camX - walkAt(FRAME).camX;
    expect(before).toBeCloseTo(after, 1);
    expect(spokenAt(LOOP_S - 1e-6)[0]!.words).toEqual(['because']);
    expect(spokenAt(0).map((r) => r.words.join(' '))).toEqual(['This hermit crab moved', 'into a bottle CAP!']);
  });

  it('frame 1 proves the title: the game crab big in its blue cap, walking, nothing else in frame', () => {
    const w = walkAt(0);
    expect(w.cap.home).toBe('cap');
    const width = CAP_CRAB_UNITS * WALK_K;
    expect(width / 1080).toBeGreaterThan(0.6);
    expect(width / 1080).toBeLessThan(0.85);
    expect(w.cap.x - 38 * WALK_K).toBeGreaterThan(0);
    expect(w.cap.x + 106 * WALK_K).toBeLessThan(1080);
    // The whelk crab is off screen to the left all through the hook.
    for (let t = 0; t < AT.lab; t += FRAME) expect(walkAt(t).whelk.x + 106 * WALK_K).toBeLessThan(0);
    expect(walkAt(1).cap.x).toBeCloseTo(walkAt(0).cap.x, 6);
    expect(walkAt(1).camX).toBeGreaterThan(walkAt(0).camX);
    expect(creditAt(0, LOOP_S)).toBe(0);
  });

  it('cuts on single frames and puts each noun on screen as it is said', () => {
    expect(shotAt(said('scientists'))).toBe('lab');
    expect(shotAt(said('photos'))).toBe('lab');
    expect(shotAt(said('world…'))).toBe('lab');
    expect(shotAt(said('400'))).toBe('crowd');
    expect(shotAt(said('trash.'))).toBe('crowd');
    expect(CROWD.filter((c) => crowdCrabAt(c, said('400')) !== null).length).toBeGreaterThan(5);
    expect(CROWD.every((c) => crowdCrabAt(c, said('trash.')) !== null)).toBe(true);
    expect(new Set(CROWD.map((c) => c.home.replace(/\d/, ''))).size).toBe(3);
    expect(shotAt(said('plastic.'))).toBe('grey');
    expect(greyAt(said('plastic.') + 0.4)).toBeGreaterThan(greyAt(said('Most')));
    expect(GREY_CRAB.home).toBe('cap');
    expect(shotAt(said('Caps,'))).toBe('trio');
    expect(trioAt(said('Caps,')).map((c) => c.home)).toEqual(['cap']);
    expect(trioAt(said('cans,')).map((c) => c.home)).toEqual(['cap', 'can']);
    expect(trioAt(said('glass.')).map((c) => c.home)).toEqual(['cap', 'can', 'jar']);
    expect(TRIO).toHaveLength(3);
    expect(shotAt(said('Home'))).toBe('home');
    expect(homeCrab(said('sweet')).tuck).toBeGreaterThan(0);
    expect(homeCrab(said('Home') + 1.2).tuck).toBeCloseTo(0, 2);
    // "a shell walking": the game's crab in a whelk, then "look again" finds the cap crab.
    const shell = walkAt(said('shell'));
    expect(shotAt(said('shell'))).toBe('walk');
    expect(shell.whelk.x).toBeGreaterThan(100);
    expect(shell.cap.x - 38 * WALK_K).toBeGreaterThan(1080);
    const back = walkAt(said('because') + 0.4);
    expect(back.cap.x).toBeCloseTo(walkAt(0).cap.x, 0);
  });

  it('keeps every caption between y 270 and 1250, the credit off frame 1 and gone before the loop point', () => {
    for (let t = 0; t < LOOP_S; t += FRAME) {
      for (const r of spokenAt(t)) {
        expect(r.y).toBeLessThanOrEqual(TEXT_BOTTOM);
        expect(r.y - r.size * 0.8).toBeGreaterThanOrEqual(TEXT_TOP);
      }
    }
    for (const r of [...HOOK_ROWS, ROW_SKY, ROW_WALL]) expect(r.y).toBeLessThanOrEqual(TEXT_BOTTOM);
    expect(creditAt(LOOP_S - 0.6, LOOP_S)).toBe(0);
    expect(creditAt(said('Caps,'), LOOP_S)).toBeGreaterThan(0.7);
  });
});
