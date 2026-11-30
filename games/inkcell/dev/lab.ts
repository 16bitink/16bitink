/**
 * Headless level lab: runs a level with a bot over several seeds and prints
 * an audit line, per-seed results and ASCII snapshots of the drop.
 * Usage: pnpm --filter @16bitink/inkcell lab -- <level> [--seeds N] [--bot beginner|novice] [--quiet] [--notwist]
 * --notwist: the same level without its twists (rain, current, dark, drain) and its hazards and lanes; goal parts that need them are dropped.
 * --design chN: start from chapter N's carried-over design (src/sim/presets.ts); paid levels default to their own chapter's.
 */
import { SPECIES, SPECK, type CellDesign } from '../src/design';
import { statsOf } from '../src/sim/body';
import { MEAL, NPC, PLAYER_R0 } from '../src/sim/constants';
import { CH1_BUILT, validateLevel, type LevelDef } from '../src/level';
import { bossDrops } from '../src/level/types';
import { botDesign, createBot, type BotSkill } from '../src/sim/bot';
import { createSim } from '../src/sim/sim';
import type { World } from '../src/sim/state';
import { STEP, type SimView } from '../src/sim/types';
import { weedDistance } from '../src/sim/weeds';
import { chapterStart, colonyBefore } from '../src/sim/presets';
import { START_UNLOCKED, unionUnlocked } from '../src/app/unlocks';
import type { Unlocked } from '../src/design/types';
import { PAID_LEVELS } from '../content/paid';

export interface RunResult {
  readonly seed: number;
  readonly won: boolean;
  readonly time: number;
  readonly deaths: number;
  readonly heartsLost: Record<string, number>;
  readonly meals: number;
  readonly dna: number;
  readonly step: number;
  readonly stepTimes: readonly number[];
  readonly rain: { readonly pollen: number; readonly tumbles: number; readonly dazedBites: number; readonly dazedPops: number };
  readonly snaps: readonly string[];
  /** ch2+ counters (diatoms, rides, drains, hold seconds, dark seconds, markers, boss rams/coughs). */
  readonly extra?: Record<string, number>;
}

const SYMBOL: Record<string, string> = {
  bacterium: 'b', grazer: 'g', nipper: 'N', puffball: 'P', blob: 'B',
  foram: 'F', dinoflagellate: 'd', stalker: 'S', comb: 'c', sparker: 'Z', bell: 'L', sulfur: 'U', darter: 'D',
  heliozoa: 'H', euglena: 'e', frost: 'f', volvox: 'V', copepod: 'C', flea: 'a', sister: 's',
};

/** Coarse picture of the drop: '#' weeds, '@' you, 'o' plant, '*' protein, 'R' ring, letters = cells (lowercase-ish when below/fading shown as ','), 'W' Whirly. */
export function snapshot(v: SimView, cols = 56, rows = 24): string {
  const R = v.drop.r;
  const grid: string[][] = Array.from({ length: rows }, (_, j) =>
    Array.from({ length: cols }, (_, i) => {
      const x = ((i + 0.5) / cols) * 2 * R - R;
      const y = ((j + 0.5) / rows) * 2 * R - R;
      if (Math.hypot(x, y) > R) return ' ';
      if ((v.rocks ?? []).some((r) => Math.hypot(x - r.x, y - r.y) <= r.r)) return 'O';
      if ((v.hazards ?? []).some((h) => (h.points ? weedDistance({ id: 0, points: h.points, r: h.r }, { x, y }) : Math.hypot(x - h.x, y - h.y)) <= h.r)) return '^';
      if ((v.lanes ?? []).some((l) => weedDistance({ id: 0, points: [l.a, l.b], r: l.r }, { x, y }) <= l.r)) return ':';
      if ((v.ice ?? []).some((c) => weedDistance({ id: 0, points: c.points, r: c.r }, { x, y }) <= c.r + R / cols)) return '=';
      if ((v.shafts ?? []).some((sh) => sh.strength >= 0.5 && Math.hypot(x - sh.x, y - sh.y) <= sh.r)) return '+';
      return (v.weeds ?? []).some((wd) => weedDistance(wd, { x, y }) <= wd.r + R / cols) ? '#' : '.';
    }),
  );
  const put = (x: number, y: number, ch: string): void => {
    const i = Math.floor(((x + R) / (2 * R)) * cols);
    const j = Math.floor(((y + R) / (2 * R)) * rows);
    const row = grid[j];
    if (row && i >= 0 && i < cols) row[i] = ch;
  };
  for (const m of v.markers ?? []) put(m.x, m.y, m.state === 'done' ? 'x' : String(m.index + 1));
  for (const f of v.food) if (f.focus === 'in') put(f.x, f.y, f.kind === 'plant' ? 'o' : f.kind === 'diatom' ? 'q' : f.kind === 'mat' ? 'm' : f.kind === 'snow' ? 'x' : '*');
  for (const c of v.cells) put(c.x, c.y, c.focus === 'in' ? (c.ring ? 'R' : SYMBOL[c.species] ?? '?') : ',');
  for (const r of v.rings) put(r.x, r.y, 'R');
  if (v.boss) put(v.boss.x, v.boss.y, v.boss.focus === 'below' ? 'w' : 'W');
  put(v.player.x, v.player.y, '@');
  const head = `t=${v.t.toFixed(0)}s step ${v.sizeStep} hearts ${v.hearts.toFixed(1)}/${v.maxHearts} lives ${v.lives} goal ${v.goal.progress}/${v.goal.target}${v.boss ? ` boss ${v.boss.pose} ${v.boss.hp}hp` : ''}`;
  return [head, ...grid.map((r) => r.join(''))].join('\n');
}

