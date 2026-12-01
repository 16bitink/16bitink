import { describe, expect, it } from 'vitest';
import { BILL_LEN, headToOwn, jawToHead, ownToWorld } from '../dev/promo/pelican/rig';
import { captionAt, LINES, SOUNDS, TEXT } from '../dev/promo/pelicanpigeon/script';
import {
  AT, BOIL_STEPS, boilAt, camAt, clockAt, CUTS, featherAt, handAt, HOOK_CAM, LOOP_S, moodAt, pelicanAt, photographerAt, pigeonsAt, pouchPigeon,
  said, shadowAt, shotAt, STARERS, starerAt, TAKEN, wrap,
} from '../dev/promo/pelicanpigeon/story';
import { TEMPO, WORDS } from '../dev/promo/pelicanpigeon/words';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';

const END = LOOP_S - 1e-7;
const FRAME = 1 / 30;
const HEAD_KEYS = ['x', 'y', 'a', 'gape', 'sack', 'bulge', 'seeThrough', 'alarm', 'squint'] as const;

describe('promo short: a pelican swallowed a pigeon in London (narrated)', () => {
  it('loops: the shot, the camera, the pelican, the pigeon in its pouch and the mood at the loop point equal their start', () => {
    expect(wrap(END)).toBeCloseTo(LOOP_S, 5);
    expect(shotAt(0)).toBe('hook');
    expect(shotAt(END)).toBe('back');
    const [c0, c1] = [camAt(0), camAt(END)];
    for (const k of ['zoom', 'cx', 'cy'] as const) expect(c1[k], k).toBeCloseTo(c0[k], 2);
    const [p0, p1] = [pelicanAt(0), pelicanAt(END)];
    expect(p1.held).toBe(p0.held);
    for (const k of ['x', 'y', 'lean'] as const) expect(p1.pose[k], k).toBeCloseTo(p0.pose[k], 3);
    for (const k of HEAD_KEYS) expect(p1.pose.head[k], k).toBeCloseTo(p0.pose.head[k], 2);
    const [g0, g1] = [pouchPigeon(0, 1, 1), pouchPigeon(END, 1, 1)];
    for (const k of ['x', 'y', 'rot', 'wings'] as const) expect(g1[k]!, k).toBeCloseTo(g0[k]!, 2);
    const [m0, m1] = [moodAt(0), moodAt(END)];
    for (const k of ['drain', 'dark', 'warm', 'flash'] as const) expect(m1[k], k).toBeCloseTo(m0[k], 3);
    for (const f of [shadowAt, (t: number) => clockAt(t).alpha, (t: number) => handAt(t).in]) {
      expect(f(0)).toBe(0);
      expect(f(END)).toBeCloseTo(0, 3);
    }
  });

  it('never jumps inside a shot: the camera and the head move smoothly frame to frame', () => {
    for (let t = 0; t < LOOP_S - FRAME; t += FRAME) {
      if (shotAt(t) !== shotAt(t + FRAME)) continue;
      const [a, b] = [camAt(t), camAt(t + FRAME)];
      expect(Math.abs(b.zoom - a.zoom), `zoom t=${t}`).toBeLessThan(0.12);
      expect(Math.hypot(b.cx - a.cx, b.cy - a.cy), `cam t=${t}`).toBeLessThan(60);
      const [h, k] = [pelicanAt(t).pose.head, pelicanAt(t + FRAME).pose.head];
      expect(Math.hypot(k.x - h.x, k.y - h.y), `head t=${t}`).toBeLessThan(45);
      expect(Math.abs(k.a - h.a), `bill t=${t}`).toBeLessThan(0.35);
    }
  });

  it('opens on the hook: the pelican close, the pigeon held in its pouch between the jaws, nothing written but the caption', () => {
    for (const t of [0, 0.3, 1, 2, 3]) {
      expect(shotAt(t)).toBe('hook');
      const p = pelicanAt(t);
      expect(p.held, `t=${t}`).toBe(1);
      expect(p.pose.head.gape).toBeGreaterThan(0.2);
      expect(p.pose.head.sack).toBeGreaterThan(70);
      expect(pigeonsAt(t)).toHaveLength(0);
      expect(clockAt(t).alpha + handAt(t).in + shadowAt(t)).toBe(0);
    }
    // The bill and pouch (head to tip, about 400 world units) fill 60-85% or more of the frame.
    const p = pelicanAt(0.3).pose;
    const tip = ownToWorld(p, headToOwn(p.head, { x: BILL_LEN + 28, y: 0 }));
    const head = ownToWorld(p, headToOwn(p.head, { x: -34, y: 0 }));
    const width = Math.abs(head.x - tip.x) * camAt(0.3).zoom;
    expect(width / 1080).toBeGreaterThan(0.6);
    expect(width / 1080).toBeLessThan(0.98);
    expect(camAt(0.3).zoom).toBeGreaterThanOrEqual(HOOK_CAM.zoom);
    // The pigeon's head pokes up between the jaws (above the lower jaw, past the hinge, short of the tip).
    const g = pouchPigeon(0.3, 1, 1);
    expect(g.x).toBeGreaterThan(40);
    expect(g.x).toBeLessThan(BILL_LEN - 40);
    expect(captionAt(0.3)!.line.words.map((w) => w.text).join(' ')).toBe('A pelican');
  });

  it('is alive from the first frame: the pouch shifts with the pigeon in it', () => {
    let [lo, hi] = [Infinity, -Infinity];
    for (let t = 0; t < 3; t += FRAME) {
      lo = Math.min(lo, pelicanAt(t).pose.head.sack);
      hi = Math.max(hi, pelicanAt(t).pose.head.sack);
    }
    expect(hi - lo).toBeGreaterThan(2);
  });

  it('puts every noun on screen as it is said', () => {
    // "St James's Park, 2006": the wide park (the caption says the place and year; nothing else written).
    expect(shotAt(AT.park)).toBe('park');
    expect(pigeonsAt(AT.park).length).toBeGreaterThan(3);
    // "A photographer": walked in and standing on the path with the camera.
    expect(photographerAt(AT.photographer + 0.4).shown).toBe(true);
    expect(photographerAt(AT.photographer + 0.4).walk).toBe(0);
    expect(photographerAt(AT.watched + 0.1).flash).toBeGreaterThan(0.5);
    // "grab a pigeon": the taken pigeon on the ground before, in the pouch after.
    expect(pigeonsAt(AT.grab - 0.3).some((p) => p.x === TAKEN.x && p.y === TAKEN.y)).toBe(true);
    expect(pelicanAt(AT.grab - 0.3).held).toBe(0);
    expect(pelicanAt(AT.pigeon2 + 0.1).held).toBe(1);
    expect(pigeonsAt(AT.pigeon2 + 0.1).some((p) => p.x === TAKEN.x && p.y === TAKEN.y)).toBe(false);
    // "hold it in its pouch, for over TWENTY minutes": the clock, its minute hand past twenty, the light cool.
    expect(clockAt(AT.pouch).alpha).toBe(1);
    expect(clockAt(AT.minutes + 0.3).minutes).toBeGreaterThan(20);
    expect(clockAt(AT.hold - 0.2).minutes).toBe(0);
    expect(moodAt(AT.twenty).drain).toBeGreaterThan(0.3);
    expect(pelicanAt(AT.twenty).held).toBe(1);
    // "tipped its head back": the bill points up.
    expect(pelicanAt(AT.back + 0.1).pose.head.a).toBeLessThan(-0.8);
    expect(moodAt(AT.back).dark).toBeGreaterThan(0.6);
    // "GULP!": the bill shut, the pouch emptied, a lump in the neck.
    const gulp = pelicanAt(AT.gulp + 0.35);
    expect(gulp.held).toBe(0);
    expect(gulp.pose.head.gape).toBeLessThan(0.02);
    expect(gulp.lump).not.toBeNull();
    // "Gone.": the bill level and empty, one feather drifting down.
    const gone = pelicanAt(AT.gone + 0.35);
    expect(gone.held).toBe(0);
    expect(gone.lump).toBeNull();
    expect(Math.abs(gone.pose.head.a)).toBeLessThan(0.5);
    const [f0, f1] = [featherAt(AT.gone + 0.1)!, featherAt(AT.gone + 0.5)!];
    expect(f1.y).toBeGreaterThan(f0.y);
    // "Experts said…": the other pigeons stare at the pelican, facing it.
    expect(shotAt(AT.unheard)).toBe('experts');
    STARERS.forEach((p, i) => {
      expect(starerAt(AT.unheard, i)).toBe(1);
      expect(p.face).toBe(p.x < 640 ? 1 : -1);
    });
    // "if you feed the birds in London": the hand, crumbs falling, the flock gathering.
    expect(handAt(AT.birds).in).toBe(1);
    expect(handAt(AT.birds).fall).toBeGreaterThan(0);
    // "watch out": the pelican's shadow over them, their eyes wide.
    expect(shadowAt(AT.out + 0.05)).toBe(1);
    expect(pigeonsAt(AT.out + 0.2).every((p) => (p.alarm ?? 0) > 0.8)).toBe(true);
  });

  it('cuts back to frame 1 for the seam: the head rises with the pigeon after "because" begins', () => {
    expect(CUTS.back).toBeGreaterThan(said('out,'));
    expect(CUTS.back).toBeLessThan(LOOP_S - 0.5);
    expect(pelicanAt(CUTS.back + 0.01).held).toBe(1);
    expect(pelicanAt(CUTS.back + 0.01).pose.head.y).toBeGreaterThan(pelicanAt(0).pose.head.y);
  });

  it('finishes the voice just before the loop point, so the next loop finishes its sentence', () => {
    const last = WORDS[WORDS.length - 1]!;
    expect(last.text).toBe('because');
    expect(LOOP_S - last.end / TEMPO).toBeGreaterThanOrEqual(0.2);
    expect(LOOP_S - last.end / TEMPO + WORDS[0]!.start / TEMPO).toBeLessThan(0.6);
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
  });

  it('keeps every text line inside the area the apps leave clear (y 270 to 1250), the credit just under it', () => {
    for (const [name, line] of Object.entries(TEXT)) {
      if (name === 'credit') continue;
      expect(line.y, name).toBeLessThanOrEqual(1250);
      expect(line.y - line.size * 0.72, name).toBeGreaterThanOrEqual(270);
    }
    expect(TEXT.credit.size).toBeLessThan(TEXT.caption.size / 1.8);
    expect(TEXT.credit.y).toBeGreaterThan(TEXT.caption.y);
  });

  it('lasts a whole number of video frames and line-boil cycles, with every word and sound inside the loop', () => {
    expect(LOOP_S % 1.5).toBeCloseTo(0, 9);
    expect(Math.abs(Math.round(LOOP_S * 30) - LOOP_S * 30)).toBeLessThan(1e-6);
    expect(BOIL_STEPS % BOIL_FRAMES).toBe(0);
    expect(BOIL_STEPS / LOOP_S).toBe(BOIL_FPS);
    expect(boilAt(0)).toBe(0);
    expect(boilAt(END) % BOIL_FRAMES).toBe(BOIL_FRAMES - 1);
    for (const w of WORDS) {
      expect(w.start / TEMPO).toBeGreaterThanOrEqual(0);
      expect(w.end / TEMPO).toBeLessThan(LOOP_S);
      expect(w.end).toBeGreaterThan(w.start);
    }
    WORDS.slice(1).forEach((w, i) => expect(w.start, w.text).toBeGreaterThanOrEqual(WORDS[i]!.end));
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
  });

  it('runs the beats in the script\'s order', () => {
    const order = [CUTS.park, CUTS.photo, AT.grab, CUTS.hold, AT.then, AT.gulp, AT.gone, CUTS.experts, CUTS.feed, AT.watch, CUTS.back];
    order.slice(1).forEach((t, i) => expect(t).toBeGreaterThan(order[i]!));
  });

  it('changes the sound with the mood: the clock ticks over the hold, the gulp on "GULP!", a falling drop under the shadow', () => {
    expect(SOUNDS.filter((s) => s.id === 'click' && s.t > AT.and && s.t < AT.then).length).toBeGreaterThan(6);
    expect(SOUNDS.some((s) => s.id === 'suck' && Math.abs(s.t - AT.gulp) < 0.1)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'drop' && Math.abs(s.t - AT.watch) < 0.2)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'lunge' && Math.abs(s.t - AT.grab) < 0.4)).toBe(true);
  });

  it('keeps the pigeon in the bill between the jaws: the lower jaw\'s frame maps inside the head', () => {
    // The jaw frame's origin is the hinge, so a pigeon placed at positive x is past the hinge.
    const h = pelicanAt(0.3).pose.head;
    const hinge = jawToHead(h, { x: 0, y: 0 });
    const at = jawToHead(h, { x: pouchPigeon(0.3, 1, 1).x, y: 0 });
    expect(at.x).toBeGreaterThan(hinge.x);
  });
});
