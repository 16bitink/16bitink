// The fishes won are the same in every mode with friends: node dev/bots/fishes.mjs. Run `pnpm build` first.
import { open } from './open.mjs';
import { choose, toCrew } from './room.mjs';

const { page, shot, close } = await open((p) => p.addInitScript(() => localStorage.setItem('inkfish2:save', JSON.stringify({ version: 1, levels: { 'c1-the-giant': { pearls: [] }, 'c2-the-old-eel': { pearls: [] } } }))));
let bad = 0;
const check = (name, ok, more = '') => {
  console.log(ok ? 'ok  ' : 'FAIL', name, more);
  if (!ok) bad++;
};
async function look(name, want) {
  await toCrew(page);
  await page.click('.seat.you');
  await page.waitForTimeout(700);
  const got = await page.$$eval('.fish:not(:disabled)', (l) => l.map((b) => b.textContent));
  check(name, got.length === want.length && want.every((w, i) => got[i].startsWith(w)), JSON.stringify(got));
  console.log('    shut:', JSON.stringify(await page.$$eval('.fish:disabled', (l) => l.map((b) => b.textContent))));
  await shot(`fishes-${name.split(' ')[0]}`);
}
check('the card beside the map offers no fish you have', !(await page.$('.prize')));
const DONE = '.topline >> text=Done';
await toCrew(page);
for (const mode of ['Hunt', 'Puzzles', 'Feast', 'Hunger Games']) {
  await choose(page, mode);
  await look(`${mode} has the fishes won`, ['Ribbonfin', 'Skipper', 'Icebreaker']);
  if (mode !== 'Hunger Games') await page.click(DONE);
}
await page.click('.fish:has-text("Icebreaker")');
await page.click('.topline >> text=Done');
check('no prize is left at the boss', !(await page.$('.crewcard .prize')));
check('the picked fish is kept', (await page.$eval('.seat.you img', (i) => i.alt)) === 'Icebreaker');
await page.goto(`${page.url().split('?')[0]}?all`);
await page.waitForFunction(() => window.inkfish2, null, { timeout: 20000 });
await look('opening all levels opens no fish', ['Ribbonfin', 'Skipper', 'Icebreaker']);
await page.goto(`${page.url().split('?')[0]}?free`);
await page.waitForFunction(() => window.inkfish2, null, { timeout: 20000 });
await look('free players have the first fish', ['Ribbonfin']);
await close();
process.exit(bad ? 1 : 0);
