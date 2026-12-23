import { p, end } from './mlib.mjs';
console.log(await p.evaluate(() => { const A = artTest, S = A.state, y = A.you.root.position, out = {}; const set = (size, own = {}) => { for (const k in S.own) S.own[k] = own[k] || 0; S.step = size; A.you.size = [0.42,0.56,0.76,1,1.28][size-1]; S.points = -1e9; S.pending = 0; S.safe = 1e9; };
  for (const n of [0, 1, 2, 3]) { set(1, { speed: n }); A.at(-30, 1); const vs = []; A.run(1.5, () => { A.steer(y.x + 8, y.y); vs.push(A.you.v.x); }); out['quick tail ' + n] = +vs.sort((a, b) => a - b)[Math.floor(vs.length * 0.6)].toFixed(2); }
  set(5); for (const q of A.pearls) { A.at(q.x, q.y); A.run(0.2); } out.pearls = S.pearls; out.won = S.won; out.end = A.message();
  return out; })); await end();
