import { describe, expect, it } from 'vitest';
import { FPS_LONG } from '../dev/promo/descent/frame';
import { EXTRAS, GHOST_LABEL_W, GHOST_LABEL_X, GHOSTS, TAG_MAX_W, TAG_ROW, TAG_ROWS, TAG_X, TAGS } from '../dev/promo/whalesize/facts';
import { STEPS, YOU_FT, youOf } from '../dev/promo/whalesize/ladder';
import { BEATS_BY_BLOCK, END_HOLD_S, said, sectionEnd, sectionStart, T, VIDEO_S } from '../dev/promo/whalesize/timeline';
import { SECTIONS, VOICE_S, WORDS } from '../dev/promo/whalesize/words';
// @ts-expect-error: Vite's ?raw import (vitest reads the file as a string); this package has no vite/client types.
import SCRIPT_RAW from '../dev/promo/whalesize/script.md?raw';

// @ts-expect-error: Vite's ?raw import, as above.
import PANELS_RAW from '../dev/promo/whalesize/panels.ts?raw';
// @ts-expect-error: Vite's ?raw import, as above.
import PANELS_LATE_RAW from '../dev/promo/whalesize/panelsLate.ts?raw';
// @ts-expect-error: Vite's ?raw import, as above.
import SPECTACLE_RAW from '../dev/promo/whalesize/spectacle.ts?raw';
// @ts-expect-error: Vite's ?raw import, as above.
import TWIST_RAW from '../dev/promo/whalesize/twist.ts?raw';
// @ts-expect-error: Vite's ?raw import, as above.
import LINEUP_RAW from '../dev/promo/whalesize/lineup.ts?raw';
// @ts-expect-error: Vite's ?raw import, as above.
import STAGE_PROPS_RAW from '../dev/promo/whalesize/stageProps.ts?raw';
// @ts-expect-error: Vite's ?raw import, as above.
import BUBBLENET_RAW from '../dev/promo/whalesize/bubblenet.ts?raw';

const W = 1920;
const H = 1080;

const SCRIPT = (SCRIPT_RAW as string).toUpperCase();

const IMPERIAL = /\d\s*(FT|IN|LB|MI|MPH|TONS)\b|\bFT\b/;
const METRIC = /\d\s*(M|CM|KG|KM|TONNES)\b|\bTONNES\b/;

/** Every number string the data puts on screen. */
function screenStrings(): string[] {
  return [
    ...TAGS.flatMap((tg) => [tg.text, tg.sub ?? '']),
    ...GHOSTS.flatMap((g) => [g.label, g.shrink?.label ?? '']),
    ...STEPS.flatMap((s) => [s.size, s.basis]),
  ].filter((s) => s.length > 0);
}

/** The drawers of the cards and cut-ins, by file, as source text. */
const DRAWERS: Readonly<Record<string, string>> = {
  'panels.ts': PANELS_RAW as string,
  'panelsLate.ts': PANELS_LATE_RAW as string,
  'spectacle.ts': SPECTACLE_RAW as string,
  'twist.ts': TWIST_RAW as string,
  'lineup.ts': LINEUP_RAW as string,
  'stageProps.ts': STAGE_PROPS_RAW as string,
  'bubblenet.ts': BUBBLENET_RAW as string,
};

/** Every string literal in a source file ('…', "…" and `…`), comments skipped; a template's \${…} parts become "\u0000". */
function literals(src: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    if (c === '/' && src[i + 1] === '/') {
      i = src.indexOf('\n', i);
      if (i < 0) break;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      i = src.indexOf('*/', i + 2) + 2;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      let text = '';
      let j = i + 1;
      while (j < src.length && src[j] !== c) {
        if (src[j] === '\\') {
          text += src[j + 1];
          j += 2;
        } else if (c === '`' && src[j] === '$' && src[j + 1] === '{') {
          let depth = 1;
          j += 2;
          while (j < src.length && depth > 0) {
            if (src[j] === '{') depth++;
            else if (src[j] === '}') depth--;
            j++;
          }
          text += '\u0000';
        } else text += src[j++];
      }
      out.push(text);
      i = j + 1;
      continue;
    }
    i++;
  }
  return out;
}

