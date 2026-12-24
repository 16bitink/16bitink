// Smashes ice, slides over a shelf and freezes a hunter, with a picture of each. SIZE=390x844 for a phone.
import { open } from './open.mjs';
const { page, shot: snap, close } = await open();
// The screen fades in after a level opens.
const shot = async (name) => { await page.waitForTimeout(700); await snap(name); };
const ok = (what, yes, more = '') => { console.log(yes ? 'ok  ' : 'FAIL', what, more); if (!yes) process.exitCode = 1; };
const tag = process.env.SIZE ? `-${process.env.SIZE}` : '';
await page.evaluate(() => {
  window.go = (n, step = 1, own = {}) => {
    const { stage } = inkfish2; stage.renderer.setAnimationLoop(null); inkfish2.play(n); document.querySelector('.intro .main').click();
    const s = inkfish2.screen(), w = s.world, p = w.you.root.position; window.now = 1000;
    w.step = step; w.you.size = w.you.shown = [0.42, 0.56, 0.76, 1][step - 1]; w.points = [0, 15, 45, 90][step - 1]; w.own = { ...w.own, ...own }; for (const q of w.shoal) { q.size = 9; q.root.visible = false; }
    const run = (sec, dx, dy, until) => { for (let i = 0; i < sec * 60; i++) { for (const q of w.shoal) q.size = 9; s.steerTo(p.x + dx, p.y + dy); s.frame(1 / 60, (window.now += 1 / 60)); if (until?.()) return true; } return !until; };
    const dash = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    const draw = () => stage.renderer.render(stage.scene, stage.camera);
    const put = (x, y) => { p.set(x, y, 0); w.you.v.set(0, 0); w.air = 0; w.dash = 0; };
    return { s, w, p, run, dash, draw, put, said: () => document.querySelector('.say, .toast, .hint')?.textContent ?? '' };
  };
});
let r = await page.evaluate(() => {
  const g = go(21); g.put(-30, 3); g.run(1.2, 0, 6); const held = g.p.y; g.draw();
  return { held, whole: g.w.ice.length };
});
await shot(`ice-under${tag}`);
ok('swimming up does not break ice', r.held < 6 && r.whole > 10, JSON.stringify(r));
r = await page.evaluate(() => { const g = go(21); g.put(-30, 2.5); const n = g.w.ice.length; g.run(0.2, 0, 6); g.dash(); g.run(0.55, 0, 6); g.draw(); return { broke: n - g.w.ice.length, air: g.w.air, y: g.p.y }; });
await shot(`ice-smash${tag}`);
ok('a dash up smashes thin ice and carries you out', r.broke > 0 && r.air > 0 && r.y > 7, JSON.stringify(r));
r = await page.evaluate(() => { const g = go(21); g.put(-7, 2.5); const n = g.w.ice.length; g.run(0.2, 0, 6); g.dash(); g.run(0.8, 0, 6); const small = n - g.w.ice.length; const h = go(21, 2); h.put(-7, 2.5); h.run(0.2, 0, 6); h.dash(); h.run(0.4, 0, 6); return { small, grown: n - h.w.ice.length }; });
ok('thicker ice waits for a bigger fish', r.small === 0 && r.grown > 0, JSON.stringify(r));
r = await page.evaluate(() => { const g = go(21, 1, { horn: 1 }); const n = g.w.ice.length; g.put(-7, 2.5); g.run(0.2, 0, 6); g.dash(); g.run(0.4, 0, 6); return n - g.w.ice.length; });
ok('Ice horn breaks it one size sooner', r > 0);
for (const [step, own] of [[1, {}], [4, {}], [4, { slide: 2 }]]) {
  r = await page.evaluate(([step, own]) => { const g = go(22, step, own); g.put(-36, 2.5); g.run(0.2, 2.5, 6); g.dash(); const on = g.run(3, 6, 1, () => g.w.iced); g.run(0.5, 6, 0); g.draw(); const v = g.w.you.v.x; const over = g.run(6, 6, 0, () => !g.w.air); return { on, v, over, x: g.p.x, slid: g.w.sliding }; }, [step, own]);
  if (step === 4 && !own.slide) await shot(`ice-slide${tag}`);
  ok(`size ${step} slides over the shelf ${JSON.stringify(own)}`, r.on && r.over && r.x > -14, JSON.stringify(r));
}
r = await page.evaluate(() => { const g = go(22, 2); g.put(-36, 2.5); g.run(0.2, 2.5, 6); g.dash(); g.run(3, 6, 1, () => g.w.iced); g.run(0.2, 0, 0); g.dash(); const y = g.p.y; g.run(0.25, 0, 0); const hop = g.p.y - y; const wet = g.run(11, 0, 0, () => !g.w.air); return { hop, wet, x: g.p.x }; });
ok('Dash hops on the ice, and without steering you still reach water', r.hop > 0.8 && r.wet, JSON.stringify(r));
r = await page.evaluate(() => { const g = go(22, 3, { slide: 1 }), whole = g.w.ice.length; g.put(61, 7.8); g.w.air = 0.5; const on = g.run(2, 0, 0, () => g.w.iced); g.w.you.v.x = 0; g.dash(); g.run(0.3, 0, 0); const up = !g.w.iced; const back = g.run(2, 0, 0, () => g.w.iced); return { on, up, back, broke: whole - g.w.ice.length }; });
ok('with Slick belly a hop does not break ice you could smash', r.on && r.up && r.back && r.broke === 0, JSON.stringify(r));
r = await page.evaluate(() => {
  const g = go(23, 1), f = g.w.predators[0]; g.w.safe = 0; let shot = false; let hits = 0;
  // Swim past under the icicles with the hunter behind.
  for (let k = 0; k < 6 && !f.frozen; k++) { const side = k % 2 ? 1 : -1; f.root.position.set(-23 - side * 5, -4.4, 0); f.dir = side; g.put(-23 - side * 0.5, -4.6); g.w.hearts = 3; g.w.safe = 0; g.run(2.4, side * 5, 0, () => f.frozen > 0); hits += 3 - g.w.hearts; }
  g.draw(); return { frozen: f.frozen, hits, bigger: f.size / g.w.you.size };
});
await shot(`ice-frozen${tag}`);
ok('an icicle freezes the hunter that chases you', r.frozen > 0, JSON.stringify(r));
r = await page.evaluate(() => { const g = go(23, 2), f = g.w.predators[0]; f.frozen = f.stun = 6; g.put(f.root.position.x - 5, f.root.position.y); const ate = g.run(4, 6, 0, () => f.eaten); return { ate, hearts: g.w.hearts }; });
ok('a frozen fish can be eaten at any size', r.ate && r.hearts === 3, JSON.stringify(r));
r = await page.evaluate(() => { const g = go(23, 2, { freeze: 1 }), f = g.w.predators[0]; g.put(f.root.position.x + 4, f.root.position.y - 1); g.w.safe = 0; g.run(0.1, 6, 0); g.dash(); return f.frozen; });
ok('Cold burst freezes hunters close by', r > 0);
r = await page.evaluate(() => { const g = go(23, 1); g.w.safe = 0; for (const f of g.w.predators) f.away = 99; const x = g.w.level.icicles[1][0]; g.put(x, -5); let hurt = false; for (let i = 0; i < 120 && !hurt; i++) { g.p.set(x, -5, 0); g.run(1 / 60, 0.1, 0); hurt = g.w.hearts < 3; } return hurt; });
ok('an icicle hurts you if you stay below it', r);
r = await page.evaluate(() => { const g = go(23, 1, { regrow: 1 }); for (const f of g.w.predators) f.away = 99; g.w.hearts = 2; g.put(-48, -1); g.run(26, 0, 0); return g.w.hearts; });
ok('Warm heart gives a life back', r === 3, String(r));
r = await page.evaluate(() => { const g = go(23, 1); g.w.safe = 1e9; const x = g.w.level.icicles[1][0]; g.put(x - 3, -4); g.run(0.75, 3.4, 0); g.draw(); });
await shot(`ice-icicles${tag}`);
await close();
