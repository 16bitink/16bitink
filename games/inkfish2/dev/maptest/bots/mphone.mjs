import { p, s, end } from './mlib.mjs';
const n = process.env.SIZE; await p.waitForTimeout(4500); await s('play' + n); await p.evaluate(() => { artTest.calm(); artTest.at(-8, -17); artTest.offer(); }); await p.waitForTimeout(700); await s('cards' + n);
console.log(n, await p.evaluate(() => [...document.querySelectorAll('#cards button,#dash')].map((b) => { const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round).join(',') + (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth ? ' OFF' : ''); }))); await end();
