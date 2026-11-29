/**
 * Construction sites drawn from their part slots (src/render/site/sitePieces.ts): every slot becomes parts, stockpiles
 * follow stock, floors follow progress, nothing stands over an open lot's picture, and the kit's sizes match its files.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RECIPES, STAGES, type Recipe } from '../src/city/build/recipes';
import { stageAt, type SiteState } from '../src/city/build/site';
import { hasCrane, partSlots, yardOf } from '../src/city/build/yard';
import type { SiteView } from '../src/city/build/view';
import { CELL } from '../src/sim/constants';
import type { Face, Lot } from '../src/sim/types';
import { PART_PX, partKey, type PartName } from '../src/render/site/kit';
import { pileWidth, sitePieces, stackCount, type Piece } from '../src/render/site/sitePieces';

const NONE = { concrete: 0, steel: 0, blocks: 0, aggregate: 0, cement: 0, cabins: 0, asphalt: 0 };
type LotBox = Pick<Lot, 'id' | 'gx' | 'gy' | 'w' | 'h' | 'level' | 'face'>;

/** A site's state at a progress, its stock a share of a few lorries' worth. */
const state = (recipe: Recipe, progress: number, stock = 0.5, toLevel = 1, grows = false): SiteState => ({
  lot: 7, recipe, toLevel, started: 0, target: 0, progress, crew: 10, starved: 0, late: 0, brought: { ...NONE },
  stock: { concrete: 0, steel: 100 * stock, blocks: 7500 * stock, aggregate: 200 * stock, cement: 100 * stock, cabins: 10 * stock, asphalt: 200 * stock },
  ...(grows ? { grows } : {}),
});

/** The view of a site as src/city/build/view.ts makes it (the parts it needs). */
function viewOf(l: LotBox, s: SiteState): SiteView {
  return {
    lot: l.id, name: 'Site', recipe: s.recipe.name, stage: stageAt(s), progress: s.progress, stock: [], today: { planned: 0, done: 0, late: 0 },
    late: 0, starved: 0, opens: '', behind: false, grows: !!s.grows, reached: true, yard: yardOf(l, hasCrane(s)), slots: partSlots(l, s),
  };
}

const villaLot = (face: Face = 's', level: Lot['level'] = 0): LotBox => ({ id: 7, gx: 10, gy: 10, w: 2, h: 2, level, face });
const mallLot: LotBox = { id: 7, gx: 10, gy: 10, w: 6, h: 4, level: 0, face: 's' };
const count = (ps: readonly Piece[], part: PartName): number => ps.filter((p) => p.part === part).length;
/** Progress at the middle of a stage. */
const mid = (r: Recipe, st: (typeof STAGES)[number]): number => {
  let sum = 0;
  for (const x of STAGES) { if (x === st) return sum + r.shares[x] / 2; sum += r.shares[x]; }
  return 1;
};

