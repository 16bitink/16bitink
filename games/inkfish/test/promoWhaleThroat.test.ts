import { describe, expect, it } from 'vitest';
import { OUT_GAIN, VOICE_GAIN } from '../dev/promo/whalethroat/audio';
import { captionAt, CREDIT, KEY_WORDS, LINES, SOUNDS, TAG, TEXT } from '../dev/promo/whalethroat/script';
import {
  AT, beamAt, bobAt, boilAt, BOIL_STEPS, bonkAt, CROWD, CUTS, equalsAt, fingerAt, FRAME1, handAt, holeAt, LOOP_S, lungePoseAt, moodAt, PRAYER, pouchAt,
  ringAt, said, sceneAt, spermAt, swallowAt, tagAt, wrap, YOU,
} from '../dev/promo/whalethroat/story';
import { TEMPO, WORDS } from '../dev/promo/whalethroat/words';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';

const END = LOOP_S - 1e-7;
const FRAME = 1 / 30;

describe('promo short: a blue whale could never swallow you (narrated)', () => {
  it('loops: the shot, the camera, the crowd and the light at the loop point equal their start', () => {
    expect(wrap(END)).toBeCloseTo(LOOP_S, 5);
    expect(sceneAt(0)).toBe('hook');
    expect(sceneAt(END)).toBe('pray');
    const [c0, c1] = [lungePoseAt(0), lungePoseAt(END)];
    for (const k of ['sx', 'sy', 'rot', 'k'] as const) expect(c1[k], k).toBeCloseTo(c0[k], 3);
    expect(c1.at.x).toBeCloseTo(c0.at.x, 2);
    expect(c1.at.y).toBeCloseTo(c0.at.y, 2);
    expect(c0.k).toBeCloseTo(FRAME1.k, 3);
    for (const s of CROWD) {
      const [b0, b1] = [bobAt(s, 0), bobAt(s, END)];
      expect(b1.dx).toBeCloseTo(b0.dx, 3);
      expect(b1.dy).toBeCloseTo(b0.dy, 3);
    }
    const [m0, m1] = [moodAt(0), moodAt(END)];
    for (const k of ['warm', 'cool', 'dark', 'flash', 'wry'] as const) expect(m1[k], k).toBeCloseTo(m0[k], 3);
    expect(pouchAt(0)).toBe(1);
    expect(handAt(0) + handAt(END)).toBe(0);
  });

  it('eases into the seam: the camera barely moves over the last and first frames', () => {
    for (const t of [END - FRAME, FRAME]) {
      const a = lungePoseAt(t);
      const b = lungePoseAt(t + FRAME);
      expect(Math.abs(a.k - b.k), `t=${t}`).toBeLessThan(0.004);
      expect(Math.abs(a.sx - b.sx) + Math.abs(a.sy - b.sy), `t=${t}`).toBeLessThan(3);
    }
  });

  it('opens on frame 1: the ballooned blue whale with a crowd of people in its mouth, nothing written but the caption', () => {
    expect(CROWD.length).toBeGreaterThanOrEqual(10);
    expect(new Set(CROWD.map((s) => s.key)).size).toBe(CROWD.length);
    expect(CROWD.some((s) => s.key === YOU)).toBe(true);
    expect(CROWD.some((s) => s.key === PRAYER)).toBe(true);
    for (const t of [0, 0.3, 1, 2]) {
      expect(sceneAt(t)).toBe('hook');
      expect(pouchAt(t)).toBe(1);
      expect(tagAt(t).alpha + handAt(t) + ringAt(t) + equalsAt(t)).toBe(0);
    }
    expect(FRAME1.k).toBeGreaterThan(1.4);
    expect(captionAt(0.3)!.line.words[0]!.text).toBe('THIS');
  });

  it('puts every noun on screen as it is said', () => {
    // "NEVER swallow you": the hand points at "you".
    expect(handAt(AT.you)).toBe(1);
    expect(handAt(AT.never - 0.2)).toBe(0);
    // "One gulp of a blue whale … eighty tons of water and krill": the whole whale, the pouch filling, the krill going in, the tag.
    expect(sceneAt(AT.gulp)).toBe('gulp');
    expect(pouchAt(CUTS.gulp + 0.01)).toBeLessThan(0.5);
    expect(pouchAt(AT.water)).toBe(1);
    expect(swallowAt(AT.gulp)).toBeLessThan(0.2);
    expect(swallowAt(AT.krill)).toBeLessThan(1);
    expect(tagAt(AT.eighty - 0.1).alpha).toBe(0);
    expect(tagAt(AT.tons).alpha).toBe(1);
    expect(TAG.main).toContain('80 tonnes');
    expect(TAG.sub).toBe('88 US tons');
    // "about as heavy as the whale itself!": the balance swings, then settles level with "=".
    expect(sceneAt(AT.heavy)).toBe('scale');
    expect(Math.abs(beamAt(AT.itself + 0.1))).toBeLessThan(0.01);
    expect(equalsAt(AT.itself + 0.2)).toBe(1);
    // "But the throat behind it? Tiny.": the throat ringed, it shrinks, the diver bonks into it.
    expect(sceneAt(AT.throat)).toBe('throat');
    expect(ringAt(AT.throat + 0.5)).toBe(1);
    expect(holeAt(AT.tiny + 0.3)).toBeLessThan(holeAt(AT.throat));
    expect(bonkAt(AT.tiny + 0.06).squash).toBeGreaterThan(0.5);
    expect(bonkAt(AT.behind).x).toBeGreaterThan(100);
    // "krill the size of your finger": the krill, then the finger, then the end marks.
    expect(sceneAt(AT.krill2)).toBe('finger');
    expect(fingerAt(AT.krill2 + 0.25).krill).toBe(1);
    expect(fingerAt(AT.finger).hand).toBe(1);
    expect(fingerAt(AT.finger + 0.3).marks).toBe(1);
    // "Only ONE whale has a throat big enough for a person… the sperm whale!": dark, the ring, the diver, the flash.
    expect(sceneAt(AT.ONE)).toBe('sperm');
    expect(moodAt(AT.ONE).dark).toBeGreaterThan(0.3);
    expect(spermAt(AT.throat2 + 0.5).ring).toBe(1);
    expect(spermAt(AT.person + 0.3).diver).toBe(1);
    expect(spermAt(AT.sperm + 0.02).flash).toBeGreaterThan(0.6);
    expect(moodAt(AT.spermWhale + 0.3).dark).toBeLessThan(0.05);
    // "So if you ever end up in a whale's mouth… pray it's": back in the blue whale's mouth, close on the prayer.
    expect(sceneAt(AT.whales)).toBe('pray');
    expect(lungePoseAt(AT.so).k).toBeGreaterThan(FRAME1.k * 1.4);
  });

  it('cuts on single frames, in the order the story is told', () => {
    const order = [CUTS.gulp, CUTS.scale, CUTS.throat, CUTS.finger, CUTS.sperm, CUTS.pray];
    const scenes = ['gulp', 'scale', 'throat', 'finger', 'sperm', 'pray'];
    for (let i = 1; i < order.length; i++) expect(order[i]!).toBeGreaterThan(order[i - 1]!);
    order.forEach((t, i) => {
      expect(sceneAt(t + 1e-6)).toBe(scenes[i]);
      expect(sceneAt(t - 1e-6)).not.toBe(scenes[i]);
    });
    expect(CUTS.gulp).toBeGreaterThan(said('you.'));
    expect(CUTS.pray).toBeGreaterThan(said('whale!'));
  });

  it('finishes the voice just before the loop point, so the next loop finishes its sentence', () => {
    const last = WORDS[WORDS.length - 1]!;
    expect(last.text).toBe("it's");
    expect(WORDS[0]!.text).toBe('THIS');
    expect(LOOP_S - last.end / TEMPO).toBeGreaterThanOrEqual(0.2);
    expect(LOOP_S - last.end / TEMPO + WORDS[0]!.start / TEMPO).toBeLessThan(0.7);
  });

  it('never gives a throat size, and shows the tonnage in both systems', () => {
    const spoken = WORDS.map((w) => w.text.toLowerCase()).join(' ');
    expect(spoken).not.toMatch(/inch|beach ball|grapefruit/);
    expect(`${TAG.main} ${TAG.sub}`).toMatch(/tonnes.*US tons/);
  });

  it('captions every spoken word in short phrases, the right one at each moment', () => {
    expect(LINES.flatMap((l) => l.words)).toEqual(WORDS);
    for (const l of LINES) {
      expect(l.words.length).toBeLessThanOrEqual(4);
      expect(l.words.map((w) => w.text).join(' ').length).toBeLessThanOrEqual(19);
    }
    for (const w of WORDS) {
      const now = captionAt(w.start / TEMPO + 0.01)!;
      expect(now.line.words[now.word]).toBe(w);
    }
    for (let t = 0; t < LOOP_S; t += FRAME) expect(captionAt(t), `t=${t}`).not.toBeNull();
    for (const k of KEY_WORDS) expect(WORDS.some((w) => w.text === k), k).toBe(true);
  });

  it('keeps every text line inside the area the apps leave clear (y 270 to 1250); the credit small under the caption', () => {
    for (const [name, line] of Object.entries(TEXT)) {
      expect(line.y, name).toBeGreaterThanOrEqual(270);
      expect(line.y, name).toBeLessThanOrEqual(1250);
      expect(line.y - line.size * 0.82, name).toBeGreaterThanOrEqual(270);
    }
    expect(CREDIT.size).toBeLessThanOrEqual(48);
    expect(CREDIT.y).toBeGreaterThan(TEXT.caption.y);
    expect(CREDIT.text).toBe('InkFish · 16bit.ink');
  });

  it('lasts a whole number of video frames and line-boil cycles, with every word and sound inside the loop', () => {
    expect(LOOP_S % 1.5).toBeCloseTo(0, 9);
    expect(Math.abs(Math.round(LOOP_S * 30) - LOOP_S * 30)).toBeLessThan(1e-6);
    expect(BOIL_STEPS % BOIL_FRAMES).toBe(0);
    expect(BOIL_STEPS / LOOP_S).toBe(BOIL_FPS);
    expect(boilAt(0)).toBe(0);
    for (let i = 1; i < WORDS.length; i++) expect(WORDS[i]!.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.end);
    for (const w of WORDS) {
      expect(w.start / TEMPO).toBeGreaterThanOrEqual(0);
      expect(w.end / TEMPO).toBeLessThan(LOOP_S);
    }
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
      expect(s.gain).toBeLessThanOrEqual(0.12);
    }
    expect(VOICE_GAIN * OUT_GAIN).toBeLessThan(1);
  });

  it('changes the sound with the mood: a lunge for the gulp, a ding as the beam settles, a bonk, a boom for the sperm whale', () => {
    expect(SOUNDS.some((s) => s.id === 'lunge' && s.t >= CUTS.gulp && s.t < AT.gulp)).toBe(true);
    expect(SOUNDS.filter((s) => s.id === 'eat' && s.t > AT.gulp && s.t <= AT.tons).length).toBeGreaterThanOrEqual(8);
    expect(SOUNDS.some((s) => s.id === 'win' && Math.abs(s.t - AT.itself) < 0.2)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'smash' && Math.abs(s.t - AT.tiny) < 0.1)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'boom' && Math.abs(s.t - AT.sperm) < 0.1)).toBe(true);
  });
});
