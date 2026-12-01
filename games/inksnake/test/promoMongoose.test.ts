import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import {
  bookCobras, bookMongoose, captionAt, CHEATING_AT, CREDIT, CUT, dashAt, dodgeAt, dropAt, endOf, HEAD_AT, HOOK_FROM, HOOK_LINES, hookAlpha, hookClock,
  IMMUNE_AT, jawAt, keyAt, keyGap, LAST_END, LINE_WORDS, LINES, LOCK_AT, LOOP_S, lungeAt, MONGOOSE_AT, MUSCLES_AT, NERVE_AT, PLACE_AT, questionAt,
  sceneAt, SOUNDS, standoffAt, startOf, stateAt, strikeAt, STRIKES, TEXT, TOXIN_AT, TWO_AT, winkAt, wrap,
} from '../dev/promo/mongoose/story';
import { TEMPO, WORDS } from '../dev/promo/mongoose/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);
const text = (i: number): string => LINES[i]!.words.map((w) => w.text).join(' ');

describe('promo short: the real Rikki-Tikki-Tavi, a mongoose against a cobra (narrated, InkSnake)', () => {
  it('is 21 s, a multiple of 1.5 s, and the voice ends about 0.3 s before the loop point', () => {
    expect(LOOP_S).toBe(21);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
    expect(TEMPO).toBe(1);
    expect(WORDS[WORDS.length - 1]!.text).toBe('bets:');
    expect(LOOP_S - LAST_END).toBeGreaterThan(0.25);
    expect(LOOP_S - LAST_END).toBeLessThan(0.45);
  });

  it('loops: the state at t = 0 equals the state at t = LOOP_S', () => {
    const [start, end] = [stateAt(0), stateAt(END)];
    expect(Object.keys(end)).toEqual(Object.keys(start));
    for (const key of Object.keys(start)) expect(end[key], key).toBeCloseTo(start[key]!, 3);
    expect(stateAt(LOOP_S)).toEqual(stateAt(0));
    expect(sceneAt(0)).toBe('hook');
    expect(sceneAt(END)).toBe('hook');
    expect(hookClock(END)).toBeCloseTo(0, 4);
  });

  it('runs the standoff on its own clock from the bets through the loop point, so nothing jumps', () => {
    for (const t of FRAMES) {
      if (sceneAt(t) !== 'hook' || sceneAt(t + FRAME) !== 'hook' || Math.abs(t + FRAME - CUT.book) < FRAME) continue;
      const [a, b] = [standoffAt(t), standoffAt(t + FRAME)];
      expect(Math.abs(b.sway - a.sway), `sway at ${t}`).toBeLessThan(1);
      expect(Math.abs(b.zoom - a.zoom), `zoom at ${t}`).toBeLessThan(0.01);
      expect(Math.abs(b.weave - a.weave), `weave at ${t}`).toBeLessThan(0.15);
      expect(Math.abs(b.spread - a.spread), `spread at ${t}`).toBeLessThan(0.05);
    }
    const [a, b] = [standoffAt(LOOP_S - FRAME), standoffAt(0)];
    expect(Math.abs(b.sway - a.sway)).toBeLessThan(1);
  });

  it('opens on the hook in full, with the hood spread, and no question yet', () => {
    expect(hookAlpha(0)).toBe(1);
    expect([text(0), text(1)]).toEqual(['A COBRA… versus', 'the real Rikki-Tikki-Tavi!']);
    expect(questionAt(0)).toBe(0);
    expect(standoffAt(0).spread).toBeGreaterThan(0.9);
    const s = stateAt(0);
    for (const key of ['strike', 'lunge', 'key', 'wink', 'dash']) expect(s[key], key).toBe(0);
  });

  it('cuts to each beat just before its first word, in story order, and returns to the standoff for the bets', () => {
    expect(sceneAt(startOf(6))).toBe('book');
    expect(sceneAt(startOf(17))).toBe('fight');
    expect(sceneAt(startOf(31))).toBe('secret');
    expect(sceneAt(startOf(43))).toBe('wary');
    expect(sceneAt(startOf(46))).toBe('cheat');
    expect(sceneAt(startOf(53))).toBe('hook');
    const cuts = [CUT.book, CUT.fight, CUT.secret, CUT.wary, CUT.cheat, CUT.wink, CUT.bets];
    for (let i = 1; i < cuts.length; i++) expect(cuts[i]!).toBeGreaterThan(cuts[i - 1]!);
  });

  it('shows each thing as it is named: the book, the strikes and dodges, the bite, the key, the wink', () => {
    expect(bookMongoose(MONGOOSE_AT - 0.2)).toBe(0);
    expect(bookMongoose(MONGOOSE_AT + 0.3)).toBe(1);
    expect(bookCobras(TWO_AT - 0.2)).toBe(0);
    expect(bookCobras(TWO_AT + 0.3)).toBe(1);
    for (const s of STRIKES) {
      expect(strikeAt(s + 0.06), `strike at ${s}`).toBe(1);
      expect(dodgeAt(s).k, `dodge at ${s}`).toBeGreaterThan(0.8);
    }
    expect(strikeAt(STRIKES[0] - 0.3)).toBe(0);
    expect(lungeAt(HEAD_AT + 0.05)).toBe(1);
    expect(jawAt(HEAD_AT - 0.3)).toBe(1);
    expect(jawAt(HEAD_AT + 0.1)).toBeCloseTo(0.42, 6);
    expect(dropAt(NERVE_AT - 0.2)).toBe(0);
    expect(dropAt(NERVE_AT + 0.3)).toBe(1);
    expect(keyAt(TOXIN_AT + 0.3)).toBe(1);
    expect(keyGap(LOCK_AT)).toBeLessThan(5);
    expect(keyGap(LOCK_AT + 0.08)).toBeGreaterThan(20);
    expect(keyGap(MUSCLES_AT + 0.6)).toBeGreaterThan(100);
    expect(dashAt(CUT.cheat)).toBe(0);
    expect(dashAt(CUT.wink - 0.05)).toBeGreaterThan(0.9);
    expect(winkAt(CHEATING_AT + 0.1)).toBe(1);
    expect(winkAt(CUT.bets)).toBe(0);
  });

  it('asks "cobra or mongoose?" under "So, place your bets:" over the standoff', () => {
    const last = LINES[LINES.length - 1]!;
    expect(last.words.map((w) => w.text).join(' ')).toBe('So, place your bets:');
    expect(TEXT.question.text).toBe('cobra or mongoose?');
    expect(questionAt(PLACE_AT + 0.2)).toBe(1);
    expect(sceneAt(PLACE_AT + 0.2)).toBe('hook');
    expect(questionAt(HOOK_FROM - 0.01)).toBe(1);
    expect(TEXT.question.y).toBeGreaterThan(TEXT.line.y);
    for (const t of FRAMES.filter((f) => f < PLACE_AT - 0.1)) expect(questionAt(t), `question at ${t}`).toBe(0);
  });

  it('cuts the voice into phrases that follow WORDS, highlighting the word being said', () => {
    expect(LINE_WORDS.reduce((s, n) => s + n, 0)).toBe(WORDS.length);
    expect(LINES.flatMap((l) => l.words)).toEqual(WORDS);
    for (const l of LINES) expect(l.words.length).toBeLessThanOrEqual(4);
    for (let i = HOOK_LINES + 1; i < LINES.length; i++) expect(LINES[i]!.from).toBeCloseTo(LINES[i - 1]!.to, 6);
    for (const w of WORDS.slice(LINE_WORDS.slice(0, HOOK_LINES).reduce((s, n) => s + n, 0))) {
      const now = captionAt(w.start / TEMPO + 0.01)!;
      expect(now.line.words[now.word]).toBe(w);
    }
    for (let i = 1; i < WORDS.length; i++) expect(WORDS[i]!.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.end);
    expect(startOf(0)).toBeGreaterThanOrEqual(0);
    expect(endOf(WORDS.length - 1)).toBeLessThan(LOOP_S);
  });

  it('says only what the script says: resistant, not immune; no numbers on screen', () => {
    const said = WORDS.map((w) => w.text.toLowerCase()).join(' ');
    expect(said).toContain('resistant… not immune');
    for (const word of ['blood', 'dead', 'kill', 'percent', 'receptor']) expect(said).not.toContain(word);
    expect(/\d/.test(TEXT.question.text)).toBe(false);
  });

  it('keeps every caption between y 270 and 1250, and the credit in every frame below them', () => {
    const top = (baseline: number, size: number): number => baseline - size * 0.8;
    const bottom = (baseline: number, size: number): number => baseline + size * 0.3;
    expect(top(TEXT.hook.y, TEXT.hook.size)).toBeGreaterThan(270);
    expect(bottom(TEXT.hook.y + (HOOK_LINES - 1) * TEXT.hook.gap, TEXT.hook.size)).toBeLessThan(1250);
    expect(top(TEXT.line.y, TEXT.line.size)).toBeGreaterThan(270);
    expect(bottom(TEXT.question.y, TEXT.question.size)).toBeLessThan(1250);
    expect(CREDIT.text).toBe('InkSnake · 16bit.ink');
    expect(CREDIT.alpha).toBeGreaterThan(0);
    expect(CREDIT.y).toBeGreaterThan(1300);
  });

  it('plays every sound inside the loop, quietly under the voice', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
      expect(s.gain).toBeLessThanOrEqual(0.7);
    }
    expect(IMMUNE_AT).toBeLessThan(CUT.cheat);
  });
});