/** A number with what it counts: "4,000 LB", "~1.8 TONNES", "56–66 FT", "6,500+ FT", "1909", "= 1.6". */
const QUANTITY = /[~+]?\d[\d,.]*(?:[–-]~?\d[\d,.]*)?\+?(?:\s+(?:FT|IN|LB|KG|TONS|TONNES|M|CM|DB|MIN|YEARS|SEEN)\b)?/g;

/** The numbers a line of screen text shows, each with its unit. */
const quantities = (s: string): string[] => s.toUpperCase().match(QUANTITY) ?? [];

/** On-screen text in the drawers: literals with a capital letter and a digit, not fonts, colours or code. */
const isScreenText = (s: string): boolean => /\d/.test(s) && /[A-Z]{2}/.test(s) && !/\d+px|#[0-9a-f]{3}|rgba?\(/i.test(s);

/**
 * Counters that tick up on screen, the only numbers a drawer may build at run time (each lands on the script's
 * number): the vaquita survey (AT LEAST 7 SEEN), the bowhead's birthday card (OVER 200 YEARS), the newborn blue
 * whale (+~200 LB (90 KG) A DAY) and the depth ruler's ticks. Anything else must be written out, so the check
 * below sees it: a count-up caught mid-way read "2,200 LB" on the fin whale's card.
 */
const COUNTERS = ['AT LEAST \u0000 SEEN', 'OVER \u0000 YEARS', '+~\u0000 LB (\u0000 KG) A DAY', '\u0000 FT'];

