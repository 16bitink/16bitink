// Makes src/art/maps/*.webp, the pictures in the map picker, from the maps as they are now. Run it after changing a map: node dev/bots/mapPictures.mjs [p-deep-trench …]
// Needs cwebp.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'src/art/maps');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'maps-'));
const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
await server.listen();
const browser = await chromium.launch({ timeout: 20000, channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  page.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text().slice(0, 500)));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/dev/mapPictures/`);
  await page.waitForFunction(() => window.mapPictures, null, { timeout: 30000 });
  const ids = await page.evaluate(async () => { await mapPictures.ready; return mapPictures.ids; });
  fs.mkdirSync(out, { recursive: true });
  for (const id of ids.filter((i) => process.argv.length < 3 || process.argv.includes(i))) {
    const png = path.join(tmp, `${id}.png`);
    const url = await page.evaluate((i) => mapPictures.shoot(i), id);
    fs.writeFileSync(png, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
    execFileSync('cwebp', ['-quiet', '-q', '82', '-resize', '640', '0', png, '-o', path.join(out, `${id}.webp`)]);
    console.log(id, fs.statSync(path.join(out, `${id}.webp`)).size);
  }
} finally {
  await browser.close();
  await server.close();
  fs.rmSync(tmp, { recursive: true });
}
