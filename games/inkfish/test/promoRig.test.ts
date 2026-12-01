import { describe, expect, it } from 'vitest';
import { apply, bendTowards, createSkeleton, foreshorten, invert, mul, rotation, softReach, solve, translate, twoBoneIK, type BoneDef, type Pt } from '../dev/promo/rig/skeleton';
import { autoWeights, gridMesh, skinMatrices, skinPositions, type Mesh, type WeightBone } from '../dev/promo/rig/skin';

const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y);
const dir = (a: number, l: number): Pt => ({ x: Math.cos(a) * l, y: Math.sin(a) * l });

/** A small arm: shoulder > upper > lower (with an out-of-picture pitch) > hand. */
const ARM: readonly BoneDef[] = [
  { name: 'shoulder', parent: null, x: 100, y: 50, angle: 0, length: 40, min: -0.3, max: 0.3 },
  { name: 'upper', parent: 'shoulder', x: 40, y: 0, angle: Math.PI / 2, length: 120, min: -1, max: 2 },
  { name: 'lower', parent: 'upper', x: 120, y: 0, angle: 0, length: 100, min: 0, max: 2.6, pitchMin: 0, pitchMax: 1.4 },
  { name: 'hand', parent: 'lower', x: 100, y: 0, angle: 0, length: 30, min: -0.8, max: 0.8 },
];

describe('rig: skeleton (FK, limits, pitch)', () => {
  const sk = createSkeleton(ARM);

  it('rejects a bone whose parent comes later or is missing, and a bone without a length', () => {
    expect(() => createSkeleton([{ name: 'a', parent: 'b', x: 0, y: 0, angle: 0, length: 1 }])).toThrow();
    expect(() => createSkeleton([{ name: 'a', parent: null, x: 0, y: 0, angle: 0, length: 0 }])).toThrow();
  });

  it('solves the rest pose into chained joints', () => {
    const s = solve(sk, {});
    expect(s.by('upper').head.x).toBeCloseTo(140, 9);
    expect(s.by('lower').head.y).toBeCloseTo(170, 9);
    expect(s.by('hand').head.y).toBeCloseTo(270, 9);
  });

  it('keeps every bone its length in any pose (only a pitch foreshortens what the picture shows)', () => {
    for (let i = 0; i < 200; i++) {
      const r = (k: number): number => Math.sin(i * 12.9898 + k * 78.233) * 2;
      const s = solve(sk, { shoulder: { rot: r(1), tx: r(2) * 30 }, upper: { rot: r(3) }, lower: { rot: r(4), pitch: Math.abs(r(5)) * 0.6 }, hand: { rot: r(6) } });
      for (const [k, def] of ARM.entries()) {
        const b = s.bones[k]!;
        expect(dist(b.head, b.tail), def.name).toBeCloseTo(def.length * Math.abs(b.k), 6);
        if (!def.pitchMax) expect(b.k).toBe(1);
      }
      // children sit at their parent's tip
      expect(dist(s.by('upper').tail, s.by('lower').head)).toBeLessThan(1e-6);
      expect(dist(s.by('lower').tail, s.by('hand').head)).toBeLessThan(1e-6);
    }
  });

  it('clamps rotations and pitches to the joint limits', () => {
    const s = solve(sk, { upper: { rot: 5 }, lower: { rot: -1, pitch: 3 }, hand: { rot: 2 } });
    expect(s.by('upper').rot).toBe(2);
    expect(s.by('lower').rot).toBe(0);
    expect(s.by('lower').pitch).toBe(1.4);
    expect(s.by('hand').rot).toBe(0.8);
    expect(foreshorten(ARM[2]!, 1.4)).toBeCloseTo(Math.cos(1.4), 9);
  });

  it('inverts and composes transforms', () => {
    const m = mul(translate(10, -4), mul(rotation(0.7), translate(3, 9)));
    const p = { x: 12, y: -7 };
    const q = apply(invert(m), apply(m, p));
    expect(dist(p, q)).toBeLessThan(1e-9);
  });
});

