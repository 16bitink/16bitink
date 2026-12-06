import { describe, expect, it } from 'vitest';
import { SAVE_VERSION, newSave, newProfile, parseSave, mergeSave, serializeSave } from '../src/core/save';

const NOW = Date.UTC(2026, 11, 6, 9);

describe('save', () => {
  it('starts empty at the current version', () => {
    const s = newSave();
    expect(s.v).toBe(SAVE_VERSION);
    expect(s.profiles).toEqual([]);
  });

  it('a new Year 3 profile reads at r3, with read to me on', () => {
    const p = newProfile({ id: 'p1', nickname: 'Sam', animal: 'pearl', year: 3, now: NOW });
    expect(p.band).toBe('r3');
    expect(p.readToMe).toBe(true);
    expect(p.fixedPath).toBe(false);
    expect(p.curriculum).toBe('england-2014');
    expect(p.locale).toBe('en-GB');
  });

  it('round-trips', () => {
    const s = { ...newSave(), profiles: [newProfile({ id: 'p1', nickname: '', animal: 'mo', year: 3, now: NOW })], active: 'p1' };
    expect(parseSave(serializeSave(s)).save).toEqual(s);
  });

  it('migrates a version 1 save (one child, no profiles list)', () => {
    const v1 = { v: 1, child: { name: 'Kit', year: 3, skills: { 'count.steps': { level: 2, recent: [true, true], seen: 5, right: 4 } }, shells: 12, done: ['pearl-count'] } };
    const { save, problem } = parseSave(JSON.stringify(v1));
    expect(problem).toBeUndefined();
    expect(save.v).toBe(SAVE_VERSION);
    expect(save.profiles.length).toBe(1);
    const p = save.profiles[0]!;
    expect(p.nickname).toBe('Kit');
    expect(p.town.shells).toBe(12);
    expect(p.jobs['pearl-count']?.done).toBe(1);
    expect(p.skills['count.steps']?.level).toBe(2);
    expect(save.active).toBe(p.id);
  });

  it('starts fresh, with a problem noted, on junk', () => {
    for (const junk of ['', '{', 'null', '{"v":99}', '{"v":2,"profiles":"x"}']) {
      const { save, problem } = parseSave(junk);
      expect(save).toEqual(newSave());
      expect(problem).toBeDefined();
    }
  });

  it('drops bad profile fields instead of trusting them', () => {
    const p = newProfile({ id: 'p1', nickname: 'A', animal: 'mo', year: 3, now: NOW });
    const raw = { ...newSave(), profiles: [{ ...p, year: 'three', band: 'r9', town: { ...p.town, shells: -5 } }] };
    const { save } = parseSave(JSON.stringify(raw));
    expect(save.profiles[0]!.year).toBe(3);
    expect(save.profiles[0]!.band).toBe('r3');
    expect(save.profiles[0]!.town.shells).toBe(0);
  });

  it('merges two devices without losing progress', () => {
    const base = newProfile({ id: 'p1', nickname: 'A', animal: 'mo', year: 3, now: NOW });
    const a = { ...newSave(), profiles: [{ ...base, updated: NOW + 1, jobs: { 'pearl-count': { done: 1, watched: true } } }] };
    const b = { ...newSave(), profiles: [{ ...base, updated: NOW + 2, jobs: { 'big-numbers': { done: 1, watched: true } } }, newProfile({ id: 'p2', nickname: 'B', animal: 'ziggy', year: 3, now: NOW })] };
    const m = mergeSave(a, b);
    expect(m.profiles.map((p) => p.id).sort()).toEqual(['p1', 'p2']);
    const p1 = m.profiles.find((p) => p.id === 'p1')!;
    expect(p1.jobs['pearl-count']?.done).toBe(1);
    expect(p1.jobs['big-numbers']?.done).toBe(1);
  });
});
