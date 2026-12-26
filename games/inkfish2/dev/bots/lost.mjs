// The last life: slow motion, then a card, then the level from the beginning. SIZE=390x844 or 844x390 for a phone.
import { open } from './open.mjs';
const { page, shot, close } = await open();
const ok = (name, good, more = '') => { console.log(good ? 'ok  ' : 'FAIL', name, more); if (!good) process.exitCode = 1; };
const size = process.env.SIZE ?? 'wide';
const lastBite = () => page.evaluate(() => {
  inkfish2.stage.renderer.setAnimationLoop(null);
  inkfish2.play(4); document.querySelector('.intro .main').click();
  const s = inkfish2.screen(), w = s.world, h = w.predators[0]; let t = 1000, n = 0;
  w.hearts = 1; w.changed();
  const at = []; for (; n < 60 * 20 && !document.querySelector('.lost'); n++) {
    if (w.hearts > 0) { w.safe = 0; h.away = 0; h.stun = 0; w.you.root.position.set(h.root.position.x + h.dir * h.size * 1.6, h.root.position.y, 0); }
    else at.push(n);
    s.steerTo(h.root.position.x, h.root.position.y);
    s.frame(1 / 60, (t += 1 / 60));
  }
  const b = document.querySelector('.lost .main');
  return { card: !!b, slow: at.length / 60, paused: s.paused, asleep: b?.disabled, text: document.querySelector('.lost .box')?.innerText, cards: !!document.querySelector('.evolve, .win') };
});
let r = await lastBite();
ok('the last bite brings the card after a moment', r.card && r.slow > 0.6 && r.slow < 1.2 && r.paused && !r.cards, JSON.stringify(r));
ok('its buttons sleep at first', r.asleep);
await page.keyboard.press('Escape');
ok('Escape does not open the menu over it', await page.evaluate(() => !document.querySelector('.paused')));
await page.waitForTimeout(800);
await page.evaluate(() => inkfish2.stage.renderer.render(inkfish2.stage.scene, inkfish2.stage.camera));
await shot(`lost-${size}`);
await page.click('text="Try again"');
r = await page.evaluate(() => { const w = inkfish2.screen().world, p = w.you.root.position, [x, y] = w.level.start; return { n: w.level.number, step: w.step, hearts: w.hearts, home: Math.hypot(p.x - x, p.y - y) < 0.5, intro: !!document.querySelector('.intro'), lost: !!document.querySelector('.lost') }; });
ok('Try again starts the level from the beginning', r.n === 4 && r.step === 1 && r.hearts === 3 && r.home && r.intro && !r.lost, JSON.stringify(r));
await lastBite();
await page.waitForTimeout(800);
await page.click('.lost >> text="Level map"');
ok('Level map goes to the map', await page.evaluate(() => !document.querySelector('.play') && !document.querySelector('.lost')));
await close();
