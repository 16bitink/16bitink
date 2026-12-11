import { describe, expect, it } from 'vitest';
import { TELL } from '../src/sim/constants';
import { Loop } from '../src/sim/loop';
import { freshProfile, parseProfile, serializeProfile, type Profile } from '../src/sim/profile';
import { nextTell, TELL_IDS, tellKnown, windupFor, withGnashLesson } from '../src/sim/tells';
import { keptLines } from '../src/sim/kept';
import { createBot } from '../src/sim/bot';
import { runCampaign } from '../src/sim/run';
import { NO_INPUT } from '../src/sim/state';

const withTells = (tells: readonly string[]): Profile => {
  const p = freshProfile();
  return { ...p, journal: { ...p.journal, tells } };
};

/** A loop where Flint spent `secs` seconds in Gnash's hall and lost `hurt` to his attacks. */
function fought(p: Profile, secs: number, hurt: Record<string, number>, scripted = false, phase2 = true) {
  const loop = new Loop(p, { scripted });
  const g = loop.w.foes.find((f) => f.boss);
  if (g && phase2) g.hp = g.maxHp * 0.4;
  loop.w.stats.gnashSeconds = secs;
  Object.assign(loop.w.stats.gnashHurt, hurt);
  return loop;
}

describe('Gnash tells: learning', () => {
  it('teaches the attack that hurt most, one per fight', () => {
    const w = fought(withTells(['swing']), 20, { charge: 40, stomp: 90, keys: 10 }, false).w;
    expect(withGnashLesson(w).journal.tells).toEqual(['swing', 'stomp']);
  });

  it('without damage it teaches the next unknown tell in order', () => {
    const w = fought(withTells(['swing']), 20, {}).w;
    expect(withGnashLesson(w).journal.tells).toEqual(['swing', 'charge']);
  });

  it('ignores damage from attacks already known', () => {
    expect(nextTell(['swing', 'charge'], { swing: 99, charge: 99, keys: 1 }, false)).toBe('keys');
  });

  it('loop 1 (the scripted swat) teaches the swing', () => {
    const w = fought(freshProfile(), 4, {}, true).w;
    expect(withGnashLesson(w).journal.tells).toEqual(['swing']);
  });

  it('the key throw is only learned in a fight that reached his second phase', () => {
    const known = ['swing', 'charge', 'stomp'];
    expect(withGnashLesson(fought(withTells(known), 20, {}, false, false).w).journal.tells).toEqual(known);
    expect(withGnashLesson(fought(withTells(known), 20, {}, false, true).w).journal.tells).toEqual([...known, 'keys']);
  });

  it('a visit too short to see him move teaches nothing', () => {
    const w = fought(freshProfile(), TELL.minFight - 1, { charge: 50 }).w;
    expect(withGnashLesson(w).journal.tells).toEqual([]);
  });

  it('is capped at four and never repeats', () => {
    let p: Profile = freshProfile();
    for (let i = 0; i < 7; i++) p = withGnashLesson(fought(p, 20, { charge: 5 }).w);
    expect(p.journal.tells).toHaveLength(4);
    expect(new Set(p.journal.tells).size).toBe(4);
    expect([...p.journal.tells].sort()).toEqual([...TELL_IDS].sort());
  });

  it('finish() keeps the tell with the profile and writes a Kept line', () => {
    const r = fought(withTells(['swing']), 20, { keys: 30 }).finish();
    expect(r.profile.journal.tells).toEqual(['swing', 'keys']);
    expect(r.profile.loopCount).toBe(1);
    expect(r.kept).toContain("Learned: Gnash's key throw tell");
    expect(keptLines(withTells([]), withTells(['charge']))).toContain("Learned: Gnash's charge tell");
  });

  it('is kept across loops and through a save', () => {
    const first = fought(freshProfile(), 4, {}, true).finish().profile;
    const back = parseProfile(JSON.parse(serializeProfile(first)));
    expect(back.ok && back.profile.journal.tells).toEqual(['swing']);
    const second = fought(first, 20, { charge: 9 }).finish().profile;
    expect(second.journal.tells).toEqual(['swing', 'charge']);
  });

  it('reads old saves without tells', () => {
    const p = freshProfile();
    const { tells: _t, ...journal } = p.journal;
    const r = parseProfile({ ...p, journal });
    expect(r.ok && r.profile.journal.tells).toEqual([]);
  });
});

describe('Gnash tells: effect', () => {
  it('a known tell lengthens that move\'s wind-up by the tell margin', () => {
    const p = withTells(['charge']);
    expect(tellKnown(p, 'charge')).toBe(true);
    expect(windupFor(p, 'charge', 0.6)).toBeCloseTo(0.6 + TELL.extra);
    expect(windupFor(p, 'swing', 0.6)).toBe(0.6);
  });

  it('the bot rolls known attacks more often than unknown ones', () => {
    const rolls = (tells: readonly string[]): number => {
      let n = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const loop = new Loop(withTells(tells), { scripted: false });
        const w = loop.w;
        const g = w.foes.find((f) => f.boss) ?? w.foes[0]!;
        const bot = createBot('beginner', seed);
        Object.assign(g, { state: 'windup', move: 'swing', t: 0.1, awake: true });
        const b = w.flint.body;
        b.x = g.body.x - 40;
        b.y = g.body.y;
        Object.assign(g, { boss: true });
        if (bot.think(w).roll) n++;
      }
      return n;
    };
    expect(rolls(['swing'])).toBeGreaterThan(rolls([]));
  });
});

describe('Gnash tells: determinism', () => {
  it('the same seed learns the same tells in the same loops', () => {
    const tellsOf = (): number[] => runCampaign('typical', 4, 3).map((r) => r.result.profile.journal.tells.length);
    const a = tellsOf();
    expect(tellsOf()).toEqual(a);
    expect(a[0]).toBe(1);
  });
});

void NO_INPUT;
