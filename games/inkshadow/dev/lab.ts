/**
 * Headless loop lab: a fresh profile played by a bot for N loops, one row per loop,
 * the contract's targets (docs/inkshadow-build.md section 3), and ASCII maps.
 */
import { TILE } from '../src/sim/constants';
import type { BotSkill } from '../src/sim/bot';
import { firstLoopLayout, generate } from '../src/sim/generator';
import type { Layout } from '../src/sim/layout';
import { loopSeed } from '../src/sim/loop';
import { freshProfile, type Profile } from '../src/sim/profile';
import { masteryLevel, shapingLevel } from '../src/sim/progress';
import { T } from '../src/sim/rooms/legend';
import { runCampaign, type LoopRun } from '../src/sim/run';
import type { Input, World } from '../src/sim/state';

const arg = (args: readonly string[], name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1]! : fallback;
};

export function main(args: readonly string[]): string {
  const loops = Number(arg(args, 'loops', '20'));
  const bot = arg(args, 'bot', 'beginner') as BotSkill;
  const seed = Number(arg(args, 'seed', '1'));
  const t0 = performance.now();
  const traceN = Number(arg(args, 'trace', '0'));
  const trace: string[] = [];
  const runs = runCampaign(bot, loops, seed, freshProfile(), (n) => (n === traceN ? (w, input) => traceLine(w, input, trace) : undefined));
  const out = [`InkShadow lab: ${loops} loops, ${bot} bot, seed ${seed} (${((performance.now() - t0) / 1000).toFixed(1)} s)`, header(), ...runs.map(row), '', ...targets(runs, bot)];
  if (trace.length) out.push('', `Trace of loop ${traceN} (every 2 s):`, ...trace);
  if (!args.includes('--quiet')) {
    out.push('', 'Loop 1 map:', asciiMap(firstLoopLayout()));
    const m = Number(arg(args, 'map', '0'));
    if (m > 1) {
      const p = runs[m - 2]?.result.profile ?? { ...freshProfile(), loopCount: m - 1 };
      out.push('', `Loop ${m} map (seed ${loopSeed(p)}):`, asciiMap(generate(loopSeed(p), 1, p)));
    }
  }
  return out.join('\n');
}

/** One line every 2 s: where Flint is, what he presses, and what is near. */
function traceLine(w: World, input: Input, out: string[]): void {
  if (Math.round(w.time * 60) % 120 !== 0) return;
  const f = w.flint;
  const b = f.body;
  const keys = Object.entries(input).filter(([, v]) => v === true).map(([k]) => k).join(',');
  const foes = w.foes.filter((x) => x.room === w.room).map((x) => `${x.species}@${Math.round(x.body.x / TILE)},${Math.round((x.body.y + x.body.h) / TILE)}:${x.state}`).join(' ');
  out.push(`${w.time.toFixed(0)}s room ${w.room}(${w.layout.rooms[w.room]?.kind}) tile ${(b.x / TILE).toFixed(1)},${((b.y + b.h) / TILE).toFixed(1)}${f.onLadder ? ' ladder' : ''}${b.onGround ? '' : ' air'} hp ${Math.round(f.hp)} ts ${w.timeScale}${w.compare ? " CMP" + w.compare.t.toFixed(1) : ""}${w.dying > 0 ? " DYING" : ""} [${keys}]${w.locked ? ' LOCKED' : ''} ${foes}`);
}

function header(): string {
  return ['loop', 'sec', 'rooms', 'end', 'lvl', 'HP lost by room', 'casts', 'spark/shove/glow/ward', 'shp', 'skill', 'mana', 'binds', 'gnash', 'goals', 'kept'].join(' | ');
}

