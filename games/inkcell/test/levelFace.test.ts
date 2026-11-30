import { describe, expect, it } from 'vitest';
import { levelFaces } from '../src/app/levelFace';
import { CH1_LEVELS } from '../src/level/index';

const lvl = (species: string[], carrier?: string, boss?: string) => ({
  steps: [{ populations: species.map((s) => ({ species: s, count: 1 })), ...(carrier ? { rings: [{ part: 'jaws', tier: 1, carrier }] } : {}) }],
  ...(boss ? { boss: { kind: boss } } : {}),
});
const sp = (f: ReturnType<typeof levelFaces>[number] | undefined) => (f?.kind === 'cell' ? f.species : `boss:${f?.kind === 'boss' ? f.boss : '?'}`);

describe('levelFaces', () => {
  it('prefers the mutation carrier, then what is new, then the most dangerous', () => {
    const faces = levelFaces([lvl(['grazer', 'nipper']), lvl(['grazer', 'nipper', 'puffball'], 'grazer'), lvl(['grazer', 'blob']), lvl(['grazer', 'blob'])], 1);
    expect(faces.map(sp)).toEqual(['grazer', 'puffball', 'blob', 'grazer']);
  });
  it('never shows a bacterium unless it is alone, and does not repeat the neighbour', () => {
    expect(levelFaces([lvl(['bacterium']), lvl(['bacterium', 'grazer'])], 1).map(sp)).toEqual(['bacterium', 'grazer']);
    const same = levelFaces([lvl(['nipper', 'grazer']), lvl(['nipper', 'grazer'])], 1).map(sp);
    expect(same[0]).not.toBe(same[1]);
  });
  it('shows the boss on boss levels and falls back to the chapter signature when unloaded', () => {
    const faces = levelFaces([null, lvl(['nipper'], undefined, 'zoe')], 2);
    expect(sp(faces[0])).toBe('stalker');
    expect(sp(faces[1])).toBe('boss:zoe');
    expect(sp(levelFaces(Array(10).fill(null), 4)[9])).toBe('boss:hydra');
  });
  it('gives chapter 1 ten stops, Whirly last, and a varied set of faces', () => {
    const faces = levelFaces(CH1_LEVELS as readonly unknown[], 1);
    expect(faces).toHaveLength(10);
    expect(sp(faces[9])).toBe('boss:whirly');
    expect(new Set(faces.slice(0, 9).map(sp)).size).toBeGreaterThanOrEqual(3);
  });
});
