// The cover: the giant of chapter 1 over the player and the small fish. SIZE=2400x1350 node dev/bots/coverGiant.mjs, then scale to 1200x675.
import { open } from './open.mjs';
const { page, shot, close } = await open();
await page.addStyleTag({ content: '.inkfish2 > :not(canvas) { opacity: 0 !important; }' });
await page.evaluate(() => { const { stage } = inkfish2; stage.renderer.setAnimationLoop(null); inkfish2.play(10); document.querySelector('.intro .main').click(); const s = inkfish2.screen(), w = s.world; let t0 = 2000; window.run = (k) => { for (let i = 0; i < k; i++) { w.safe = 99; s.frame(1/60, (t0 += 1/60)); } }; w.step = 4; w.you.size = 1; w.points = 150; w.pending = 0; run(400); w.place.day = 1;
 w.place.group.traverse((o) => { if (o.isGroup && o.visible && o.scale.x > 2.3 && o.scale.x < 3.4 && Math.abs(o.position.z) < .1) window.b = o; }); });
const V = [[4.2,2.4,-4.2,-1.4,-1.8,-3.4,2.95]];
for (const v of V) { await page.evaluate(([bx,by,px,py,ox,oy,v7]) => { const { stage } = inkfish2, w = inkfish2.screen().world;
 b.position.set(ox+bx+2, oy+by-2, 0); b.rotation.y = v7; b.children[0].traverse((o) => { const u = o.material?.uniforms?.uGape; if (u) u.value = 0.6; });
 w.predators.forEach((f) => (f.root.visible = false)); w.you.root.position.set(ox+px-1, oy+py-1, 0); w.you.root.scale.setScalar(1.25); w.you.root.rotation.set(0,0,0);
 const at = [[-8,3],[-6.2,4.4],[-9.5,-1],[-3.6,-4.3],[1,-3.9],[4.5,-3.4],[-9,-4.4],[7.5,-4.6]]; w.shoal.forEach((f, k) => { const a = at[k]; f.root.visible = !!a; if (a) { f.root.position.set(ox+a[0], oy+a[1], 0); f.lamp?.p?.set(ox+a[0], oy+a[1], 0.9); f.root.scale.setScalar([.5,.42,.6,.5,.62,.5,.55,.45][k]); if (f.lamp) f.lamp.halo = 2.2; } });
 w.yourLamp.p.set(ox+px-1, oy+py-1, 0.9); w.yourLamp.power = 2; w.yourLamp.halo = 4.5; w.predators.forEach((f) => { if (f.lamp) f.lamp.p.x = 999; });
 w.place.update(0.016, 3000, ox, oy); stage.look(ox, oy, 18, 1, 0, 1); stage.renderer.render(stage.scene, stage.camera); }, v); await page.waitForTimeout(400); await shot('cover-giant'); }
await close();
