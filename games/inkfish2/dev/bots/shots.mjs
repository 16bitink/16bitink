// Pictures of the map, the panels, and the opening of the levels named on the command line.
import { open } from './open.mjs';
const { page, shot, close } = await open();
const tag = process.env.SIZE ? `-${process.env.SIZE}` : '';
for (const what of process.argv.slice(2)) {
  if (what === 'map') { await page.evaluate(() => inkfish2.toMap()); await page.waitForTimeout(1500); }
  else if (what === 'mapend') { await page.evaluate(() => inkfish2.toMap()); await page.evaluate(() => inkfish2.openAll()); await page.waitForTimeout(400); await page.evaluate(() => { for (let i = 0; i < 9; i++) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); }); await page.waitForTimeout(3500); }
  else if (/^map\d$/.test(what)) { await page.evaluate((n) => inkfish2.toMap(n), Number(what[3])); await page.waitForTimeout(1500); }
  else if (what === 'intro') { await page.evaluate(() => inkfish2.play(3)); await page.waitForTimeout(900); }
  else if (/^cards\d*$/.test(what)) { await page.evaluate((n) => { inkfish2.play(n); document.querySelector('.intro .main').click(); const w = inkfish2.screen().world; w.own = { ...w.own, speed: 1, jaws: 1 }; w.step = 2; w.you.size = 0.56; w.pending = 1; w.changed(); }, Number(what.slice(5) || 1)); await page.waitForTimeout(1300); }
  else if (what === 'win') { await page.evaluate(() => { inkfish2.play(1); document.querySelector('.intro .main').click(); const w = inkfish2.screen().world; w.step = 3; w.pearls[0].taken = true; w.changed(); }); await page.waitForTimeout(3200); }
  else { await page.evaluate((n) => { inkfish2.play(n); document.querySelector('.intro .main').click(); inkfish2.screen().world.safe = 1e9; }, Number(what)); await page.waitForTimeout(1700); }
  await shot(`${what}${tag}`);
}
console.log(process.argv.slice(2).join(' '), await page.evaluate(() => inkfish2.stage.fps().toFixed(0)), 'fps');
await close();
