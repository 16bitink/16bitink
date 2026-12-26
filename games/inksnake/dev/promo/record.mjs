// Records the promo loop (dev/promo.html) to MP4, frame by frame, so every
// frame is exact whatever the machine's speed.
//
//   pnpm --filter @16bitink/inksnake promo                    -> every variant below, as promo/<name>.mp4
//   pnpm --filter @16bitink/inksnake promo -- --loops 2       -> the loop played twice in each file
//   pnpm --filter @16bitink/inksnake promo -- --only krait   -> just the variants whose name contains "krait"
//   pnpm --filter @16bitink/inksnake promo -- --only krait --from 5 --to 9
//                                                            -> part of a video, as promo/<name>-5-9.mp4 (a preview)
//
// Needs ffmpeg on PATH and Google Chrome installed (driven by playwright-core).
import { spawn } from 'node:child_process';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const FPS = 30;
const here = path.dirname(fileURLToPath(import.meta.url));
const pkg = path.resolve(here, '../..');
// The repo's top-level promo/, shared by every game and the site.
const outDir = path.resolve(pkg, '../../promo');

const args = process.argv.slice(2);
const loopsAt = args.indexOf('--loops');
const loops = loopsAt >= 0 ? Number(args[loopsAt + 1]) : 1;
if (!Number.isInteger(loops) || loops < 1) throw new Error('--loops takes a whole number from 1');
const onlyAt = args.indexOf('--only');
const only = onlyAt >= 0 ? args[onlyAt + 1] : null;
if (onlyAt >= 0 && !only) throw new Error('--only takes part of a variant name');
const secondsArg = (flag) => {
  const at = args.indexOf(flag);
  if (at < 0) return null;
  const value = Number(args[at + 1]);
  if (!Number.isFinite(value) || value < 0) throw new Error(`${flag} takes a time in seconds`);
  return value;
};
const from = secondsArg('--from');
const to = secondsArg('--to');
if (from !== null && to !== null && to <= from) throw new Error('--to must come after --from');

/**
 * What gets recorded, as promo/<name>.mp4. `start` is where in the loop the
 * file begins (seconds); every narrated short opens on its hook at 0.
 */
