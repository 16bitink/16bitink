import { p, s, end } from './mlib.mjs';
const g = await p.evaluate(() => { const A = artTest, y = A.you.root.position; for (const k in A.state.own) A.state.own[k] = 0; A.state.step = 1; A.state.points = 0; A.you.size = 0.42; A.state.safe = 0; A.at(-24, -2); const log = []; let t = 0, picks = 0, low = 9, deaths = 0, back = 3;
  A.run(200, (now) => { t = now; if (A.state.paused) { const c = [...document.querySelectorAll('#cards button')]; log.push(`${Math.round(now)}s size ${A.state.step}: ${c.map((b) => b.dataset.k).join('/')}`); A.evolve(c[picks++ % c.length].dataset.k); return; }
    if (A.state.hearts > back + 1) deaths++; back = A.state.hearts; low = Math.min(low, A.state.hearts); let best, d = 1e9; for (const f of A.shoal) { const q = f.root.position, e = Math.hypot(q.x - y.x, q.y - y.y) * (f.size < A.you.size * 0.9 ? 1 : 9); if (e < d) { d = e; best = q; } } A.steer(best.x, best.y); return A.state.step < 5 || A.state.paused || A.state.pending; });
  return { log, seconds: Math.round(t), eaten: A.state.eaten, low, deaths, sunk: A.solid(y.x, y.y) }; });
console.log(g); await end();
