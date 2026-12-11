import { freshProfile, type Profile } from '../sim/profile';

/** Dev harness options (dev/main.ts reads them from the query string). */
export interface DevOptions {
  /** Overrides the loop seed (?seed=). */
  readonly seed?: number;
  /** Starts at this loop number (?loop=; 1 = the scripted first loop). */
  readonly loop?: number;
  /** A ready profile (?profile=fresh|ch1done). */
  readonly profile?: 'fresh' | 'ch1done';
  /** Starts the loop with a bound violet toad shadow (?shadow). */
  readonly shadow?: boolean;
  /** Skips the title and the door (?play). */
  readonly autoplay?: boolean;
}

/** Chapter 1 done: every goal ticked, spells known, Moss met. */
function ch1Done(): Profile {
  const p = freshProfile();
  return {
    ...p,
    loopCount: 8,
    spellsKnown: ['spark', 'shove', 'glow', 'ward', 'call'],
    prepared: ['spark', 'shove', 'glow', 'ward'],
    shadowSkill: 6,
    manaMax: 70,
    mastery: { spark: 60, shove: 20, glow: 16, call: 12 },
    goals: { ch1: { gnash: true, moss: true, call: true } },
    prisoners: { moss: { met: true, lessons: ['glow'] } },
    scenesSeen: ['wake', 'mossFirst', 'firstBind'],
    journal: { signs: ['dark-room', 'hidden-door'], foes: { rat: { seen: 30, beaten: 22, weakness: true }, toad: { seen: 12, beaten: 8, weakness: false } }, pages: [], tells: [] },
    shadowBook: { rat: { binds: 4, bestRarity: 2 }, toad: { binds: 2, bestRarity: 3 } },
  };
}

export function devProfile(o: DevOptions): Profile | null {
  if (!o.profile && o.loop === undefined) return null;
  const base = o.profile === 'ch1done' ? ch1Done() : freshProfile();
  return o.loop !== undefined ? { ...base, loopCount: Math.max(0, o.loop - 1) } : base;
}
