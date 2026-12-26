// Jumps out of the water in level 1: checks the rules and takes pictures through one leap. SIZE picks the window.
import { open } from './open.mjs';
const { page, shot, close } = await open();
const tag = process.env.SIZE ? `-${process.env.SIZE}` : '';
let bad = 0;
const check = (ok, what, more = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, more); };
await page.evaluate(() => {
  const { stage } = inkfish2; stage.renderer.setAnimationLoop(null);
  window.setup = (x, y, step) => { inkfish2.play(1); document.querySelector('.intro .main').click(); const s = inkfish2.screen(), w = s.world; window.T = 1000; w.safe = 99; w.step = step; w.points = [0, 15, 45][step - 1]; w.you.size = [0.42, 0.56, 0.76][step - 1]; w.you.root.position.set(x, y, 0); w.changed(); window.high = 0; window.flew = 0; };
  window.run = (sec, dx, dy) => { const s = inkfish2.screen(), w = s.world, p = w.you.root.position; for (let i = 0; i < sec * 60; i++) { for (const q of w.shoal) { q.root.position.set(p.x, -200, 0); q.caught = null; q.root.visible = false; } s.steerTo(p.x + dx, p.y + dy); s.frame(1 / 60, (T += 1 / 60)); high = Math.max(high, p.y); if (w.air > 0) flew++; } stage.renderer.render(stage.scene, stage.camera); document.getElementById('app').classList.add('in'); return { x: +p.x.toFixed(2), y: +p.y.toFixed(2), air: w.air, high: +high.toFixed(2), flew, points: w.points, pearls: w.pearls.filter((q) => q.taken).length }; };
  window.dash = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
});
const go = async (x, y, step, sec, dx, dy, dash) => page.evaluate(([x, y, step, sec, dx, dy, dash]) => { setup(x, y, step); run(0.3, dx, dy); if (dash) window.dash(); return run(sec, dx, dy); }, [x, y, step, sec, dx, dy, dash]);
let r = await go(-14, 5.8, 1, 3, 6, 0.6); check(r.flew === 0, 'swimming along the surface stays in the water', JSON.stringify(r));
r = await go(-14, 5.9, 1, 0.6, 1, 4); check(r.flew > 0, 'holding up at the surface leaps', JSON.stringify(r));
r = await page.evaluate(() => { setup(-14, 5.9, 1); const w = inkfish2.screen().world; for (let i = 0; i < 60 && !w.air; i++) run(1 / 60, 0, 5); run(0.1, 0, 5); dash(); return run(0.7, 0, 5); }); check(r.high > 10, 'a dash just after a hop makes it a high leap', JSON.stringify(r));
r = await go(-14, 3, 1, 1.4, 4, 4); check(r.flew > 0, 'swimming up at a slant leaps', JSON.stringify(r));
r = await go(-14, 5.9, 1, 0.8, 6, 0, true); check(r.high > 10, 'a dash along the surface leaps', JSON.stringify(r));
r = await go(-14, 5.9, 1, 0.8, 4, -4, true); check(r.flew === 0, 'a dash down stays in the water', JSON.stringify(r));
r = await page.evaluate(() => { setup(-14, 5.9, 1); run(0.2, 6, 0); inkfish2.screen().world.dash = 2; dash(); return run(0.6, 6, 0); }); check(r.flew > 0, 'Dash hops at the surface even while it recharges', JSON.stringify(r));
r = await go(-14, 1, 1, 1.4, 1, 5); const swim = r.high; check(r.flew > 0 && swim > 7, 'swimming up fast leaps', JSON.stringify(r));
r = await go(-14, 3, 1, 1.4, 1, 5, true); check(r.high > swim + 2, 'a dash leaps much higher', JSON.stringify(r));
r = await page.evaluate(() => { setup(-14, 3, 1); run(0.3, 1, 5); dash(); run(0.9, 1, 5); return run(1.6, 1, -1); }); check(r.flew > 30 && r.air === 0 && r.y < 6.5, 'back in the water', JSON.stringify(r));
r = await go(-1.5, 3, 3, 5, 5, 5, true); check(r.y < 7.5 || r.air > 0, 'never stranded on the island', JSON.stringify(r));
r = await go(-13, 2.5, 3, 1.2, 0, 5, true); check(r.pearls === 1, 'the pearl in the air can be taken', JSON.stringify(r));
r = await page.evaluate(() => { setup(-14, 3, 2); const w = inkfish2.screen().world; w.predators[0].root.position.set(-12, 5, 0); w.safe = 0; const h = w.hearts; let bit = false; run(0.2, 0, 5); dash(); for (let i = 0; i < 60; i++) { const before = w.hearts, air = w.air; run(1 / 60, 0, 5); if (air > 0 && w.air > 0 && w.hearts < before) bit = true; } return !bit; }); check(r, 'nothing bites you in the air');
// A ray in the way of a leap is eaten and grows you.
r = await page.evaluate(() => { setup(-14, 3, 1); const w = inkfish2.screen().world; let said = '', most = 0; for (let k = 0; k < 30 && !said; k++) { run(0.3, 1.5, 5); dash(); for (let i = 0; i < 80; i++) { run(1 / 60, 1.5, i < 40 ? 5 : -4); const m = document.querySelector('.msg').textContent; if (/caught a sky ray/.test(m)) { said = m; break; } } most = Math.max(most, high); if (w.you.root.position.x > 0) w.you.root.position.x = -28; if (document.querySelector('.card')) inkfish2.screen().pick(document.querySelector('.card').dataset.id); } return { said, points: w.points }; }); check(r.said, 'a leap catches a sky ray', JSON.stringify(r));
for (const [name, sec] of [['a-surface', 0.02], ['b-out', 0.32], ['c-top', 0.62], ['d-down', 1.12], ['e-in', 1.5]]) { await go(-17, 3, 3, sec, 3, 5, true); await page.waitForTimeout(450); await shot(`leap-${name}${tag}`); }
await page.evaluate(() => { setup(-17, 5, 3); run(0.1, 3, 0); const w = inkfish2.screen().world; w.place.group.traverse((o) => { if (o.material?.uniforms?.uFlap) o.userData.ray = 1; }); let q; w.place.group.traverse((o) => { if (o.userData.ray && !q) q = o.parent.parent.position; }); const c = inkfish2.stage.camera; c.position.set(q.x, q.y + 0.3, 7); c.lookAt(q.x, q.y, 0); c.updateMatrixWorld(); inkfish2.stage.renderer.render(inkfish2.stage.scene, c); }); await page.waitForTimeout(400); await shot(`leap-ray${tag}`);
await close();
process.exit(bad ? 1 : 0);