describe('long-form: whale size comparison… but every whale is real', () => {
  it('has its narration in order, one block after another, and ends 5 s after the last word', () => {
    for (let i = 1; i < WORDS.length; i++) expect(WORDS[i]!.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.start);
    for (let i = 1; i < SECTIONS.length; i++) expect(SECTIONS[i]!.start).toBeGreaterThan(SECTIONS[i - 1]!.end);
    expect(SECTIONS).toHaveLength(14);
    expect(VIDEO_S).toBeGreaterThan(VOICE_S);
    expect(Math.abs(VIDEO_S * FPS_LONG - Math.round(VIDEO_S * FPS_LONG))).toBeLessThan(1e-6);
    expect(VIDEO_S - WORDS[WORDS.length - 1]!.end).toBeCloseTo(END_HOLD_S, 0);
    expect(() => said('a word nobody says')).toThrow();
  });

  it('times every beat inside the block that says it', () => {
    expect(BEATS_BY_BLOCK).toHaveLength(14);
    for (const [b, beats] of BEATS_BY_BLOCK.entries()) {
      for (const [k, t] of Object.entries(beats)) {
        expect(t, k).toBeGreaterThanOrEqual(sectionStart(b) - 0.05);
        expect(t, k).toBeLessThanOrEqual(sectionEnd(b) + 0.05);
      }
    }
  });

  it('climbs the ladder smallest to biggest, each step and meal in its own block, "= N YOU" as the script writes it', () => {
    const stepBlock = [0, 1, 2, 2, 3, 4, 4, 5, 6, 7, 10, 11, 12];
    const mealBlock = [1, 1, 2, 2, 3, 4, 4, 5, 6, 8, 10, 11, 12];
    const youInScript = ['0.85', '0.96', '1.7', '2.3', '2.6', '3.8', '4.3', '7.8', '8.3', '9.0', '9.0', '12.2', '14.3'];
    expect(STEPS).toHaveLength(13);
    STEPS.forEach((s, i) => {
      if (i) {
        expect(s.length, s.id).toBeGreaterThanOrEqual(STEPS[i - 1]!.length);
        expect(s.from, s.id).toBeGreaterThan(STEPS[i - 1]!.from + 5);
      }
      expect(s.from + 0.3, s.id).toBeGreaterThanOrEqual(sectionStart(stepBlock[i]!) - 0.4);
      expect(s.from, s.id).toBeLessThanOrEqual(sectionEnd(stepBlock[i]!));
      expect(s.meal.at, s.id).toBeGreaterThan(s.from);
      expect(s.meal.at, s.id).toBeGreaterThanOrEqual(sectionStart(mealBlock[i]!));
      expect(s.meal.at, s.id).toBeLessThanOrEqual(sectionEnd(mealBlock[i]!) + 1);
      expect(youOf(s.feet), s.id).toBe(youInScript[i]);
      expect(SCRIPT, s.size).toContain(s.size);
    });
    expect(youOf(YOU_FT)).toBe('1.0');
    expect(youOf(110)).toBe('19.1');
    expect(youOf(98)).toBe('17.0');
  });

  it("stamps every number with a label the script uses, and shrinks or crosses the myths inside their windows", () => {
    const stamps = new Set<string>([
      ...STEPS.map((s) => s.stamp),
      ...TAGS.flatMap((tg) => (tg.stamp ? [tg.stamp] : [])),
      ...GHOSTS.flatMap((g) => [g.stamp, ...(g.shrink ? [g.shrink.stamp] : [])]).filter((s) => s !== '?'),
    ]);
    for (const s of stamps) expect(SCRIPT, `stamp ${s}`).toContain(s);
    for (const s of ['MEASURED', 'ESTIMATED', 'REPORTED', 'CLAIMED']) expect(stamps.has(s), s).toBe(true);
    for (const g of GHOSTS) {
      expect(g.until, g.label).toBeGreaterThan(g.from);
      expect(g.stampAt, g.label).toBeGreaterThanOrEqual(g.from);
      expect(g.stampAt, g.label).toBeLessThan(g.until);
      expect(SCRIPT, g.label).toContain(g.label.split(' · ')[0]!);
      if (g.shrink) {
        expect(g.shrink.at, g.label).toBeGreaterThan(g.stampAt);
        expect(g.shrink.at, g.label).toBeLessThan(g.until);
        expect(g.shrink.length, g.label).toBeLessThan(g.length);
        expect(SCRIPT, g.shrink.label).toContain(g.shrink.label.split(' · ')[0]!);
      }
      if (g.cross !== undefined) expect(g.cross, g.label).toBeLessThan(g.until);
    }
    for (const e of EXTRAS) expect(e.until).toBeGreaterThan(e.from);
    TAGS.forEach((tg) => {
      expect(tg.until, tg.text).toBeGreaterThan(tg.at);
      if (tg.cross !== undefined) {
        expect(tg.cross, tg.text).toBeGreaterThanOrEqual(tg.at);
        expect(tg.cross, tg.text).toBeLessThan(tg.until);
      }
      // A number on screen carries a stamp, unless it's the narrator's own yellow aside.
      if (/\d/.test(tg.text) && tg.ink !== 'yellow') expect(tg.stamp, tg.text).toBeDefined();
    });
  });

  it('shows every length and weight in both US and metric units, US tons as TONS and metric as TONNES', () => {
    for (const s of screenStrings()) {
      expect(IMPERIAL.test(s), `${s}: US units without metric`).toBe(METRIC.test(s));
      expect(/\bTONS?\b.*\bTONS\b\)/.test(s), `${s}: metric written as TONS`).toBe(false);
    }
  });

  it('keeps the text inside the frame', () => {
    expect(TAG_X - TAG_MAX_W / 2).toBeGreaterThanOrEqual(0);
    expect(TAG_X + TAG_MAX_W / 2).toBeLessThanOrEqual(W);
    for (const y of TAG_ROWS) {
      expect(y).toBeGreaterThan(30);
      expect(y + 80).toBeLessThan(H);
    }
    TAGS.forEach((tg, i) => expect(TAG_ROW[i], `no free row for "${tg.text}"`).toBeGreaterThanOrEqual(0));
    expect(GHOST_LABEL_X[0] - GHOST_LABEL_W / 2).toBeGreaterThanOrEqual(0);
    expect(GHOST_LABEL_X[1] + GHOST_LABEL_W / 2).toBeLessThanOrEqual(W);
    // Caveat 700 runs about 0.45 em a character: the long lines must fit their boxes at full size or close to it.
    for (const tg of TAGS) expect(tg.text.length * 50 * 0.45, tg.text).toBeLessThan(TAG_MAX_W * 1.25);
    for (const g of GHOSTS) for (const s of [g.label, g.shrink?.label ?? '']) expect(s.length * 40 * 0.45, s).toBeLessThan(GHOST_LABEL_W * 1.25);
  });

  it('lifts the quiet vaquita line and keeps it inside block 2', () => {
    const from = said("and it's very very rare");
    expect(from).toBeGreaterThan(47);
    expect(from).toBeLessThan(48.5);
    expect(from).toBeGreaterThan(sectionStart(1));
  });

  it('changes something on screen at least every 15 s', () => {
    // The cut-ins (render.ts): the bubble net, the sperm whale spectacle, the game card; then the twist, the line-up, the game card and the end card.
    const busy: readonly (readonly [number, number])[] = [
      [T.net - 0.3, T.breath + 1.1],
      [T.first8 - 0.4, T.giant8 + 1.1],
      [T.game - 0.2, T.twoHundred9 + 0.3],
      [T.in2023 - 0.4, VIDEO_S],
    ];
    const panels = [T.rare, T.range3, T.tooth, T.whatEats, T.countAs, T.eightyFive, T.in2007, T.eyeLens, T.twoTons, T.y1909, T.heart, T.swim, T.tongue, T.loudest];
    const events = [
      0,
      T.you0, T.thirteen0, T.dolphins0, T.under0, T.hundredTen0, T.source0, T.bigger0, T.smallest0,
      T.giant3, T.notThink, T.trap, T.notOnLadder, T.rightNow, T.lieDown, T.mud, T.tusk, T.biggestEver,
      ...panels,
      // The cards' own beats (a line or a stamp lands on the word).
      T.mother, T.pick, T.nerves, T.toothache, T.biggs, T.curves, T.patented, T.aged, T.century, T.overTwoHundred, T.noaa11, T.happy, T.golf, T.headFits, T.elephant, T.halfTrue, T.farther,
      ...STEPS.flatMap((s) => [s.from, s.meal.at]),
      ...TAGS.flatMap((tg) => [tg.at, tg.until]),
      ...GHOSTS.flatMap((g) => [g.from, g.stampAt, g.shrink?.at ?? g.from]),
      ...EXTRAS.map((e) => e.from),
      ...busy.flatMap(([a, b]) => [a, b]),
    ].filter((t) => !busy.some(([a, b]) => t > a && t < b)).sort((a, b) => a - b);
    for (let i = 1; i < events.length; i++) {
      const [a, b] = [events[i - 1]!, events[i]!];
      // A cut-in animates all through (checked on the contact sheets): only the stage's own stretches count.
      if (busy.some(([x, y]) => a >= x - 1e-9 && b <= y + 1e-9)) continue;
      expect(b - a, `quiet after ${a.toFixed(1)} s`).toBeLessThanOrEqual(15);
    }
  });
  it('draws only numbers script.md has: every number (with its unit) in the cards, cut-ins, tags, ghosts and steps', () => {
    const lines = [
      ...Object.entries(DRAWERS).flatMap(([file, src]) => literals(src).filter(isScreenText).map((text) => [file, text] as const)),
      ...screenStrings().map((text) => ['facts.ts / ladder.ts', text] as const),
    ];
    expect(lines.length).toBeGreaterThan(80);
    for (const [file, text] of lines) {
      for (const q of quantities(text.replace(/\u0000/g, ' '))) expect(SCRIPT, `${file}: "${text}" shows ${q}`).toContain(q);
    }
  });

  it("builds no number at run time except the script's tick-up counters", () => {
    for (const [file, src] of Object.entries(DRAWERS)) {
      for (const text of literals(src)) {
        if (!text.includes('\u0000') || !/[A-Z]{2}/.test(text)) continue;
        expect(COUNTERS, `${file}: \`${text.replace(/\u0000/g, '${…}')}\``).toContain(text);
      }
    }
    for (const final of ['AT LEAST 7 SEEN', 'OVER 200 YEARS', '+~200 LB (90 KG) A DAY']) expect(SCRIPT, final).toContain(final);
  });

  it('shows the fin whale\'s day as the script writes it, never a count-up', () => {
    const late = DRAWERS['panelsLate.ts']!;
    expect(SCRIPT).toContain('UP TO 2 TONS · 4,000 LB (~1.8 TONNES) A DAY');
    expect(late).toContain("'UP TO 2 TONS · 4,000 LB'");
    expect(late).toContain("'(~1.8 TONNES) A DAY'");
    expect(late).not.toMatch(/4000 \* ease/);
  });
});
