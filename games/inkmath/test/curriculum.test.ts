import { describe, expect, it } from 'vitest';
import objectives from '../src/curricula/england-2014/objectives.json';
import { ENGLAND_2014 } from '../src/curricula/england-2014/curriculum';
import { YEAR3 } from '../src/curricula/england-2014/year3';
import { SKILLS } from '../src/skills';
import { STRINGS } from '../src/locales/en-GB/strings';
import { PLAY_IDS } from '../src/core/types';

const jobs = YEAR3.chapters.flatMap((c) => [...c.jobs, c.finale]);

describe('england-2014, Year 3 pilot', () => {
  it('has Year 3 in the curriculum with band r3 in the Coral Reef', () => {
    const y3 = ENGLAND_2014.years.find((y) => y.year === 3)!;
    expect(y3.band).toBe('r3');
    expect(y3.region).toBe('coral-reef');
    expect(y3.chapters.length).toBe(2);
  });

  it('every chapter 1-2 objective belongs to at least one job', () => {
    const wanted = objectives.filter((o) => o.year === 3 && (o.strand === 'npv' || o.strand === 'as')).map((o) => o.id);
    expect(wanted.length).toBe(12);
    const covered = new Set(jobs.flatMap((j) => j.objectives));
    for (const id of wanted) expect(covered.has(id), id).toBe(true);
  });

  it('jobs name real objectives, skills, plays and texts', () => {
    const ids = new Set(objectives.map((o) => o.id));
    for (const j of jobs) {
      for (const o of j.objectives) expect(ids.has(o), `${j.id}: ${o}`).toBe(true);
      for (const s of j.skills) expect(SKILLS[s], `${j.id}: ${s}`).toBeDefined();
      expect(STRINGS[j.title], j.title).toBeDefined();
      expect(STRINGS[j.story], j.story).toBeDefined();
    }
    for (const c of YEAR3.chapters) expect(STRINGS[c.title], c.title).toBeDefined();
  });

  it('the five pilot plays are all used', () => {
    const used = new Set(jobs.flatMap((j) => j.skills.flatMap((s) => SKILLS[s]!.plays)));
    for (const p of PLAY_IDS) expect(used.has(p), p).toBe(true);
  });

  it('every skill has map texts and known prerequisites', () => {
    for (const s of Object.values(SKILLS)) {
      expect(STRINGS[`skill.${s.id}.name`], s.id).toBeDefined();
      expect(STRINGS[`skill.${s.id}.can`], s.id).toBeDefined();
      expect(STRINGS[`skill.${s.id}.next`], s.id).toBeDefined();
      for (const p of s.prereqs) expect(SKILLS[p], `${s.id} needs ${p}`).toBeDefined();
    }
  });

  it('every item text key exists', async () => {
    const { createRng } = await import('../src/core/rng');
    for (const j of jobs) {
      for (const id of j.skills) {
        const sk = SKILLS[id]!;
        for (let level = 0; level < sk.levels; level++) {
          for (let seed = 1; seed < 40; seed++) {
            const it = sk.generate(level, createRng(seed), { limits: j.limits, conventions: ENGLAND_2014.conventions, locale: 'en-GB' });
            for (const ref of [it.prompt, it.hint, it.explain]) expect(STRINGS[ref.key], `${id} L${level}: ${ref.key}`).toBeDefined();
          }
        }
      }
    }
  });
});
