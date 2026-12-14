import { describe, expect, it } from 'vitest';
import { POINTS } from '../dev/promo/essex/art';
import { captionAt, LINES, SOUNDS, TEXT } from '../dev/promo/essex/script';
import {
  AGAIN_AT, bookAt, CREW_AT, driftAt, EVER_AT, frontAt, HERMAN_AT, HIT, HUGE_AT, IMPACTS, LOOP_S, MATE_AT, MOBY_AT, pacificAt, PACIFIC_AT, RAMMED_AT, REAL_MOBY_AT, SCENE_IDS,
  sceneAlpha, sceneAt, SEGMENTS, SHIP_AT, sinkAt, SO_AT, strikeAt, THIRTY_AT, TURNED_AT, turnAt, WATER_Y, WENT_AT, wrap, yearAt, YEAR_AT,
} from '../dev/promo/essex/story';
import { TEMPO, WORDS } from '../dev/promo/essex/words';

const END = LOOP_S - 1e-7;
const FRAME = 1 / 30;

describe('promo short: the real Moby-Dick sank a ship (narrated)', () => {
  it('times the voice inside the loop: a whole number of frames and boil cycles, the last word ending ~0.3 s before the seam', () => {
    expect(TEMPO).toBe(1);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    for (let i = 1; i < WORDS.length; i++) expect(WORDS[i]!.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.start);
    const last = WORDS[WORDS.length - 1]!;
    expect(LOOP_S - last.end).toBeGreaterThan(0.2);
    expect(LOOP_S - last.end).toBeLessThan(0.45);
    // The seam reads as one sentence: "…the real Moby-Dick was / A WHALE that sank a ship…".
    expect(last.text).toBe('was');
    expect(WORDS[0]!.text).toBe('A');
    expect(WORDS[1]!.text).toBe('WHALE');
  });

  it('loops: every clocked value at the loop point equals its value at the start', () => {
    expect(wrap(END)).toBeCloseTo(LOOP_S, 5);
    const [a, b] = [strikeAt(0), strikeAt(END)];
    expect(b.head.x).toBeCloseTo(a.head.x, 0);
    expect(b.head.y).toBeCloseTo(a.head.y, 0);
    expect(b.tilt).toBeCloseTo(a.tilt, 2);
    expect(Math.abs(b.dt - a.dt)).toBeLessThan(1e-6);
    for (const id of SCENE_IDS) expect(sceneAlpha(id, END), id).toBeCloseTo(sceneAlpha(id, 0), 4);
  });

  it('never jumps: the strike moves smoothly frame to frame, across the loop point, except at the hits', () => {
    for (let t = -FRAME; t < LOOP_S; t += FRAME) {
      const [ua, ub] = [wrap(t), wrap(t + FRAME)];
      if (sceneAt(ua).id !== 'strike' || sceneAt(ub).id !== 'strike') continue;
      const [a, b] = [strikeAt(ua), strikeAt(ub)];
      if (Math.sign(a.dt) !== Math.sign(b.dt) || Math.abs(b.dt - a.dt) > 2 * FRAME) continue;
      expect(Math.hypot(b.head.x - a.head.x, b.head.y - a.head.y), `head t=${t}`).toBeLessThan(80);
      expect(Math.abs(b.tilt - a.tilt), `tilt t=${t}`).toBeLessThan(0.06);
    }
  });

  it('opens on frame 1: the whale\'s head in the ship\'s hull at the waterline, mid-burst, the hook line up', () => {
    expect(sceneAt(0.3).id).toBe('strike');
    expect(sceneAlpha('strike', 0.3)).toBe(1);
    const s = strikeAt(0.3);
    expect(s.dt).toBeGreaterThan(0.2);
    expect(s.dt).toBeLessThan(0.6);
    // The head's front is against the hull, just past the stem, breaking the surface.
    expect(s.head.x - SHIP_AT.x).toBeGreaterThan(20);
    expect(s.head.x - SHIP_AT.x).toBeLessThan(160);
    expect(Math.abs(s.head.x - HIT.x)).toBeLessThan(40);
    expect(s.head.y).toBeLessThan(WATER_Y);
    expect(WATER_Y - s.head.y).toBeLessThan(160);
    // No label or book in the first frame.
    expect(s.book).toBe(0);
    expect(captionAt(0)!.line).toBe(LINES[0]);
    expect(captionAt(0)!.word).toBe(0);
  });

  it('hits three times: frame 1 just before the seam, "rammed", "AGAIN" (the last one hardest, with a flash)', () => {
    expect(IMPACTS[0]).toBeGreaterThan(LOOP_S - 0.3);
    expect(Math.abs(IMPACTS[1] - RAMMED_AT)).toBeLessThan(0.1);
    expect(Math.abs(IMPACTS[2] - AGAIN_AT)).toBeLessThan(0.1);
    expect(sceneAt(IMPACTS[1]).id).toBe('strike');
    expect(sceneAt(IMPACTS[2]).id).toBe('strike');
    expect(strikeAt(IMPACTS[2] + 0.1).power).toBeGreaterThan(strikeAt(IMPACTS[1] + 0.1).power);
    expect(strikeAt(IMPACTS[2]).flash).toBeGreaterThan(0.5);
    // Cruising in before each, from off the left edge.
    expect(strikeAt(HUGE_AT - 0.2).head.x).toBeLessThan(0);
    expect(strikeAt(SO_AT - 0.1).head.x).toBeLessThan(0);
  });

  it('puts every noun on screen as it is said', () => {
    expect(strikeAt(MOBY_AT - 0.2).book).toBe(0);
    expect(strikeAt(MOBY_AT + 0.3).book).toBe(1);
    expect(strikeAt(REAL_MOBY_AT + 0.3).book).toBe(1);
    expect(sceneAt(YEAR_AT + 0.1).id).toBe('pacific');
    expect(pacificAt(YEAR_AT + 0.3).date).toBe(1);
    expect(pacificAt(PACIFIC_AT + 0.3).spout).toBeGreaterThan(0.9);
    expect(sceneAt(TURNED_AT + 0.1).id).toBe('turn');
    expect(turnAt(TURNED_AT + 0.4).flukes).toBeGreaterThan(0.9);
    expect(sceneAt(AGAIN_AT - 0.2).id).toBe('front');
    expect(frontAt(AGAIN_AT - 0.06).near).toBeGreaterThan(0.85);
    expect(sceneAt(WENT_AT + 0.1).id).toBe('sink');
    expect(sinkAt(WENT_AT + 1).sink).toBeGreaterThan(0.6);
    expect(sceneAt(CREW_AT).id).toBe('drift');
    expect(driftAt(MATE_AT - 0.2).days).toBeGreaterThan(1.5);
    expect(sceneAt(MATE_AT + 0.1).id).toBe('mate');
    expect(sceneAt(THIRTY_AT + 0.1).id).toBe('years');
    expect(yearAt(THIRTY_AT)).toBe(1821);
    expect(yearAt(HERMAN_AT - 0.05)).toBe(1851);
    expect(sceneAt(HERMAN_AT + 0.1).id).toBe('melville');
    expect(sceneAt(EVER_AT).id).toBe('book');
    expect(bookAt(EVER_AT + 0.1).sparkle).toBeGreaterThan(0.8);
    expect(sceneAt(SO_AT + 0.2).id).toBe('strike');
  });

  it('keeps the scenes in time order with short fades', () => {
    for (let i = 1; i < SEGMENTS.length; i++) expect(SEGMENTS[i]!.start).toBeGreaterThan(SEGMENTS[i - 1]!.start);
    for (const s of SEGMENTS) expect(s.fade).toBeLessThanOrEqual(0.25);
  });

  it('captions every word once, in phrases of two to six, inside the clear area', () => {
    expect(LINES.flatMap((l) => l.words)).toEqual(WORDS);
    for (const l of LINES) {
      expect(l.words.length).toBeGreaterThanOrEqual(2);
      expect(l.words.length).toBeLessThanOrEqual(6);
      for (const row of l.rows) expect(row.length).toBeGreaterThanOrEqual(2);
    }
    for (const [name, t] of Object.entries(TEXT)) {
      expect(t.y, name).toBeGreaterThanOrEqual(270 + t.size * 0.75);
      expect(t.y, name).toBeLessThanOrEqual(1250);
    }
  });

  it('keeps the sound effects quiet under the voice and inside the loop', () => {
    for (const s of SOUNDS) {
      expect(s.gain).toBeLessThanOrEqual(0.2);
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
  });

  it('places the art by measured points on the cut-outs', () => {
    expect(POINTS.shipStem.y).toBe(POINTS.shipWaterRow);
    expect(POINTS.ramHead.x).toBeGreaterThan(POINTS.ramEye.x);
  });
});
