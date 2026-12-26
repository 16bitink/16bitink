import { expect, it } from 'vitest';
import { CHAPTER_3 } from '../content/chapter3';
import { CHAPTER_4 } from '../content/chapter4';
import { LEVELS } from '../src/levels/chapters';
import type { LevelDef } from '../src/levels/types';
import { checkLevels } from './levelRules';

const area = (l: LevelDef): number => (l.world.right - l.world.left) * (l.surface - l.world.bottom);
const mean = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0) / all.length;
const rooms = (l: LevelDef): number => l.caves.length + (l.halls?.length ?? 0) + (l.secrets ?? []).length;

it('changes the goal and the sky from level to level, with a pearl in every sky', () => {
  for (const [i, l] of CHAPTER_4.entries()) {
    expect(l.biome).toBe('city');
    expect(l.pearls.filter(([, y]) => y >= l.surface).length, l.name).toBe(1);
    if (!i) continue;
    expect(l.goal.kind).not.toBe(CHAPTER_4[i - 1]!.goal.kind);
    expect(l.weather).not.toBe(CHAPTER_4[i - 1]!.weather);
  }
});

it('has names and ids that no other level has', () => {
  expect(new Set(LEVELS.map((l) => l.name)).size).toBe(LEVELS.length);
  expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
});

it('is bigger than chapter 3, with more caves, and hidden rooms with something in them in every level', () => {
  expect(mean(CHAPTER_4.map(area))).toBeGreaterThan(1.5 * mean(CHAPTER_3.map(area)));
  expect(mean(CHAPTER_4.map(rooms))).toBeGreaterThan(2 * mean(CHAPTER_3.map(rooms)));
  for (const l of CHAPTER_4) {
    expect(l.secrets!.length, l.name).toBeGreaterThanOrEqual(3);
    const prizes = [...l.pearls, ...(l.goal.kind === 'relics' ? l.goal.at : [])];
    for (const s of l.secrets!) expect(prizes.some(([x, y]) => s.halls!.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)), `${l.name}: nothing in the room at ${s.x},${s.y}`).toBe(true);
  }
});

checkLevels(CHAPTER_4.slice(0, 3));
