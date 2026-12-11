import { MANA } from './constants';

/** What stays forever: the only thing saved. Everything else is the Loop and resets. */
export const PROFILE_VERSION = 1;

export const SPELL_IDS = ['spark', 'shove', 'glow', 'ward', 'call'] as const;
export type SpellId = (typeof SPELL_IDS)[number];
/** Spells that go in the four prepared slots (Call has its own button). */
export type SlotSpell = Exclude<SpellId, 'call'>;

export interface FoeNote {
  readonly seen: number;
  readonly beaten: number;
  readonly weakness: boolean;
}

export interface Profile {
  readonly v: typeof PROFILE_VERSION;
  readonly loopCount: number;
  readonly spellsKnown: readonly SpellId[];
  readonly mastery: Readonly<Partial<Record<SpellId, number>>>;
  readonly shaping: number;
  readonly shadowSkill: number;
  readonly manaMax: number;
  readonly manaSpentTotal: number;
  readonly journal: {
    readonly signs: readonly string[];
    readonly foes: Readonly<Record<string, FoeNote>>;
    readonly pages: readonly string[];
    /** Gnash's attacks whose tell Flint has learned (foes tab). */
    readonly tells: readonly string[];
  };
  readonly shadowBook: Readonly<Record<string, { readonly binds: number; readonly bestRarity: number }>>;
  readonly prisoners: { readonly moss: { readonly met: boolean; readonly lessons: readonly string[] } };
  readonly goals: { readonly ch1: { readonly gnash: boolean; readonly moss: boolean; readonly call: boolean } };
  readonly chapter: number;
  readonly scenesSeen: readonly string[];
  readonly prepared: readonly (SlotSpell | null)[];
}

export function freshProfile(): Profile {
  return {
    v: PROFILE_VERSION,
    loopCount: 0,
    spellsKnown: ['spark', 'shove'],
    mastery: {},
    shaping: 0,
    shadowSkill: 0,
    manaMax: MANA.start,
    manaSpentTotal: 0,
    journal: { signs: [], foes: {}, pages: [], tells: [] },
    shadowBook: {},
    prisoners: { moss: { met: false, lessons: [] } },
    goals: { ch1: { gnash: false, moss: false, call: false } },
    chapter: 1,
    scenesSeen: [],
    prepared: ['spark', 'shove', null, null],
  };
}

export type ParseResult = { readonly ok: true; readonly profile: Profile } | { readonly ok: false; readonly error: string };

/** Validates saved data (untrusted) into a Profile. Never throws. */
export function parseProfile(data: unknown): ParseResult {
  try {
    return { ok: true, profile: readProfile(data) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export function serializeProfile(p: Profile): string {
  return JSON.stringify(p);
}

function readProfile(data: unknown): Profile {
  const o = obj(data, 'profile');
  if (o.v !== PROFILE_VERSION) throw new Error(`unsupported profile version ${String(o.v)}`);
  const journal = obj(o.journal, 'journal');
  const moss = obj(obj(o.prisoners, 'prisoners').moss, 'moss');
  const ch1 = obj(obj(o.goals, 'goals').ch1, 'goals.ch1');
  const spellsKnown = strings(o.spellsKnown, 'spellsKnown').map(spellId);
  const prepared = arr(o.prepared, 'prepared').map((s) => (s === null ? null : slotSpell(s)));
  if (prepared.length !== 4) throw new Error('prepared must have 4 slots');
  return {
    v: PROFILE_VERSION,
    loopCount: int(o.loopCount, 'loopCount', 0, 1e6),
    spellsKnown,
    mastery: record(o.mastery, 'mastery', (k, v) => (spellId(k), num(v, `mastery.${k}`, 0, 1e7))),
    shaping: num(o.shaping, 'shaping', 0, 1e7),
    shadowSkill: num(o.shadowSkill, 'shadowSkill', 0, 20),
    manaMax: num(o.manaMax, 'manaMax', MANA.start, MANA.cap),
    manaSpentTotal: num(o.manaSpentTotal, 'manaSpentTotal', 0, 1e9),
    journal: {
      signs: strings(journal.signs, 'journal.signs'),
      foes: record(journal.foes, 'journal.foes', (k, v) => foeNote(v, k)),
      pages: strings(journal.pages, 'journal.pages'),
      tells: journal.tells === undefined ? [] : strings(journal.tells, 'journal.tells').filter((t, i, a) => a.indexOf(t) === i && ['swing', 'charge', 'stomp', 'keys'].includes(t)),
    },
    shadowBook: record(o.shadowBook, 'shadowBook', (k, v) => {
      const e = obj(v, `shadowBook.${k}`);
      return { binds: int(e.binds, 'binds', 0, 1e6), bestRarity: int(e.bestRarity, 'bestRarity', 0, 4) };
    }),
    prisoners: { moss: { met: bool(moss.met, 'moss.met'), lessons: strings(moss.lessons, 'moss.lessons') } },
    goals: { ch1: { gnash: bool(ch1.gnash, 'gnash'), moss: bool(ch1.moss, 'moss'), call: bool(ch1.call, 'call') } },
    chapter: int(o.chapter, 'chapter', 1, 5),
    scenesSeen: strings(o.scenesSeen, 'scenesSeen'),
    prepared: prepared.filter((s) => s === null || spellsKnown.includes(s)).concat([null, null, null, null]).slice(0, 4),
  };
}

function obj(v: unknown, name: string): Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error(`${name} must be an object`);
  return v as Record<string, unknown>;
}
function arr(v: unknown, name: string): unknown[] {
  if (!Array.isArray(v)) throw new Error(`${name} must be a list`);
  return v;
}
function strings(v: unknown, name: string): string[] {
  return arr(v, name).map((s) => {
    if (typeof s !== 'string' || s.length > 80) throw new Error(`${name} holds a bad entry`);
    return s;
  });
}
function num(v: unknown, name: string, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new Error(`${name} is out of range`);
  return v;
}
function int(v: unknown, name: string, min: number, max: number): number {
  const n = num(v, name, min, max);
  if (!Number.isInteger(n)) throw new Error(`${name} must be whole`);
  return n;
}
function bool(v: unknown, name: string): boolean {
  if (typeof v !== 'boolean') throw new Error(`${name} must be true or false`);
  return v;
}
function spellId(v: unknown): SpellId {
  if (!(SPELL_IDS as readonly unknown[]).includes(v)) throw new Error(`unknown spell ${String(v)}`);
  return v as SpellId;
}
function slotSpell(v: unknown): SlotSpell {
  const s = spellId(v);
  if (s === 'call') throw new Error('call is not a slot spell');
  return s;
}
function foeNote(v: unknown, k: string): FoeNote {
  const e = obj(v, `journal.foes.${k}`);
  return { seen: int(e.seen, 'seen', 0, 1e7), beaten: int(e.beaten, 'beaten', 0, 1e7), weakness: bool(e.weakness, 'weakness') };
}
function record<T>(v: unknown, name: string, read: (k: string, v: unknown) => T): Record<string, T> {
  const o = obj(v, name);
  const keys = Object.keys(o);
  if (keys.length > 200) throw new Error(`${name} is too long`);
  return Object.fromEntries(keys.map((k) => [k, read(k, o[k])]));
}
