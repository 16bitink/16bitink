// The InkFish daily generator (docs/inkfish-daily.md, "Generator, bot check and freezing"):
//   npm run gen -- --from 2026-12-21 --days 70 [--workers 4] [--force]
//   npm run gen -- --redo 2027-01-05[,2027-01-09]   (vetoed days: new seed and cast; zone, fish, rule and goal kept)
//   npm run gen -- --force --dates 2026-12-22,2027-01-01   (re-plan just these days against the rest; each keeps yesterday's teaser)
//   npm run gen -- --audit       (the variety audit of every frozen day)
//   npm run gen -- --tomorrow    (rewrite every frozen day's tomorrow teaser from the day after it)
//   npm run gen -- --shots       (retake the contact sheet's 20 s screenshots of every frozen day)
// Frozen days (content/daily/YYYY-MM.json) are never made again without --force or --redo.
// Plans are made in Node; candidates are played by the bot (dev/bot/run.mjs, Chrome) in batches:
// every candidate of every day at once, then the off-band ones again with their goal tuned (up to 3 times).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const pkg = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dailyDir = path.join(pkg, 'content/daily');
const shotDir = path.join(pkg, 'dev/contact/shots');
const work = path.join(pkg, 'dev/.gen');
const load = async () => (await runnerImport(path.join(pkg, 'dev/genDays.ts'), { configFile: false, root: pkg, logLevel: 'error' })).module;

const args = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] !== undefined && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};
const workers = Math.min(4, Number(flag('--workers', 4)));
/** Plays per candidate: the first and up to 3 tuned. */
const MAX_PLAYS = 4;

function readFrozen() {
  const out = {};
  if (!fs.existsSync(dailyDir)) return out;
  for (const f of fs.readdirSync(dailyDir).filter((n) => /^\d{4}-\d{2}\.json$/.test(n))) {
    Object.assign(out, JSON.parse(fs.readFileSync(path.join(dailyDir, f), 'utf8')).days ?? {});
  }
  return out;
}

function writeFrozen(all) {
  fs.mkdirSync(dailyDir, { recursive: true });
  const months = {};
  for (const [date, entry] of Object.entries(all)) (months[date.slice(0, 7)] ??= {})[date] = entry;
  const names = Object.keys(months).sort();
  for (const m of names) {
    const days = Object.fromEntries(Object.entries(months[m]).sort(([a], [b]) => a.localeCompare(b)));
    fs.writeFileSync(path.join(dailyDir, `${m}.json`), `${JSON.stringify({ version: 1, days })}\n`);
  }
  const id = (m) => `m${m.replace('-', '_')}`;
  fs.writeFileSync(path.join(dailyDir, 'index.ts'), [
    '// Written by `npm run gen`: every frozen month of InkFish dailies. Do not edit by hand.',
    ...names.map((m) => `import ${id(m)} from './${m}.json';`),
    '',
    `export const DAILY_MONTHS: readonly unknown[] = [${names.map(id).join(', ')}];`,
    '',
  ].join('\n'));
}

/** Plays levels (each with a botLabel) on the bot; returns runs by label. */
function runBot(levels, extra = []) {
  fs.mkdirSync(work, { recursive: true });
  const stamp = `${process.pid}-${Date.now()}`;
  const inFile = path.join(work, `levels-${stamp}.json`);
  const outFile = path.join(work, `bot-${stamp}.json`);
  fs.writeFileSync(inFile, JSON.stringify(levels));
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(pkg, 'dev/bot/run.mjs'), '--level-file', inFile, '--as-daily', '--workers', String(workers), '--quiet', '--out', outFile, ...extra], { cwd: pkg, stdio: ['ignore', 'inherit', 'inherit'] });
    child.on('exit', (code) => {
      if (code !== 0) return reject(new Error(`the bot exited with ${code}`));
      const { runs } = JSON.parse(fs.readFileSync(outFile, 'utf8'));
      fs.rmSync(inFile);
      fs.rmSync(outFile);
      const by = {};
      for (const r of runs) (by[r.label] ??= []).push(r);
      resolve(by);
    });
  });
}

