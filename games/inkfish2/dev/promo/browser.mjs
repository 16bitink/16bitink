// Opens the promo page on the real graphics chip. Used by snap.mjs and record.mjs.
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const pkg = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** The page is exactly the size of the video. SHARP=1 draws one pixel for each video pixel instead of four: faster, rougher. */
export async function openPromo(query) {
  const server = await createServer({ configFile: path.join(pkg, 'vite.config.ts'), root: pkg, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
  await server.listen();
  const browser = await chromium.launch({ channel: 'chrome', headless: true, timeout: 30_000, args: ['--use-angle=metal', '--enable-gpu'] });
  const close = async () => {
    await browser.close();
    await server.close();
  };
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: Number(process.env.SHARP ?? 2) });
    const failed = new Promise((_, reject) => page.on('pageerror', (e) => reject(new Error(`promo page failed: ${e.message}`))));
    failed.catch(() => undefined);
    page.on('console', (m) => m.type() === 'error' && process.stderr.write(`CONSOLE ${m.text().slice(0, 700)}\n`));
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/dev/promo/promo.html?record&${query}`);
    await Promise.race([page.waitForFunction(() => typeof window.promo?.draw === 'function', null, { timeout: 60_000 }), failed]);
    const gpu = await page.evaluate(() => window.promo.gpu);
    if (/swiftshader|llvmpipe|software/i.test(gpu)) throw new Error(`Chrome is drawing without the graphics chip (${gpu})`);
    /** One frame as PNG bytes. */
    const frame = async (t) => {
      const png = await page.evaluate((s) => {
        window.promo.draw(s);
        return document.getElementById('promo').toDataURL('image/png').split(',')[1];
      }, t);
      return Buffer.from(png, 'base64');
    };
    const wav = async () => Buffer.from(await page.evaluate(() => window.promo.audioBase64()), 'base64');
    return { page, frame, wav, close };
  } catch (error) {
    await close();
    throw error;
  }
}
