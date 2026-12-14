import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { creditAt } from '../dev/promo/credit';
import { BALL_R, BALLS, BODY, LIE_LUMPS, reachS, REST_S, widthAt } from '../dev/promo/golfballs/geometry';
import {
  ballsIn, camAt, captionAt, CUT, gapeAt, GULP, GULP_AT, handAt, HEN_SIT_AT, henAt, HOOK_FROM, hookAlpha, KEY_WORDS, LAST_END, lieLumps, LINE_WORDS, LINES,
  LOOP_S, nestBeat, PLACE_AT, questionAt, sceneAt, slideLumps, slideS, SOUNDS, startOf, stateAt, SYNTHS, TEXT, W, wrap,
} from '../dev/promo/golfballs/story';
import { TEMPO, WORDS } from '../dev/promo/golfballs/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);
const text = (i: number): string => LINES[i]!.words.map((w) => w.text).join(' ');

describe('promo short: a carpet python swallowed four golf balls (narrated, InkSnake)', () => {
  it('is 19.5 s, a multiple of 1.5 s, and the voice ends about 0.3 s before the loop point', () => {
    expect(LOOP_S).toBe(19.5);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(TEMPO).toBe(1);
    expect(WORDS[WORDS.length - 1]!.text).toBe('got');
    expect(LOOP_S - LAST_END).toBeGreaterThan(0.25);
    expect(LOOP_S - LAST_END).toBeLessThan(0.45);
    for (let i = 1; i < WORDS.length; i++) expect(WORDS[i]!.start, WORDS[i]!.text).toBeGreaterThanOrEqual(WORDS[i - 1]!.start);
  });

  it('loops: the state at t = 0 equals the state at t = LOOP_S, and the camera glides inside each shot', () => {
    const [start, end] = [stateAt(0), stateAt(END)];
    expect(Object.keys(end)).toEqual(Object.keys(start));
    for (const key of Object.keys(start)) expect(end[key], key).toBeCloseTo(start[key]!, 2);
    expect(stateAt(LOOP_S)).toEqual(stateAt(0));
    expect(sceneAt(0)).toBe('hook');
    expect(sceneAt(END)).toBe('hook');
    const cuts = Object.values(CUT);
    for (const t of FRAMES) {
      if (cuts.some((c) => t < c && t + FRAME >= c)) continue;
      expect(Math.abs(camAt(t + FRAME).zoom - camAt(t).zoom), `zoom at ${t}`).toBeLessThan(0.05);
    }
  });

  it('frame 1: the python with four round golf-ball lumps in a row and the hook over it', () => {
    expect(lieLumps(0)).toEqual(LIE_LUMPS);
    expect(LIE_LUMPS.length).toBe(4);
    for (const d of LIE_LUMPS) expect(widthAt(d, LIE_LUMPS)).toBeGreaterThan(BODY.base * 1.4);
    // Each lump stands apart: the body narrows between them.
    for (let i = 1; i < LIE_LUMPS.length; i++) {
      const mid = (LIE_LUMPS[i]! + LIE_LUMPS[i - 1]!) / 2;
      expect(widthAt(mid, LIE_LUMPS)).toBeLessThan(widthAt(LIE_LUMPS[i]!, LIE_LUMPS) - 6);
    }
    // Close: the lumpy run and the head fill the frame's width.
    expect(camAt(0).zoom).toBeGreaterThan(3.6);
    expect(hookAlpha(0)).toBe(1);
    expect([text(0), text(1)]).toEqual(['FOUR golf balls…', 'inside ONE python!']);
  });

  it('cuts to each beat just before its first word, in story order, back to the lumps for the loop', () => {
    expect(sceneAt(startOf(W.an))).toBe('couple');
    expect(sceneAt(startOf(W.put))).toBe('nest');
    expect(nestBeat(startOf(W.to))).toBe('hen');
    expect(nestBeat(startOf(W.then))).toBe('snake');
    expect(nestBeat(startOf(W.and))).toBe('swallow');
    expect(sceneAt(startOf(W.but))).toBe('digest');
    expect(sceneAt(startOf(W.a))).toBe('vet');
    expect(sceneAt(startOf(W.and2))).toBe('recover');
    expect(nestBeat(startOf(W.it))).toBe('eggs');
    expect(sceneAt(startOf(W.and3))).toBe('hook');
    const cuts = Object.values(CUT);
    for (let i = 1; i < cuts.length; i++) expect(cuts[i]!).toBeGreaterThan(cuts[i - 1]!);
  });

  it('the hand puts four balls in the nest, one by one, and the hen sits on them on "lay"', () => {
    expect(ballsIn(CUT.place + 0.01).filter(Boolean).length).toBe(0);
    for (let i = 0; i < 4; i++) {
      expect(ballsIn(PLACE_AT[i]! + 0.01).filter(Boolean).length).toBe(i + 1);
      expect(handAt(PLACE_AT[i]! - 0.01).ball).toBe(i);
    }
    expect(handAt(CUT.hen - 0.01).alpha).toBeLessThan(0.05);
    expect(henAt(startOf(W.hens) + 0.4).pose).toBe('look');
    expect(henAt(HEN_SIT_AT + 0.01).pose).toBe('sit');
    expect(henAt(CUT.snake + 0.01).pose).toBe('none');
  });

  it('the python slides in, stops at the nest, and swallows the balls in order, mouth open only for each one', () => {
    expect(Number.isNaN(slideS(CUT.snake - 0.01))).toBe(true);
    expect(slideS(CUT.snake + 0.05)).toBeGreaterThan(REST_S + 500);
    expect(slideS(CUT.swallow - 0.01)).toBeCloseTo(REST_S - 6, 0);
    expect(ballsIn(CUT.swallow + 0.01).filter(Boolean).length).toBe(4);
    GULP_AT.forEach((at, i) => {
      expect(gapeAt(at), `gape ${i}`).toBe(true);
      expect(slideS(at)).toBeCloseTo(reachS(i), 0);
      expect(ballsIn(at + GULP.snap + 0.01)[i]).toBe(false);
      expect(slideLumps(at + GULP.snap + 0.05).length).toBe(i + 1);
    });
    for (let i = 1; i < GULP_AT.length; i++) expect(gapeAt((GULP_AT[i - 1]! + GULP.snap + GULP_AT[i]! - GULP.reach) / 2)).toBe(false);
    expect(ballsIn(CUT.digest - 0.01).filter(Boolean).length).toBe(0);
    expect(slideLumps(CUT.digest - 0.01).length).toBe(4);
    for (let i = 1; i < BALLS.length; i++) expect(BALLS[i]!.x - BALLS[i - 1]!.x).toBeGreaterThan(2 * BALL_R - 1);
  });

  it('"don\'t digest" puts a question over the lumps; after the vet the lumps are gone', () => {
    expect(questionAt(startOf(W.digest))).toBeGreaterThan(0.9);
    expect(lieLumps(startOf(W.dont))).toEqual(LIE_LUMPS);
    expect(lieLumps(startOf(W.full))).toEqual([]);
    // The eggs callback shows the balls back in the nest, as the snake saw them.
    expect(ballsIn(startOf(W.eggs2)).filter(Boolean).length).toBe(4);
  });

  it('keeps captions as phrases in the safe area, the hook back over the loop point', () => {
    expect(LINE_WORDS.reduce((s, n) => s + n, 0)).toBe(WORDS.length);
    expect(LINES.filter((l) => l.words.length === 1).length).toBeLessThanOrEqual(1);
    for (const y of [TEXT.hook.y, TEXT.hook.y + TEXT.hook.gap, TEXT.line.y, TEXT.tag.y]) {
      expect(y - 90).toBeGreaterThan(270);
      expect(y).toBeLessThan(1250);
    }
    expect(captionAt(startOf(W.full) + 0.01)!.line.words.map((w) => w.text)).toContain('FULL');
    // Yellow stays on the key words (the hook's FOUR and ONE at both ends of the loop), at least one per phrase.
    expect(KEY_WORDS).toContain(0);
    expect(KEY_WORDS).toContain(4);
    expect(KEY_WORDS).toContain(W.full);
    let first = 0;
    for (const n of LINE_WORDS) {
      expect(KEY_WORDS.some((k) => k >= first && k < first + n), `key word in phrase at ${first}`).toBe(true);
      first += n;
    }
    expect(HOOK_FROM).toBeGreaterThan(LAST_END - 0.3);
    expect(hookAlpha(LOOP_S - 0.02)).toBeGreaterThan(0.9);
    // No year and no place but New South Wales / Australia anywhere in the words.
    for (const w of WORDS) expect(w.text, w.text).not.toMatch(/\d{4}|Nobbys|Currumbin/i);
  });

  it('the credit is never in the hook and is gone before the loop point', () => {
    expect(creditAt(0, LOOP_S)).toBe(0);
    expect(creditAt(1, LOOP_S)).toBe(0);
    expect(creditAt(LOOP_S * 0.5, LOOP_S)).toBeGreaterThan(0.5);
    expect(creditAt(LOOP_S - 0.3, LOOP_S)).toBe(0);
  });

  it('times sounds inside the loop', () => {
    for (const s of SOUNDS) {
      expect(s.t, s.id).toBeGreaterThanOrEqual(0);
      expect(s.t, s.id).toBeLessThan(LOOP_S);
    }
    for (const s of SYNTHS) {
      expect(s.t, s.id).toBeGreaterThanOrEqual(0);
      expect(s.t + s.len, s.id).toBeLessThan(LOOP_S + 1);
    }
    expect(SOUNDS.filter((s) => s.id === 'gulp').length).toBe(4);
    expect(wrap(LOOP_S + 1)).toBeCloseTo(1, 9);
  });
});
