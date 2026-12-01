import { describe, expect, it } from 'vitest';
import { layoutBubble, type Measure } from '../dev/promo/bearfish/bubble';
import { LINES } from '../dev/promo/bearfish/lines';
import {
  bearAt, BEAR_BASE, BEAR_TRACK, BEAR_X, BUBBLE_BOX, bubbleAt, cloudAt, CREDIT, creditAt, fishAt, HOLD, LOOP_S, salmonAt, W,
} from '../dev/promo/bearfish/story';
import { BEAR_MOUTH, BEAR_SCALE, PAWS } from '../dev/promo/bearink/hold';
import mouthMeta from '../dev/promo/bearink/art/cut/mouth/mouths.json';

/**
 * "The bear and the golden fish" in pen and ink (bearink/): #173's story with new art. The story itself is tested in
 * promoBearFish.test.ts; this checks what bearink adds: the loop seam it inherits, its art, and the text area.
 */

const END = LOOP_S - 1e-6;
const TEXT_TOP = 270;
const TEXT_BOTTOM = 1250;
const WIDE: Measure = (text, size) => text.length * size * 0.5;
/** Every cut-out and mouth patch, as data URLs keyed by their path under art/cut ('grab', 'mouth/think-A'). */
const PNGS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(import.meta.glob('../dev/promo/bearink/art/cut/**/*.png', { eager: true, query: '?inline', import: 'default' }))
    .filter(([file]) => !file.includes('/src/'))
    .map(([file, url]) => [file.replace(/^.*\/art\/cut\/|\.png$/g, ''), url as string]),
);
const has = (key: string): boolean => key in PNGS;

const BEAR_KEYS = ['grab', 'think', 'smart', 'amazed', 'shocked', 'dopey', 'swipe', 'neutral'] as const;
const FISH_KEYS = ['fish-open', 'fish-shut', 'fish-worried', 'fish-horrified', 'fish-grant', 'fish-sly', 'salmon', 'salmon-flop'] as const;
const TALKING = ['think', 'amazed', 'shocked', 'dopey'] as const;

/** Width and height of a cut-out, from its PNG's IHDR chunk. */
function pngSize(key: string): readonly [number, number] {
  const bytes = atob(PNGS[key]!.split(',')[1]!);
  expect(bytes.slice(1, 4), key).toBe('PNG');
  const u32 = (at: number): number => [0, 1, 2, 3].reduce((v, k) => v * 256 + bytes.charCodeAt(at + k), 0);
  return [u32(16), u32(20)];
}

