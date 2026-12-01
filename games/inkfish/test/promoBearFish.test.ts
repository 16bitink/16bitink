import { describe, expect, it } from 'vitest';
import { layoutBubble, type Measure } from '../dev/promo/bearfish/bubble';
import { LINES, speakerEnvelope, spokenAt } from '../dev/promo/bearfish/lines';
import {
  BEAR_TRACK, bearAt, bubbleAt, bubbleWindows, BUBBLE_BOX, cloudAt, CREDIT, creditAt, fishAt, GLASSES, LOOP_S, POOF_S, POOFS, salmonAt, SPLASHES, W,
} from '../dev/promo/bearfish/story';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const TEXT_TOP = 270;
const TEXT_BOTTOM = 1250;
/** Caveat is narrow; this over-estimates every glyph so the safe-area check is conservative. */
const WIDE: Measure = (text, size) => text.length * size * 0.5;

describe('promo short: the bear and the golden fish (joke short)', () => {
  it('is an 18 s loop, a multiple of 1.5 s, and every voice line ends before the loop point', () => {
    expect(LOOP_S).toBe(18);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    for (const line of LINES) expect(spokenAt(line).end, line.id).toBeLessThan(LOOP_S - 0.2);
    expect(spokenAt(LINES[0]!).start).toBeCloseTo(0.2, 1);
  });

  it('loops seamlessly: the last frame is frame 1 (the bear holding the fish at his mouth)', () => {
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
    // the fish's bubble is already up on both sides of the seam, the same size
    const [u0, u1] = [bubbleAt(0)!, bubbleAt(END)!];
    expect(u0.id).toBe('fish');
    expect(u1.id).toBe('fish');
    expect(u1.scale).toBeCloseTo(u0.scale, 2);
    expect(u1.alpha).toBeCloseTo(u0.alpha, 2);
    expect(creditAt(0) + creditAt(END)).toBe(0);
    expect(cloudAt(0)).toBeNull();
  });

  it('opens on the hook: the fish begs in the bear’s paws, its whole plea already written in frame 1', () => {
    for (const t of [0, 0.3, 1, 3.5]) {
      expect(bearAt(t).to).toBe('grab');
      expect(fishAt(t).held).toBe(true);
    }
    expect(fishAt(0.3, true).key).toBe('fish-open');
    expect(fishAt(0.3, false).key).toBe('fish-shut');
    const b = bubbleAt(0)!;
    expect(b.speaker).toBe('fish');
    expect(b.words.join(' ')).toBe("Wait, wait! Don't eat me! I'll grant you THREE wishes!");
    expect(b.scale).toBe(1);
    expect(b.alpha).toBe(1);
    expect(b.current).toBe(-1);
    expect(bubbleAt(0.3)!.current).toBe(0);
  });

  it('plays the beats in order: line, poof, line, poof, line, poof, fishies', () => {
    const [fish, smart, holy, mind, fishies] = LINES.map(spokenAt);
    expect(LINES.map((l) => l.id)).toEqual(['fish', 'smart', 'holy', 'mind', 'fishies']);
    expect(fish!.end).toBeLessThan(smart!.start);
    expect(smart!.end).toBeLessThan(POOFS[0]);
    expect(POOFS[0] + POOF_S * 0.6).toBeLessThan(holy!.start);
    expect(holy!.end).toBeLessThan(POOFS[1]);
    expect(POOFS[1] + 0.5).toBeLessThan(mind!.start);
    expect(mind!.end).toBeLessThan(POOFS[2]);
    expect(POOFS[2] + 0.6).toBeLessThan(fishies!.start);
    for (let i = 1; i < BEAR_TRACK.length; i++) expect(BEAR_TRACK[i]![0]).toBeGreaterThan(BEAR_TRACK[i - 1]![0]);
  });

  it('acts each line in the right pose, with the glasses only between the first and the third wish', () => {
    const mid = (i: number): number => (spokenAt(LINES[i]!).start + spokenAt(LINES[i]!).end) / 2;
    expect(bearAt(mid(1)).to).toBe('think');
    expect(bearAt(mid(2)).to).toBe('amazed');
    expect(bearAt(mid(3)).to).toBe('shocked');
    expect(['dopey', 'swipe']).toContain(bearAt(mid(4)).to);
    expect(bearAt(POOFS[0] + 0.5).to).toBe('smart');
    for (let t = 0; t < LOOP_S; t += 0.1) {
      if (POOFS.some((p) => t > p && t < p + 0.3)) continue; // the change itself hides under the smoke
      const glasses = GLASSES.has(bearAt(t).to);
      expect(glasses, `t=${t.toFixed(1)}`).toBe(t > POOFS[0] && t < POOFS[2]);
    }
    // every pose change between wishes hides under a poof's smoke
    for (const p of POOFS) expect(BEAR_TRACK.some(([at]) => at > p && at < p + 0.3)).toBe(true);
  });

  it('shows each wish: the salmon lands on his head after the second poof and flops into the river at the third', () => {
    expect(salmonAt(POOFS[1] - 0.1)).toBeNull();
    const onHead = salmonAt(spokenAt(LINES[3]!).start + 1)!;
    expect(onHead.key).toBe('salmon');
    expect(onHead.y).toBeLessThan(900);
    expect(salmonAt(POOFS[2] + 1)).toBeNull();
    expect(cloudAt(POOFS[2] + 0.2)).not.toBeNull();
    expect(SPLASHES.length).toBeGreaterThanOrEqual(4);
  });

  it('dives the fish away after the third wish and brings it back up in the paw on the last "fishies"', () => {
    expect(fishAt(POOFS[2] + 1.2).alpha).toBe(0);
    const last = LINES[4]!;
    const third = last.at + last.words[2]!.start;
    expect(fishAt(third + 0.3).alpha).toBe(1);
    expect(fishAt(17.4).key).toBe('fish-horrified');
    expect(fishAt(17.4).held).toBe(true);
  });

  it('never teleports the fish: under 160 px a frame even in the dive and the yank out of the water', () => {
    for (let t = 0; t < LOOP_S; t += FRAME) {
      const a = fishAt(t);
      const b = fishAt(t + FRAME);
      if (a.alpha === 0 || b.alpha === 0) continue;
      expect(Math.hypot(a.x - b.x, a.y - b.y), `t=${t.toFixed(2)}`).toBeLessThan(160);
    }
  });

  it('keeps every bubble and the credit inside y 270-1250 and the frame width', () => {
    for (const line of LINES) {
      const { box } = layoutBubble(line.words.map((w) => w.text), WIDE);
      expect(box.y, line.id).toBeGreaterThanOrEqual(TEXT_TOP);
      expect(box.y + box.h, line.id).toBeLessThanOrEqual(TEXT_BOTTOM);
      expect(box.x, line.id).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w, line.id).toBeLessThanOrEqual(W);
      // the pop-in overshoot (scale up to ~1.1 about the centre) stays inside too
      expect(box.y - box.h * 0.06).toBeGreaterThanOrEqual(TEXT_TOP);
    }
    expect(BUBBLE_BOX.top).toBeGreaterThanOrEqual(TEXT_TOP);
    expect(CREDIT.y - CREDIT.size).toBeGreaterThanOrEqual(TEXT_TOP);
    expect(CREDIT.y).toBeLessThanOrEqual(TEXT_BOTTOM);
  });

  it('writes the whole line from the bubble’s first frame and marks each word while it is said', () => {
    for (const line of LINES) {
      const first = bubbleAt(line.at + line.words[0]!.start - 0.1)!;
      expect(first.id).toBe(line.id);
      expect(first.words).toEqual(line.words.map((w) => w.text));
      line.words.forEach((w, k) => {
        const now = bubbleAt(line.at + (w.start + w.end) / 2);
        expect(now?.id, `${line.id} ${w.text}`).toBe(line.id);
        expect(now!.current, `${line.id} ${w.text}`).toBe(k);
      });
    }
  });

  it('never lets two bubbles’ windows overlap', () => {
    const ws = bubbleWindows();
    for (let i = 1; i < ws.length; i++) expect(ws[i]!.from).toBeGreaterThan(ws[i - 1]!.to);
    expect(ws[0]!.from + LOOP_S).toBeGreaterThan(ws[ws.length - 1]!.to);
  });

  it('lip-syncs each speaker only from their own lines', () => {
    const bear = speakerEnvelope('bear', LOOP_S);
    const fish = speakerEnvelope('fish', LOOP_S);
    expect(bear).toHaveLength(LOOP_S * 30);
    expect(Math.max(...fish.slice(0, 120))).toBeGreaterThan(0.5);
    expect(Math.max(...bear.slice(0, 120))).toBe(0);
    expect(Math.max(...fish.slice(150))).toBe(0);
  });
});
