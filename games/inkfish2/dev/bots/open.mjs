// Serves the build and opens it in Chrome. Run `pnpm build` first. SIZE=390x844 picks the window.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', glb: 'model/gltf-binary' };
export const SHOTS = process.env.SHOTS ?? path.resolve(DIST, '../dev/shots');
fs.mkdirSync(SHOTS, { recursive: true });

export async function open() {
  const [width, height] = (process.env.SIZE ?? '1280x720').split('x').map(Number);
  const server = http.createServer((q, r) => {
    const file = path.join(DIST, path.normalize(q.url.split('?')[0] === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])));
    if (!file.startsWith(DIST) || !fs.existsSync(file)) return r.writeHead(404).end();
    r.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] ?? 'application/octet-stream' }).end(fs.readFileSync(file));
  }).listen(0);
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && console.log('CONSOLE', m.text().slice(0, 700)));
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction(() => window.inkfish2, null, { timeout: 20000 });
  const close = async () => { await browser.close(); server.close(); };
  const shot = (name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
  return { page, shot, close };
}