/** The lab's carried-over design: the chapter's start for its levels 1-5, the next chapter's (everything this chapter gives) for 6-10. */
export function labStart(level: LevelDef): CellDesign {
  const late = level.chapter > 1 && ((level.number - 1) % 10) >= 5;
  return chapterStart(late ? level.chapter + 1 : level.chapter, { roomy: level.chapter === 4 });
}

/** The parts owned before level n: the starting set plus every mutation dropped in levels 1..n-1 (parts only come from drops now; first plays keep their rings). */
export function unlockedBefore(n: number): Readonly<Record<string, number>> {
  const all = [...CH1_BUILT, ...PAID_LEVELS].filter((l) => l.number < n);
  const drops = (l: LevelDef) => [...l.steps.flatMap((st) => st.rings ?? []), ...bossDrops(l)].filter((r) => r.part !== 'body');
  return all.reduce<Unlocked>((u, l) => unionUnlocked(u, Object.fromEntries(drops(l).map((r) => [r.part, r.tier]))), START_UNLOCKED);
}

export function runLevel(level: LevelDef, seed: number, skill: BotSkill = 'beginner', opts: { maxSeconds?: number; snaps?: number[]; start?: CellDesign; noColony?: boolean; unlocked?: Readonly<Record<string, number>> } = {}): RunResult {
  const max = opts.maxSeconds ?? 600;
  let design: CellDesign = botDesign(opts.start ?? labStart(level), level.expects ?? []);
  const colony = level.chapter === 5 && !opts.noColony ? colonyBefore(level.number) : { size: 0, look: false, parts: 'none' as const };
  const sim = createSim(level, design, seed, { colony, unlocked: opts.unlocked ?? unlockedBefore(level.number) }) as ReturnType<typeof createSim> & { world: World };
  const bot = createBot(level, skill, seed);
  const snapAt = [...(opts.snaps ?? [])];
  const snaps: string[] = [];
  while (sim.view.status === 'playing' && sim.view.t < max) {
    const events = sim.step(bot.input(sim.view));
    for (const e of events) {
      if (e.type === 'divide') {
        design = bot.redesign(design);
        sim.applyDesign(design);
      }
    }
    if (snapAt.length && sim.view.t >= snapAt[0]!) {
      snapAt.shift();
      snaps.push(snapshot(sim.view));
    }
  }
  const v = sim.view;
  if (opts.snaps) snaps.push(snapshot(v));
  const a = sim.world.audit;
  return {
    seed, won: v.status === 'won', time: v.t, deaths: a.deaths, heartsLost: a.heartsLost, meals: a.meals, dna: v.dna,
    step: v.sizeStep, stepTimes: a.stepTimes, rain: { pollen: a.pollen, tumbles: a.tumbles, dazedBites: a.dazedBites, dazedPops: a.dazedPops }, snaps,
    ...(level.chapter > 1 ? { extra: extraOf(sim.world) } : {}),
  };
}

