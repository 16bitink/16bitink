// Records promo shorts to promo/<name>.mp4 at the repo's top, frame by frame, so every frame is exact whatever the machine's speed.
//   node dev/promo/record.mjs                 -> every short below
//   node dev/promo/record.mjs --only last     -> those whose name contains "last"
// Needs ffmpeg and Google Chrome.
import { spawn } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { openPromo } from './browser.mjs';

const FPS = 30;
const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../promo');
const VARIANTS = [{ name: 'inkfish2-who-gets-eaten-last', query: 'short=foodchain3d' }];

const onlyAt = process.argv.indexOf('--only');
const only = onlyAt > 0 ? process.argv[onlyAt + 1] : '';
if (onlyAt > 0 && !only) throw new Error('--only takes part of a name');
const chosen = VARIANTS.filter((v) => v.name.includes(only));
if (!chosen.length) throw new Error(`No short is called "${only}": ${VARIANTS.map((v) => v.name).join(', ')}`);

/** ffmpeg fed through stdin. `write` waits for the pipe, and fails instead of hanging if ffmpeg dies. */
function encoder(args) {
  const child = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`))));
  });
  child.stdin.on('error', () => undefined);
  done.catch(() => undefined);
  const write = async (chunk) => {
    if (!child.stdin.write(chunk)) await Promise.race([new Promise((r) => child.stdin.once('drain', r)), done]);
  };
  return { write, finish: () => (child.stdin.end(), done), kill: () => child.kill('SIGKILL') };
}

async function record({ name, query }) {
  const { page, frame, wav, close } = await openPromo(query);
  const tmp = path.join(outDir, `.${name}`);
  const out = path.join(outDir, `${name}.mp4`);
  let ffmpeg;
  try {
    const seconds = await page.evaluate(() => window.promo.loopSeconds);
    const frames = Math.round(seconds * FPS);
    if (Math.abs(frames - seconds * FPS) > 1e-6) throw new Error(`A loop of ${seconds} s is not a whole number of frames`);
    await mkdir(tmp, { recursive: true });
    const sound = path.join(tmp, 'audio.wav');
    await writeFile(sound, await wav());
    ffmpeg = encoder(['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', sound,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]);
    for (let i = 0; i < frames; i++) {
      await ffmpeg.write(await frame(i / FPS));
      if (i % FPS === 0) process.stdout.write(`\r${name}: ${i}/${frames} frames`);
    }
    await ffmpeg.finish();
    process.stdout.write(`\r${name}: wrote ${out}\n`);
  } catch (error) {
    ffmpeg?.kill();
    await rm(out, { force: true });
    throw error;
  } finally {
    await rm(tmp, { recursive: true, force: true });
    await close();
  }
}
await mkdir(outDir, { recursive: true });
for (const variant of chosen) await record(variant);
