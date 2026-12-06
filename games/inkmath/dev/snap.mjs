// Screenshots of the game for review: `node dev/snap.mjs` with the dev server running (`pnpm dev`, port 5183).
// Saves a phone (390x844) and a desktop (1280x800) shot of the town, map and each play into dev/shots/.
// SHOTS=town,map filters by name.
import { chromium } from 'playwright-core';

// In-page helpers for the actions: click a button by its text n times, type keys, tap the stage at x%.
const HELP = `const click = (t, n = 1) => { for (let i = 0; i < n; i++) [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === t)?.click(); };
const key = (s) => [...s].forEach((k) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k })));
const tapStage = (fx) => { const s = document.querySelector('.stage'); const r = s.getBoundingClientRect(); s.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + r.width * fx, clientY: r.top + r.height * 0.6, bubbles: true })); };`;
const SHOTS = [
  ['town-mid', '?demo=mid'],
  ['town-all', '?demo=all'],
  ['town-new', '?demo=new'],
  ['gift', '?demo=mid&gift'],
  ['map', '?demo=mid&screen=map'],
  ['settings', '?demo=mid&screen=settings'],
  ['play-number-line-hop', '?demo=all&job=add-few', "click('+1', 3)"],
  ['play-number-line-count', '?demo=all&job=pearl-count', "key('4')"],
  ['play-number-line-estimate', '?demo=all&job=good-guess', 'tapStage(0.62)'],
  ['play-pearl-strings', '?demo=all&job=big-numbers', "click('+100', 3); click('+10', 4); click('+1', 12)"],
  ['play-pearl-words', '?demo=all&job=words-numbers'],
  ['play-sort-shells', '?demo=all&job=line-up', "document.querySelector('.stage .card')?.click()"],
  ['play-bond-balance', '?demo=all&job=missing-pieces', "key('3')"],
  ['play-column-workshop', '?demo=all&job=column-adding', "key('7')"],
  ['play-column-taking', '?demo=all&job=column-taking'],
  ['feedback-miss', '?demo=all&job=add-few', "click('Land here')"],
  ['feedback-right', '?demo=all&job=tens-jump', 'click(String(eval(document.querySelector(".prompt p").textContent.replace("What is ","").replace("?","").replace("−","-").replace(/,/g,""))).replace(/\\B(?=(\\d{3})+(?!\\d))/g, ","))'],
  ['watch-pearl-count', '?demo=new&job=pearl-count&phase=watch'],
  ['try-big-numbers', '?demo=new&job=big-numbers&phase=try'],
];
const VIEWS = { phone: [390, 844, true], small: [375, 667, true], desktop: [1280, 800, false] };
const only = (process.env.SHOTS ?? '').split(',').filter(Boolean);
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const [view, [w, h, touch]] of Object.entries(VIEWS)) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
    for (const [name, query] of SHOTS) {
      if (only.length && !only.some((o) => name.startsWith(o))) continue;
      const tab = await ctx.newPage();
      const errors = [];
      tab.on('pageerror', (e) => errors.push(e.message));
      tab.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      await tab.goto(`http://localhost:${process.env.PORT ?? 5183}/${query}`);
      await tab.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
      await tab.evaluate(() => speechSynthesis?.cancel());
      await tab.waitForTimeout(700);
      const act = SHOTS.find((x) => x[0] === name)[2];
      if (act) {
        await tab.evaluate(`${HELP}\n${act}`);
        await tab.waitForTimeout(400);
      }
      const out = `dev/shots/${name}-${view}.png`;
      await tab.screenshot({ path: out });
      if (errors.length) console.error(`${out}: page errors:\n  ${errors.join('\n  ')}`);
      console.log(`saved ${out}`);
      await tab.close();
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