describe('site parts', () => {
  it('every slot of a site is drawn as parts', () => {
    // A villa's short front may leave out a stack item; a mall's long one has room for every material.
    for (const [face, big] of [['s', false], ['n', false], ['e', false], ['w', false], ['s', true], ['e', true]] as const) {
      const l = big ? { ...mallLot, face } : villaLot(face);
      const v = viewOf(l, state(big ? RECIPES.mall : RECIPES.villa, mid(RECIPES.villa, 'envelope'), 0.5));
      const ps = sitePieces(v, l);
      const drawn = new Set(ps.map((p) => p.id.split(/[.:]/).slice(0, 2).join(':')));
      v.slots.forEach((s, i) => {
        const shown = (s.kind !== 'scaffold' || s.shown) && (big || (s.kind !== 'stack' && s.kind !== 'stockpile'));
        if (shown) expect(drawn.has(`7:${i}`), `${face} ${s.kind} ${i}`).toBe(true);
      });
      expect(count(ps, 'hoarding') + count(ps, 'hoarding-ns')).toBeGreaterThan(4);
      expect(count(ps, 'yard')).toBeGreaterThan(0);
    }
  });

  it('a stockpile grows with its stock, and an empty one is not drawn', () => {
    const ws = [0, 0.1, 0.3, 0.34, 0.5, 0.67, 0.9, 1].map(pileWidth);
    expect(ws[0]).toBe(0);
    for (let i = 1; i < ws.length; i++) expect(ws[i]!).toBeGreaterThanOrEqual(ws[i - 1]!);
    expect(stackCount(0)).toBe(0);
    expect(stackCount(1)).toBeGreaterThan(stackCount(0.2));
    const l = villaLot();
    const empty = sitePieces(viewOf(l, state(RECIPES.villa, 0.3, 0)), l);
    const full = sitePieces(viewOf(l, state(RECIPES.villa, 0.3, 1)), l);
    const piles = (ps: Piece[]): number => ps.filter((p) => /^(sand|gravel)-/.test(p.part)).reduce((n, p) => n + p.w, 0);
    expect(piles(empty)).toBe(0);
    expect(piles(full)).toBeGreaterThan(0);
    expect(full.filter((p) => ['steel', 'blocks', 'cement'].includes(p.part)).length).toBeGreaterThan(empty.filter((p) => ['steel', 'blocks', 'cement'].includes(p.part)).length);
  });

  it('the frame rises floor by floor with progress', () => {
    const l = villaLot();
    const r = RECIPES.apartments;
    const bays = (p: number): number => count(sitePieces(viewOf(l, state(r, p, 0.5, 3)), l), 'bay');
    const start = r.shares.fenced + r.shares.foundations;
    const steps = [0.01, start - 0.01, start + r.shares.frame * 0.3, start + r.shares.frame * 0.7, start + r.shares.frame + 0.01].map(bays);
    expect(steps[0]).toBe(0);
    expect(steps[1]).toBe(0);
    for (let i = 1; i < steps.length; i++) expect(steps[i]!).toBeGreaterThanOrEqual(steps[i - 1]!);
    expect(steps[4]!).toBe(4 * 7);
    // Upper floors stand higher.
    const top = sitePieces(viewOf(l, state(r, start + r.shares.frame + 0.01, 0.5, 3)), l).filter((p) => p.part === 'bay');
    expect(Math.max(...top.map((p) => p.z ?? 0))).toBeGreaterThan(0);
  });

  it('a pour fills the floor going up cell by cell', () => {
    const l = mallLot;
    const r = RECIPES.apartments;
    const start = r.shares.fenced + r.shares.foundations, floor = r.shares.frame / 7;
    // Within the third floor: the bays standing grow as more of its slab is cast.
    const bays = (k: number): number => count(sitePieces(viewOf(l, state(r, start + floor * (2 + k), 0.5, 3)), l), 'bay');
    const steps = [0.05, 0.3, 0.6, 0.95].map(bays);
    for (let i = 1; i < steps.length; i++) expect(steps[i]!).toBeGreaterThan(steps[i - 1]!);
    expect(steps[0]!).toBeGreaterThanOrEqual(2 * l.w * l.h);
    expect(steps[3]!).toBeLessThan(3 * l.w * l.h + 1);
  });

  it('scaffold only while the envelope goes up, the crane only on a big site', () => {
    const l = villaLot();
    expect(count(sitePieces(viewOf(l, state(RECIPES.villa, mid(RECIPES.villa, 'frame'))), l), 'scaffold')).toBe(0);
    expect(count(sitePieces(viewOf(l, state(RECIPES.villa, mid(RECIPES.villa, 'envelope'))), l), 'scaffold')).toBeGreaterThan(0);
    expect(count(sitePieces(viewOf(l, state(RECIPES.villa, 0.5)), l), 'crane-jib')).toBe(0);
    const mall = sitePieces(viewOf(mallLot, state(RECIPES.mall, mid(RECIPES.mall, 'frame'))), mallLot);
    expect(count(mall, 'crane-jib')).toBe(1);
    expect(count(mall, 'crane-hook')).toBe(1);
  });

  it('a level on an open block draws nothing on or over its lot (its picture)', () => {
    const l = villaLot('s', 2);
    const ps = sitePieces(viewOf(l, state(RECIPES.apartments, 0.5, 1, 3, true)), l);
    expect(ps.length).toBeGreaterThan(0);
    for (const p of ps) {
      const inLot = p.x >= l.gx * CELL && p.x <= (l.gx + l.w) * CELL && p.y >= l.gy * CELL && p.y <= (l.gy + l.h) * CELL;
      expect(inLot, `${p.part} at ${p.x},${p.y}`).toBe(false);
    }
  });

  it('the kit sizes match the painted files', () => {
    for (const [part, [w, h]] of Object.entries(PART_PX)) {
      const b = readFileSync(new URL(`../src/art/img/${partKey(part as PartName)}.webp`, import.meta.url));
      expect([webpW(b), webpH(b)], part).toEqual([w, h]);
    }
  });
});

/** A webp's width and height from its header (VP8X, VP8L or VP8). */
function webpDims(b: Buffer): [number, number] {
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}
const webpW = (b: Buffer): number => webpDims(b)[0];
const webpH = (b: Buffer): number => webpDims(b)[1];
