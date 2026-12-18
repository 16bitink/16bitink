/**
 * InkFish bot runner: plays real levels headless in Chrome, many times faster
 * than real time, with the autopilot in autopilot.js (see docs/inkfish-daily.md,
 * "Generator, bot check and freezing").
 *
 *   node dev/bot/run.mjs --chapter 3 --level 5 --seeds 3
 *   node dev/bot/run.mjs --chapter all --level 1,5,9 --seeds 3 --workers 6 --out /tmp/bot.json
 *   node dev/bot/run.mjs --level-file day.json --seeds 3        (a LevelDef as JSON, or an array of them)
 *
 * Flags: --chapter <n|n,m|all> (default 1), --level <n|n,m|all> (1-based in
 * the chapter, default 1), --seeds <n> (default 3), --seed-base <n> (default 1),
 * --cap <s> (default 300), --workers <n> (pages in parallel, default 4),
 * --url <dev server> (default: starts its own on --port, default 5197, with
 * DEV_UNLOCK and DEV_ALL_LEVELS so the paid chapters load), --out <file.json>,
 * --quiet (no per-run lines), --as-daily (with --level-file: start each level as a
 * daily dive, through GameScene's `daily` start data, instead of as an extra chapter),
 * --shots <dir> (with --level-file: on the first seed, save a JPEG of the dive at
 * --shot-at seconds, default 20, as <dir>/<label>.jpg; the screen is drawn for that one frame).
 * A level in --level-file may carry `botLabel`: the runs are labelled by it instead of its id
 * (the generator's candidates share their day's id), and it's taken off before the level plays.
 *
 * Prints one line per run, then a table per level and the speed. --out writes
 * { runs, levels, speed } as JSON. Needs Google Chrome (playwright-core drives it).
 */
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const GAME = join(HERE, '..', '..');
const { chromium } = createRequire(join(GAME, 'package.json'))('playwright-core');
/** Frames per play() call: big enough to keep the page busy, small enough to yield now and then. */
const CHUNK = 1800;

const args = process.argv.slice(2).filter((a) => a !== '--');
const option = (name) => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : undefined;
};
const number = (name, fallback) => {
  const raw = option(name);
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) throw new Error(`${name} takes a number`);
  return n;
};
const list = (raw, all) => (raw === undefined ? null : raw === 'all' ? all : raw.split(',').map((x) => {
  const n = Number(x);
  if (!Number.isInteger(n) || n < 1) throw new Error(`Bad number in list: ${x}`);
  return n;
}));

const seeds = number('--seeds', 3);
const seedBase = number('--seed-base', 1);
const cap = number('--cap', 300);
const workers = Math.max(1, number('--workers', 4));
const port = number('--port', 5197);
const quiet = args.includes('--quiet');
const levelFile = option('--level-file');
/** Play --level-file levels the way a daily dive starts (GameScene's `daily` data, build step 2) rather than as an extra chapter. */
const asDaily = args.includes('--as-daily');
const shots = option('--shots');
const shotAt = number('--shot-at', 20);

