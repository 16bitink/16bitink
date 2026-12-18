/**
 * The daily dive's rules of the day (docs/inkfish-daily.md, "Rules of the
 * day"): each rule's line as the player reads it, and its kind (the
 * generator's weekly mix: easy, hard, spectacle). Every daily has exactly
 * one rule. No imports at run time, so levels/types.ts can name the ids.
 */

export const DAILY_RULES = [
  'plenty', 'cleanWater', 'coldWater', 'frenzy', 'baitBalls', 'glowBloom',
  'current', 'lightsOut', 'oneLife', 'hookStorm', 'jellyBloom', 'hunted', 'winterSwell', 'warmWater', 'murky',
  'bigFish', 'swarm', 'seabirds', 'chili',
] as const;
export type DailyRule = (typeof DAILY_RULES)[number];

/** How a rule feels: the week needs a mix (two hard days at least, one spectacle). */
export type RuleKind = 'easy' | 'hard' | 'spectacle';

/**
 * `data`: the rule is written into fields the engine already reads (see
 * applyDataRule). `engine`: new behaviour, read from the new modifiers and
 * event fields by the game (applyRule writes them; build step 3).
 */
export type RuleMadeBy = 'data' | 'engine';

export interface RuleInfo {
  /** The rule's name, as the line starts: "Plenty". */
  readonly name: string;
  /** The whole line: "Plenty: twice the small fish". */
  readonly line: string;
  readonly kind: RuleKind;
  readonly made: RuleMadeBy;
}

const rule = (name: string, what: string, kind: RuleKind, made: RuleMadeBy): RuleInfo => ({ name, line: `${name}: ${what}`, kind, made });

export const RULE_INFO: Readonly<Record<DailyRule, RuleInfo>> = {
  plenty: rule('Plenty', 'twice the small fish', 'easy', 'data'),
  cleanWater: rule('Clean Water', 'only helpful things sink today', 'easy', 'data'),
  coldWater: rule('Cold Water', 'every fish is slower, you too', 'easy', 'engine'),
  frenzy: rule('Feeding Frenzy', 'your frenzy never cools down', 'easy', 'engine'),
  baitBalls: rule('Bait Balls', 'schools rush in every half minute', 'easy', 'engine'),
  glowBloom: rule('Glow Bloom', 'the deep lights up around you', 'easy', 'engine'),
  current: rule('Strong Current', 'the water pulls you sideways', 'hard', 'data'),
  lightsOut: rule('Lights Out', 'you only see what’s close', 'hard', 'data'),
  oneLife: rule('One Life', 'a single bite ends it', 'hard', 'data'),
  hookStorm: rule('Hook Storm', 'hooks drop every few seconds', 'hard', 'data'),
  jellyBloom: rule('Jelly Bloom', 'the water is thick with jellyfish', 'hard', 'data'),
  hunted: rule('Hunted', 'a big hunter keeps coming back for you', 'hard', 'engine'),
  winterSwell: rule('Winter Swell', 'the current keeps changing sides', 'hard', 'engine'),
  warmWater: rule('Warm Water', 'every fish is faster, you too', 'hard', 'engine'),
  murky: rule('Murky Water', 'a plankton bloom clouds the sea', 'hard', 'engine'),
  bigFish: rule('Big Fish Day', 'fewer small fry, bigger meals', 'spectacle', 'data'),
  swarm: rule('Swarm', 'tiny fish everywhere', 'spectacle', 'data'),
  seabirds: rule('Seabird Day', 'birds dive again and again', 'spectacle', 'engine'),
  chili: rule('Hot Chili', 'eat a chili pepper to bite anything for 5 s', 'spectacle', 'engine'),
};

export const isDailyRule = (v: unknown): v is DailyRule => (DAILY_RULES as readonly unknown[]).includes(v);

/** The rule's line, as the before card, the HUD and the tomorrow teaser show it. */
export const ruleLine = (r: DailyRule): string => RULE_INFO[r].line;

/**
 * Event fish: recolours of drawings we already have, worn over a relative's
 * stats and ability (docs/inkfish-daily.md, "Events"). Until a skin is
 * drawn, the dive shows `daily.player` itself (see skinOf in levels/daily.ts).
 */
export const EVENT_FISH = ['xmaswrasse', 'valentinipuffer', 'spookfish'] as const;
export type EventFishId = (typeof EVENT_FISH)[number];

export const EVENT_FISH_NAMES: Readonly<Record<EventFishId, string>> = {
  xmaswrasse: 'Christmas wrasse',
  valentinipuffer: 'Valentini’s sharpnose puffer',
  spookfish: 'spookfish',
};

export const isEventFish = (v: unknown): v is EventFishId => (EVENT_FISH as readonly unknown[]).includes(v);
