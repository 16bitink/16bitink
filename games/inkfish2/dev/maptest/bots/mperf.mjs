import { p, s, end } from './mlib.mjs';
await p.evaluate(()=>artTest.calm()); for (const [n,x,y] of [['shelf',-8,-3],['spring',19,1.4],['trench',38,-14],['nest',-19,-16]]) console.log(n, await p.evaluate(([x,y])=>{artTest.at(x,y);artTest.cost(20);return {ms:+artTest.cost(60).toFixed(2),calls:artTest.renderer.info.render.calls,tris:artTest.renderer.info.render.triangles}},[x,y]));
await end();
