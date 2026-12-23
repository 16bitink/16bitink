import { p, end } from './mlib.mjs';
console.log(await p.evaluate(() => { const A = artTest, S = A.state, y = A.you.root.position, out = {}; const set = (size, own = {}) => { for (const k in S.own) S.own[k] = own[k] || 0; S.step = size; A.you.size = [0.42,0.56,0.76,1,1.28][size-1]; S.points = -1e9; S.pending = 0; S.safe = 1e9; };
  for (const n of [0, 1, 2, 3]) { set(1, { speed: n }); A.at(-30, 1); let top = 0; A.run(1.5, () => { A.steer(y.x + 8, y.y); top = Math.max(top, A.you.v.x); }); out['quick tail ' + n] = +top.toFixed(2); }
  for (const [size, own] of [[1, {}], [3, {}], [3, { speed: 3 }], [1, { fins: 1 }], [4, {}], [5, {}]]) { set(size, own); A.at(6, 1.4); let t = 0; A.run(12, (n) => { t = n; A.steer(y.x + 7, 1.4); return y.x < 21.5; }); out[`current, size ${size} ${JSON.stringify(own)}`] = y.x >= 21.5 ? `through in ${t.toFixed(1)}s` : `held at ${y.x.toFixed(1)}`; }
  return out; })); await end();
