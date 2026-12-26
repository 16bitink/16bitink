// The owner's case from level 19: you go down a side cave for its pearl with the giant right behind. It must back off, keep out of the ground, and let you out again.
import { open } from './open.mjs';
const { page, close } = await open();
for (const n of (process.argv.slice(2).length ? process.argv.slice(2) : ['9', '19', '29', '39']).map(Number)) {
  const rows = await page.evaluate((n) => {
    inkfish2.stage.renderer.setAnimationLoop(null);
    const out = [], count = (inkfish2.play(n), inkfish2.screen().world.level.caves.length);
    for (let i = 0; i < count; i++) {
      inkfish2.play(n); document.querySelector('.intro .main').click();
      const s = inkfish2.screen(), w = s.world, L = w.level, f = w.place.field, p = w.you.root.position; let t = 1000, big;
      const [mx, my] = L.caves[i].path[0], exit = L.crystals.find((c) => c.exit).x;
      const up = my > L.start[1] ? -1 : 1, inside = L.caves[i].path.at(-1), door = [mx, f.bed(mx) + 3];
      if (inside[0] > exit || up < 0) continue;
      const frame = (x, y) => { w.safe = 1e9; w.points = 0; w.hearts = 3; for (const q of w.shoal) q.root.visible = false; p.set(x, y, 0); w.you.v.set(0, 0); s.steerTo(x, y); s.frame(1 / 60, (t += 1 / 60)); if (!big) w.place.group.traverse((o) => { if (o.isGroup && !o.userData.flyer && o.scale.x > 2.3 && o.scale.x < 3.4 && Math.abs(o.position.z) < 0.1 && o.children[0]?.isGroup) big = o; }); };
      // Lead it here, then dive in with it 6 units behind.
      for (let k = 0; k < 60 * 120 && !(big?.position.x > mx - 6); k++) frame(Math.min(mx, Math.max(L.start[0], (big?.position.x ?? -99) + 11)), door[1]);
      let deep = 9, near = 99; const back = [];
      for (let k = 0; k < 60 * 12; k++) { frame(...inside); deep = Math.min(deep, big.position.y - Math.min(f.bed(big.position.x), L.start[1] - 4)); if (k > 60 * 7) near = Math.min(near, Math.hypot(big.position.x - door[0], big.position.y - door[1])); if (k % 120 === 0) back.push(+(big.position.x - mx).toFixed(1)); }
      out.push({ level: n, cave: mx, ok: near > 8 && deep > 0, nearestToTheWayOut: +near.toFixed(1), aboveTheBed: +deep.toFixed(1), everyTwoSeconds: back });
    }
    return out;
  }, n);
  for (const r of rows) { console.log(r.ok ? 'ok  ' : 'FAIL', JSON.stringify(r)); if (!r.ok) process.exitCode = 1; }
}
await close();
