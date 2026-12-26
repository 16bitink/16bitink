// Takes the round close-ups for the pause menu and the arrow, from the game itself. Writes PNGs to SHOTS; dev/art/finds.py turns them into src/art/finds.
import fs from 'node:fs';
import path from 'node:path';
import { open, SHOTS } from './open.mjs';
const { page, close } = await open();
// Level, where to look, how wide a piece of the sea to show, and what has to be true for the picture.
const PICS = {
  'prey-reef': [1, 'prey', 1.9], 'fry-reef': [2, 'at0', 1.7], 'coral-reef': [2, 'coral', 5.5], 'crystal-reef': [3, 'door0', 5], 'marked-reef': [5, 'marked', 3.8],
  'flower-reef': [7, 'flower', 4.4], 'golden-reef': [4, 'exit', 6], 'giant-reef': [10, 'giant', 12.5],
  'prey-forest': [11, 'prey', 1.9], 'flower-forest': [12, 'flower', 4.4], 'spring-forest': [13, 'spring', 7], 'ray-forest': [13, 'ray', 1.7],
  'fry-forest': [14, 'at0', 1.7], 'coral-forest': [14, 'coral', 5.5], 'golden-forest': [15, 'exit', 6], 'crystal-forest': [17, 'door0', 5], 'giant-forest': [20, 'eel', 8], 'knot-forest': [20, 'knot', 6],
  'prey-ice': [21, 'prey', 1.9], 'flower-ice': [22, 'flower', 4.4], 'marked-ice': [23, 'marked', 5.4], 'icicle-ice': [23, 'icicle', 4.2],
  'fry-ice': [24, 'block', 2.9], 'coral-ice': [24, 'coral', 5.5], 'golden-ice': [25, 'exit', 6], 'spring-ice': [26, 'spring', 7], 'ray-ice': [26, 'ray', 1.7], 'crystal-ice': [27, 'door0', 5], 'giant-ice': [30, 'giant', 15],
  'prey-city': [31, 'prey', 1.9], 'flower-city': [32, 'flower', 4.4], 'marked-city': [33, 'marked', 4.6], 'fry-city': [34, 'at0', 1.7], 'coral-city': [34, 'coral', 5.5], 'relic-city': [35, 'relic', 3], 'crack-city': [35, 'crack', 5],
  'golden-city': [36, 'exit', 6], 'crystal-city': [37, 'door0', 5], 'spring-city': [38, 'spring', 7], 'ray-city': [38, 'ray', 1.7], 'plate-city': [40, 'plate', 4], 'giant-city': [40, 'giant', 15],
};
const only = process.argv.slice(2);
for (const [name, [n, what, wide]] of Object.entries(PICS)) {
  if (only.length && !only.includes(name)) continue;
  const url = await page.evaluate(([n, what, wide]) => {
    const { stage } = inkfish2; stage.renderer.setAnimationLoop(null); inkfish2.play(n); document.querySelector('.intro .main').click();
    const s = inkfish2.screen(), w = s.world, L = w.level, f = w.place.field, you = w.you.root;
    const floor = (x, y) => { while (f.solid(x, y) > 0) y -= 0.1; return y; };
    let t = performance.now() / 1000 + 5; const run = (k) => { for (let i = 0; i < k; i++) s.frame(1 / 60, (t += 1 / 60)); };
    w.safe = 1e9; let look = () => [L.start[0], L.start[1]];
    const stay = (x, y) => { you.position.set(x, y, 0); w.you.v.set(0, 0); };
    // Out in the open, but not touching: a crystal flashes white when you bump into it.
    const beside = (d) => (f.solid(d.x - 5, d.y) > 0.5 ? stay(d.x - 5, d.y) : stay(d.x, d.y + 5));
    if (what === 'at0') { const [x, y] = L.goal.at[1]; look = () => [x, y]; stay(x - 5, y); run(50); let fry; w.place.group.traverse((o) => { if (o.isGroup && Math.abs(o.scale.y - 0.24) < 0.01 && Math.hypot(o.position.x - x, o.position.y - y) < 2) fry = o.position; }); look = () => [fry.x, fry.y]; }
    if (what === 'block') { const [x, y] = L.goal.at[0]; look = () => [x, y]; stay(x + 5, y); run(50); }
    if (what === 'coral') { const y = floor(...L.start) + 1.6; look = () => [L.start[0], y]; stay(L.start[0] + 6, y + 1); run(40); }
    if (what === 'door0') { const d = w.doors[0]; look = () => [d.x, d.y]; beside(d); run(40); }
    if (what === 'exit') { const d = w.doors.find((d) => d.exit); look = () => [d.x, d.y]; beside(d); run(40); }
    if (what === 'marked') { const q = w.predators.find((q) => q.marked); stay(q.root.position.x - 6, q.root.position.y + 3); run(40); look = () => [q.root.position.x, q.root.position.y]; }
    if (what === 'flower') { const [x, y] = L.goal.at[1], b = floor(x, y); w.place.day = Math.max(w.place.day, 0.8); look = () => [x, b + 1]; stay(x + 5, b + 3.5); run(90); }
    if (what === 'spring') { const q = L.springs[0]; look = () => [q.x, L.surface - 4]; stay(q.x + 6, L.surface - 4); run(40); }
    if (what === 'prey') { run(200); const q = w.shoal[0]; q.size = 0.3; q.shown = 0.3; q.root.position.set(L.start[0] + 3, L.start[1] + 1, 0); q.dir = 1; run(40); look = () => [q.root.position.x, q.root.position.y]; for (const o of w.shoal) if (o !== q) o.root.visible = false; }
    if (what === 'ray') { run(60); const out = []; w.place.group.traverse((o) => { if (o.userData.flyer === 'meal') out.push(o); else if (o.userData.flyer) o.traverse((m) => { if (m.isMesh) m.visible = false; }); }); const q = out.sort((a, b) => Math.abs(a.position.x) - Math.abs(b.position.x))[0]; stay(q.position.x, L.surface - 2); run(30); q.traverse((o) => { if (o.material?.uniforms?.uFlap) o.material.uniforms.uFlap.value = 0.6; }); look = () => [q.position.x, q.position.y]; }
    if (what === 'icicle') { const [x, y] = L.icicles[1]; let top = y; while (f.solid(x, top) > 0) top += 0.1; look = () => [x, top - 1.2]; stay(x + 6, y - 3); run(40); }
    if (what === 'giant') { w.step = 4; w.you.size = 1; w.points = 90; run(60 * 5); let b; w.place.group.traverse((o) => { if (o.isGroup && o.visible && o.children[0]?.isGroup && o.position.y < L.surface && !o.userData.flyer && o.scale.x > 2.3 && o.scale.x < 3.4 && Math.abs(o.position.z) < 0.1) b = o.position; }); look = () => [b.x, b.y]; }
    if (what === 'relic') { const [x, y] = L.goal.at[3]; look = () => [x, y]; stay(x - 5, y); run(50); }
    if (what === 'crack') { const c = L.secrets[1]; look = () => [c.x + 0.6, c.y]; stay(c.x + 5, c.y); run(90); }
    if (what === 'plate') { const [x, y] = L.drops[1].plate; look = () => [x, y]; w.step = 4; stay(x, y + 5); run(90); }
    if (what === 'knot') { const d = w.doors[1]; look = () => [d.x, d.y]; stay(d.x + 5, d.y + 3); run(40); }
    if (what === 'eel') { w.step = 4; w.you.size = 1; w.points = 1e4; w.pending = false; let b; for (let i = 0; i < 1500 && !b; i++) { stay(-6, -7); run(1); w.place.group.traverse((o) => { if (o.isGroup && o.visible && o.scale.y > 3 && o.scale.y < 3.4 && Math.abs(o.position.z) < 0.5) b = o; }); } for (let i = 0; i < 100; i++) { stay(-6, -7); run(1); } const h = w.place.field.holes.filter((h) => h.eel.old).sort((p, q) => Math.hypot(p.x - b.position.x, p.y - b.position.y) - Math.hypot(q.x - b.position.x, q.y - b.position.y))[0]; const l = Math.hypot(-6 - h.x, -7 - h.y); look = () => [h.x + (-6 - h.x) / l * 1.8, h.y + (-7 - h.y) / l * 1.8]; }
    you.visible = false;
    const cam = stage.camera, [x, y] = look(), view = innerHeight, tall = wide * 1.35;
    stage.look(x, y + 0.7, tall / (2 * Math.tan(Math.PI / 12)), 1); cam.lookAt(x, y, 0); cam.position.y = y; cam.lookAt(x, y, 0); cam.updateMatrixWorld();
    stage.renderer.render(stage.scene, cam);
    const src = stage.renderer.domElement, side = src.height / 1.35, out = document.createElement('canvas'); out.width = out.height = 256;
    out.getContext('2d').drawImage(src, (src.width - side) / 2, (src.height - side) / 2, side, side, 0, 0, 256, 256);
    return out.toDataURL('image/png');
  }, [n, what, wide]);
  fs.writeFileSync(path.join(SHOTS, `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
}
await close();