describe('rig: two-bone IK', () => {
  const root = { x: 0, y: 0 };
  const [l1, l2] = [120, 100];
  const end = (a1: number, rel: number): Pt => {
    const e = dir(a1, l1);
    const w = dir(a1 + rel, l2);
    return { x: e.x + w.x, y: e.y + w.y };
  };

  it('reaches every reachable target exactly, with either bend', () => {
    for (let i = 0; i < 300; i++) {
      const a = i * 0.37;
      const d = 25 + ((i * 53) % 190);
      const target = dir(a, d);
      for (const bend of [1, -1] as const) {
        const s = twoBoneIK(root, target, l1, l2, bend);
        expect(dist(end(s.a1, s.rel), target), `${i} ${bend}`).toBeLessThan(1e-6);
      }
    }
  });

  it('keeps the bend on the pole side: the relative angle never changes sign, and the joint never flips, over a sweep', () => {
    for (const bend of [1, -1] as const) {
      let prev: Pt | null = null;
      for (let a = 0; a < Math.PI * 4; a += 0.01) {
        const target = dir(a, 150 + 40 * Math.sin(a * 3));
        const s = twoBoneIK(root, target, l1, l2, bend);
        expect(Math.sign(s.rel)).toBe(bend);
        const joint = dir(s.a1, l1);
        if (prev) expect(dist(joint, prev)).toBeLessThan(10);
        prev = joint;
      }
    }
  });

  it('picks the bend that puts the joint towards a pole point', () => {
    const target = { x: 150, y: 0 };
    for (const pole of [{ x: 75, y: 200 }, { x: 75, y: -200 }]) {
      const s = twoBoneIK(root, target, l1, l2, bendTowards(root, target, pole));
      expect(Math.sign(dir(s.a1, l1).y)).toBe(Math.sign(pole.y));
    }
  });

  it('eases into full extension with the soft clamp instead of snapping straight', () => {
    expect(softReach(100, 220, 20)).toBe(100);
    let last = 0;
    for (let d = 150; d < 400; d += 5) {
      const r = softReach(d, 220, 20);
      expect(r).toBeLessThan(220);
      expect(r).toBeGreaterThanOrEqual(last);
      last = r;
    }
    const far = twoBoneIK(root, { x: 280, y: 0 }, l1, l2, 1, 20);
    expect(far.reach).toBeLessThan(l1 + l2);
    expect(Math.abs(far.rel)).toBeGreaterThan(0);
  });
});

describe('rig: skinned meshes', () => {
  // a strip 300 x 60 along +x, bones a (0..150) and b (150..300) meeting at x = 150
  const bones: WeightBone[] = [
    { name: 'a', a: { x: 0, y: 0 }, b: { x: 150, y: 0 }, radius: 120 },
    { name: 'b', a: { x: 150, y: 0 }, b: { x: 300, y: 0 }, radius: 120, parent: 'a' },
  ];
  const grid = gridMesh({ width: 300, height: 60, cols: 30, rows: 6, place: (x, y) => ({ x, y: y - 30 }) });
  const { joints, weights } = autoWeights(grid.positions, bones, { blend: 30 });
  const sk = createSkeleton([
    { name: 'a', parent: null, x: 0, y: 0, angle: 0, length: 150 },
    { name: 'b', parent: 'a', x: 150, y: 0, angle: 0, length: 150 },
  ]);
  const mesh: Mesh = { ...grid, bones: ['a', 'b'], joints, weights, bind: [translate(0, 0), translate(150, 0)] };

  it('weights each vertex to at most two bones, summing to 1', () => {
    for (let v = 0; v < weights.length / 2; v++) {
      expect(weights[v * 2]! + weights[v * 2 + 1]!).toBeCloseTo(1, 6);
      expect(weights[v * 2]!).toBeGreaterThanOrEqual(0);
      expect(weights[v * 2 + 1]!).toBeGreaterThanOrEqual(0);
    }
  });

  it('blends smoothly across the joint: all bone a well before it, all bone b well after, half at it', () => {
    const wB = (x: number, y: number): number => {
      for (let v = 0; v < grid.positions.length / 2; v++) {
        if (Math.abs(grid.positions[v * 2]! - x) < 1e-6 && Math.abs(grid.positions[v * 2 + 1]! - y) < 1e-6) {
          return mesh.bones[joints[v * 2]!] === 'b' ? weights[v * 2]! : weights[v * 2 + 1]!;
        }
      }
      throw new Error('no vertex');
    };
    for (const y of [-30, 0, 30]) {
      expect(wB(90, y)).toBeLessThan(1e-6);
      expect(wB(150, y)).toBeCloseTo(0.5, 6);
      expect(wB(210, y)).toBeGreaterThan(1 - 1e-6);
      expect(wB(160, y)).toBeGreaterThan(wB(140, y));
    }
  });

  it('reproduces the bind pose at rest, and bends the far end rigidly with its bone', () => {
    const rest = skinPositions(mesh, skinMatrices(mesh, solve(sk, {})));
    for (let i = 0; i < rest.length; i++) expect(rest[i]!).toBeCloseTo(grid.positions[i]!, 4);
    const bent = skinPositions(mesh, skinMatrices(mesh, solve(sk, { b: { rot: Math.PI / 2 } })));
    // the strip's far end (x = 300, y = 0) now hangs 150 below the joint
    const far = grid.positions.findIndex((_, i) => i % 2 === 0 && grid.positions[i] === 300 && grid.positions[i + 1] === 0) / 2;
    expect(bent[far * 2]!).toBeCloseTo(150, 4);
    expect(bent[far * 2 + 1]!).toBeCloseTo(150, 4);
  });

  it('drops grid cells the keep test rejects (empty texture)', () => {
    const half = gridMesh({ width: 100, height: 100, cols: 10, rows: 10, place: (x, y) => ({ x, y }), keep: (x0) => x0 < 50 });
    expect(half.indices.length).toBe(5 * 10 * 6);
    expect(Math.max(...Array.from(half.positions).filter((_, i) => i % 2 === 0))).toBe(50);
  });
});