/** The species that prick (SPECIES_INFO's `spiky`), read from the source so the page script stays plain JS. */
async function spikySpecies() {
  const src = await readFile(join(GAME, 'src', 'levels', 'species.ts'), 'utf8');
  return [...src.matchAll(/^\s*(\w+):\s*s\(.*spiky:\s*true/gm)].map((m) => m[1]);
}

/** 'ok', 'other' (something answers, but not with a page) or 'down'. */
async function probe(url) {
  try {
    const res = await fetch(url);
    return res.ok ? 'ok' : 'other';
  } catch {
    return 'down';
  }
}

/** Starts the game's dev server, unlocked, unless --url points at one already running. */
async function startServer() {
  const given = option('--url');
  if (given) return { url: given, stop: () => undefined };
  const url = `http://localhost:${port}/`;
  if ((await probe(url)) !== 'down') throw new Error(`Port ${port} is busy: pass --url to use that server, or --port for another`);
  const child = spawn(join(GAME, 'node_modules', '.bin', 'vite'), ['dev', '--port', String(port), '--strictPort'], {
    cwd: GAME, env: { ...process.env, DEV_UNLOCK: 'true', DEV_ALL_LEVELS: 'true' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', (d) => { log += d; });
  child.stderr.on('data', (d) => { log += d; });
  const stop = () => child.kill('SIGTERM');
  for (let i = 0; i < 120; i++) {
    if (child.exitCode !== null) throw new Error(`Dev server exited:\n${log}`);
    if ((await probe(url)) === 'ok') return { url, stop };
    await new Promise((r) => setTimeout(r, 500));
  }
  stop();
  throw new Error(`Dev server did not come up on ${url}:\n${log}`);
}

/** Opens the game in a page, under the virtual clock, with the autopilot in. */
async function openPage(browser, url, spiky) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  // Vite's live reload would restart a page mid-run whenever a source file is saved:
  // its websocket is answered here instead, and stays quiet.
  await context.routeWebSocket(/.*/, () => undefined);
  const page = await context.newPage();
  page.on('pageerror', (err) => console.error('[page]', err.message));
  await page.addInitScript({ path: join(HERE, 'clock.js') });
  // Silence: no audio context work while the bot plays.
  await page.addInitScript(() => { try { localStorage.setItem('inkfish:sound', JSON.stringify({ muted: true })); } catch { /* ignore */ } });
  const res = await page.goto(url, { waitUntil: 'load' });
  if (!res?.ok()) throw new Error(`${url} answered ${res?.status()}`);
  await page.addScriptTag({ content: await readFile(join(HERE, 'autopilot.js'), 'utf8') });
  await page.waitForFunction(() => window.__fishbot.ready(10), null, { timeout: 180_000, polling: 250 }).catch(async () => {
    const n = await page.evaluate(() => window.__game?.registry?.get('chapters')?.length ?? 0);
    throw new Error(`Only ${n} chapter(s) loaded: is the dev server unlocked (DEV_UNLOCK=true)?`);
  });
  await page.evaluate((list) => window.__fishbot.setSpiky(list), spiky);
  return { page, context };
}

/** Plays one job to the end; returns its result with wall times. */
async function playJob(page, job) {
  const t0 = performance.now();
  const info = await page.evaluate(({ index, seed, cap, level, daily }) => window.__fishbot.start(index, seed, cap, level, daily), {
    index: job.index ?? 0, seed: job.seed, cap, level: job.level ?? null, daily: asDaily,
  });
  const t1 = performance.now();
  let out;
  if (shots && job.level && job.seed === seedBase) {
    out = await page.evaluate((n) => window.__fishbot.play(n), Math.round(shotAt * 60));
    // One frame drawn, then the picture: the bot never draws otherwise.
    await page.evaluate(() => {
      const g = window.__game;
      const t = window.__clock.advance(1000 / 60);
      g.step(t, 1000 / 60);
    });
    await mkdir(resolve(shots), { recursive: true });
    await page.screenshot({ path: join(resolve(shots), `${job.label}.jpg`), type: 'jpeg', quality: 55 });
  }
  if (!out?.done) do out = await page.evaluate((n) => window.__fishbot.play(n), CHUNK);
  while (!out.done);
  const t2 = performance.now();
  return { ...job, level: undefined, ...info, ...out, loadMs: Math.round(t1 - t0), playMs: Math.round(t2 - t1) };
}

function mean(xs) {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

function summarise(runs) {
  const groups = new Map();
  for (const r of runs) {
    const key = r.label;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  return [...groups.entries()].map(([label, rs]) => {
    const wins = rs.filter((r) => r.won);
    const play = rs.reduce((a, r) => a + r.seconds, 0);
    const playWall = rs.reduce((a, r) => a + r.playMs, 0) / 1000;
    const wall = rs.reduce((a, r) => a + r.playMs + r.loadMs, 0) / 1000;
    const causes = {};
    for (const r of rs) for (const h of r.hits) causes[h.cause] = (causes[h.cause] ?? 0) + 1;
    return {
      label, levelId: rs[0].levelId, name: rs[0].name, objective: rs[0].objective, parTime: rs[0].parTime,
      runs: rs.length, wins: wins.length,
      meanWin: wins.length ? Math.round(mean(wins.map((r) => r.seconds)) * 10) / 10 : null,
      slowestWin: wins.length ? Math.max(...wins.map((r) => r.seconds)) : null,
      losses: rs.filter((r) => !r.won).map((r) => r.cause),
      fleeShare: Math.round(mean(rs.map((r) => r.fleeShare)) * 1000) / 1000,
      mealsPerMin: Math.round(mean(rs.map((r) => r.mealsPerMin)) * 10) / 10,
      firstStageS: mean(rs.filter((r) => r.firstStageS !== null).map((r) => r.firstStageS)),
      hitsByCause: causes,
      speedPlay: Math.round((play / playWall) * 10) / 10,
      speedAll: Math.round((play / wall) * 10) / 10,
    };
  });
}

async function main() {
  const spiky = await spikySpecies();
  const server = await startServer();
  const browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--mute-audio'],
  });
  const started = performance.now();
  try {
    const first = await openPage(browser, server.url, spiky);
    const sizes = await first.page.evaluate(() => window.__game.registry.get('chapters').map((c) => c.levels.length));
    const jobs = [];
    if (levelFile) {
      // One LevelDef, or an array of them (a generator's candidates: one browser session plays them all).
      const parsed = JSON.parse(await readFile(resolve(levelFile), 'utf8'));
      for (const level of Array.isArray(parsed) ? parsed : [parsed]) {
        if (typeof level?.id !== 'string' || typeof level.chapter !== 'number') throw new Error('--level-file needs LevelDef JSON (id, chapter, …)');
        const { botLabel, ...plain } = level;
        for (let k = 0; k < seeds; k++) jobs.push({ label: botLabel ?? level.id, chapter: level.chapter, n: level.index + 1, seed: seedBase + k, level: plain });
      }
    } else {
      const chapters = list(option('--chapter'), sizes.map((_, i) => i + 1)) ?? [1];
      const levelsRaw = option('--level');
      for (const c of chapters) {
        if (!sizes[c - 1]) throw new Error(`No chapter ${c}`);
        const levels = list(levelsRaw, Array.from({ length: sizes[c - 1] }, (_, i) => i + 1)) ?? [1];
        for (const n of levels) {
          if (n > sizes[c - 1]) throw new Error(`Chapter ${c} has ${sizes[c - 1]} levels`);
          const index = sizes.slice(0, c - 1).reduce((a, b) => a + b, 0) + n - 1;
          for (let k = 0; k < seeds; k++) jobs.push({ label: `${c}-${n}`, chapter: c, n, index, seed: seedBase + k });
        }
      }
    }
    const pages = [first];
    const extra = Math.min(workers, jobs.length) - 1;
    pages.push(...(await Promise.all(Array.from({ length: Math.max(0, extra) }, () => openPage(browser, server.url, spiky)))));
    const runs = [];
    let next = 0;
    await Promise.all(pages.map(async ({ page }) => {
      while (next < jobs.length) {
        const job = jobs[next++];
        const r = await playJob(page, job);
        runs.push(r);
        if (!quiet) {
          const hits = r.hits.map((h) => `${h.cause}${h.by ? `:${h.by}` : ''}@${h.t}`).join(' ');
          console.log(`${r.label} seed ${r.seed} ${r.levelId}: ${r.won ? 'WIN ' : 'LOSE'} ${r.seconds}s${r.won ? '' : ` (${r.cause}${r.killer ? `:${r.killer}` : ''}, tier ${r.tierReached}/${r.stages - 1})`} · flee ${Math.round(r.fleeShare * 100)}% · ${r.mealsPerMin}/min · stage1 ${r.firstStageS ?? '-'}s · x${Math.round((r.seconds / (r.playMs / 1000)) * 10) / 10} play, load ${(r.loadMs / 1000).toFixed(1)}s${hits ? ` · hits ${hits}` : ''}`);
        }
      }
    }));
    const order = new Map(jobs.map((j, i) => [j, i]));
    runs.sort((a, b) => (order.get(jobs.find((j) => j.label === a.label && j.seed === a.seed)) ?? 0) - (order.get(jobs.find((j) => j.label === b.label && j.seed === b.seed)) ?? 0));
    const levels = summarise(runs);
    const wallS = (performance.now() - started) / 1000;
    const played = runs.reduce((a, r) => a + r.seconds, 0);
    const playWall = runs.reduce((a, r) => a + r.playMs, 0) / 1000;
    const loadWall = runs.reduce((a, r) => a + r.loadMs, 0) / 1000;
    const speed = {
      workers: pages.length, runs: runs.length, wallS: Math.round(wallS), playedS: Math.round(played),
      perPagePlay: Math.round((played / playWall) * 10) / 10,
      perPageWithLoad: Math.round((played / (playWall + loadWall)) * 10) / 10,
      overall: Math.round((played / wallS) * 10) / 10,
      meanLoadS: Math.round((loadWall / runs.length) * 10) / 10,
    };
    console.log('\nlevel  id                     goal     wins  mean win  par  flee  meals/min  stage1  losses');
    for (const l of levels) {
      console.log(`${l.label.padEnd(6)} ${String(l.levelId).padEnd(22)} ${l.objective.padEnd(8)} ${l.wins}/${l.runs}   ${String(l.meanWin ?? '-').padStart(6)}  ${String(l.parTime).padStart(4)}  ${String(Math.round(l.fleeShare * 100)).padStart(3)}%  ${String(l.mealsPerMin).padStart(8)}  ${String(l.firstStageS === null ? '-' : Math.round(l.firstStageS)).padStart(5)}  ${l.losses.join(',')}`);
    }
    console.log(`\nspeed: ×${speed.perPagePlay} per page while playing, ×${speed.perPageWithLoad} with level loads (mean load ${speed.meanLoadS}s), ×${speed.overall} overall on ${speed.workers} pages; ${speed.playedS}s of play in ${speed.wallS}s wall`);
    const outFile = option('--out');
    if (outFile) await writeFile(resolve(outFile), JSON.stringify({ runs, levels, speed }, null, 2));
  } finally {
    await browser.close();
    server.stop();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
