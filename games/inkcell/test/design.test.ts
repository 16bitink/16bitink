import { describe, expect, it } from 'vitest';
import {
  ALL_UNLOCKED, BODY_LIMITS, CATALOGUE, PART_KINDS, SPECIES, SPECIES_IDS, SPECK, TIERS,
  areaOf, designHash, hitAreas, insideBody, insideHit, outline, partInstances, pointAt, radiusAt, slotAllows, stats,
  toBody, toWorld, validate, type CellDesign, type PartKind, type Tier,
} from '../src/design';

const round: CellDesign = { body: { aspect: 1, bulge: 0 }, ink: 'teal', pattern: 'plain', parts: [] };
const withPart = (kind: PartKind, tier: Tier, angle = defaultAngle(kind)): CellDesign => ({ ...round, parts: [{ kind, tier, angle }] });
function defaultAngle(kind: PartKind): number {
  const slot = CATALOGUE[kind].slot;
  return slot === 'back' ? Math.PI : slot === 'front' ? 0 : Math.PI / 2;
}
const shapes = [
  { aspect: 1, bulge: 0 }, { aspect: 2.2, bulge: 0 }, { aspect: 1.5, bulge: 1 }, { aspect: 1.8, bulge: -1 },
];

describe('geometry', () => {
  it('fits the outline in the unit circle and touches it', () => {
    for (const body of shapes) {
      const pts = outline({ body }, 360);
      const max = Math.max(...pts.map((p) => Math.hypot(p.x, p.y)));
      expect(max).toBeLessThanOrEqual(1 + 1e-9);
      expect(max).toBeGreaterThan(0.99);
    }
  });

  it('puts pointAt on the outline with an outward unit normal', () => {
    for (const body of shapes) {
      for (let a = -Math.PI; a < Math.PI; a += 0.37) {
        const p = pointAt({ body }, a);
        expect(Math.hypot(p.x, p.y)).toBeCloseTo(radiusAt(body, a), 9);
        expect(Math.hypot(p.nx, p.ny)).toBeCloseTo(1, 9);
        expect(p.nx * p.x + p.ny * p.y).toBeGreaterThan(0);
        expect(insideBody({ body }, p.x - p.nx * 0.01, p.y - p.ny * 0.01)).toBe(true);
        expect(insideBody({ body }, p.x + p.nx * 0.01, p.y + p.ny * 0.01)).toBe(false);
      }
    }
  });

  it('gives a round body the circle normal and area', () => {
    const p = pointAt(round, 0.7);
    expect(p.normal).toBeCloseTo(0.7, 6);
    expect(areaOf(outline(round, 720))).toBeCloseTo(Math.PI, 2);
  });

  it('makes long bodies narrow and bulged bodies front-heavy', () => {
    const long = { aspect: 2.2, bulge: 0 };
    expect(radiusAt(long, Math.PI / 2)).toBeCloseTo(1 / 2.2, 2);
    const egg = { aspect: 1.3, bulge: 1 };
    expect(radiusAt(egg, 0)).toBeGreaterThan(radiusAt(egg, Math.PI));
  });

  it('expands mirrored parts into flipped copies', () => {
    const copies = partInstances(SPECK);
    expect(copies).toHaveLength(7);
    const eyes = copies.filter((c) => c.kind === 'eyespot');
    expect(eyes.map((e) => e.angle).sort()).toEqual([-0.42, 0.42]);
    expect(eyes.filter((e) => e.flipped)).toHaveLength(1);
  });

  it('round-trips world and body space', () => {
    const p = toWorld({ x: 0.3, y: -0.5 }, 10, 20, 1.1, 40);
    const back = toBody(p, 10, 20, 1.1, 40);
    expect(back.x).toBeCloseTo(0.3, 9);
    expect(back.y).toBeCloseTo(-0.5, 9);
  });
});

