// Screenshots a dev page: `node dev/snap.mjs [page] [out.png] [x,y,w,h]` with
// the dev server running (`pnpm dev`). Default: the specimens plate, frozen at
// 0.4 s, saved to dev/shots/specimens.png. VIEW=WxH sets the window size; TOUCH=1 emulates a phone's touch
// screen (dialogs.html: prints window.__issues, the overflow report).
import { chromium } from 'playwright-core';

const [page = 'specimens.html?still=0.4', out = 'dev/shots/specimens.png', clip] = process.argv.slice(2);
const [vw, vh] = (process.env.VIEW ?? '1400x2080').split('x').map(Number);
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const touch = process.env.TOUCH === '1';
  const tab = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, ...(touch ? { hasTouch: true } : {}) });
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  tab.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await tab.goto(`http://localhost:5182/${page}`);
  await tab.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  await tab.waitForTimeout(500);
  const [x, y, width, height] = clip ? clip.split(',').map(Number) : [];
  if (touch && !clip) {
    // A full-page capture resizes the window and breaks the phone media queries: scroll and capture
    // viewport-sized tiles instead, then stitch them on a canvas.
    const size = await tab.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }));
    const tiles = [];
    for (let ty = 0; ty < size.h; ty += vh) {
      for (let tx = 0; tx < size.w; tx += vw) {
        const at = await tab.evaluate(([sx, sy]) => (scrollTo(sx, sy), [scrollX, scrollY]), [tx, ty]);
        await tab.waitForTimeout(80);
        tiles.push({ x: at[0], y: at[1], data: (await tab.screenshot()).toString('base64') });
      }
    }
    const sheet = await browser.newPage();
    const png = await sheet.evaluate(async ({ tiles, w, h }) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      for (const t of tiles) {
        const img = new Image();
        img.src = `data:image/png;base64,${t.data}`;
        await img.decode();
        g.drawImage(img, t.x, t.y);
      }
      return c.toDataURL('image/png').split(',')[1];
    }, { tiles, w: size.w, h: size.h });
    (await import('node:fs')).writeFileSync(out, Buffer.from(png, 'base64'));
  } else await tab.screenshot({ path: out, ...(clip ? { clip: { x, y, width, height } } : { fullPage: true }) });
  const issues = await tab.evaluate(() => window.__issues);
  if (issues?.length) console.log(`overflow report:\n${issues.join('\n')}`);
  if (errors.length) console.error('page errors:\n' + errors.join('\n'));
  console.log(`saved ${out}`);
} finally {
  await browser.close();
}
