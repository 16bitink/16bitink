// The open sea: grows the fish, visits both regions and swims through the dark passage, and watches the frames, the pieces in memory and the save. Run `pnpm build` first.
import { open } from './open.mjs';

const problems = [];
const check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) problems.push(name); };
const { page, shot, close } = await open((p) => p.addInitScript(() => {
  window.frames = [];
  window.slow = [];
  let last = performance.now();
  const tick = (now) => { const long = now - last; if (long > 40) { const s = window.inkfish2?.screen?.(); window.slow.push([Math.round(long), Math.round(s?.world?.you.root.position.x ?? -1), s?.stream?.here.join('.')]); } frames.push(long); last = now; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}));
page.on('pageerror', () => problems.push('page error'));
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 100000).unref();
const wait = (ms) => page.waitForTimeout(ms);
const enter = async () => {
  const t = Date.now();
  await page.evaluate(() => inkfish2.toSea());
  await page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
  return Date.now() - t;
};
const rate = () => page.evaluate(() => {
  const f = frames.splice(0).slice(3).sort((a, b) => a - b);
  const all = f.reduce((a, b) => a + b, 0);
  return { fps: Math.round((f.length / all) * 1000), worst: Math.round(f.at(-1)), over50: f.filter((v) => v > 50).length, frames: f.length };
});
const memory = () => page.evaluate(() => ({ pieces: inkfish2.screen().stream.here, ...inkfish2.stage.renderer.info.memory, heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576) }));
const go = async (x, y, name, secs = 1200) => {
  await page.evaluate(([a, b]) => { const s = inkfish2.screen(); s.moveTo(...inkfish2.put(a, b)); s.world.safe = 999; }, [x, y]);
  await page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
  await wait(secs);
  await shot(`sea-${name}`);
};
console.log('first load ms', await enter());
await wait(1500);
await shot('sea-1-start');
console.log('at the start', JSON.stringify(await memory()));
await rate();
await wait(3000);
console.log('standing', JSON.stringify(await rate()));

