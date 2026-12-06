/**
 * The contract (docs/inkmath-build.md, "Core types"). Skills are
 * curriculum-neutral and never read the year: a job's `limits` give the range.
 * Curricula are data that pick, order and name skills; locales hold the text.
 */

export type SkillId = string; // 'place-value.build', never a year or a country
export type TextKey = string; // 'job.pearl-count.story'
export type Band = 'r1' | 'r2' | 'r3' | 'r4';
export const BANDS: readonly Band[] = ['r1', 'r2', 'r3', 'r4'];

export type PlayId = 'number-line-hop' | 'pearl-strings' | 'sort-shells' | 'bond-balance' | 'column-workshop';
export const PLAY_IDS: readonly PlayId[] = ['number-line-hop', 'pearl-strings', 'sort-shells', 'bond-balance', 'column-workshop'];

export type LocaleId = 'en-GB';
export type CurriculumId = 'england-2014';
export type RegionId = 'rock-pool' | 'kelp-forest' | 'coral-reef' | 'open-sea' | 'twilight-zone' | 'the-deep';
export type ResidentId = 'pearl' | 'mo' | 'ziggy' | 'bubbles' | 'shelly' | 'sandy';
export type BuildingId = string; // an art name, e.g. 'bld-school-gate'
export type ToolId = 'pearl-tape' | 'crane';

/** A number shown as words ("three hundred and forty-two") by the locale. */
export interface WordsVar {
  readonly words: number;
}
/** Another text, resolved in the same band (e.g. a skill's name inside a sentence). */
export interface KeyVar {
  readonly key: TextKey;
}
export type TextVar = number | string | WordsVar | KeyVar;

export interface TextRef {
  readonly key: TextKey;
  readonly vars?: Readonly<Record<string, TextVar>>;
}

/** The number range a job allows; `countSteps` are the steps a counting skill may use. */
export interface Limits {
  readonly min: number;
  readonly max: number;
  readonly countSteps?: readonly number[];
}

export interface Conventions {
  readonly currency: 'GBP';
  readonly measures: 'metric';
  /** The clock a year uses (12-hour until Year 3 in England). */
  readonly clock: '12h' | '24h';
}

export interface SkillContext {
  readonly limits: Limits;
  readonly conventions: Conventions;
  readonly locale: LocaleId;
}

/** What counts as right. `input` says how the play takes a number. */
export type Answer =
  | { readonly kind: 'number'; readonly value: number; readonly input: 'pad' | 'pearls' | 'hops' }
  | { readonly kind: 'position'; readonly value: number; readonly tolerance: number }
  | { readonly kind: 'choice'; readonly value: string; readonly options: readonly string[] }
  | { readonly kind: 'ordering'; readonly value: readonly number[] }
  | { readonly kind: 'words'; readonly value: number };

/** What the child gave: a number, a choice, an order, or a number built from word tiles. */
export type Given = number | string | readonly number[];

/** The picture support a play draws. `show` false = faded (bare numbers). */
export type ModelSpec =
  | {
      readonly kind: 'line';
      readonly show: boolean;
      readonly from: number;
      readonly to: number;
      /** Gap between ticks. */
      readonly tick: number;
      /** Which ticks carry numbers: every tick, only the ends, or only `marks`. */
      readonly labels: 'all' | 'ends' | 'marks';
      readonly marks?: readonly number[];
      /** Where the fish starts, for jumps. */
      readonly start?: number;
      /** The jumps the sum makes (size with sign), shown as hop buttons or arcs. */
      readonly hops?: readonly number[];
      /** A counting sequence with one gap (null). */
      readonly terms?: readonly (number | null)[];
      /** Estimate choices drawn on the line. */
      readonly choices?: readonly number[];
    }
  | {
      readonly kind: 'pearls';
      readonly show: boolean;
      /** Pearls already on the tray when the item starts. */
      readonly start: number;
      /** Show the running total under the tray. */
      readonly counter: boolean;
      /** A number to split into parts: parts shown, one null. */
      readonly parts?: readonly (number | null)[];
      /** Which place a digit question points at. */
      readonly digit?: { readonly n: number; readonly place: 0 | 1 | 2 };
    }
  | { readonly kind: 'shells'; readonly show: boolean; readonly numbers: readonly number[]; readonly order?: 'up' | 'down' }
  | {
      readonly kind: 'balance';
      readonly show: boolean;
      /** Two sides of an equation; null is the missing number. */
      readonly left: readonly (number | null)[];
      readonly right: readonly (number | null)[];
      readonly op: '+' | '-';
    }
  | {
      readonly kind: 'column';
      readonly show: boolean;
      readonly op: '+' | '-';
      readonly top: number;
      readonly bottom: number;
      /** A sum to check with the inverse: what Otto worked out. */
      readonly claim?: { readonly a: number; readonly op: '+' | '-'; readonly b: number; readonly result: number };
    };

export interface Item {
  readonly skill: SkillId;
  readonly level: number;
  readonly prompt: TextRef;
  readonly answer: Answer;
  /** The picture support to show; `model.show` fades with the level. */
  readonly model: ModelSpec;
  readonly hint: TextRef;
  /** The one-line strategy after a miss. */
  readonly explain: TextRef;
  readonly play: PlayId;
  /** Every number the item shows or expects, to check it against the job's limits. */
  readonly numbers: readonly number[];
}

export interface Skill {
  readonly id: SkillId;
  readonly prereqs: readonly SkillId[];
  /** Plays that can present it. */
  readonly plays: readonly PlayId[];
  /** Difficulty steps 0..levels-1. */
  readonly levels: number;
  /** The lowest level that counts as "secure" for the mastery map. */
  readonly secureLevel: number;
  generate(level: number, rng: import('./rng').Rng, ctx: SkillContext): Item;
}

export interface Reward {
  readonly build?: BuildingId;
  readonly tool?: ToolId;
  readonly resident?: ResidentId;
  /** Shells, spent in the build menu. */
  readonly materials?: number;
  /** One build-menu item placed free by the crane. */
  readonly freeBuild?: boolean;
}

export interface JobDef {
  readonly id: string;
  readonly resident: ResidentId | 'all';
  readonly title: TextKey;
  readonly story: TextKey;
  readonly skills: readonly SkillId[];
  /** Ids from objectives.json. */
  readonly objectives: readonly string[];
  readonly limits: Limits;
  readonly reward: Reward;
}

export interface ChapterDef {
  readonly id: string;
  readonly free: boolean;
  readonly title: TextKey;
  readonly jobs: readonly JobDef[];
  readonly finale: JobDef;
}

export interface YearDef {
  readonly year: number;
  readonly label: TextKey;
  readonly ageAtStart: number;
  readonly band: Band;
  readonly region: RegionId;
  readonly chapters: readonly ChapterDef[];
}

export interface Curriculum {
  readonly id: CurriculumId;
  readonly years: readonly YearDef[];
  readonly conventions: Conventions;
}