const VARIANTS = [
  { name: 'inksnake-sea-krait', query: '&short=krait', start: 0 },
  { name: 'inksnake-python-croc', query: '&short=python', start: 0 },
  { name: 'inksnake-egg-eater', query: '&short=eggeater', start: 0 },
  { name: 'inksnake-spider-tail', query: '&short=spidertail', start: 0 },
  { name: 'inksnake-how-did-that-fit-chicken', query: '&short=gulphen', start: 0 },
  { name: 'inksnake-heartbeat', query: '&short=heartbeat', start: 0 },
  { name: 'inksnake-python-bear', query: '&short=pythonbear', start: 0 },
  { name: 'inksnake-eagle-snatch', query: '&short=eaglesnatch', start: 0 },
  { name: 'inksnake-king-cobra-python', query: '&short=cobra', start: 0 },
  { name: 'inksnake-python-deer', query: '&short=deer', start: 0 },
  { name: 'inksnake-boa-bats', query: '&short=boabats', start: 0 },
  { name: 'inksnake-hognose-plays-dead', query: '&short=hognose', start: 0 },
  { name: 'inksnake-honey-badger', query: '&short=badger', start: 0 },
  { name: 'inksnake-how-did-that-fit-capybara', query: '&short=gulpcapy', start: 0 },
  { name: 'inksnake-how-did-that-fit-caiman', query: '&short=gulpcaiman', start: 0 },
  { name: 'inksnake-how-did-that-fit-python', query: '&short=gulppython', start: 0 },
  { name: 'inksnake-how-did-that-fit-eel', query: '&short=gulpmoray', start: 0 },
  { name: 'inksnake-secretary-bird-kick', query: '&short=secretary', start: 0 },
  { name: 'inksnake-how-did-that-fit-turtle', query: '&short=gulpturtle', start: 0 },
  { name: 'inksnake-how-did-that-fit-toad', query: '&short=gulptoad', start: 0 },
  { name: 'inksnake-roadrunner-rattlesnake', query: '&short=roadrunner', start: 0 },
  { name: 'inksnake-titanoboa', query: '&short=titanoboa', start: 0 },
  { name: 'inksnake-how-did-that-fit-piranha', query: '&short=gulppiranha', start: 0 },
  { name: 'inksnake-how-did-that-fit-egret', query: '&short=gulpegret', start: 0 },
  { name: 'inksnake-how-did-that-fit-giant-rat', query: '&short=gulprat', start: 0 },
  { name: 'inksnake-meerkat-scorpions', query: '&short=meerkat', start: 0 },
  { name: 'inksnake-mongoose-cobra', query: '&short=mongoose', start: 0 },
  { name: 'inksnake-how-did-that-fit-bat', query: '&short=gulpbat', start: 0 },
  { name: 'inksnake-how-did-that-fit-egg', query: '&short=gulpegg', start: 0 },
  { name: 'inksnake-how-did-that-fit-gecko', query: '&short=gulpgecko', start: 0 },
  { name: 'inksnake-real-timon-and-pumbaa', query: '&short=timon', start: 0 },
  { name: 'inksnake-python-power-line', query: '&short=powerline', start: 0 },
  { name: 'inksnake-how-did-that-fit-rattlesnake', query: '&short=gulprattle', start: 0 },
  { name: 'inksnake-python-golf-balls', query: '&short=golfballs', start: 0 },
  { name: 'inksnake-flying-snake', query: '&short=flyingsnake', start: 0 },
  { name: 'inksnake-not-a-snake-caterpillar', query: '&short=snakecaterpillar', start: 0 },
  { name: 'inksnake-how-did-that-fit-bullfrog', query: '&short=gulpfrog', start: 0 },
  { name: 'inksnake-how-did-that-fit-kangaroo-rat', query: '&short=gulpkrat', start: 0 },
  { name: 'inksnake-how-did-that-fit-raccoon', query: '&short=gulpraccoon', start: 0 },
  { name: 'inksnake-how-did-that-fit-fox', query: '&short=gulpfox', start: 0 },
  { name: 'inksnake-how-did-that-fit-coyote', query: '&short=gulpcoyote', start: 0 },
  { name: 'inksnake-how-did-that-fit-opossum', query: '&short=gulpopossum', start: 0 },
  { name: 'inksnake-how-did-that-fit-honey-badger', query: '&short=gulpbadger', start: 0 },
  { name: 'inksnake-how-did-that-fit-hedgehog', query: '&short=gulphedgehog', start: 0 },
  { name: 'inksnake-how-did-that-fit-monitor-lizard', query: '&short=gulpmonitor', start: 0 },
  { name: 'inksnake-how-did-that-fit-peacock', query: '&short=gulppeacock', start: 0 },
  { name: 'inksnake-how-did-that-fit-hornbill', query: '&short=gulphornbill', start: 0 },
  { name: 'inksnake-how-did-that-fit-armadillo', query: '&short=gulparmadillo', start: 0 },
  // Long-form (16:9, not looping): only when named, e.g. --only long. Loudness to YouTube's -14 LUFS.
  { name: 'inksnake-long-swallow', page: 'longform.html', query: '&video=swallow', start: 0, audioFilter: 'loudnorm=I=-14:TP=-1.5:LRA=11', onlyByName: true },
];
const chosen = only ? VARIANTS.filter((v) => v.name.includes(only)) : VARIANTS.filter((v) => !v.onlyByName);
if (chosen.length === 0) throw new Error(`No variant name contains "${only}": ${VARIANTS.map((v) => v.name).join(', ')}`);

