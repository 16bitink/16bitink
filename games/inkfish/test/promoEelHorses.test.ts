import { describe, expect, it } from 'vitest';
import { resample } from '../dev/promo/monkseal/art/eel';
import { LEVELS } from '../dev/promo/eelhorses/audio';
import { captionAt, CREDIT, LINES, SOUNDS, TEXT } from '../dev/promo/eelhorses/script';
import {
  ATTACKED_AT, attackAt, BOIL_STEPS, EELS_POOL_AT, boilAt, CHIN, CREDIT_ALPHA, DRIVE_AT, EEL_W, EELS_AT, EXPLORER_AT, explorerAt, FISHERMEN_AT, FILMED_AT, HOOK_HORSE, HOOK_WATER, hookAt, labAt, LEAPING_AT, LOOP_S,
  PLATE, SCENE_IDS, sceneAlpha, SHOCK_AT, SHOCKS, SO_AT, STARTS, TALL_AT, taleAt, THE_EELS_AT, TWO_AT, wrap, YEARS_AT,
} from '../dev/promo/eelhorses/story';
import { TEMPO, WORDS } from '../dev/promo/eelhorses/words';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';

const END = LOOP_S - 1e-7;
const FRAME = 1 / 30;

describe('promo short: electric eels vs a herd of horses (narrated)', () => {
  it('loops: every clocked value at the loop point equals its value at the start', () => {
    expect(wrap(END)).toBeCloseTo(LOOP_S, 5);
    const [a, b] = [hookAt(0), hookAt(END)];
    expect(b.zoom).toBeCloseTo(a.zoom, 3);
    expect(b.zap).toBeCloseTo(a.zap, 2);
    expect(b.startle).toBeCloseTo(a.startle, 3);
    a.eel.forEach((p, i) => {
      expect(b.eel[i]!.x).toBeCloseTo(p.x, 1);
      expect(b.eel[i]!.y).toBeCloseTo(p.y, 1);
    });
    for (const id of SCENE_IDS) expect(sceneAlpha(id, END), id).toBeCloseTo(sceneAlpha(id, 0), 4);
  });

  it('never jumps: the hook and the scene fades move smoothly frame to frame and across the loop point', () => {
    for (let t = -FRAME; t < LOOP_S; t += FRAME) {
      const [a, b] = [wrap(t), wrap(t + FRAME)];
      if (sceneAlpha('hook', a) > 0 && sceneAlpha('hook', b) > 0) {
        const [ha, hb] = [hookAt(a), hookAt(b)];
        expect(Math.abs(hb.zoom - ha.zoom), `zoom t=${t}`).toBeLessThan(0.005);
        ha.eel.forEach((p, i) => expect(Math.hypot(hb.eel[i]!.x - p.x, hb.eel[i]!.y - p.y), `eel t=${t}`).toBeLessThan(8));
      }
      for (const id of SCENE_IDS) expect(sceneAlpha(id, b) - sceneAlpha(id, a), id).toBeLessThan(0.4);
    }
  });

  it('opens on the hook: one big eel rearing out of the pool, its chin on the horse\'s leg at the surface, arcs crackling', () => {
    expect(sceneAlpha('hook', 0.3)).toBe(1);
    for (const id of SCENE_IDS.filter((x) => x !== 'hook')) expect(sceneAlpha(id, 0.3), id).toBe(0);
    const h = hookAt(0.3);
    expect(h.zap).toBeGreaterThan(0.5);
    // The snout at the chin on the leg, just above the water; the body rises out of the water and arches over it.
    const head = h.eel[0]!;
    expect(Math.hypot(head.x - CHIN.x, head.y - CHIN.y)).toBeLessThan(20);
    expect(HOOK_WATER - CHIN.y).toBeGreaterThan(60);
    expect(HOOK_WATER - CHIN.y).toBeLessThan(180);
    expect(h.eel[h.eel.length - 1]!.y).toBeGreaterThan(HOOK_WATER);
    expect(Math.min(...h.eel.map((p) => p.y))).toBeLessThan(CHIN.y);
    // The chin is on the near foreleg's front edge (local x ~47 at the forearm), under the water's surface on the leg.
    expect(Math.abs((CHIN.x - HOOK_HORSE.x) / HOOK_HORSE.scale - 49)).toBeLessThan(6);
    // Big: the eel and its coils fill well over half the frame's width.
    const xs = h.eel.map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs) + EEL_W).toBeGreaterThan(0.55 * 1080);
    expect(resample(h.eel, 40)[40]!.s).toBeGreaterThan(4 * EEL_W);
    // The hook line is up and readable from frame 1, its first word lit.
    expect(captionAt(0)!.line).toBe(LINES[0]);
    expect(captionAt(0)!.word).toBe(0);
  });

  it('comes back to frame 1 for the seam', () => {
    expect(sceneAlpha('hook', STARTS.hook - 0.01)).toBe(0);
    expect(sceneAlpha('hook', LOOP_S - 0.1)).toBe(1);
    expect(STARTS.hook).toBeLessThan(SO_AT);
  });

  it('puts every noun on screen as it is said', () => {
    // "electric EELS": more eels come up.
    expect(hookAt(EELS_AT - 0.3).more).toBe(0);
    expect(hookAt(EELS_AT + 0.2).more).toBe(1);
    // "the explorer": he steps in; "fishermen": they stand up; "drive them into the pool": the horses wade in.
    expect(explorerAt(EXPLORER_AT - 0.35).explorer).toBe(0);
    expect(explorerAt(EXPLORER_AT + 0.4).explorer).toBe(1);
    expect(explorerAt(FISHERMEN_AT - 0.25).fishermen).toBe(0);
    expect(explorerAt(FISHERMEN_AT + 0.2).fishermen).toBe(1);
    expect(explorerAt(DRIVE_AT - 0.15).drive).toBe(0);
    expect(explorerAt(DRIVE_AT + 0.6).drive).toBeGreaterThan(0.3);
    expect(explorerAt(EELS_POOL_AT - 0.15).backs).toBe(0);
    expect(explorerAt(EELS_POOL_AT + 0.3).backs).toBe(1);
    // "The eels didn't flee… they ATTACKED, shocking again and again!": still, then up, a flash a word.
    expect(sceneAlpha('attack', THE_EELS_AT + 0.15)).toBe(1);
    expect(attackAt(THE_EELS_AT + 0.3).rise).toBe(0);
    expect(attackAt(THE_EELS_AT + 0.3).zap).toBe(0);
    expect(attackAt(ATTACKED_AT + 0.3).rise).toBe(1);
    for (const at of SHOCKS) expect(attackAt(at + 0.02).zap).toBeGreaterThan(0.6);
    // "Two horses drowned": its own dim scene.
    expect(sceneAlpha('drowned', TWO_AT + 0.1)).toBe(1);
    // "two hundred years": the pages riffle; "a tall tale": the "?" stamp.
    expect(taleAt(YEARS_AT - 0.2).riffle).toBeGreaterThan(0);
    expect(taleAt(TALL_AT - 0.2).stamp).toBe(0);
    expect(taleAt(TALL_AT + 0.15).stamp).toBe(1);
    // "a scientist filmed": the camera's light; "LEAPING": the eel's chin up on the prop; "shock!": arcs.
    expect(labAt(FILMED_AT - 0.15).rec).toBe(0);
    expect(labAt(FILMED_AT + 0.1).rec).toBe(1);
    expect(labAt(LEAPING_AT - 0.2).leap).toBe(0);
    const up = labAt(LEAPING_AT + 0.35);
    expect(up.leap).toBe(1);
    expect(Math.hypot(up.eel[0]!.x - (PLATE.x - 34), up.eel[0]!.y - (PLATE.y - 30))).toBeLessThan(30);
    expect(labAt(SHOCK_AT + 0.02).zap).toBeGreaterThan(0.6);
  });

  it('shows the credit, small, in every frame', () => {
    expect(CREDIT.text).toBe('InkFish · 16bit.ink');
    expect(CREDIT_ALPHA).toBeGreaterThan(0.5);
    expect(CREDIT.size).toBeLessThanOrEqual(48);
    expect(CREDIT.y).toBeGreaterThan(HOOK_WATER + 40);
  });

  it('finishes the voice just before the loop point, so the next loop finishes its sentence', () => {
    const last = WORDS[WORDS.length - 1]!;
    expect(last.text).toBe('was');
    expect(WORDS[0]!.text).toBe('Thirty');
    expect(LOOP_S - last.end).toBeGreaterThanOrEqual(0.2);
    expect(LOOP_S - last.end).toBeLessThan(0.45);
    expect(TEMPO).toBeGreaterThanOrEqual(1.03);
    expect(TEMPO).toBeLessThanOrEqual(1.25);
    for (let i = 1; i < WORDS.length; i++) expect(WORDS[i]!.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.end - 1e-9);
  });

  it('captions every spoken word, in short phrases, the right one at each moment', () => {
    expect(LINES.flatMap((l) => l.words)).toEqual(WORDS);
    for (const l of LINES) {
      expect(l.words.length).toBeGreaterThanOrEqual(2);
      expect(l.words.length).toBeLessThanOrEqual(5);
      expect(l.rows.length).toBeLessThanOrEqual(2);
      for (const row of l.rows) expect(row.map((w) => w.text).join(' ').length).toBeLessThanOrEqual(25);
    }
    for (const w of WORDS) {
      const now = captionAt(w.start + 0.01)!;
      expect(now.line.words[now.word]).toBe(w);
    }
    for (let t = 0; t < LOOP_S; t += FRAME) expect(captionAt(t), `t=${t}`).not.toBeNull();
  });

  it('keeps every text line inside the area the apps leave clear (y 270 to 1250), the credit just under it', () => {
    for (const [name, line] of Object.entries(TEXT)) {
      expect(line.y, name).toBeLessThanOrEqual(1250);
      expect(line.y - line.size * 0.78, name).toBeGreaterThanOrEqual(270);
    }
    // The horse's head thrown up (its ears' tips ~450 units over the chest) stays under the captions.
    expect(HOOK_HORSE.y - 450 * HOOK_HORSE.scale).toBeGreaterThan(TEXT.caption.y + 30);
  });

  it('lasts a whole number of video frames and line-boil cycles (a multiple of 1.5 s), with every sound inside the loop', () => {
    expect(Math.abs(LOOP_S / 1.5 - Math.round(LOOP_S / 1.5))).toBeLessThan(1e-9);
    expect(BOIL_STEPS % BOIL_FRAMES).toBe(0);
    expect(BOIL_STEPS / LOOP_S).toBe(BOIL_FPS);
    expect(boilAt(0)).toBe(0);
    for (const s of SOUNDS) {
      expect(s.t, s.id).toBeGreaterThanOrEqual(0);
      expect(s.t, s.id).toBeLessThan(LOOP_S);
    }
  });

  it('changes the sound with the mood: a zap a shock, a hush for the drowned, a stamp for the tale', () => {
    for (const at of [ATTACKED_AT + 0.1, ...SHOCKS, SHOCK_AT]) expect(SOUNDS.some((s) => s.id === 'zap' && Math.abs(s.t - at) < 0.05)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'clang' && Math.abs(s.t - TALL_AT) < 0.05)).toBe(true);
    for (const s of SOUNDS.filter((c) => c.t >= TWO_AT && c.t < STARTS.tale)) expect(s.gain, `${s.id} at ${s.t}`).toBeLessThanOrEqual(0.06);
    // The quiet line is lifted towards the take's level, the others nudged.
    const sad = LEVELS.find((l) => l.from === TWO_AT)!;
    expect(sad.db).toBeGreaterThanOrEqual(3);
    for (const l of LEVELS) expect(Math.abs(l.db)).toBeLessThanOrEqual(5);
  });
});
