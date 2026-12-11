// Records the scripted demo (?demo=1) to dev/art-slice/shots/demo.mp4 (needs ffmpeg).
//   node dev/art-slice/record.mjs [baseUrl] [seconds] [skip]
// `skip` drops that many seconds of the opening run from the clip.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'shots');
mkdirSync(out, { recursive: true });
const base = process.argv[2] ?? 'http://localhost:5185/art-slice/';
const seconds = Number(process.argv[3] ?? 8);
const skip = Number(process.argv[4] ?? 1.6);
const size = { width: 1920, height: 1080 };
const tmp = mkdtempSync(join(tmpdir(), 'slice-rec-'));

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1, recordVideo: { dir: tmp, size } });
  const page = await context.newPage();
  const t0 = Date.now();
  await page.goto(`${base}?demo=1`, { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction(() => window.slice !== undefined, null, { timeout: 15000 });
  const lead = (Date.now() - t0) / 1000 + 0.3;
  await page.waitForTimeout((seconds + skip) * 1000 + 300);
  await context.close();
  const webm = join(tmp, readdirSync(tmp).find((f) => f.endsWith('.webm')));
  const mp4 = join(out, 'demo.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', (lead + skip).toFixed(2), '-i', webm, '-t', String(seconds),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-r', '30', mp4]);
  console.log('clip', mp4);
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
