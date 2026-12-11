import { describe, expect, it } from 'vitest';
import { chapterDone, goalLine, goalsDone, mossAdvice } from '../src/sim/goals';
import { keptLines } from '../src/sim/kept';
import { Loop } from '../src/sim/loop';
import { freshProfile } from '../src/sim/profile';
import { withGoal, withMastery } from '../src/sim/progress';
import { NO_INPUT } from '../src/sim/state';

describe('the loop', () => {
  it('a reset leaves the profile untouched and starts a fresh loop', () => {
    const p = { ...freshProfile(), loopCount: 3 };
    const frozen = JSON.stringify(p);
    const a = new Loop(p);
    for (let i = 0; i < 600; i++) a.step({ ...NO_INPUT, right: true, wand: true });
    a.w.flint.hp = 1;
    a.quit();
    const done = a.finish();
    expect(JSON.stringify(p)).toBe(frozen);
    expect(done.profile.loopCount).toBe(4);
    const b = new Loop(p);
    expect(b.w.time).toBe(0);
    expect(b.w.flint.hp).toBe(b.w.flint.maxHp);
    expect(b.w.flint.level).toBe(1);
    expect(b.w.flint.wand.def).toBe('bolt');
    expect(b.w.ally).toBeNull();
    expect(Array.from(b.w.grid.tiles)).toEqual(Array.from(new Loop(p).w.grid.tiles));
  });

  it('loop 1 is scripted: Gnash cannot be hurt there', () => {
    const l = new Loop(freshProfile());
    expect(l.w.scripted).toBe(true);
    expect(l.w.foes.find((f) => f.boss)?.invulnerable).toBe(true);
    expect(new Loop({ ...freshProfile(), loopCount: 1 }).w.scripted).toBe(false);
  });

  it('the end card always has a Kept line', () => {
    const p = freshProfile();
    expect(keptLines(p, p).length).toBeGreaterThan(0);
    expect(keptLines(p, withMastery(p, 'spark', 20))).toContain('Spark mastery 1 → 2');
  });
});

describe('chapter 1 goals', () => {
  it('counts 0–3 and says "2 of 3"', () => {
    let p = freshProfile();
    expect(goalsDone(p)).toBe(0);
    p = withGoal(withGoal(p, 'moss'), 'call');
    expect(goalLine(p)).toBe('2 of 3');
    expect(chapterDone(p)).toBe(false);
    p = withGoal(p, 'gnash');
    expect(chapterDone(p)).toBe(true);
  });

  it('goals only go up', () => {
    const p = withGoal(freshProfile(), 'gnash');
    expect(withGoal(p, 'gnash')).toBe(p);
  });

  it('Moss teaches Glow on the first meeting, then gives advice by what is left', () => {
    const p = { ...freshProfile(), loopCount: 2 };
    const loop = new Loop(p);
    const moss = loop.w.things.find((t) => t.kind === 'moss')!;
    const b = loop.w.flint.body;
    b.x = moss.x - b.w / 2;
    b.y = moss.y - b.h;
    loop.step({ ...NO_INPUT, call: true });
    expect(loop.w.profile.spellsKnown).toContain('glow');
    expect(loop.w.profile.goals.ch1.moss).toBe(true);
    expect(loop.w.events.some((e) => e.type === 'scene' && e.id === 'mossFirst')).toBe(true);
    expect(mossAdvice(loop.w.profile, 0)).toMatch(/dark rooms/);
  });
});
