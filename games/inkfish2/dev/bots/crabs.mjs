// Lantern crabs and stinging jellyfish: hide, crack, eat, pinch, sting you, sting a hunter. Leaves pictures of each.
import { open } from './open.mjs';
const { page, shot, close } = await open();
const ok = (name, good, more = '') => { console.log(good ? 'ok  ' : 'FAIL', name, more); if (!good) process.exitCode = 1; };
const size = process.env.SIZE ?? 'wide';
await page.evaluate(() => {
  inkfish2.stage.renderer.setAnimationLoop(null);
  window.t = 1000;
  window.start = (n) => { inkfish2.play(n); document.querySelector('.intro .main').click(); window.s = inkfish2.screen(); window.w = s.world; for (const f of w.shoal) f.size = 0.17; };
  // The crabs, by their picture; nearest first.
  window.crabs = () => { const out = []; w.place.group.traverse((o) => { if (o.isMesh && o.material.map === window.crabMap && o.parent.parent === w.place.group) out.push(o.parent); }); return [...new Set(out)]; };
  window.find = () => { w.place.group.traverse((o) => { if (o.isMesh && /crab/.test(o.material.map?.image?.currentSrc ?? o.material.map?.image?.src ?? '')) window.crabMap = o.material.map; }); return !!window.crabMap; };
  // Holds you at a spot next to something, for some seconds. `each` can end it.
  window.hold = (at, sec, each = () => false, away = true) => { for (let i = 0; i < sec * 60; i++) { const [x, y] = at(); if (w.hearts > 0) w.you.root.position.set(x, y, 0); if (away) for (const f of w.predators) { f.away = 9; f.root.visible = false; } s.steerTo(x, y); s.frame(1 / 60, (t += 1 / 60)); if (each()) return i / 60; } return -1; };
  // Where a jellyfish has drifted to: the same sum as in src/engine/glow.ts.
  window.jelly = (i) => { const [x, y] = w.level.stingers[i]; return [x + Math.sin(t * 0.11 + i * 2) * 1.6, y + Math.sin(t * 0.21 + i) * 0.9]; };
  window.draw = () => inkfish2.stage.renderer.render(inkfish2.stage.scene, inkfish2.stage.camera);
  window.msg = () => document.querySelector('.msg')?.textContent ?? '';
});
const look = async (name) => { await page.evaluate(() => draw()); await shot(`${name}-${size}`); };

let r = await page.evaluate(() => { start(3); return { found: find(), n: crabs().length }; });
ok('level 3 has its crabs', r.found && r.n === 4, JSON.stringify(r));
await page.evaluate(() => { window.c = crabs()[0]; hold(() => [c.position.x + 4.5, c.position.y + 1.5], 1.5); });
await look('crab-walk');
r = await page.evaluate(() => { hold(() => [c.position.x + 2, c.position.y + 1.2], 0.9); return { there: c.visible, x: c.position.x, said: msg() }; });
ok('a small crab hides and cannot be bitten in its shell', r.there && /shell/.test(r.said), JSON.stringify(r));
await look('crab-shell');
r = await page.evaluate(() => { const from = w.points; const at = hold(() => [c.position.x + 0.9, c.position.y + 0.1], 6, () => { w.you.dir = -1; return !c.visible; }); return { at, points: w.points - from, said: msg() }; });
ok('it comes out and is a meal', r.at > 0 && r.points >= 3, JSON.stringify(r));
r = await page.evaluate(() => { start(3); window.c = crabs()[0]; const p = w.you.root.position; hold(() => [c.position.x + 2.6, c.position.y], 0.4); w.dash = 0; w.you.v.set(0, 0); s.steerTo(c.position.x, c.position.y); s.frame(1 / 60, (t += 1 / 60)); let at = -1; for (let i = 0; i < 90 && at < 0; i++) { s.steerTo(c.position.x, c.position.y); if (i === 0) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); s.frame(1 / 60, (t += 1 / 60)); if (!c.visible) at = i / 60; } return { at, points: w.points }; });
ok('a dash cracks the shell', r.at >= 0 && r.at < 0.9, JSON.stringify(r));
r = await page.evaluate(() => { start(3); window.c = crabs()[1]; const had = w.hearts; const warn = hold(() => [c.position.x + 0.5, c.position.y + 1], 0.5); return { had, hearts: w.hearts, warn }; });
ok('a big crab warns first', r.hearts === r.had, JSON.stringify(r));
await look('crab-claws');
r = await page.evaluate(() => { const at = hold(() => [c.position.x + 0.5, c.position.y + 1], 3, () => w.hearts < 3); return { at, hearts: w.hearts, lost: w.hearts }; });
ok('then it pinches, once', r.at >= 0 && r.hearts === 2, JSON.stringify(r));
r = await page.evaluate(() => { w.safe = 0; w.hearts = 3; w.step = 4; w.you.size = 1; w.points = 90; const at = hold(() => [c.position.x + 1.3, c.position.y + 0.1], 8, () => { w.you.dir = -1; return !c.visible; }); return { at, hearts: w.hearts }; });
ok('and is a meal once you are bigger', r.at >= 0 && r.hearts === 3, JSON.stringify(r));

r = await page.evaluate(() => { start(4); hold(() => { const [x, y] = jelly(0); return [x + 4, y]; }, 2); return { said: msg() }; });
await look('jelly');
ok('a jellyfish explains itself', /Stinging/.test(r.said), r.said);
r = await page.evaluate(() => { const at = hold(() => { const [x, y] = jelly(0); return [x + 0.3, y - 0.5]; }, 3, () => w.you.stun > 0); const p = w.you.root.position; const x0 = p.x; const stun = w.you.stun; const y0 = p.y; for (let i = 0; i < 40; i++) { s.steerTo(p.x + 9, p.y); s.frame(1 / 60, (t += 1 / 60)); } window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); return { at, stun, went: Math.hypot(p.x - x0, p.y - y0), hearts: w.hearts, dashed: w.dash > 0 }; });
ok('it stuns you, without a life lost', r.at >= 0 && r.stun > 0.9 && r.went < 2.5 && r.hearts === 3 && !r.dashed, JSON.stringify(r));
await look('jelly-stung');
r = await page.evaluate(() => { const p = w.you.root.position, x0 = p.x; for (let i = 0; i < 75; i++) { s.steerTo(p.x + 9, p.y); s.frame(1 / 60, (t += 1 / 60)); } return { went: p.x - x0, stun: w.you.stun }; });
ok('and lets you go again', r.stun === 0 && r.went > 2, JSON.stringify(r));
r = await page.evaluate(() => { start(4); const [x, y] = jelly(1), h = w.predators[1]; let at = -1; for (let i = 0; i < 240 && at < 0; i++) { h.away = 0; h.root.position.set(x, y - 0.4, 0); w.you.root.position.set(x + 5, y, 0); w.safe = 9; s.steerTo(x + 5, y); s.frame(1 / 60, (t += 1 / 60)); if (h.stun > 0) at = i / 60; } return { at, stun: h.stun, you: w.you.stun, said: msg() }; });
ok('it stuns a hunter for you', r.at >= 0 && r.stun > 4 && r.you === 0 && /hunter is stung/.test(r.said), JSON.stringify(r));
await look('jelly-hunter');
await close();
