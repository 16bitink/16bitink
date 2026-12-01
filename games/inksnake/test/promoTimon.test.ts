import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import {
  blinkAt, captionAt, climbTwitch, CREDIT, CUT, GROOM_PICK, hogHappy, DOWN_AT, dustAt, endOf, goldAt, groomAt, groomClock, HAKUNA_AT, hogDrop, hogLid, hogLie, hogWalk, HOOK_FROM, HOOK_LINES,
  hookAlpha, hopA, hopB, LAST_END, LINE_WORDS, LINES, LOOP_S, lookAt, mapAt, MEERKAT_AT, ON_AT, PICK_AT, PICK_OF, PICKS, RIGHT_AT, sceneAt, SOUNDS,
  startOf, stateAt, TEXT, ticksAt, TICKS_AT, troopIn, UGANDA2_AT, UGANDA_AT, VOICE_LIFT, WARTHOGS_AT, wrap,
} from '../dev/promo/timon/story';
import { TEMPO, WORDS } from '../dev/promo/timon/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);
const text = (i: number): string => LINES[i]!.words.map((w) => w.text).join(' ');

describe('promo short: the real Timon and Pumbaa, banded mongooses grooming a warthog (narrated, InkSnake)', () => {
  it('is 19.5 s, a multiple of 1.5 s, and the voice ends about 0.3 s before the loop point', () => {
    expect(LOOP_S).toBe(19.5);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
    expect(TEMPO).toBe(1);
    expect(WORDS[WORDS.length - 1]!.text).toBe('has');
    expect(LOOP_S - LAST_END).toBeGreaterThan(0.25);
    expect(LOOP_S - LAST_END).toBeLessThan(0.45);
  });

  it('loops: the state at t = 0 equals the state at t = LOOP_S', () => {
    const [start, end] = [stateAt(0), stateAt(END)];
    expect(Object.keys(end)).toEqual(Object.keys(start));
    for (const key of Object.keys(start)) expect(end[key], key).toBeCloseTo(start[key]!, 3);
    expect(stateAt(LOOP_S)).toEqual(stateAt(0));
    expect(sceneAt(0)).toBe('groom');
    expect(sceneAt(END)).toBe('groom');
    expect(groomClock(END)).toBeCloseTo(0, 4);
    expect(goldAt(END)).toBe(0);
    expect(mapAt(END)).toBe(0);
  });

  it('keeps the warthog alive: breathing, an ear flick and a tail swish as the tick goes, a twitch at every pick', () => {
    expect(groomAt(GROOM_PICK + 0.08).ear).toBeGreaterThan(0.9);
    expect(Math.abs(groomAt(GROOM_PICK + 0.08).swish)).toBeGreaterThan(0.3);
    const breaths = FRAMES.filter((t) => sceneAt(t) === 'groom').map((t) => groomAt(t).breath);
    expect(Math.max(...breaths) - Math.min(...breaths)).toBeGreaterThan(1);
    for (const p of PICKS) expect(climbTwitch(p + 0.08), `twitch at ${p}`).toBeGreaterThan(0.9);
  });

  it('runs the grooming picture on its own clock through the loop point, so nothing jumps', () => {
    for (const t of FRAMES) {
      if (sceneAt(t) !== 'groom' || sceneAt(t + FRAME) !== 'groom' || Math.abs(t + FRAME - CUT.meerkat) < FRAME) continue;
      const [a, b] = [groomAt(t), groomAt(t + FRAME)];
      expect(Math.abs(b.breath - a.breath), `breath at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(b.zoom - a.zoom), `zoom at ${t}`).toBeLessThan(0.01);
      expect(Math.abs(b.glance - a.glance), `glance at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(goldAt(t + FRAME) - goldAt(t)), `gold at ${t}`).toBeLessThan(0.1);
    }
    const [a, b] = [groomAt(LOOP_S - FRAME), groomAt(0)];
    expect(Math.abs(b.breath - a.breath)).toBeLessThan(0.1);
  });

  it('opens on the hook in full over the grooming, in daylight, with no map card', () => {
    expect(hookAlpha(0)).toBe(1);
    expect([text(0), text(1)]).toEqual(['The REAL Timon', 'and Pumbaa!']);
    expect(goldAt(0)).toBe(0);
    expect(mapAt(0)).toBe(0);
    // Alive and content: the eyes half open in a smiling squint, never shut.
    expect(hogLid(0)).toBeGreaterThan(0.3);
    expect(hogLid(0)).toBeLessThan(0.7);
    expect(hogHappy(0)).toBe(1);
    // The nibble keeps the jaws barely parted: no teeth in frame 1.
    for (const t of FRAMES.filter((f) => sceneAt(f) === 'groom')) expect(groomAt(t).jaw, `jaw at ${t}`).toBeLessThan(0.06);
  });

  it('cuts to each beat just before its first word, in story order, and returns to the grooming', () => {
    expect(sceneAt(startOf(5))).toBe('meerkat');
    expect(sceneAt(startOf(9))).toBe('troop');
    expect(sceneAt(startOf(17))).toBe('arrive');
    expect(sceneAt(startOf(26))).toBe('climb');
    expect(sceneAt(startOf(36))).toBe('spa');
    expect(sceneAt(startOf(41))).toBe('snack');
    expect(sceneAt(startOf(45))).toBe('look');
    expect(sceneAt(startOf(48))).toBe('groom');
    const cuts = Object.values(CUT);
    for (let i = 1; i < cuts.length; i++) expect(cuts[i]!).toBeGreaterThan(cuts[i - 1]!);
    // The meerkat appears only on its own beat.
    for (const t of FRAMES) if (sceneAt(t) === 'meerkat') expect(t).toBeLessThan(startOf(9));
  });

  it('shows each thing as it is named: the meerkat, the troop, Uganda, the warthog, the flop, the climb, the ticks', () => {
    expect(sceneAt(MEERKAT_AT)).toBe('meerkat');
    expect(troopIn(startOf(11) + 0.6)).toBeGreaterThan(0.95);
    expect(mapAt(UGANDA_AT + 0.15)).toBe(1);
    expect(mapAt(UGANDA2_AT + 0.15)).toBe(1);
    expect(mapAt(UGANDA_AT - 0.3)).toBe(0);
    expect(hogWalk(WARTHOGS_AT)).toBeGreaterThan(0);
    expect(hogWalk(startOf(22) + 0.15)).toBe(1);
    expect(hogDrop(startOf(24) - 0.3)).toBe(0);
    expect(hogLie(DOWN_AT + 0.05)).toBe(1);
    expect(dustAt(DOWN_AT + 0.2)).toBeGreaterThan(0);
    expect(hopA(startOf(28) + 0.5)).toBe(1);
    expect(hopB(ON_AT + 0.15)).toBe(1);
    for (let i = 1; i < PICKS.length; i++) expect(PICKS[i]!).toBeGreaterThan(PICKS[i - 1]!);
    expect(PICKS[0]!).toBeGreaterThan(PICK_AT);
    expect(PICKS[PICKS.length - 1]!).toBeGreaterThanOrEqual(TICKS_AT);
    const before = ticksAt(PICK_AT - 0.05);
    const after = ticksAt(CUT.spa - 0.01);
    for (const i of PICK_OF) {
      expect(before[i], `tick ${i} before`).toBe(1);
      expect(after[i], `tick ${i} after`).toBe(0);
    }
    // The ticks left after the climb are the ones in frame 1, plus frame 1's own, which the flank mongoose picks as the loop opens.
    expect(ticksAt(CUT.spa)).toEqual(after.map((k) => Math.round(k)));
    expect(ticksAt(0)).toEqual(ticksAt(END));
    expect(ticksAt(0)[6]).toBe(1);
    expect(ticksAt(GROOM_PICK + 0.1)[6]).toBe(0);
    expect(ticksAt(0).slice(0, 6)).toEqual(after.slice(0, 6).map((k) => Math.round(k)));
  });

  it('turns the mood with the picture: a blissful squint for the spa day (never shut), the look gold with a slow blink', () => {
    expect(hogLid(startOf(39) + 0.6)).toBeGreaterThan(hogLid(0));
    expect(hogLid(startOf(39) + 0.6)).toBeLessThan(0.8);
    expect(hogHappy(startOf(39))).toBe(1);
    expect(hogHappy(DOWN_AT - 0.1)).toBe(0);
    expect(goldAt(HAKUNA_AT + 0.3)).toBe(1);
    expect(lookAt(HAKUNA_AT + 0.5)).toBe(1);
    expect(blinkAt(RIGHT_AT + 0.12)).toBe(1);
    expect(goldAt(CUT.look - 0.01)).toBe(0);
  });

  it('cuts the voice into phrases that follow WORDS, highlighting the word being said', () => {
    expect(LINE_WORDS.reduce((s, n) => s + n, 0)).toBe(WORDS.length);
    expect(LINES.flatMap((l) => l.words)).toEqual(WORDS);
    for (const l of LINES) expect(l.words.length).toBeLessThanOrEqual(5);
    for (let i = HOOK_LINES + 1; i < LINES.length; i++) expect(LINES[i]!.from).toBeCloseTo(LINES[i - 1]!.to, 6);
    for (const w of WORDS.slice(LINE_WORDS.slice(0, HOOK_LINES).reduce((s, n) => s + n, 0))) {
      const now = captionAt(w.start / TEMPO + 0.01)!;
      expect(now.line.words[now.word]).toBe(w);
    }
    for (let i = 1; i < WORDS.length; i++) expect(WORDS[i]!.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.end);
    expect(startOf(0)).toBeGreaterThanOrEqual(0);
    expect(endOf(WORDS.length - 1)).toBeLessThan(LOOP_S);
    expect(HOOK_FROM).toBeGreaterThan(LAST_END - 0.1);
  });

  it('says only what the script says: no numbers, no gore', () => {
    const said = WORDS.map((w) => w.text).join(' ');
    expect(said).toBe(
      'The REAL Timon and Pumbaa! Timon was a meerkat… and his cousins, banded MONGOOSES, live in Uganda. Warthogs walk right up to them… and flop DOWN! '
      + 'Then the mongooses climb on and pick off the ticks. He gets a spa day. They get a snack. Hakuna matata, right? Because Uganda really has',
    );
    expect(/\d/.test(said)).toBe(false);
    for (const word of ['blood', 'bite', 'dead', 'parasite']) expect(said.toLowerCase()).not.toContain(word);
  });

  it('keeps every caption between y 270 and 1250, and the credit in every frame below them', () => {
    const top = (baseline: number, size: number): number => baseline - size * 0.8;
    const bottom = (baseline: number, size: number): number => baseline + size * 0.3;
    expect(top(TEXT.hook.y, TEXT.hook.size)).toBeGreaterThan(270);
    expect(bottom(TEXT.hook.y + (HOOK_LINES - 1) * TEXT.hook.gap, TEXT.hook.size)).toBeLessThan(1250);
    expect(top(TEXT.line.y, TEXT.line.size)).toBeGreaterThan(270);
    expect(bottom(TEXT.line.y, TEXT.line.size)).toBeLessThan(1250);
    expect(CREDIT.text).toBe('InkSnake · 16bit.ink');
    expect(CREDIT.alpha).toBeGreaterThan(0);
    expect(CREDIT.y).toBeGreaterThan(1300);
  });

  it('plays every sound inside the loop, quietly under the voice, and lifts only whole quiet lines', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
      expect(s.gain).toBeLessThanOrEqual(0.7);
    }
    for (const l of VOICE_LIFT) {
      expect(l.to).toBeGreaterThan(l.from);
      expect(l.db).toBeLessThanOrEqual(3);
    }
  });
});
