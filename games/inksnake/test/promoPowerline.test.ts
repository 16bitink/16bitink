import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { BIRD_K, HEAD_S, PATH, pathAt, PERCH, POLE, WIRE_A, wireY } from '../dev/promo/powerline/geometry';
import {
  arcAt, birdAt, camAt, captionAt, countAt, CREDIT, CUT, endOf, fallAt, flashAt, GUAM_WORD, headLiftAt, headS, HOOK_FROM, SCENE_DROP, silhouetteAt, hookAlpha, houseLight, LAST_END, LINE_WORDS, LINES, LOOP_S,
  oneWireAt, poleGlowAt, pulsesAt, runAt, sceneAt, snakeShown, SOUNDS, startOf, stateAt, SYNTHS, TEXT, tongueAt, VOICE_LIFT, wrap, yearsShown, ZAP_AT,
} from '../dev/promo/powerline/story';
import { TEMPO, WORDS } from '../dev/promo/powerline/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);
const text = (i: number): string => LINES[i]!.words.map((w) => w.text).join(' ');
/** Where the snout is for a head joined at arc length s (as render.ts places it). */
const snout = (s: number): { x: number; y: number } => {
  const a = pathAt(s);
  const b = pathAt(s + 12);
  const len = Math.hypot(a.x - b.x, a.y - b.y);
  return { x: a.x + ((a.x - b.x) / len) * 200, y: a.y + ((a.y - b.y) / len) * 200 };
};

