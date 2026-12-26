import { drawTextLine } from '../../captions';
import { H, W, type SceneModule } from '../contract';

/** The ten scenes, by number. A scene whose file is missing or broken shows a labelled placeholder, so the rest still previews. */

const FILES = (import.meta as unknown as { glob(pattern: string): unknown }).glob('./s[0-9][0-9].ts') as Readonly<Record<string, () => Promise<SceneModule>>>;

const placeholder = (id: number, why: string): SceneModule => ({
  draw: (ctx, c) => {
    ctx.fillStyle = '#d9cdb0';
    ctx.fillRect(0, 0, W, H);
    drawTextLine(ctx, `SCENE ${id}`, W / 2, H / 2, 160, 700);
    drawTextLine(ctx, `${why} · ${c.t.toFixed(1)} / ${c.dur.toFixed(1)} s`, W / 2, H / 2 + 110, 50, 500);
  },
  sounds: () => [],
});

async function load(id: number): Promise<SceneModule> {
  const file = FILES[`./s${String(id).padStart(2, '0')}.ts`];
  if (!file) return placeholder(id, 'not made yet');
  try {
    return await file();
  } catch (e) {
    return placeholder(id, `failed to load: ${e instanceof Error ? e.message : String(e)}`);
  }
}

export const loadScenes = async (): Promise<ReadonlyMap<number, SceneModule>> =>
  new Map(await Promise.all(Array.from({ length: 10 }, async (_, i): Promise<[number, SceneModule]> => [i + 1, await load(i + 1)])));
