// How big the fish is on this screen, at every size: SIZE=844x390 TOUCH=1 node dev/bots/zoom.mjs [level]
import { open } from './open.mjs';
const { page, shot, close } = await open();
const n = Number(process.argv[2] ?? 1);
await page.evaluate((k) => inkfish2.play(k), n);
await page.locator('.intro .main').click();
const places = { middle: null, floor: 'floor', edge: 'edge' };
for (const size of [0.45, 1, 1.5]) for (const [name, where] of Object.entries(places)) {
  await page.evaluate(({ size, where }) => {
    const w = inkfish2.screen().world;
    const { left, bottom } = w.level.world;
    const { solid } = w.place.field;
    w.safe = 1e9;
    const free = (x, y) => solid(x, y) > size + 0.3;
    let at = [...w.level.start];
    if (where === 'floor') out: for (let y = bottom; y < 0; y += 0.3) for (let x = left; x < -left; x += 0.5) if (free(x, y)) { at = [x, y]; break out; }
    if (where === 'edge') out2: for (let x = left; x < 0; x += 0.3) for (let y = bottom; y < 0; y += 0.5) if (free(x, y)) { at = [x, y]; break out2; }
    clearInterval(window.hold);
    window.hold = setInterval(() => { w.you.size = size; w.you.root.position.set(at[0], at[1], 0); w.you.v.set(0, 0); }, 8);
  }, { size, where });
  await page.waitForTimeout(2200);
  const r = await page.evaluate(() => {
    const { camera } = inkfish2.stage, w = inkfish2.screen().world, p = w.you.root.position;
    const perUnit = innerHeight / (2 * Math.tan(Math.PI / 12) * camera.position.z);
    const v = p.clone().project(camera);
    return { px: Math.round(perUnit), sees: [(innerWidth / perUnit).toFixed(1), (innerHeight / perUnit).toFixed(1)].join('x'), z: camera.position.z.toFixed(1), at: [Math.round((v.x + 1) * innerWidth / 2), Math.round((1 - v.y) * innerHeight / 2)] };
  });
  console.log(size, name, JSON.stringify(r));
  if (size === 0.45 || size === 1.5) await shot(`zoom-${process.env.TAG ?? ''}${process.env.SIZE ?? 'desk'}-${size}-${name}`);
}
await Promise.race([close(), page.waitForTimeout(2000).catch(() => {})]);
process.exit(0);
