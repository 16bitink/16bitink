// Measures how loud everything really is at the output: the music and water alone, then each effect over them. Loudness in dB.
import { open } from './open.mjs';
const { page, close } = await open();
await page.getByRole('button', { name: 'Swim' }).click(); await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
await page.waitForFunction(() => inkfish2.sound.state().playing && inkfish2.sound.state().effects === 19, null, { timeout: 9000 });
await page.waitForTimeout(2500);
const r = await page.evaluate(async () => {
  const { sound } = inkfish2, { desk } = sound.state(), a = desk.ctx.createAnalyser(); a.fftSize = 2048; desk.master.connect(a);
  inkfish2.stage.renderer.setAnimationLoop(null);
  const b = new Float32Array(2048), wait = (ms) => new Promise((f) => setTimeout(f, ms));
  const loud = async (ms) => { let top = 0, peak = 0, sum = 0, n = 0; const end = performance.now() + ms; while (performance.now() < end) { a.getFloatTimeDomainData(b); const e = b.reduce((s, v) => s + v * v, 0) / 2048; for (const v of b) peak = Math.max(peak, Math.abs(v)); top = Math.max(top, e); sum += e; n++; await wait(20); } const db = (v) => +(10 * Math.log10(v + 1e-9)).toFixed(1); return { loudest: db(top), mean: db(sum / n), peak: +peak.toFixed(2) }; };
  const out = { 'under water': await loud(1500) }; sound.surface(true); await wait(600); out['in the air'] = await loud(1200); sound.surface(false); await wait(500);
  desk.music.disconnect(); desk.water.disconnect(); await wait(100);
  for (const id of ['bite1', 'bite2', 'bite3', 'chomp', 'dash', 'hurt', 'leap', 'dive', 'pearl', 'grow', 'shatter', 'knock', 'thunder', 'fry', 'lantern', 'growl', 'charge', 'win', 'tap']) { sound.play(id); out[id] = await loud(id === 'thunder' || id === 'win' ? 1500 : 700); await wait(id === 'thunder' ? 2600 : 900); }
  return out;
});
for (const [k, v] of Object.entries(r)) console.log(k.padEnd(12), JSON.stringify(v));
await close();
