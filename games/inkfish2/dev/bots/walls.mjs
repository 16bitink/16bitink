// Leaps at every wall of the levels named on the command line, the way a player would: from several places, at several slants, at the smallest size that should make it. THAWED=1 melts the ice that a star melts first.
// Prints how many of the tries land in the pool behind.
import { open } from './open.mjs';
const { page, close } = await open();
let bad = 0;
for (const n of process.argv.slice(2).map(Number)) for (const r of await page.evaluate(([n, thawed]) => {
  const { stage } = inkfish2; stage.renderer.setAnimationLoop(null); inkfish2.play(n); document.querySelector('.intro .main').click();
  const s = inkfish2.screen(), w = s.world, L = w.level, p = w.you.root.position, SIZES = [0.42, 0.56, 0.76, 1, 1.28], out = []; let t = 100;
  if (thawed) w.ice = w.ice.filter((c) => !c.thaw);
  const step = (x, y) => { for (const q of w.shoal) q.size = 9; s.steerTo(x, y); s.frame(1 / 60, (t += 1 / 60)); document.querySelector('.win .stay')?.click(); };
  for (const wall of L.walls ?? []) for (const side of [-1, 1]) for (const size of [wall.need, L.full]) {
    let good = 0, tries = 0; const grid = [];
    const from = wall.spring ? L.springs.filter((q) => (q.x - wall.x) * side > 0 && Math.abs(q.x - wall.x) < 11).flatMap((q) => [-1, -0.5, 0, 0.5, 1].map((d) => q.x + d)) : [3, 4, 5, 6, 7, 8].map((d) => wall.x + side * (d + (wall.wide ?? 0)));
    for (const x of from) { let row = ''; for (const lean of wall.spring ? [0, 0.2, 0.5, 1] : [0.3, 0.6, 1, 1.5]) {
      if (w.place.field.solid(x, L.surface - 3) < SIZES[size - 1] || w.ice.some((c) => c.need > size && Math.abs(c.x - x) < c.half + SIZES[size - 1])) { row += '-'; continue; }
      w.safe = 1e9; w.step = size; w.points = [0, 15, 45, 90, 150][size - 1]; w.pending = 0; w.you.size = SIZES[size - 1]; p.set(x, L.surface - (wall.spring ? 6 : 3.5), 0); w.you.v.set(0, 0); w.air = w.flop = w.dash = 0;
      let k = 0; while (w.air <= 0 && k++ < 120) { step(p.x - side * lean * 4, p.y + 4); if (!wall.spring && p.y > L.surface - 2.2) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); }
      while (w.air > 0 && k++ < 900) { step(p.x - side * 6, p.y); if (w.sliding && w.dash <= 0) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); }
      tries++; const ok = (p.x - wall.x) * side < 0; good += ok; row += ok ? 'o' : '.';
    } grid.push(row); }
    out.push({ level: n, wall: wall.x, side, size, good: `${good}/${tries}`, share: good / tries, grid: grid.join(' ') });
  }
  return out;
}, [n, !!process.env.THAWED])) { if (r.share < 0.25) bad++; console.log(r.share < 0.25 ? 'FAIL' : 'ok  ', JSON.stringify(r)); }
await close();
process.exit(bad ? 1 : 0);