/** Starts a process fed through stdin. `write` waits for the pipe to drain, and fails instead of hanging if the process dies. */
function run(cmd, cmdArgs) {
  const child = spawn(cmd, cmdArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited with ${code}`))));
  });
  // A dead pipe is reported through `done`; don't let EPIPE crash the process first.
  child.stdin.on('error', () => undefined);
  done.catch(() => undefined);
  const write = async (chunk) => {
    if (child.stdin.write(chunk)) return;
    await Promise.race([new Promise((r) => child.stdin.once('drain', r)), done]);
    if (child.exitCode !== null) await done;
  };
  return { write, end: () => child.stdin.end(), kill: () => child.kill('SIGKILL'), done };
}

/** Resolves when the page has set up window.promo; rejects at once on a page error. */
function promoReady(page) {
  let onError;
  const failed = new Promise((_, reject) => {
    onError = (e) => reject(new Error(`promo page failed: ${e.message}`));
    page.on('pageerror', onError);
  });
  const ready = page.waitForFunction(() => typeof window.promo?.draw === 'function', null, { timeout: 120_000 });
  return Promise.race([ready, failed]).finally(() => page.off('pageerror', onError));
}

async function record(page, base, variant) {
  await page.goto(`${base}/${variant.page ?? 'promo.html'}?record${variant.query.replace(/ /g, '+')}`);
  await promoReady(page);
  const loopSeconds = await page.evaluate(() => window.promo.loopSeconds);
  const frames = Math.round(loopSeconds * FPS);
  if (Math.abs(frames - loopSeconds * FPS) > 1e-6) throw new Error(`Loop of ${loopSeconds}s is not a whole number of frames at ${FPS} fps`);
  // A part of the video (--from/--to), for previews: whole frames, inside the video.
  const first = from === null ? 0 : Math.min(frames, Math.round(from * FPS));
  const last = to === null ? frames : Math.min(frames, Math.round(to * FPS));
  if (last <= first) throw new Error(`--from/--to leave no frames: the video is ${loopSeconds}s long`);
  const part = first > 0 || last < frames;
  if (part && loops > 1) throw new Error('--from/--to record part of one pass: leave out --loops');

  const tmp = path.join(outDir, `.${variant.name}`);
  await mkdir(tmp, { recursive: true });
  const out = path.join(outDir, part ? `${variant.name}-${+(first / FPS).toFixed(2)}-${+(last / FPS).toFixed(2)}.mp4` : `${variant.name}.mp4`);
  let ffmpeg;
  try {
    const wav = path.join(tmp, 'audio.wav');
    await writeFile(wav, Buffer.from(await page.evaluate((start) => window.promo.audioBase64(start), variant.start), 'base64'));
    ffmpeg = run('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
      ...(part ? ['-ss', String(first / FPS)] : []),
      '-stream_loop', String(loops - 1), '-i', wav,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
      // loudnorm works at 192 kHz inside: bring it back to 48 kHz for AAC.
      ...(variant.audioFilter ? ['-af', variant.audioFilter, '-ar', '48000'] : []),
      '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart',
      out,
    ]);
    const count = last - first;
    for (let loop = 0; loop < loops; loop++) {
      for (let i = first; i < last; i++) {
        const png = await page.evaluate((s) => {
          window.promo.draw(s);
          return document.getElementById('promo').toDataURL('image/png').split(',')[1];
        }, (variant.start + i / FPS) % loopSeconds);
        await ffmpeg.write(Buffer.from(png, 'base64'));
        if (i % FPS === 0) process.stdout.write(`\r${variant.name}: ${loop * count + i - first}/${loops * count} frames`);
      }
    }
    ffmpeg.end();
    await ffmpeg.done;
  } catch (error) {
    ffmpeg?.kill();
    await rm(out, { force: true });
    throw error;
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
  process.stdout.write(`\r${variant.name}: wrote ${path.relative(process.cwd(), out)}\n`);
}

await mkdir(outDir, { recursive: true });
const server = await createServer({ configFile: path.join(pkg, 'vite.config.ts'), root: path.join(pkg, 'dev'), server: { port: 0, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const base = server.resolvedUrls.local[0].replace(/\/$/, '');
  const page = await browser.newPage({ viewport: { width: 600, height: 1000 } });
  for (const variant of chosen) await record(page, base, variant);
} finally {
  await browser.close();
  await server.close();
}