function extraOf(w: World): Record<string, number> {
  const c = w.counters;
  const out: Record<string, number> = {};
  if (c.diatoms) out.diatoms = c.diatoms;
  if (c.mats) out.mats = c.mats;
  if (c.rides) out.rides = c.rides;
  if (c.drains) out.drains = c.drains;
  if (c.hold) out['hold s'] = c.hold;
  if (c.darkT) out['dark s'] = c.darkT;
  if (w.markerNext) out.markers = w.markerNext;
  if (w.boss?.def.kind === 'mossy') out.coughs = w.boss.coughs;
  if (c.snow) out.snow = c.snow;
  if (c.light) out['light s'] = c.light;
  if (c.escorted) out.escorted = c.escorted;
  if (c.poisoned['*hunter']) out.poisoned = c.poisoned['*hunter'];
  if (c.herded) out.herded = c.herded;
  if (c.protect) out['protect s'] = c.protect;
  if (c.colonyMax) out['colony max'] = c.colonyMax;
  if (w.colony.size) out['sisters left'] = w.cells.filter((x) => x.ally && !x.dead).length;
  if (w.audit.colonyPops) out['sister pops'] = w.audit.colonyPops;
  if (w.audit.colonyMeals) out['sister meals'] = w.audit.colonyMeals;
  if (w.audit.colonyTools) out['sister tools'] = w.audit.colonyTools;
  if (w.boss && (w.boss.def.kind === 'hydra' || w.boss.def.kind === 'daff')) out['boss hp left'] = w.boss.hp;
  return out;
}

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)]! : 0;
};
const avg = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function audit(level: LevelDef, results: readonly RunResult[], skill: string): string {
  const wins = results.filter((r) => r.won);
  const times = wins.map((r) => r.time);
  const causes: Record<string, number> = {};
  for (const r of results) for (const [k, n] of Object.entries(r.heartsLost)) causes[k] = (causes[k] ?? 0) + n / results.length;
  const lost = Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n.toFixed(1)}`).join(', ') || 'none';
  const pct = Math.round((wins.length / results.length) * 100);
  const extra = results.some((r) => r.extra) ? ` | ${Object.entries(results.reduce<Record<string, number>>((m, r) => {
    for (const [k, n] of Object.entries(r.extra ?? {})) m[k] = (m[k] ?? 0) + n / results.length;
    return m;
  }, {})).map(([k, n]) => `${k} ${n.toFixed(1)}`).join(', ')}` : '';
  return `L${level.number} ${level.name} | ${skill} | win ${wins.length}/${results.length} (${pct}%) | time med ${median(times).toFixed(0)}s`
    + ` (${Math.min(...times, Infinity).toFixed(0)}-${Math.max(...times, 0).toFixed(0)}) | deaths ${avg(results.map((r) => r.deaths)).toFixed(1)}`
    + ` | hearts lost/run: ${lost} | meals ${avg(results.map((r) => r.meals)).toFixed(0)} | dna ${avg(results.map((r) => r.dna)).toFixed(0)}`
    + ` | step ${avg(results.map((r) => r.step)).toFixed(1)}`
    + (results.some((r) => r.rain.tumbles > 0 || r.rain.pollen > 0)
      ? ` | rain: pollen ${avg(results.map((r) => r.rain.pollen)).toFixed(1)} (= ${Math.round(avg(results.map((r) => r.rain.pollen * MEAL.pollen)))} of the ${level.steps.slice(0, -1).reduce((s, st) => s + st.grow, 0)} growth meals), tumbles ${avg(results.map((r) => r.rain.tumbles)).toFixed(1)}, dazed bites ${avg(results.map((r) => r.rain.dazedBites)).toFixed(1)}, dazed pops ${avg(results.map((r) => r.rain.dazedPops)).toFixed(1)}`
      : '') + extra;
}

function findLevel(key: string): LevelDef {
  const n = Number(key);
  const all = [...CH1_BUILT, ...PAID_LEVELS];
  const level = all.find((l) => l.id === key || l.number === n);
  if (!level) throw new Error(`no level ${key}; built: ${all.map((l) => l.number).join(', ')}`);
  const check = validateLevel(level);
  if (!check.ok) throw new Error(`level ${key} is invalid:\n  ${check.errors.join('\n  ')}`);
  return level;
}

/** Measured numbers per species at tier 0 (for docs/inkcell-level-kit.md). */
export function speciesTable(): string {
  const speck = statsOf(SPECK).topSpeed * PLAYER_R0;
  const rows = [`Speck: r ${PLAYER_R0} wu, speed ${speck.toFixed(1)} wu/s, turn ${statsOf(SPECK).turnRate.toFixed(1)} rad/s, hearts ${statsOf(SPECK).hearts}`];
  for (const [id, n] of Object.entries(NPC)) {
    const sp = SPECIES[id as keyof typeof SPECIES];
    const st = statsOf(sp.design);
    const r = sp.size * PLAYER_R0;
    const top = st.topSpeed * r;
    const weapons = sp.design.parts.filter((p) => ['jaws', 'spike', 'sucker'].includes(p.kind)).map((p) => `${p.kind}${p.mirror ? ' x2' : ''}`).join(', ') || 'none';
    rows.push(`${id}: r ${r.toFixed(1)} wu (x${sp.size} of you), hp ${n.hp}, ${n.behaviour}, wander ${(top * n.wander).toFixed(1)} wu/s (${((top * n.wander) / speck).toFixed(2)}x you), rush ${(top * n.rush).toFixed(1)} wu/s (${((top * n.rush) / speck).toFixed(2)}x), sight ${(n.sight * r).toFixed(0)} wu, weapons ${weapons}`);
  }
  return rows.join('\n');
}

const isLevel = (v: unknown): v is LevelDef => typeof v === 'object' && v !== null && 'steps' in v && 'goal' in v;

export function main(args: readonly string[], fileModule?: Record<string, unknown>): string {
  if (args.includes('--species')) return speciesTable();
  if (fileModule) {
    const level = Object.values(fileModule).find(isLevel);
    if (!level) throw new Error('--file: no exported LevelDef found');
    const check = validateLevel(level);
    if (!check.ok) throw new Error(`level is invalid:\n  ${check.errors.join('\n  ')}`);
    return report(level, args);
  }
  const opt = (name: string, def: string): string => {
    const i = args.indexOf(name);
    return i >= 0 && args[i + 1] ? args[i + 1]! : def;
  };
  const key = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
  if (!key) return 'usage: lab <level> | --file <draft.ts> | --species  [--seeds N] [--bot beginner|novice] [--quiet]';
  return report(findLevel(key), args);
}

/**
 * The level without its twists; goal parts that need the rain (eat pollen) are dropped. Chapter 4: no cold, dark,
 * ice or rolling bubbles; the shafts go too (snow algae become plain beads, light goals are dropped) unless an
 * escort/herd goal needs them. Chapter 5: no colony (runLevel's noColony), colony goals dropped, protect = survive.
 */
function withoutTwists(level: LevelDef): LevelDef {
  const subs = level.goal.kind === 'all' ? level.goal.goals : [level.goal];
  const needShafts = subs.some((g) => g.kind === 'escort' || g.kind === 'herd');
  const keep = (g: LevelDef['goal']): boolean => !(g.kind === 'eat' && g.food === 'pollen') && g.kind !== 'ride' && g.kind !== 'hold' && g.kind !== 'light' && g.kind !== 'colony';
  const plain = (g: LevelDef['goal']): LevelDef['goal'] => {
    if (g.kind === 'survive' && g.in) return { kind: 'survive', seconds: g.seconds, text: g.text };
    if (g.kind === 'protect') return { kind: 'survive', seconds: g.seconds, text: g.text };
    if (g.kind === 'eat' && g.food === 'snow' && !needShafts) return { ...g, food: 'plant' };
    return g;
  };
  const steps = needShafts ? level.steps : level.steps.map((st) => ({ ...st, plants: st.plants + (st.snow ?? 0), snow: 0 }));
  const rocks = (level.rocks ?? []).map(({ roll: _roll, ...r }) => r);
  const ch = { ice: [], rocks, shafts: needShafts ? level.shafts : [], steps, colony: undefined } as Partial<LevelDef>;
  if (level.chapter >= 4) {
    const goal: LevelDef['goal'] = level.goal.kind === 'all' ? { ...level.goal, goals: level.goal.goals.filter(keep).map(plain) } : plain(level.goal);
    return { ...level, ...ch, twists: [], hazards: [], lanes: [], goal: goal.kind === 'all' && goal.goals.length === 0 ? { kind: 'grow', step: 1 } : goal };
  }
  const goal: LevelDef['goal'] = level.goal.kind === 'all'
    ? { ...level.goal, goals: level.goal.goals.filter(keep).map(plain) }
    : plain(level.goal);
  return { ...level, twists: [], hazards: [], lanes: [], goal };
}

function report(input: LevelDef, args: readonly string[]): string {
  const level = args.includes('--notwist') ? withoutTwists(input) : input;
  const opt = (name: string, def: string): string => {
    const i = args.indexOf(name);
    return i >= 0 && args[i + 1] ? args[i + 1]! : def;
  };
  const seeds = Number(opt('--seeds', '10'));
  const skill = opt('--bot', 'beginner') as BotSkill;
  const quiet = args.includes('--quiet');
  const ch = /^ch([1-5])$/.exec(opt('--design', ''));
  const start = ch ? chapterStart(Number(ch[1])) : undefined;
  const noColony = args.includes('--notwist');
  const results = Array.from({ length: seeds }, (_, i) => runLevel(level, i + 1, skill, { ...(i === 0 && !quiet ? { snaps: [5, 40, 90] } : {}), ...(start ? { start } : {}), noColony }));
  const lines = [audit(level, results, skill)];
  if (!quiet) {
    for (const r of results) {
      lines.push(`  seed ${r.seed}: ${r.won ? 'won' : 'LOST'} ${r.time.toFixed(0)}s deaths ${r.deaths} meals ${r.meals} dna ${r.dna} step ${r.step} steps at ${r.stepTimes.map((t) => t.toFixed(0)).join('/')}s`);
    }
    lines.push('', ...(results[0]?.snaps ?? []).flatMap((s) => [s, '']));
  }
  void STEP;
  return lines.join('\n');
}
