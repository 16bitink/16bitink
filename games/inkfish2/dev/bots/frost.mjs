// Levels 24-30: frozen fry, freezing water and vents, the great thaw, ice that breaks behind you, and the Hailback. With pictures.
import { addGo } from './go.mjs';
import { open } from './open.mjs';
const { page, shot: snap, close } = await open();
const shot = async (name) => { await page.waitForTimeout(700); await snap(name); };
const ok = (what, yes, more) => { console.log(yes ? 'ok  ' : 'FAIL', what, JSON.stringify(more)); if (!yes) process.exitCode = 1; };
const tag = process.env.SIZE ? `-${process.env.SIZE}` : '';
await addGo(page);
let r = await page.evaluate(() => {
  const g = go(24), [x, y] = g.w.level.goal.at[0];
  const push = (side, dash) => { g.put(x + side, y); g.run(0.1, -side, 0); if (dash) g.dash(); let near = 99; g.run(0.8, -side, 0, () => { near = Math.min(near, Math.hypot(g.p.x - x, g.p.y - y)); return false; }); return near; };
  g.w.safe = 1e9; const said = []; const say = g.w.say; g.w.say = (...a) => { said.push(a[0]); say(...a); };
  const side = g.w.place.field.solid(x + 3, y) < -0.6 ? 3 : -3;
  g.put(x + side, y); g.run(0.2, 0, 0); g.draw();
  window.fry = () => { const h = go(24); h.put(x + side * 0.8, y); h.run(0.1, -side, 0); h.draw(); };
  push(side * 0.6, false); const slow = said.slice(); said.length = 0; push(side, true); g.run(0.5, 0, 0); return { slow: slow[0], fast: said, side };
});
await page.evaluate(() => window.fry()); await shot(`frost-fry${tag}`);
ok('a dash frees a frozen fry, and it follows', r.fast.some((s) => /Found one/.test(s)), r);
r = await page.evaluate(() => {
  const g = go(25, 2); g.w.safe = 0; for (const f of g.w.predators) f.away = 99;
  const [vx, vy] = g.w.place.vents[0]; let far; for (let y = -18; y > -60 && !far; y -= 1) for (let x = -40; x < 40; x += 1) if (g.w.place.field.solid(x, y) < -1.5 && g.w.place.vents.every(([a, b]) => Math.hypot(a - x, b - y) > 7)) { far = [x, y]; break; }
  const hold = (x, y, sec, until) => { for (let i = 0; i < sec * 60; i++) { g.put(x, y); g.w.safe = 0; g.run(1 / 60, 0, 0); if (until?.()) return i / 60; } return sec; };
  hold(...far, 8); const cold = g.w.chill; g.draw(); window.shotDone = false;
  hold(vx, vy + 1.5, 2); const warm = g.w.chill; const after = hold(...far, 20, () => g.w.hearts < 3);
  return { far, cold, warm, after, hearts: g.w.hearts, left: g.w.chill };
});
ok('deep water freezes you in about 14 seconds, a vent warms you', r.cold > 0.45 && r.warm < 0.05 && r.after > 12 && r.after < 16 && r.hearts === 2, r);
r = await page.evaluate(() => { const g = go(25, 2); const [vx, vy] = g.w.place.vents[0]; g.w.chill = 0.75; g.put(vx + 2, vy + 2.2); g.run(0.02, 0, 0); g.w.chill = 0.75; g.run(0.1, 0, 0); g.draw(); return 1; });
await shot(`frost-vent${tag}`);
r = await page.evaluate(() => {
  const g = go(28, 4), before = g.w.ice.length, thawing = g.w.ice.filter((c) => c.thaw === 1), c = thawing[0];
  g.w.safe = 1e9; g.put(c.x, 2.5); g.run(0.2, 0, 6); g.dash(); g.run(0.5, 0, 6); const hard = before - g.w.ice.length;
  const [x, y] = g.w.level.goal.at[0]; g.put(x, y); g.run(0.1, 0, 0);
  const mid = []; for (let k = 0; k < 6; k++) { g.run(1, 0, 0); mid.push(g.w.ice.filter((q) => q.thaw === 1).length); }
  return { before, first: thawing.length, hard, mid, others: g.w.ice.filter((q) => q.thaw > 1).length };
});
ok('the hard ice holds until its star wakes, then all of it melts', r.hard === 0 && r.mid.at(-1) === 0 && r.others > 0, r);
r = await page.evaluate(() => {
  const g = go(28, 2); g.w.safe = 1e9; const [x, y] = g.w.level.goal.at[0]; const c = g.w.ice.filter((q) => q.thaw === 1); g.put(x, y); g.run(3, 0, -3, () => g.w.ice.filter((q) => q.thaw === 1).length < c.length);
  let n = c.length; const mid = c[Math.floor(c.length / 2)]; for (let i = 0; i < 400; i++) { g.put(...[mid.x, 2.5]); g.run(1 / 60, 0, 0); const now = g.w.ice.filter((q) => q.thaw === 1).length; if (now <= c.length / 2) { n = now; break; } } g.run(0.06, 0, 0); g.draw(); return { all: c.length, n };
});
await shot(`frost-thaw${tag}`);
ok('the thaw runs along the ice piece by piece', r.n > 0 && r.n < r.all, r);
r = await page.evaluate(() => {
  const g = go(29, 2), whole = g.w.ice.length; g.w.safe = 0; let hit = false;
  // Under the third piece of ice, and on ahead of the beast.
  const x = [...g.w.ice].sort((a, b) => a.x - b.x)[2].x; let clean = true;
  for (let i = 0; i < 60 * 25 && !(g.w.ice.length < whole - 2); i++) { g.w.safe = 9; g.p.set(x + 9 + Math.max(0, i - 600) * 0.01, 1, 0); const at = g.p.x, ahead = () => g.w.ice.filter((c) => c.x > at).length, n = ahead(); g.run(1 / 60, 0.5, 0); clean &&= ahead() === n; }
  const broken = whole - g.w.ice.length; g.draw();
  g.w.hearts = 1; g.w.safe = 0; for (let i = 0; i < 60 * 25 && !hit; i++) { g.w.safe = 0; g.w.hearts = 1; g.run(1 / 60, 0, 0); hit = g.w.ice.length === whole; }
  return { whole, broken, clean, again: hit };
});
await shot(`frost-behind${tag}`);
ok('the ice breaks as the Hailback comes, and is whole when you start again', r.broken > 2 && r.clean && r.again, r);
r = await page.evaluate(() => {
  const g = go(30, 4); const said = []; const say = g.w.say; g.w.say = (...a) => { said.push(a[0]); say(...a); };
  let b; const find = () => g.w.place.group.traverse((o) => { if (o.isGroup && o.visible && o.scale.x > 2.3 && o.scale.x < 3.4 && Math.abs(o.position.z) < 0.1) b = o.position; });
  const spots = g.w.level.icicles.map(([x]) => x); let hits = 0, frozen = 0, t = 0;
  for (; t < 60 * 180 && hits < 3; t++) {
    g.w.safe = 9; find(); const f = said.findLastIndex((s) => /^Frozen!/.test(s)), out = said.findLastIndex((s) => /thawed|falls off|One more/.test(s));
    if (b && f > out) { frozen = said.filter((s) => /^Frozen!/.test(s)).length; g.put(b.x - 6, b.y); g.run(0.15, 6, 0); if (frozen === 1 && !window.took) { window.took = true; g.draw(); return { stop: 'frozen', frozen, said }; } g.dash(); g.run(0.6, 6, 0); }
    else if (b) { const x = spots.reduce((a, c) => (Math.abs(c - (g.p.x || 0)) < Math.abs(a - g.p.x) ? c : a)); g.p.set(x - Math.sign(b.x - x) * 4, -6, 0); g.run(1 / 60, 0, 0); } else g.run(1 / 60, 0, 0);
    hits = said.filter((s) => /falls off|One more|is free/.test(s)).length;
  }
  return { hits, frozen, t: t / 60, said };
});
await shot(`frost-boss${tag}`);
ok('icicles freeze the Hailback when you wait behind them', r.frozen === 1, r);
await close();