function row(r: LoopRun): string {
  const s = r.stats;
  const p = r.result.profile;
  const hp = Object.entries(s.hpLost).filter(([, v]) => (v ?? 0) >= 1).map(([k, v]) => `${k} ${Math.round(v!)}`).join(', ') || '-';
  const casts = Object.values(s.casts).reduce((a, b) => a + (b ?? 0), 0);
  const m = (id: 'spark' | 'shove' | 'glow' | 'ward'): string => (p.spellsKnown.includes(id) ? String(masteryLevel(p.mastery[id] ?? 0)) : '-');
  const binds = s.bindsTried ? `${s.bindsWon}/${s.bindsTried} (${Math.round((100 * s.bindsWon) / s.bindsTried)}%)` : '-';
  const ticked = (['gnash', 'moss', 'call'] as const).filter((g) => p.goals.ch1[g] && !r.before.goals.ch1[g]).join('+') || '-';
  return [
    r.n, Math.round(s.time), `${r.rooms}/${r.totalRooms}`, r.timedOut ? 'TIMEOUT' : r.result.cause, r.level, hp, casts,
    `${m('spark')}/${m('shove')}/${m('glow')}/${m('ward')}`, shapingLevel(p.shaping), p.shadowSkill.toFixed(1), p.manaMax, binds, s.gnashSeconds > 0 ? `${Math.round(s.gnashSeconds)}s${s.gnashBeaten ? ' WON' : ''} [${Object.entries(s.gnashHurt).map(([k, v]) => `${k} ${Math.round(v ?? 0)}`).join(' ')}] tells ${p.journal.tells.length}` : '-', `${r.goals}/3 ${ticked}`, r.result.kept.length,
  ].join(' | ');
}

function targets(runs: readonly LoopRun[], bot: BotSkill): string[] {
  const first = runs[0];
  const gnash = runs.find((r) => r.stats.gnashBeaten)?.n ?? 'never';
  const done = runs.find((r) => r.goals === 3)?.n ?? 'not yet';
  const gen = runs.filter((r) => r.n > 1 && r.result.cause === 'pool').map((r) => r.stats.time / 60);
  const avg = gen.length ? (gen.reduce((a, b) => a + b, 0) / gen.length).toFixed(1) : '-';
  const lines = runs.filter((r) => r.result.kept.length === 0 || r.result.kept[0] === 'The night remembers you').length;
  return [
    'Targets:',
    `  loop 1 length: ${first ? (first.stats.time / 60).toFixed(1) : '-'} min (beginner target 4-6)`,
    `  first Gnash win: loop ${gnash} (typical target 5-9)`,
    `  chapter 1 done: loop ${done} (typical 6-10, beginner <= 14)`,
    `  generated loop length (loops played to the pool): avg ${avg} min over ${gen.length} loops, range ${gen.length ? `${Math.min(...gen).toFixed(1)}-${Math.max(...gen).toFixed(1)}` : '-'} (typical target 4-7)`,
    `  loops with no real Kept line: ${lines} of ${runs.length}`,
    `  shadow skill at the end: ${runs[runs.length - 1]?.result.profile.shadowSkill.toFixed(1) ?? '-'} (target about 3 by chapter end)`,
    `  timeouts: ${runs.filter((r) => r.timedOut).length} (${bot})`,
  ];
}

const KIND_CHAR: Readonly<Record<string, string>> = {
  door: 'S', corridor: 'c', climb: 'l', drop: 'd', arena: 'A', treasure: '$', desk: 'K', circle: 'O', tea: 'M', inscription: 'I', elite: 'E', boss: 'G', pool: 'P',
};

/** One char per 3x3 tiles: '#' rock, '.' open, '=' platforms, 'H' ladders; each room's kind letter at its middle. */
export function asciiMap(l: Layout, cell = 3): string {
  const rows: string[][] = [];
  for (let y = 0; y < l.h; y += cell) {
    const line: string[] = [];
    for (let x = 0; x < l.w; x += cell) {
      let open = 0;
      let ch = '#';
      for (let yy = y; yy < Math.min(l.h, y + cell); yy++) {
        for (let xx = x; xx < Math.min(l.w, x + cell); xx++) {
          const t = l.tiles[yy * l.w + xx]!;
          if (t !== T.SOLID) open += 1;
          if (t === T.LADDER) ch = 'H';
          else if (t === T.ONEWAY && ch !== 'H') ch = '=';
        }
      }
      line.push(open === 0 ? '#' : ch === '#' ? (open > 2 ? '.' : ':') : ch);
    }
    rows.push(line);
  }
  for (const r of l.rooms) {
    const cy = Math.floor((r.y + r.h / 2) / cell);
    const cx = Math.floor((r.x + r.w / 2) / cell);
    const label = `${KIND_CHAR[r.kind] ?? '?'}${r.id}`;
    [...label].forEach((c, i) => {
      if (rows[cy]?.[cx + i] !== undefined) rows[cy]![cx + i] = c;
    });
  }
  return rows.map((r) => r.join('')).join('\n');
}

export type { Profile };
