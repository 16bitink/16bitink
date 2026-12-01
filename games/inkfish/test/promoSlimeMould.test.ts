import { describe, expect, it } from 'vitest';
import { creditAt, CREDIT, CREDIT_FROM } from '../dev/promo/slimemould/credit';
import { FANS, inSea, MOULD_TUBES, onLand, RAIL, SHARED, TOWNS, TUBES } from '../dev/promo/slimemould/map';
import { captionAt, HOOK_ROWS, HOOK_TO, hookAt, LINES, SOUNDS, TEXT } from '../dev/promo/slimemould/script';
import {
  AT, BOIL_STEPS, blobAt, CUTS, dialAt, dimAt, DONE, DROP_ORDER, flakeAt, ghostOverAt, ghostUnderAt, glintAt, growthAt, iconAt, ICONS, landAt, LOOP_S, MACRO_BRAIN,
  nightAt, reached, sceneAt, sceneFrom, tokyoLabelAt, trainAt, tweezersAt, TWEEZERS, wrap, zoomAt,
} from '../dev/promo/slimemould/story';
import { LOOP_S as WORDS_LOOP, TEMPO, WORDS } from '../dev/promo/slimemould/words';
import { BOIL_FPS } from '../src/art/textures';

const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

describe('promo short: this blob redrew Tokyo\'s train map (narrated, sells InkRoad)', () => {
  it('loops on a whole number of 1.5 s beats, frames and line-boil steps', () => {
    expect(LOOP_S).toBe(WORDS_LOOP);
    expect(LOOP_S).toBe(21);
    expect(LOOP_S % 1.5).toBe(0);
    expect(Number.isInteger(LOOP_S * 30)).toBe(true);
    expect(BOIL_STEPS).toBe(LOOP_S * BOIL_FPS);
    expect(TEMPO).toBeGreaterThan(1.03);
    expect(TEMPO).toBeLessThan(1.13);
  });

  it('loops seamlessly: the state at the loop point equals frame 1, and the last beat is frame 1 already', () => {
    expect(wrap(LOOP_S)).toBe(0);
    expect(sceneAt(LOOP_S)).toEqual(sceneAt(0));
    expect(captionAt(LOOP_S)).toEqual(captionAt(0));
    expect(hookAt(LOOP_S)).toBe(hookAt(0));
    expect(sceneAt(0).name).toBe('hook');
    expect(sceneAt(LOOP_S - 1e-6).name).toBe('again');
    for (const t of [LOOP_S - FRAME, LOOP_S - 0.4]) {
      expect(growthAt(t)).toEqual(growthAt(0));
      expect(zoomAt(t)).toBeCloseTo(zoomAt(0), 6);
      expect(ghostUnderAt(t)).toBe(ghostUnderAt(0));
      expect(ghostOverAt(t)).toBe(0);
      expect(dimAt(t)).toBe(0);
      expect(blobAt(t)).toBe(blobAt(0));
      for (const b of ICONS) expect(iconAt(b, t).alpha).toBe(0);
      TOWNS.forEach((_, i) => expect(flakeAt(i, t)).toEqual(flakeAt(i, 0)));
    }
  });

  it('opens on the picture: the whole network grown over the map, every flake linked, the rails a faint ghost underneath, nothing else', () => {
    for (const t of [0, 0.5, 2]) {
      expect(growthAt(t)).toEqual(DONE);
      expect(ghostUnderAt(t)).toBeGreaterThan(0.2);
      expect(ghostUnderAt(t)).toBeLessThan(0.5);
      expect(ghostOverAt(t)).toBe(0);
      expect(glintAt(t)).toBeNull();
      expect(trainAt(t)).toBeNull();
      expect(dialAt(t)).toBeNull();
      expect(tokyoLabelAt(t)).toBe(0);
      expect(dimAt(t)).toBe(0);
      expect(nightAt(t)).toBe(0);
      expect(tweezersAt(t)).toBeNull();
      expect(iconAt(MACRO_BRAIN, t).k).toBe(0);
      for (const b of ICONS) expect(iconAt(b, t).alpha).toBe(0);
      TOWNS.forEach((p, i) => expect(flakeAt(i, t)!.at).toEqual(p));
      expect(hookAt(t)).not.toBeNull();
      expect(captionAt(t)).toBeNull();
      expect(creditAt(t, LOOP_S)).toBe(0);
    }
    expect(HOOK_ROWS.flat().map((w) => w.text).join(' ')).toBe("This blob redrew Tokyo's TRAIN map!");
    // The mould spans about 60–85% of the frame's width.
    const xs = MOULD_TUBES.flatMap((t) => t.line.map((p) => p.x));
    const span = (Math.max(...xs) - Math.min(...xs)) / 1080;
    expect(span).toBeGreaterThan(0.6);
    expect(span).toBeLessThan(0.86);
  });

  it('keeps the map honest: towns on land, rails and tubes never over the sea, every town linked, most links shared', () => {
    expect(TOWNS).toHaveLength(36);
    for (const p of TOWNS) expect(inSea(p)).toBe(false);
    for (const [a, b] of RAIL) expect(onLand(TOWNS[a]!, TOWNS[b]!), `rail ${a}-${b}`).toBe(true);
    for (const t of MOULD_TUBES) for (let i = 1; i < t.line.length; i++) expect(onLand(t.line[i - 1]!, t.line[i]!), `tube ${t.a}-${t.b}`).toBe(true);
    for (const links of [RAIL, TUBES]) TOWNS.forEach((_, i) => expect(links.some(([a, b]) => a === i || b === i), `town ${i}`).toBe(true));
    expect(SHARED.length / RAIL.length).toBeGreaterThan(0.9);
    expect(TUBES.length).not.toBe(SHARED.length);
    for (const f of FANS) expect(TOWNS[f.town]).toBeDefined();
  });

  it('cuts to each beat on its words, in order', () => {
    const on = (t: number): string => sceneAt(t).name;
    expect(on(AT.train)).toBe('hook');
    expect(on(AT.slime)).toBe('macro');
    expect(on(AT.cell)).toBe('macro');
    expect(on(AT.brain)).toBe('macro');
    expect(on(AT.scientists)).toBe('flakes');
    expect(on(AT.towns)).toBe('flakes');
    expect(on(AT.are)).toBe('flakes');
    expect(on(AT.day)).toBe('grow');
    expect(on(AT.all)).toBe('grow');
    expect(on(AT.network)).toBe('match');
    expect(on(AT.railway)).toBe('match');
    expect(on(AT.no2)).toBe('icons');
    expect(on(AT.coffee)).toBe('icons');
    expect(on(AT.and2)).toBe('again');
    for (let i = 1; i < CUTS.length; i++) expect(CUTS[i]!.from).toBeGreaterThan(CUTS[i - 1]!.from);
  });

  it('crosses out the brain on "No brain." in the macro shot', () => {
    expect(iconAt(MACRO_BRAIN, AT.no - 0.2).k).toBe(0);
    expect(iconAt(MACRO_BRAIN, AT.brain).k).toBeGreaterThan(0.5);
    expect(iconAt(MACRO_BRAIN, AT.brain + 0.4).cross).toBe(1);
    expect(iconAt(MACRO_BRAIN, sceneFrom('flakes') - 0.01).alpha).toBeGreaterThan(0.9);
  });

  it('sets the flakes down: Tokyo by the tweezers on "put", then one by one onto every town by "are"', () => {
    expect(DROP_ORDER[0]).toBe(0);
    expect(new Set(DROP_ORDER).size).toBe(36);
    expect(tweezersAt(AT.scientists)).not.toBeNull();
    expect(tweezersAt(TWEEZERS.out + 0.05)).toBeNull();
    const held = tweezersAt(TWEEZERS.set - 0.01)!;
    expect(Math.hypot(held.tip.x - TOWNS[0]!.x, held.tip.y - TOWNS[0]!.y)).toBeLessThan(12);
    expect(flakeAt(0, TWEEZERS.set + 0.05)!.at).toEqual(TOWNS[0]);
    for (let k = 1; k < DROP_ORDER.length; k++) {
      const town = DROP_ORDER[k]!;
      expect(landAt(town)).toBeGreaterThan(landAt(DROP_ORDER[k - 1]!));
      expect(landAt(town)).toBeGreaterThanOrEqual(AT.oat);
      expect(landAt(town)).toBeLessThan(AT.are + 0.2);
      expect(flakeAt(town, landAt(town) - 0.3)).toBeNull();
      expect(flakeAt(town, landAt(town) + 0.2)!.at).toEqual(TOWNS[town]);
    }
    expect(tokyoLabelAt(AT.tokyo + 0.2)).toBe(1);
    // Before anything grows, the mould is a blob at Tokyo only.
    expect(growthAt(AT.towns).front).toBe(0);
  });

  it('grows through a day out to every flake, then thins down to the network', () => {
    expect(dialAt(AT.day)!.alpha).toBe(1);
    expect(dialAt(AT.and + 0.05)!.turn).toBe(0);
    expect(dialAt(AT.all - 0.1)!.turn).toBe(1);
    expect(nightAt(AT.grew)).toBeGreaterThan(0.2);
    let last = -1;
    for (const t of FRAMES.filter((x) => sceneAt(x).name === 'grow')) {
      const g = growthAt(t);
      expect(g.front).toBeGreaterThanOrEqual(last);
      last = g.front;
    }
    for (const p of TOWNS) expect(reached(growthAt(AT.all), p)).toBe(1);
    expect(growthAt(AT.grew).thin).toBe(0);
    expect(growthAt(sceneFrom('match') - 0.01).thin).toBeCloseTo(1, 2);
    expect(growthAt(sceneFrom('match'))).toEqual(DONE);
  });

  it('lays the railway over the network, runs a train, and glints the shared lines on "REAL"', () => {
    expect(ghostOverAt(AT.network - 0.05)).toBe(0);
    expect(ghostOverAt(AT.efficient)).toBeGreaterThan(0.85);
    expect(trainAt(AT.efficient)).not.toBeNull();
    expect(glintAt(AT.real - 0.1)).toBeNull();
    expect(glintAt(AT.real + 0.1)).toBeGreaterThan(0);
    expect(ghostOverAt(AT.plan)).toBe(0);
  });

  it('crosses out a brain, a plan and a coffee, each on its word, and clears them before "And yet,"', () => {
    const words = [AT.no2, AT.plan, AT.coffee];
    ICONS.forEach((b, i) => {
      expect(iconAt(b, b.in - 0.01).k).toBe(0);
      expect(iconAt(b, words[i]!).k).toBeGreaterThan(0.5);
      expect(iconAt(b, b.cross - 0.01).cross).toBe(0);
      expect(iconAt(b, b.cross + 0.3).cross).toBe(1);
    });
    expect(dimAt(AT.plan)).toBeGreaterThan(0.5);
    for (const b of ICONS) expect(iconAt(b, AT.yet).alpha).toBe(0);
    expect(dimAt(AT.yet)).toBe(0);
  });

  it('times the words inside the loop, ending at least 0.2 s before it', () => {
    for (let i = 1; i < WORDS.length; i++) expect(WORDS[i]!.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.end - 1e-6);
    for (const w of WORDS) expect(w.end).toBeGreaterThan(w.start);
    expect(WORDS[0]!.start).toBeGreaterThanOrEqual(0);
    expect(WORDS[WORDS.length - 1]!.end).toBeLessThanOrEqual(LOOP_S - 0.2);
    expect(WORDS.map((w) => w.text).join(' ')).toBe(
      "This blob redrew Tokyo's TRAIN map! It's a slime mould. One giant cell. No brain. Scientists put oat flakes where 36 towns around Tokyo are… "
        + 'and in about a DAY, it grew tubes linking them all! Its network came out about as efficient as the REAL railway. No brain. No plan. No coffee. And yet,',
    );
  });

  it('captions in phrases, text on every frame, and every text between y 270 and 1250', () => {
    for (const l of LINES) {
      expect(l.rows.length).toBeLessThanOrEqual(2);
      for (const r of l.rows) expect(r.length).toBeLessThanOrEqual(5);
      expect(l.from).toBeGreaterThanOrEqual(HOOK_TO);
      expect(l.to).toBeLessThanOrEqual(LOOP_S);
      expect(l.to).toBeGreaterThan(l.from);
      expect(l.words.length).toBeGreaterThan(1);
    }
    expect(LINES.flatMap((l) => l.words).filter((w) => w.start < LOOP_S).map((w) => w.text)).toEqual(WORDS.slice(6).map((w) => w.text));
    for (const t of FRAMES) expect(hookAt(t) !== null || captionAt(t) !== null, `t=${t}`).toBe(true);
    for (const { y, size } of Object.values(TEXT)) {
      expect(y - size * 0.8).toBeGreaterThanOrEqual(270);
      expect(y + size * 0.25).toBeLessThanOrEqual(1250);
    }
  });

  it('shows the InkRoad credit from 40% in, below the mould, gone before the loop point', () => {
    expect(CREDIT.text).toBe('InkRoad · 16bit.ink/road');
    expect(CREDIT_FROM).toBeCloseTo(0.4 * LOOP_S, 6);
    for (const t of FRAMES.filter((x) => x <= CREDIT_FROM)) expect(creditAt(t, LOOP_S)).toBe(0);
    expect(creditAt(0.6 * LOOP_S, LOOP_S)).toBeCloseTo(CREDIT.alpha, 6);
    for (const t of FRAMES.filter((x) => x > LOOP_S - 0.6)) expect(creditAt(t, LOOP_S)).toBe(0);
    // Nothing of the network reaches down into the credit's line.
    const lowest = Math.max(...MOULD_TUBES.flatMap((t) => t.line.map((p) => p.y + t.w)));
    expect(lowest).toBeLessThan(CREDIT.y - CREDIT.size);
  });

  it('keeps the effects quiet and inside the loop', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
      expect(s.gain).toBeLessThanOrEqual(0.45);
    }
  });
});