describe('promo short: a python on a power pole reaches for a bird and gets zapped (narrated, InkSnake)', () => {
  it('is 22.5 s, a multiple of 1.5 s, and the voice ends about 0.3 s before the loop point', () => {
    expect(LOOP_S).toBe(22.5);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(TEMPO).toBe(1);
    expect(WORDS[WORDS.length - 1]!.text).toBe('when');
    expect(LOOP_S - LAST_END).toBeGreaterThan(0.25);
    expect(LOOP_S - LAST_END).toBeLessThan(0.45);
    for (let i = 1; i < WORDS.length; i++) expect(WORDS[i]!.start, WORDS[i]!.text).toBeGreaterThanOrEqual(WORDS[i - 1]!.start);
  });

  it('loops: the state at t = 0 equals the state at t = LOOP_S, and runs smoothly into it', () => {
    const [start, end] = [stateAt(0), stateAt(END)];
    expect(Object.keys(end)).toEqual(Object.keys(start));
    for (const key of Object.keys(start)) expect(end[key], key).toBeCloseTo(start[key]!, 2);
    expect(stateAt(LOOP_S)).toEqual(stateAt(0));
    expect(sceneAt(0)).toBe('pole');
    expect(sceneAt(END)).toBe('pole');
    // The climb's last frames move the head as frame 1's do: no jump at the seam.
    const step = Math.abs(headS(0) - headS(LOOP_S - FRAME));
    expect(step).toBeLessThan(3);
    expect(Math.abs(headS(FRAME) - headS(0))).toBeLessThan(3);
    for (const t of FRAMES) {
      if (sceneAt(t) !== 'pole' || sceneAt(t + FRAME) !== 'pole' || Math.abs(t + FRAME - CUT.back) < FRAME) continue;
      expect(Math.abs(headS(t + FRAME) - headS(t)), `head at ${t}`).toBeLessThan(25);
      expect(Math.abs(camAt(t + FRAME).zoom - camAt(t).zoom), `zoom at ${t}`).toBeLessThan(0.01);
    }
  });

  it('frame 1: the snake already climbing, its head below the wire and about a head-length from the bird', () => {
    expect(headS(FRAME)).toBeLessThan(headS(0));
    const tip = snout(HEAD_S.hook);
    expect(tip.y).toBeGreaterThan(wireY(WIRE_A, tip.x) + 30);
    // The bird is big (about 350 px bill to tail) and about a head-length (240 px) from the snout, which points at it.
    expect(135 * BIRD_K).toBeGreaterThan(330);
    expect(135 * BIRD_K).toBeLessThan(380);
    expect(PERCH.x + 80 * BIRD_K).toBeLessThan(1075);
    const bird = { x: PERCH.x + 4 * BIRD_K, y: PERCH.y - 37 * BIRD_K };
    const join = pathAt(HEAD_S.hook);
    const aim = Math.atan2(join.y - pathAt(HEAD_S.hook + 12).y, join.x - pathAt(HEAD_S.hook + 12).x) - headLiftAt(0);
    const lifted = { x: join.x + Math.cos(aim) * 200, y: join.y + Math.sin(aim) * 200 };
    const gap = Math.hypot(bird.x - lifted.x, bird.y - lifted.y);
    expect(gap).toBeGreaterThan(200);
    expect(gap).toBeLessThan(300);
    expect(Math.abs(Math.atan2(bird.y - lifted.y, bird.x - lifted.x) - aim)).toBeLessThan(0.15);
    // On screen (the wide shot drops the world SCENE_DROP px): the bird's head clears the hook's second line.
    expect(PERCH.y - 84 * BIRD_K + SCENE_DROP).toBeGreaterThan(TEXT.hook.y + TEXT.hook.gap + 60);
    expect(tip.y + SCENE_DROP).toBeLessThan(1100);
    expect(POLE.x).toBeGreaterThan(250);
    expect(hookAlpha(0)).toBe(1);
    expect([text(0), text(1)]).toEqual(['A python climbs a power pole…', 'for ONE tiny bird!']);
    expect(flashAt(0)).toBe(0);
    expect(fallAt(0)).toBe(0);
  });

  it('the body wraps the pole: the path runs round it in front and behind, more than twice', () => {
    const fronts = PATH.filter((p) => p.front).length;
    const backs = PATH.filter((p) => !p.front).length;
    expect(fronts).toBeGreaterThan(0);
    expect(backs).toBeGreaterThan(fronts * 0.5);
    let crossings = 0;
    for (let i = 1; i < PATH.length; i++) if (PATH[i]!.front !== PATH[i - 1]!.front) crossings++;
    expect(crossings).toBeGreaterThanOrEqual(5);
  });

  it('cuts to each beat just before its first word, in story order, back to the pole for the loop', () => {
    expect(sceneAt(startOf(10))).toBe('close');
    expect(sceneAt(startOf(15))).toBe('close');
    expect(sceneAt(ZAP_AT)).toBe('zap');
    expect(sceneAt(startOf(18))).toBe('wire');
    expect(sceneAt(startOf(30))).toBe('replay');
    expect(sceneAt(startOf(41))).toBe('guam');
    expect(sceneAt(startOf(53))).toBe('look');
    expect(sceneAt(startOf(61))).toBe('pole');
    const cuts = Object.values(CUT);
    for (let i = 1; i < cuts.length; i++) expect(cuts[i]!).toBeGreaterThan(cuts[i - 1]!);
  });

  it('creeps closer, touches the wire on "ZAP!", flashes, and the snake drops out of frame (never shown after)', () => {
    expect(headS(CUT.zap - 0.05)).toBeLessThan(headS(startOf(15)));
    expect(tongueAt(startOf(15) + 0.25)).toBeGreaterThan(0.9);
    const tip = snout(HEAD_S.zap);
    expect(Math.abs(tip.y - wireY(WIRE_A, tip.x))).toBeLessThan(WIRE_A.r + 12);
    expect(arcAt(ZAP_AT + 0.06)).toBeGreaterThan(0.8);
    expect(flashAt(ZAP_AT + 0.07)).toBeGreaterThan(0.7);
    expect(birdAt(ZAP_AT + 0.3).wings).toBeGreaterThan(0.9);
    expect(fallAt(CUT.wire - FRAME)).toBeGreaterThan(1920);
    // A grey shape only while the flash is white; colours back and out of frame within about 0.3 s.
    expect(silhouetteAt(ZAP_AT + 0.1)).toBeGreaterThan(0.9);
    expect(silhouetteAt(ZAP_AT + 0.25)).toBe(0);
    expect(flashAt(ZAP_AT + 0.42)).toBeLessThan(0.02);
    expect(fallAt(ZAP_AT + 0.36)).toBeGreaterThan(1200);
    for (const t of FRAMES) {
      const s = sceneAt(t);
      if (s === 'wire' || s === 'guam' || s === 'look') expect(snakeShown(t), `snake at ${t}`).toBe(false);
    }
    // The bird is back on its wire, calm, for the explanation.
    expect(birdAt(startOf(18) + 0.6).lift).toBeLessThan(1);
  });

  it('shows the current on the ONE wire, then the wire-to-pole path in the replay', () => {
    expect(pulsesAt(startOf(20)).length).toBeGreaterThan(0);
    expect(oneWireAt(startOf(22) + 0.15)).toBeGreaterThan(0.9);
    expect(runAt(startOf(33))).toBeLessThan(0.2);
    expect(runAt(startOf(38))).toBeGreaterThan(0.95);
    expect(poleGlowAt(startOf(38) + 0.45)).toBeGreaterThan(0.95);
  });

  it('Guam: lights going out on "power cuts", the counter to 1,600 on "hundred", "20 years" on "twenty"', () => {
    expect(countAt(startOf(46) - 0.2)).toBe(0);
    expect(countAt(endOf(47) + 0.05)).toBe(1600);
    expect(yearsShown(startOf(51) - 0.2)).toBe(0);
    expect(yearsShown(startOf(51) + 0.2)).toBe(1);
    expect(houseLight(startOf(48) + 0.3, 100)).toBeLessThan(0.05);
    expect(houseLight(startOf(43), 100)).toBe(1);
  });

  it('ends on the dry side-eye, then a new python climbs into frame 1', () => {
    expect(birdAt(startOf(55)).lid).toBeGreaterThan(0.35);
    expect(birdAt(startOf(55)).eye).toBeGreaterThan(0.9);
    expect(headS(CUT.back + 0.05)).toBeGreaterThan(HEAD_S.hook + 300);
    expect(headS(LOOP_S - 0.1)).toBeLessThan(HEAD_S.hook + 20);
  });

  it('keeps captions as phrases in the safe area, the hook back over the loop point', () => {
    expect(LINE_WORDS.reduce((s, n) => s + n, 0)).toBe(WORDS.length);
    for (const l of LINES.slice(2)) expect(l.words.length).toBeGreaterThanOrEqual(1);
    expect(LINES.filter((l) => l.words.length === 1).length).toBeLessThanOrEqual(1);
    for (const y of [TEXT.hook.y, TEXT.hook.y + TEXT.hook.gap, TEXT.line.y, CREDIT.y]) {
      expect(y - 90).toBeGreaterThan(270);
      expect(y).toBeLessThan(1250);
    }
    expect(captionAt(startOf(17) + 0.01)!.line.words[0]!.text).toBe('ZAP!');
    expect(HOOK_FROM).toBeGreaterThan(LAST_END - 0.1);
    expect(hookAlpha(LOOP_S - 0.02)).toBeGreaterThan(0.9);
    // No pole-scene line runs over the cut to Guam.
    expect(captionAt(CUT.guam - 0.01)!.line.to).toBeLessThanOrEqual(CUT.guam);
    expect(captionAt(CUT.guam + 0.01)!.line.words[0]).toBe(WORDS[GUAM_WORD]);
  });

  it('times sounds inside the loop and lifts the quiet line', () => {
    for (const s of SOUNDS) expect(s.t, s.id).toBeGreaterThanOrEqual(0);
    for (const s of SOUNDS) expect(s.t, s.id).toBeLessThan(LOOP_S);
    for (const s of SYNTHS) expect(s.t, s.id).toBeGreaterThanOrEqual(0);
    expect(SYNTHS.some((s) => s.id === 'crack' && Math.abs(s.t - ZAP_AT) < 0.05)).toBe(true);
    expect(VOICE_LIFT.length).toBeGreaterThan(0);
    expect(wrap(LOOP_S + 1)).toBeCloseTo(1, 9);
  });
});