async function takeShots(gen, entries) {
  console.log(`screenshots at 20 s for ${entries.length} day(s) -> dev/contact/shots/`);
  await runBot(entries.map((e) => ({ ...e.level, botLabel: e.date })), ['--seeds', '1', '--shots', shotDir, '--cap', '25']);
}

async function main() {
  const gen = await load();
  const frozen = readFrozen();
  if (args.includes('--audit')) return console.log(gen.audit(frozen));
  if (args.includes('--tomorrow')) {
    writeFrozen(gen.withTomorrow(frozen));
    return console.log(`rewrote tomorrow's teaser on ${Object.keys(frozen).length} frozen days`);
  }
  if (args.includes('--shots')) return takeShots(gen, Object.values(frozen));
  const redo = flag('--redo');
  const force = args.includes('--force');
  const redoDates = redo ? redo.split(',') : [];
  for (const d of redoDates) if (!frozen[d]) throw new Error(`--redo ${d}: not frozen`);
  const listed = flag('--dates', '');
  const dates = redo ? redoDates : listed ? listed.split(',') : gen.dateRange(flag('--from', new Date().toISOString().slice(0, 10)), Number(flag('--days', 60)));
  const todo = dates.filter((d) => redo || force || !frozen[d]);
  if (todo.length === 0) return console.log(`all ${dates.length} days already frozen (use --force or --redo <date>)`);
  const salts = Object.fromEntries(redoDates.map((d) => [d, (frozen[d]?.salt ?? 0) + 1]));
  const base = force && !redo ? Object.fromEntries(Object.entries(frozen).filter(([d]) => !todo.includes(d))) : frozen;
  const t0 = performance.now();
  let restarts = 0;
  const plans = gen.planFor(todo, base, new Set(redoDates), salts, (attempt, why) => {
    restarts++;
    console.log(`planning: ${why}; starting again`);
  });
  console.log(`planned ${plans.length} day(s) in ${((performance.now() - t0) / 1000).toFixed(1)}s (${restarts} restart(s))`);
  const byDate = Object.fromEntries(plans.map((p) => [p.date, p]));
  // Candidates, in date order: each day's casts stay 2 species from the same zone's in the week around it.
  let cands = [];
  for (const p of plans) {
    const near = gen.castsNear(p, Object.fromEntries(Object.entries(base).filter(([d]) => !todo.includes(d))), cands.map((c) => ({ date: c.date, zone: byDate[c.date].zone, cast: c.cast })));
    const { cands: made, composed, failed } = gen.composeDay(p, salts[p.date] ?? 0, near);
    if (made.length === 0) throw new Error(`${p.date}: no candidate passed the cheap checks (${failed.slice(0, 3).join(' | ')})`);
    if (failed.length) console.log(`${p.date}: ${failed.length} of ${composed} composed failed the cheap checks (${[...new Set(failed)].slice(0, 2).join(' | ')})`);
    cands.push(...made);
  }
  for (let round = 1; round <= MAX_PLAYS; round++) {
    const play = cands.filter((c) => c.next);
    if (play.length === 0) break;
    const t = performance.now();
    console.log(`bot round ${round}: ${play.length} candidate(s) × 3 seeds`);
    const runs = await runBot(play.map((c) => ({ ...c.next, botLabel: c.label })));
    cands = cands.map((c) => (c.next ? gen.afterRound(c, runs[c.label] ?? [], byDate[c.date], MAX_PLAYS) : c));
    console.log(`  done in ${((performance.now() - t) / 1000).toFixed(0)}s`);
  }
  const done = { ...base };
  for (const p of plans) {
    const entry = gen.freeze(p, cands.filter((c) => c.date === p.date), salts[p.date] ?? 0, done);
    done[p.date] = entry;
  }
  const all = gen.withTomorrow(done);
  writeFrozen(all);
  for (const p of plans) console.log(gen.dayLine(all[p.date]));
  console.log(`froze ${plans.length} day(s) in ${((performance.now() - t0) / 1000).toFixed(0)}s -> content/daily/`);
  await takeShots(gen, plans.map((p) => all[p.date]));
  console.log(gen.audit(all));
}

await main();