describe('hit areas', () => {
  it('puts a spike tip circle at the spike end, outside the body', () => {
    const d = withPart('spike', 2, Math.PI / 2);
    const [area] = hitAreas(d);
    expect(area?.role).toBe('spike');
    const tip = pointAt(d, Math.PI / 2);
    const len = CATALOGUE.spike.tiers[2].size;
    expect(insideHit(d, area!, tip.x + tip.nx * len * 0.95, tip.y + tip.ny * len * 0.95)).toBe(true);
    expect(insideHit(d, area!, tip.x, tip.y)).toBe(false);
    expect(insideHit(d, area!, -tip.x, -tip.y)).toBe(false);
  });

  it('covers the mouth arc in front and nothing behind', () => {
    const d = withPart('jaws', 1);
    const [area] = hitAreas(d);
    expect(area?.role).toBe('mouth');
    expect(insideHit(d, area!, 1.1, 0)).toBe(true);
    expect(insideHit(d, area!, 0.95, 0.05)).toBe(true);
    expect(insideHit(d, area!, 1.6, 0)).toBe(false);
    expect(insideHit(d, area!, -1.1, 0)).toBe(false);
    expect(insideHit(d, area!, 0, 1.05)).toBe(false);
  });

  it('covers the plate arc on its own side only', () => {
    const d = withPart('plates', 3, Math.PI / 2);
    const [area] = hitAreas(d);
    expect(area?.role).toBe('plate');
    expect(insideHit(d, area!, 0, 1.05)).toBe(true);
    expect(insideHit(d, area!, 0, -1.05)).toBe(false);
  });

  it('gives eyespots, cilia, whips and feelers no hit area', () => {
    for (const k of ['eyespot', 'cilia', 'whip', 'feelers'] as const) expect(hitAreas(withPart(k, 1))).toHaveLength(0);
  });
});

describe('stats', () => {
  const effectOf: Partial<Record<PartKind, (d: CellDesign) => number>> = {
    whip: (d) => stats(d).topSpeed,
    cilia: (d) => stats(d).turnRate,
    jaws: (d) => stats(d).totals.bite,
    spike: (d) => stats(d).totals.sting,
    plates: (d) => stats(d).totals.armor,
    eyespot: (d) => stats(d).view,
    sucker: (d) => stats(d).totals.drain,
    feelers: (d) => stats(d).totals.sense,
    filter: (d) => stats(d).totals.eat,
    jet: (d) => stats(d).totals.power,
    toxin: (d) => stats(d).totals.hurt,
    shock: (d) => stats(d).totals.hurt,
  };

  it('improves every kind with its tier', () => {
    for (const kind of PART_KINDS) {
      const f = effectOf[kind]!;
      const [a, b, c] = TIERS.map((t) => f(withPart(kind, t)));
      expect(b, kind).toBeGreaterThan(a!);
      expect(c, kind).toBeGreaterThan(b!);
      const costs = TIERS.map((t) => stats(withPart(kind, t)).cost);
      expect(costs[1]!, kind).toBeGreaterThan(costs[0]!);
      expect(costs[2]!, kind).toBeGreaterThan(costs[1]!);
    }
  });

  it('makes a bare cell slower and long bodies turn slower', () => {
    expect(stats(withPart('whip', 1)).topSpeed).toBeGreaterThan(stats(round).topSpeed);
    expect(stats({ ...round, body: { aspect: 2.2, bulge: 0 } }).turnRate).toBeLessThan(stats(round).turnRate);
  });

  it('derives diet and buttons from the parts', () => {
    expect(stats(round).diet).toBe('none');
    expect(stats(SPECK).diet).toBe('plant');
    expect(stats(SPECIES.nipper.design).diet).toBe('meat');
    expect(stats({ ...round, parts: [{ kind: 'filter', tier: 1, angle: -0.5 }, { kind: 'jaws', tier: 1, angle: 0.5 }] }).diet).toBe('both');
    expect(stats(withPart('sucker', 1)).diet).toBe('both');
    const armed: CellDesign = { ...round, parts: [{ kind: 'shock', tier: 1, angle: 1.5 }, { kind: 'jet', tier: 1, angle: Math.PI }] };
    expect(stats(armed).buttons).toEqual(['dash', 'shock']);
  });

  it('gives Speck three hearts and counts mirrored costs twice', () => {
    expect(stats(SPECK).hearts).toBe(3);
    const pairCost = stats({ ...round, parts: [{ kind: 'spike', tier: 1, angle: 1, mirror: true }] }).cost;
    expect(pairCost).toBe(CATALOGUE.spike.tiers[1].cost * 2);
  });
});