// A real hand, not steerTo: anything lying over the sea would take the mouse or the finger.
const spot = () => page.evaluate(() => { const s = inkfish2.screen(); s.world.safe = 999; const p = s.world.you.root.position; return { x: p.x, y: p.y, dash: s.world.dash }; });
const { width, height } = page.viewportSize();
if (process.env.TOUCH) {
  check('a finger reaches the sea', await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', [width * 0.6, height * 0.5]));
} else {
  for (const [side, at] of [['right', 0.8], ['left', 0.2]]) {
    const from = await spot();
    await page.mouse.move(width * 0.5, height * 0.5);
    await page.mouse.move(width * at, height * 0.5, { steps: 5 });
    await wait(900);
    const to = await spot();
    check(`the fish follows the mouse to the ${side}`, (to.x - from.x) * (at - 0.5) > 0.3, (to.x - from.x).toFixed(1));
  }
  await page.mouse.down();
  await page.mouse.up();
  await wait(60);
  check('a click dashes', (await spot()).dash > 0);
}

// Full grown for the long swim, with the passage open.
await page.evaluate(() => { const s = inkfish2.screen(); const w = s.world; w.step = 5; w.points = w.level.points[4]; w.you.size = w.level.sizes[4]; w.pending = 0; w.safe = 999; });
await go(84, -14, '2-home');
await go(146, -18, '3-deep');
await go(250, -8, '4-mountain', 2500);
await rate();
const path = [[256, -15], [262, -20], [275, -24], [290, -29], [308, -32], [320, -33], [335, -31], [350, -29], [364, -24.5], [378, -20], [390, -13], [397, -9], [404, -7], [415, -7], [440, -6]];
const most = [];
await page.evaluate(() => { slow.length = 0; });
for (const [x, y] of path) {
  const from = Date.now();
  for (;;) {
    const at = await page.evaluate(([px, py]) => {
      const [a, b] = inkfish2.put(px, py);
      const s = inkfish2.screen();
      s.world.safe = 999;
      s.world.pending = 0;
      const p = s.world.you.root.position;
      s.steerTo(p.x + (a - p.x) * 5, p.y + (b - p.y) * 5);
      return { x: p.x, y: p.y, far: Math.hypot(a - p.x, b - p.y), pieces: s.stream.here.length, ready: s.ready };
    }, [x, y]);
    most.push(at.pieces);
    if (!at.ready) problems.push('waited for the sea while swimming');
    if (at.far < 2.5) break;
    if (Date.now() - from > 14000) { check(`swims on to ${x},${y}`, false, JSON.stringify(at)); await shot('sea-stuck'); break; }
    await wait(60);
  }
  // A picture stops the page for a moment, so none while the frames are counted.
  if (process.env.PICTURES && (x === 308 || x === 335 || x === 404)) await shot(`sea-5-passage-${x}`);
}
console.log('through the passage', JSON.stringify(await rate()));
console.log('long frames [ms, x, pieces]', JSON.stringify(await page.evaluate(() => slow.splice(0))));
check('the crystal in the passage is broken', await page.evaluate(() => inkfish2.screen().world.doors[6].broken));
check('only near pieces are held', Math.max(...most) <= 5, `most ${Math.max(...most)}`);
console.log('in the forest', JSON.stringify(await memory()));
await go(448, -10, '6-forest');
await page.evaluate(() => { const w = inkfish2.screen().world; w.step = 12; w.points = w.level.points[11]; w.you.size = w.level.sizes[11]; });
await go(520, -17, '7-full-grown', 3500);
await rate();
await wait(2000);
console.log('full grown', JSON.stringify(await rate()));
await go(20, -3, '9-back-at-the-reef', 2500);
const back = await memory();
console.log('back at the reef', JSON.stringify(back));

// The save: leave and come back.
await wait(1800);
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('inkfish2:sea')));
check('the fish is saved', saved?.step === 12 && saved.doors.includes(6), JSON.stringify(saved && { ...saved, own: undefined }));
await page.keyboard.press('Escape');
await wait(300);
await shot('sea-10-pause');
await page.getByRole('button', { name: 'Leave the sea' }).click();
await wait(500);
console.log('second load ms', await enter());
check('it comes back full grown', await page.evaluate(() => inkfish2.screen().world.step === 12));
// Bitten to death: it wakes up at home and keeps its size.
await page.evaluate(() => { const w = inkfish2.screen().world; w.points = w.level.points[2] + 20; w.step = 3; w.you.size = w.level.sizes[2]; w.pending = 0; });
await page.evaluate(() => { inkfish2.screen().moveTo(...inkfish2.put(140, -11)); });
await page.waitForFunction(() => inkfish2.screen().ready);
const woke = await page.waitForFunction(() => {
  const s = inkfish2.screen();
  const w = s.world;
  const p = w.you.root.position;
  window.bitten ||= w.hearts > 1 && window.trying;
  if (window.bitten) return s.ready && Math.abs(p.x - 140) > 30;
  window.trying = true;
  w.safe = 0;
  w.steering = true; // hunters leave you alone until you first swim
  w.hearts = 1;
  // Right before a hunter's mouth, again and again.
  const h = w.predators.filter((q) => q.size > 0.9)[0];
  if (h && w.you.stun <= 0) p.set(h.root.position.x + h.dir * (h.size + 0.6), h.root.position.y, 0);
  return false;
}, null, { timeout: 12000, polling: 150 }).then(() => true, () => false);
check('it wakes up at its home and keeps its size', woke && await page.evaluate(() => inkfish2.screen().world.step >= 3));
if (!woke) console.log(JSON.stringify(await page.evaluate(() => { const s = inkfish2.screen(); const w = s.world; return { hearts: w.hearts, safe: w.safe, paused: s.paused, step: w.step, at: w.you.root.position.x, size: w.you.size, near: w.predators.map((p) => [p.size, Math.round(p.root.position.x), p.away]) }; })));
await wait(600);
await shot('sea-11-woke');
console.log(problems.length ? `PROBLEMS: ${[...new Set(problems)].join(', ')}` : 'all ok');
// The browser sometimes takes a minute to close; leaving ends it too.
await Promise.race([close(), new Promise((done) => setTimeout(done, 3000))]);
process.exit(problems.length ? 1 : 0);
