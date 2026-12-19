import { describe, expect, it } from 'vitest';
import { creditAt } from '../dev/promo/credit';
import { boilAt } from '../dev/promo/sprites';
import { BASE, layOf } from '../dev/promo/flyingsnake/body';
import { TREE_A, TREE_B } from '../dev/promo/flyingsnake/jungle';
import {
  camX, camZoom, CAPTION_MAX_LETTERS, CAPTION_MAX_WORDS, captionAt, CUT, endOf, floorAlpha, LAST_END, LINE_WORDS, LINES, LOOP_S, poseAt, RULER, SOUNDS, startOf, stateAt, SYNTHS, W, wrap,
} from '../dev/promo/flyingsnake/story';
import { TEMPO, WORDS } from '../dev/promo/flyingsnake/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

describe('promo short: the flying snake (narrated, InkSnake)', () => {
  it('is 18 s, a multiple of 1.5 s, and the voice ends about 0.3 s before the loop point', () => {
    expect(LOOP_S).toBe(18);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(TEMPO).toBe(1);
    expect(WORDS[WORDS.length - 1]!.text).toBe('because');
    expect(LOOP_S - LAST_END).toBeGreaterThan(0.25);
    expect(LOOP_S - LAST_END).toBeLessThan(0.45);
  });

  it('has words in order, each inside the loop, and the captions cover them all', () => {
    for (let i = 0; i < WORDS.length; i++) {
      const w = WORDS[i]!;
      expect(w.end, w.text).toBeGreaterThan(w.start);
      expect(w.start).toBeGreaterThanOrEqual(0);
      expect(w.end).toBeLessThan(LOOP_S);
      if (i > 0) expect(w.start, w.text).toBeGreaterThanOrEqual(WORDS[i - 1]!.end - 0.02);
    }
    expect(LINE_WORDS.reduce((s, n) => s + n, 0)).toBe(WORDS.length);
    expect(WORDS[W.tree]!.text).toBe('TREE!');
    expect(WORDS[W.flying]!.text).toBe('FLYING!');
    expect(WORDS[W.ribbon]!.text).toBe('ribbon…');
    expect(WORDS[W.thirty]!.text).toBe('thirty');
    expect(WORDS[W.meters]!.text).toBe('meters!');
    expect(WORDS[W.wings]!.text).toBe('wings,');
    expect(WORDS[W.ground]!.text).toBe('ground,');
    expect(WORDS[W.because]!.text).toBe('because');
  });

  it('has caption lines of at most 4 words and 18 letters, back to back, from frame 1 to the loop point', () => {
    expect(LINES[0]!.from).toBe(0);
    expect(LINES[LINES.length - 1]!.to).toBe(LOOP_S);
    LINES.forEach((l, i) => {
      expect(l.words.length).toBeLessThanOrEqual(CAPTION_MAX_WORDS);
      expect(l.words.map((w) => w.text).join(' ').length).toBeLessThanOrEqual(CAPTION_MAX_LETTERS);
      expect(l.to).toBeGreaterThan(l.from);
      if (i > 0) expect(l.from).toBeCloseTo(LINES[i - 1]!.to, 9);
    });
    expect(captionAt(0).line.words[0]!.text).toBe('This');
    expect(captionAt(END).line.words[0]!.text).toBe('because');
  });

  it('puts every noun on screen when it is said', () => {
    // "thirty feet" and "ten meters": the ruler is up and the chips come in with the words.
    expect(startOf(W.thirty)).toBeGreaterThan(CUT.measure);
    expect(endOf(W.meters)).toBeLessThan(CUT.bird);
    expect(RULER.b.x - RULER.a.x).toBe(TREE_B.x - TREE_A.x);
    expect(TREE_B.x - TREE_A.x).toBe(680);
    // The cuts sit in gaps of the voice (no word runs across one).
    for (const cut of Object.values(CUT)) {
      for (const w of WORDS) expect(cut > w.start + 0.02 && cut < w.end - 0.02, `${cut} cuts "${w.text}"`).toBe(false);
    }
  });

  it('loops: the state at t = 0 equals the state at t = LOOP_S, and runs smoothly into it', () => {
    const [start, end] = [stateAt(0), stateAt(END)];
    expect(Object.keys(end)).toEqual(Object.keys(start));
    for (const key of Object.keys(start)) expect(end[key], key).toBeCloseTo(start[key]!, 1);
    expect(stateAt(LOOP_S)).toEqual(stateAt(0));
    // The new snake's body is laid exactly as frame 1's.
    const [a, b] = [layOf(poseAt(END)!), layOf(poseAt(0)!)];
    a.spine.forEach((p, i) => {
      expect(p.x).toBeCloseTo(b.spine[i]!.x, 0);
      expect(p.y).toBeCloseTo(b.spine[i]!.y, 0);
    });
    expect(camX(END)).toBe(camX(0));
    expect(camZoom(END)).toBeCloseTo(1, 4);
    expect(floorAlpha(END)).toBeCloseTo(0, 6);
    expect(floorAlpha(0)).toBe(0);
  });

  it('frame 1: the snake big and mid-air, tail still on the limb, no empty frame', () => {
    const p = poseAt(0)!;
    const l = layOf(p);
    const xs = l.spine.map((q) => q.x);
    // Easing the elbow at the limb (no bend tighter than the body) costs a few px of span.
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(680);
    expect(l.widths[Math.floor(l.widths.length / 3)]!).toBeGreaterThan(200);
    expect(p.anchor).toBe(1);
    // Inside the safe area: nothing important in the top 270 px or below 1250 px.
    for (const q of l.spine) {
      expect(q.y).toBeGreaterThan(330);
      expect(q.y).toBeLessThan(1250);
    }
  });

  it('moves smoothly: the snake never jumps between frames inside a shot', () => {
    for (const t of FRAMES) {
      const a = poseAt(t);
      const b = poseAt(t + FRAME);
      if (!a || !b) continue;
      const inShot = Object.values(CUT).every((c) => !(t < c && t + FRAME >= c));
      if (!inShot) continue;
      expect(Math.hypot(b.head.x - a.head.x, b.head.y - a.head.y), `head at ${t}`).toBeLessThan(260);
      expect(Math.abs(b.heading - a.heading), `heading at ${t}`).toBeLessThan(0.3);
    }
  });

  it('keeps the credit out of the hook and gone before the loop point', () => {
    expect(creditAt(0, LOOP_S)).toBe(0);
    expect(creditAt(LOOP_S * 0.4 - 0.01, LOOP_S)).toBe(0);
    expect(creditAt(LOOP_S * 0.4 + 0.5, LOOP_S)).toBeGreaterThan(0.7);
    expect(creditAt(LOOP_S - 0.6, LOOP_S)).toBe(0);
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
  });

  it('has its sounds inside the loop (or its tail, folded back)', () => {
    for (const c of SOUNDS) {
      expect(c.t).toBeGreaterThanOrEqual(0);
      expect(c.t).toBeLessThan(LOOP_S);
      expect(c.gain).toBeLessThanOrEqual(0.3);
    }
    for (const c of SYNTHS) {
      expect(c.t).toBeGreaterThanOrEqual(0);
      expect(c.t + c.len).toBeLessThan(LOOP_S + 1);
      expect(c.gain).toBeLessThanOrEqual(0.15);
    }
  });
  it('the body never bends tighter than it is wide, ends in a point, and stays round under the head\'s neck', () => {
    for (const t of FRAMES) {
      const p = poseAt(t);
      if (!p) continue;
      const l = layOf(p);
      const n = l.spine.length;
      for (let i = 1; i + 1 < n; i++) {
        const [a, b, c] = [l.spine[i - 1]!, l.spine[i]!, l.spine[i + 1]!];
        const ab = Math.hypot(b.x - a.x, b.y - a.y);
        const bc = Math.hypot(c.x - b.x, c.y - b.y);
        const ac = Math.hypot(c.x - a.x, c.y - a.y);
        const cross = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
        if (cross < 1e-6) continue;
        const radius = (ab * bc * ac) / (2 * cross);
        expect(radius, `radius at ${t.toFixed(2)} s, point ${i}`).toBeGreaterThan(0.75 * l.widths[i]!);
      }
      // A pointed tail, not a cut-off stump.
      expect(l.widths[n - 1]! / l.base).toBeLessThan(0.06);
      // The head art's neck fades out 35 of its 24 units behind the eyes: the ribbon starts after that.
      const neckEnd = (35 / 24) * BASE * p.scale;
      let d = 0;
      for (let i = 1; i < n && d < neckEnd; i++) {
        d += Math.hypot(l.spine[i]!.x - l.spine[i - 1]!.x, l.spine[i]!.y - l.spine[i - 1]!.y);
        expect(l.widths[i]! / l.base, `neck width at ${t.toFixed(2)} s`).toBeLessThan(1.02);
      }
    }
  });
});
