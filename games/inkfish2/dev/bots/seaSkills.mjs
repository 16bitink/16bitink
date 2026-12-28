// Skills that need their own upkeep in the open sea: Cold burst thaws again, Warm heart grows a life back. And you can pause and leave while the sea still loads. Run `pnpm build` first.
import { open } from './open.mjs';
const problems = [];
const { page, shot, close } = await open();
page.on('pageerror', (e) => { console.log(e.stack); problems.push('page error'); });
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 80000).unref();
const check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) problems.push(name); };
const ready = () => page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
await page.evaluate(() => inkfish2.toSea());
await ready();
// Far away nothing is loaded yet, and the click comes in the same moment.
const early = await page.evaluate(() => { const s = inkfish2.screen(); s.moveTo(...inkfish2.put(1288, -49)); const was = s.ready; [...document.querySelectorAll('button')].find((b) => /pause/i.test(b.ariaLabel ?? b.textContent)).click(); return { was, paused: s.paused }; });
check('pause opens while the sea fills', !early.was && early.paused && await page.getByRole('button', { name: 'Leave the sea' }).isVisible(), JSON.stringify(early));
await page.getByRole('button', { name: 'Resume' }).click();
await ready();
await page.evaluate(() => { const s = inkfish2.screen(); const w = s.world; w.step = 6; w.points = w.level.points[5]; w.you.size = w.level.sizes[5]; w.pending = 0; s.moveTo(...inkfish2.put(885, 0)); });
await ready();
await page.waitForTimeout(2500);
const cold = await page.evaluate(() => { const w = inkfish2.screen().world; w.own = { ...w.own, regrow: 1 }; w.hearts = 1; const f = w.predators.find((q) => q.away <= 0 && q.caught === null); if (!f) return null; f.frozen = f.stun = 3; window.cold = f; const p = w.you.root.position; f.root.position.set(p.x + 6, p.y, 0); return f.size; });
check('there is a hunter to freeze', cold !== null, cold);
await page.waitForTimeout(900);
await shot('skill-frozen');
await page.waitForTimeout(3500);
check('it thaws', await page.evaluate(() => window.cold.frozen === 0));
for (let i = 0; i < 28; i++) { await page.evaluate(() => { const w = inkfish2.screen().world; w.safe = 99; w.pending = 0; document.querySelector('.evolve button')?.click(); }); await page.waitForTimeout(1000); if (await page.evaluate(() => inkfish2.screen().world.hearts > 1)) break; }
check('a life grows back', await page.evaluate(() => inkfish2.screen().world.hearts === 2));
console.log(problems.length ? `PROBLEMS: ${problems.join(' | ')}` : 'all ok');
await Promise.race([close(), new Promise((r) => setTimeout(r, 3000))]);
process.exit(problems.length ? 1 : 0);
