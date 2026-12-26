// Saves single promo frames as PNG, to check by eye.
//   node dev/promo/snap.mjs <outDir> "short=foodchain3d" 0 5.5 audio
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { openPromo } from './browser.mjs';

const [outDir, query, ...times] = process.argv.slice(2);
if (!outDir || !query) throw new Error('Usage: snap.mjs <outDir> "short=<key>" t1 t2 … [audio]');
await mkdir(outDir, { recursive: true });
const { frame, wav, close } = await openPromo(query);
try {
  for (const t of times) {
    if (t === 'audio') await writeFile(path.join(outDir, 'audio.wav'), await wav());
    else await writeFile(path.join(outDir, `${Number(t).toFixed(2).padStart(5, '0')}.png`), await frame(Number(t)));
  }
} finally {
  await close();
}
