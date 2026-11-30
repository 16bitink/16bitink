import { describe, expect, it } from 'vitest';
import { partCenter, placements } from '../src/art/compose';
import { PART_ART, partKey, partLayout } from '../src/art/parts';
import { PART_KINDS, pointAt, SPECIES, SPECK, TIERS } from '../src/design';

describe('art placement', () => {
  it('partCenter is where each part is drawn (eyes inside the membrane), for editor selection rings', () => {
    for (const p of placements(SPECK)) {
      const c = partCenter(SPECK, p.part.kind, p.part.tier, p.part.angle);
      expect(c.x).toBeCloseTo(p.x, 9);
      expect(c.y).toBeCloseTo(p.y, 9);
      if (p.part.kind === 'eyespot') expect(Math.hypot(c.x, c.y)).toBeLessThan(1);
    }
  });

  it('anchors membrane parts on the membrane, rotated to its normal', () => {
    for (const p of placements(SPECIES.puffball.design).filter((q) => q.part.kind !== 'eyespot')) {
      const m = pointAt(SPECIES.puffball.design, p.part.angle);
      expect(p.x).toBeCloseTo(m.x, 9);
      expect(p.y).toBeCloseTo(m.y, 9);
      expect(p.rotation).toBeCloseTo(m.normal, 9);
    }
  });

  it('draws under parts first and eyes last, eyes inside the body facing forward', () => {
    const list = placements(SPECK);
    const depths = list.map((p) => p.depth);
    expect(depths).toEqual([...depths].sort((a, b) => a - b));
    const eyes = list.filter((p) => p.part.kind === 'eyespot');
    expect(eyes).toHaveLength(2);
    for (const e of eyes) {
      expect(e.depth).toBe(Math.max(...depths));
      expect(e.rotation).toBe(0);
      expect(Math.hypot(e.x, e.y)).toBeLessThan(0.85);
    }
    expect(new Set(eyes.map((e) => e.variant.side))).toEqual(new Set([1, -1]));
  });

  it('gives every part frame a distinct key and a box that holds its reach', () => {
    const keys = new Set<string>();
    for (const kind of PART_KINDS) {
      for (const tier of TIERS) {
        const { w, h, ox } = partLayout(kind, tier);
        expect(w).toBeGreaterThan(0);
        expect(h).toBeGreaterThan(0);
        expect(ox).toBeGreaterThan(0);
        expect(ox).toBeLessThan(1);
        for (let frame = 0; frame < PART_ART[kind].frames; frame++) keys.add(partKey({ kind, tier, frame }));
      }
    }
    const total = PART_KINDS.reduce((n, k) => n + PART_ART[k].frames * TIERS.length, 0);
    expect(keys.size).toBe(total);
  });
});