describe('promo short: the bear and the golden fish, pen-and-ink version', () => {
  it('loops seamlessly: the last frame is frame 1 (the bear holding the fish at his mouth, the plea written)', () => {
    const [b0, b1] = [bearAt(0), bearAt(END)];
    expect(b0.to).toBe('grab');
    expect(b1.to).toBe('grab');
    expect(b1.mix).toBe(1);
    for (const k of ['dx', 'dy', 'tilt'] as const) expect(b1[k], k).toBeCloseTo(b0[k], 1);
    const [f0, f1] = [fishAt(0), fishAt(END)];
    expect(f0.held && f1.held).toBe(true);
    expect(f1.key).toBe(f0.key);
    for (const k of ['x', 'y', 'width', 'rot', 'alpha'] as const) expect(f1[k], k).toBeCloseTo(f0[k], 1);
    expect(salmonAt(0)).toBeNull();
    expect(salmonAt(END)).toBeNull();
    const [u0, u1] = [bubbleAt(0)!, bubbleAt(END)!];
    expect(u0.id).toBe('fish');
    expect(u1.id).toBe('fish');
    expect(u1.scale).toBeCloseTo(u0.scale, 2);
    expect(u1.alpha).toBeCloseTo(u0.alpha, 2);
    expect(creditAt(0) + creditAt(END)).toBe(0);
    expect(cloudAt(0)).toBeNull();
  });

  it('has every cut-out the story asks for, at the painted cut-outs’ size so #173’s placement still fits', () => {
    for (const key of [...BEAR_KEYS, ...FISH_KEYS]) expect(has(key), key).toBe(true);
    for (const [, key] of BEAR_TRACK) expect(BEAR_KEYS as readonly string[], key).toContain(key);
    for (const key of BEAR_KEYS) {
      const [w, h] = pngSize(key);
      // about 1000 px wide and 1100 px tall on screen: big, and standing in the river from below the frame's middle
      expect(w * BEAR_SCALE, key).toBeGreaterThan(850);
      expect(w * BEAR_SCALE, key).toBeLessThan(W + 60);
      expect(BEAR_BASE - h * BEAR_SCALE, key).toBeGreaterThan(600);
    }
  });

  it('has a full mouth set (A-F) and blinks (G, H) for each talking pose, placed inside the pose', () => {
    const meta = mouthMeta as unknown as Readonly<Record<string, { mouth: number[]; eye: number[] | null; size: number[] }>>;
    expect(Object.keys(meta).sort()).toEqual([...TALKING].sort());
    for (const pose of TALKING) {
      for (const letter of 'ABCDEFGH') expect(has(`mouth/${pose}-${letter}`), `${pose}-${letter}`).toBe(true);
      const [w, h] = pngSize(pose);
      expect(meta[pose]!.size).toEqual([w, h]);
      for (const box of [meta[pose]!.mouth, meta[pose]!.eye!]) {
        const [x, y, bw, bh] = box as [number, number, number, number];
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + bw).toBeLessThanOrEqual(w);
        expect(y + bh).toBeLessThanOrEqual(h);
      }
      // the eyes are above the mouth
      expect(meta[pose]!.eye![1]).toBeLessThan(meta[pose]!.mouth[1]!);
    }
  });

  it('holds the fish with the right paw over its tail, leaving its head (face and mouth) clear', () => {
    const [w, h] = pngSize('grab');
    const toScreen = (x: number, y: number): readonly [number, number] => [BEAR_X + (x - w / 2) * BEAR_SCALE, BEAR_BASE - (h - y) * BEAR_SCALE];
    for (const [x, y, rx, ry] of PAWS) {
      expect(x - rx).toBeGreaterThanOrEqual(0);
      expect(x + rx).toBeLessThanOrEqual(w);
      expect(y - ry).toBeGreaterThanOrEqual(0);
      const [sx, sy] = toScreen(x, y);
      // on the fish's right half (its tail: the fish faces left), within the fish's height
      expect(sx).toBeGreaterThan(HOLD.x + HOLD.width * 0.1);
      expect(sx).toBeLessThan(HOLD.x + HOLD.width / 2);
      expect(Math.abs(sy - HOLD.y)).toBeLessThan(HOLD.width * 0.45);
    }
    // the bubble's tail for the bear points at his mouth, below the held fish
    expect(BEAR_MOUTH.y).toBeGreaterThan(HOLD.y + 150);
  });

  it('keeps every bubble and the credit inside y 270-1250 and the frame width', () => {
    for (const line of LINES) {
      const { box } = layoutBubble(line.words.map((w) => w.text), WIDE);
      expect(box.y, line.id).toBeGreaterThanOrEqual(TEXT_TOP);
      expect(box.y + box.h, line.id).toBeLessThanOrEqual(TEXT_BOTTOM);
      expect(box.x, line.id).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w, line.id).toBeLessThanOrEqual(W);
      expect(box.y - box.h * 0.06).toBeGreaterThanOrEqual(TEXT_TOP);
    }
    expect(BUBBLE_BOX.top).toBeGreaterThanOrEqual(TEXT_TOP);
    expect(CREDIT.y - CREDIT.size).toBeGreaterThanOrEqual(TEXT_TOP);
    expect(CREDIT.y).toBeLessThanOrEqual(TEXT_BOTTOM);
  });
});
