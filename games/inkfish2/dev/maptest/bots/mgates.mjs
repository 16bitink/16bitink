import { p, s, end } from './mlib.mjs';
const r = await p.evaluate(() => { const A = artTest, out = {}, y = A.you.root.position; A.calm();
  const reset = (size, own = {}) => { A.state.step = size; A.state.points = -1e9; A.state.pending = 0; A.you.size = [0.42,0.56,0.76,1,1.28][size-1]; for (const k in A.state.own) A.state.own[k] = own[k] || 0; A.you.v.set(0,0); };
  const go = (from, to, sec = 6) => { A.at(...from); let hint = ''; A.run(sec, () => { A.steer(...to); if (/too|break|Pearl/i.test(A.message())) hint = A.message(); return Math.hypot(y.x-to[0], y.y-to[1]) > 0.6; }); return Math.hypot(y.x-to[0], y.y-to[1]) <= 0.7 ? 'through' : `stopped at ${y.x.toFixed(1)},${y.y.toFixed(1)}` + (hint ? ' | ' + hint : ''); };
  const cs = A.crystals.map((c) => [c.x, c.y, c.need]); out.crystals = cs;
  const mend = (i) => { A.crystals[i].broken = false; A.crystals[i].mesh.visible = true; };
  const near = (c, sx, sy) => [[c.x + sx * 3, c.y + sy * 3], [c.x - sx * 2.6, c.y - sy * 2.6]];
  for (const [i, c] of A.crystals.entries()) { const dir = i ? [0, 1] : [1, 0]; for (const [size, own] of [[c.need - 2, {}], [c.need - 1, {}], [c.need - 1, { jaws: 1 }], [c.need, {}]]) { mend(i); reset(size, own); out[`crystal ${i} size ${size} ${own.jaws ? 'jaws' : ''}`] = go(...near(c, ...dir)); } }
  for (const [size, own] of [[1, {}], [3, {}], [1, { fins: 1 }], [4, {}]]) { reset(size, own); out[`current size ${size} ${own.fins ? 'fins' : ''}`] = go([6, 1.4], [22.5, 1.4], 9); }
  return out; });
console.log(r); 
await end();