describe('validate', () => {
  it('accepts every species with everything unlocked', () => {
    for (const id of SPECIES_IDS) {
      const r = validate(SPECIES[id].design, ALL_UNLOCKED);
      expect(r.ok ? [] : r.errors, id).toEqual([]);
    }
  });

  it('returns a clean copy without extra fields', () => {
    const r = validate({ ...SPECK, hack: 1 }, ALL_UNLOCKED);
    expect(r.ok && 'hack' in r.design).toBe(false);
    expect(r.ok && designHash(r.design)).toBe(designHash(SPECK));
  });

  const bad: Record<string, unknown> = {
    'not an object': 'cell',
    'null': null,
    'bad aspect': { ...round, body: { aspect: BODY_LIMITS.aspect.max + 1, bulge: 0 } },
    'NaN bulge': { ...round, body: { aspect: 1, bulge: Number.NaN } },
    'unknown ink': { ...round, ink: 'chartreuse' },
    'unknown pattern': { ...round, pattern: 'plaid' },
    'unknown eyes': { ...round, eyes: 'laser' },
    'parts not a list': { ...round, parts: {} },
    'unknown kind': { ...round, parts: [{ kind: 'laser', tier: 1, angle: 0 }] },
    'tier 4': { ...round, parts: [{ kind: 'spike', tier: 4, angle: 1 }] },
    'string angle': { ...round, parts: [{ kind: 'spike', tier: 1, angle: '1' }] },
    'mouth at the back': withPart('jaws', 1, Math.PI),
    'whip at the front': withPart('whip', 1, 0),
    'too many jets': { ...round, parts: [{ kind: 'jet', tier: 1, angle: Math.PI, mirror: false }, { kind: 'jet', tier: 1, angle: 2.4 }] },
    'overlapping spikes': { ...round, parts: [{ kind: 'spike', tier: 1, angle: 1 }, { kind: 'spike', tier: 1, angle: 1.05 }] },
    'mirror on the axis': { ...round, parts: [{ kind: 'spike', tier: 1, angle: 0.01, mirror: true }] },
    'too many parts': { ...round, parts: Array.from({ length: 40 }, () => ({ kind: 'eyespot', tier: 1, angle: 0 })) },
  };
  for (const [name, design] of Object.entries(bad)) {
    it(`rejects ${name}`, () => expect(validate(design, ALL_UNLOCKED).ok).toBe(false));
  }

  it('rejects a locked tier', () => {
    expect(validate(withPart('jaws', 2), { jaws: 1 }).ok).toBe(false);
    expect(validate(withPart('jaws', 1), { jaws: 1 }).ok).toBe(true);
    expect(validate(withPart('jaws', 1), {}).ok).toBe(false);
  });

  it('allows eyes over mouths (different layers)', () => {
    expect(slotAllows('front', 0.5)).toBe(true);
    expect(validate(SPECK, { filter: 1, cilia: 1, eyespot: 1 }).ok).toBe(true);
  });
});

describe('catalogue', () => {
  it('has three tiers with positive costs and sizes for every kind', () => {
    for (const kind of PART_KINDS) {
      const spec = CATALOGUE[kind];
      expect(spec.kind).toBe(kind);
      expect(spec.max).toBeGreaterThan(0);
      for (const t of TIERS) {
        expect(spec.tiers[t].cost).toBeGreaterThan(0);
        expect(spec.tiers[t].size).toBeGreaterThan(0);
        expect(spec.tiers[t].span).toBeGreaterThan(0);
      }
      expect(spec.tiers[3].size).toBeGreaterThanOrEqual(spec.tiers[1].size);
    }
  });

  it('gives every button part a cooldown that shortens with tier', () => {
    for (const kind of PART_KINDS.filter((k) => CATALOGUE[k].button)) {
      const cds = TIERS.map((t) => CATALOGUE[kind].tiers[t].effects.cooldown ?? 0);
      expect(cds[0]).toBeGreaterThan(cds[2]!);
    }
  });
});
