/**
 * Every tunable number of the sim, in px, seconds and per-second units.
 * The contract (docs/inkshadow-build.md) sets them; "Measured values" there records the tuned ones.
 */
export const STEP = 1 / 60;

/**
 * The art scale. Everything measured in pixels (tile size, body sizes, speeds, gravity, reaches)
 * is written at 16 px tiles and multiplied by SCALE through `px()`. The art uses 32 px tiles, so
 * SCALE = 2: the feel in tiles stays the same. The view is a fixed 960x540, which shows 30x17
 * tiles (the camera is closer than at 640x360 with 16 px tiles, 40x22.5).
 */
export const SCALE = 2;
export const px = (n: number): number => n * SCALE;

export const TILE = px(16);
export const VIEW = { w: 960, h: 540 } as const;

export const MOVE = {
  run: px(144),
  accelTime: 0.08,
  stopTime: 0.06,
  gravity: px(1400),
  fallCap: px(520),
  jumpV: px(430),
  jumpCut: 0.45,
  doubleV: px(380),
  coyote: 0.1,
  buffer: 0.1,
  climb: px(96),
  castSlow: 0.6,
  bodyW: px(12),
  bodyH: px(28),
} as const;

export const ROLL = { time: 0.35, speed: px(230), cooldown: 0.5 } as const;
export const HURT = { invuln: 0.6, knockX: px(150), knockY: px(170) } as const;
export const SPIKES = { damage: 10, bounce: px(300) } as const;

export const BODY = {
  hp1: 60,
  hpGrowth: 0.08,
  strength: 0.06,
  maxLevel: 15,
  xpBase: 40,
  xpExp: 1.35,
  xpNormal: 10,
  xpElite: 40,
  xpBoss: 150,
} as const;

export const MANA = { start: 30, perSpent: 40, cap: 150, regen: 1.5, regenIdle: 4, idleAfter: 1.5 } as const;

/** Mastery thresholds (xp) for levels 2..5; level 3 opens the variant. */
export const MASTERY_LEVELS = [15, 45, 100, 200] as const;
export const MASTERY = { effect: 0.08, mana: 0.04, variantAt: 3, hitXp: 1, killXp: 2, fizzle: 0.3 } as const;
/** Shaping thresholds for levels 1..3. */
export const SHAPING_LEVELS = [30, 90, 200] as const;
export const SHAPING = { mana: 0.05, cast: 0.08, manaPerXp: 10, circleMax: 15, circleTime: 20 } as const;

export const SHADOW = {
  poolLife: 6,
  callCost: 10,
  reach: px(40),
  skillPerCall: 0.02,
  skillPerWin: 0.04,
  skillPerFightSecond: 0,
  skillMax: 20,
  shadowKillBonus: 15,
  bookBonus: 5,
  bookBonusMax: 15,
  fadeReturn: 15,
  levelGrowth: 0.12,
  maxLevel: 10,
  /** Damage the shadow must deal per level (level n -> n+1 needs n * this). */
  damagePerLevel: 30,
  compareTime: 2,
  compareScale: 0.25,
} as const;

/** Rarity tiers: grey, green, blue, violet, orange. */
export const RARITY_NAMES = ['grey', 'green', 'blue', 'violet', 'orange'] as const;
export const SHADOW_RARITY = {
  normal: [62, 25, 10, 2.5, 0.5],
  elite: [0, 0, 70, 25, 5],
  boss: [0, 0, 0, 0, 100],
  stats: [1, 1.15, 1.3, 1.5, 1.8],
  traits: [0, 1, 2, 2, 3],
} as const;
export const ITEM_RARITY = { stats: [1, 1.1, 1.2, 1.35, 1.5], affixes: [0, 1, 2, 3, 3] } as const;

export const FOE = {
  /** Foes wake when Flint is this close (px) or in their room. */
  wake: px(260),
  /** Extra HP and damage per room of depth along the path. */
  depthHp: 0.05,
  depthDamage: 0.03,
  eliteHp: 2.5,
  eliteDamage: 1.3,
  minWindup: 0.35,
  /** Loop 1 keeps one foe marker in this many per room: the long first walk is gentle. */
  firstLoopThin: 2,
  /** Loop 1's foes deal this share of their damage. */
  firstLoopDamage: 0.35,
} as const;

export const GNASH = {
  hp: 3000,
  phase2: 0.5,
  swatDelay: 6,
  swing: 42,
  charge: 39,
  crate: 27,
  key: 25,
  /** Rest between moves (s); phase 2 rests less. */
  rest: 0.3,
  rest2: 0.1,
} as const;

/** Gnash's tells: a known attack winds up this much longer, flashes, and the bot dodges it more often. */
export const TELL = {
  extra: 0.25,
  dodgeGain: 0.5,
  dodgeCap: 0.97,
  /** Seconds in his hall that count as a fight. */
  minFight: 3,
} as const;

export const POTION = { charges: 2, heal: 0.4 } as const;
export const DESK = { studyTime: 6 } as const;
