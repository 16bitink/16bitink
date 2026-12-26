// Walks a crab of level 3 (CRAB=0 to 3) and leaves pictures of its legs, a few frames apart: close up, then as the game shows them.
import { open } from './open.mjs';
const { page, shot, close } = await open();
const which = Number(process.env.CRAB ?? 0);
await page.evaluate((which) => {
  const { stage } = inkfish2; stage.renderer.setAnimationLoop(null); inkfish2.play(3); document.querySelector('.intro .main').click();
  window.s = inkfish2.screen(); window.w = s.world; window.t = 1000;
  const all = new Set(); w.place.group.traverse((o) => { if (o.isMesh && /crab/.test(o.material.map?.image?.currentSrc ?? o.material.map?.image?.src ?? '') && o.parent.parent === w.place.group) all.add(o.parent); });
  window.c = [...all][which];
  window.go = (n, dx) => { for (let i = 0; i < n; i++) { for (const f of w.predators) { f.away = 9; f.root.visible = false; } w.safe = 9; w.you.root.position.set(c.position.x + dx, c.position.y + 3, 0); s.steerTo(c.position.x + dx, c.position.y + 3); s.frame(1 / 60, (t += 1 / 60)); } };
  go(30, 6);
  document.querySelector('.play').style.display = 'none';
}, which);
// From straight ahead, from far to the left, right and above, and as the game shows it.
const VIEWS = { front: [0, 0.1], left: [-9, 1], right: [9, 1], above: [3, 7], game: undefined };
for (const [name, from] of Object.entries(VIEWS)) for (let i = 0; i < 3; i++) {
  await page.evaluate((from) => {
    go(8, 5);
    const { stage: { camera, renderer, scene } } = inkfish2;
    // From the side the camera keeps looking straight on, as in the game, and the picture is shifted instead.
    if (from) { const z = 17, k = c.scale.z; camera.position.set(c.position.x + from[0], c.position.y + from[1], z); camera.rotation.set(0, 0, 0); camera.updateMatrixWorld(); const h = 2 * Math.tan((camera.fov * Math.PI) / 360) * z, px = innerHeight / h, wide = 5.2 * k * px, high = (wide * innerHeight) / innerWidth; camera.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - from[0] * px - wide / 2, innerHeight / 2 + from[1] * px - high / 2, wide, high); }
    else camera.clearViewOffset();
    renderer.render(scene, camera);
  }, from);
  await shot(`crabwalk-${which}-${name}-${i}`);
}
await close();
