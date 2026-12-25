// Time to draw a frame, waiting for the graphics chip each time. SIZE=2560x1440 for a big window.
import { open } from './open.mjs';
const { page, close } = await open();
const only = process.argv.slice(2).map((v) => (v === 'map' ? v : Number(v)));
for (const n of only.length ? only : [1, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 'map']) console.log(n, JSON.stringify(await page.evaluate((n) => { const { stage } = inkfish2; stage.renderer.setAnimationLoop(null); if (n === 'map') inkfish2.toMap(); else { inkfish2.play(n); document.querySelector('.intro .main').click(); } const gl = stage.renderer.getContext(), px = new Uint8Array(4); let t = performance.now(); const draw = (k) => { const a = performance.now(); for (let i = 0; i < k; i++) { inkfish2.frame((t += 16.7)); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - a) / k; }; draw(20); const a = performance.now(); const ms = draw(60); return { ms: +ms.toFixed(2), calls: stage.renderer.info.render.calls, tris: stage.renderer.info.render.triangles, geometries: stage.renderer.info.memory.geometries, textures: stage.renderer.info.memory.textures }; }, n)));
await close();
