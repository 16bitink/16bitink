// Chapter 2's pictures fail to load, or come late: nobody may end on an empty screen or be pulled out of a level.
import { open } from './open.mjs';
const FOREST = /assets\/(forest|moss|bark)-.*\.webp/;
const ok = (what, yes) => { console.log(yes ? 'ok  ' : 'FAIL', what); if (!yes) process.exitCode = 1; };
let mode = 'fail', letGo = () => {};
const held = new Promise((r) => (letGo = r));
const setup = (save) => async (page) => {
  await page.route(FOREST, async (r) => { if (mode === 'fail') return r.abort(); if (mode === 'late') await held; return r.continue(); });
  await page.addInitScript((save) => { if (!localStorage.getItem('inkfish2:save')) localStorage.setItem('inkfish2:save', save); }, JSON.stringify(save));
};
const ids = ['first-light', 'small-door', 'crystal-garden'];
{
  // Unknown ids are ignored, so ask the game for the real ones first.
  const { page, close } = await open(async () => {});
  ids.splice(0, 9, ...(await page.evaluate(() => inkfish2.levels.slice(0, 10).map((l) => l.id)))); await close();
}
const done = { version: 1, levels: Object.fromEntries(ids.map((id) => [id, { pearls: [] }])) };
{
  const { page, close } = await open(setup(done));
  await page.locator('.mapcard').waitFor({ timeout: 8000 }).catch(() => {});
  ok('no pictures at the start: the chapter 1 map opens', (await page.locator('.mapcard').count()) === 1 && (await page.textContent('body')).includes('The Glowing Reef'));
  ok('and it says why', (await page.locator('.loading-note').textContent()).includes('could not load'));
  mode = 'ok'; await page.evaluate(() => inkfish2.toMap(2)); await page.waitForTimeout(1500);
  ok('back online, the door opens', (await page.textContent('body')).includes('The Drowned Forest') && (await page.locator('.loading-note').count()) <= 1);
  await close();
}
{
  mode = 'late'; const { page, close } = await open(setup({ version: 1, levels: Object.fromEntries(ids.slice(0, 9).map((id) => [id, { pearls: [] }])) }));
  const win = () => page.evaluate(() => { inkfish2.levels[9].goal.hits = 0; inkfish2.play(10); document.querySelector('.intro .main').click(); });
  await win(); const last = await page.evaluate(() => { const s = inkfish2.screen(); window.kept = s; const w = s.world; w.safe = 1e9; w.step = 4; w.you.size = 1; w.points = 90; return !!s; });
  ok('level 10 is open', last);
  // The giant's three hits are play.mjs's job; here only the question at the end matters.
  const asked = await page.locator('.win').waitFor({ timeout: 4000 }).then(() => true, () => false);
  if (asked) {
    await page.getByRole('button', { name: 'Next level' }).click(); ok('a late chapter says Loading', (await page.locator('.loading-note').count()) === 1);
    await page.getByRole('button', { name: 'Keep exploring' }).click(); ok('Keep exploring stops the wait', (await page.locator('.loading-note').count()) === 0);
    letGo(); await page.waitForTimeout(2500); ok('and you are still in level 10', await page.evaluate(() => inkfish2.screen() === kept));
  }
  ok('the end question was reached', asked);
  await close();
}
