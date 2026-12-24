import { sound } from './audio/sound';
import { loadAssets } from './engine/assets';
import { createStage } from './engine/stage';
import { CHAPTER_1 } from './levels/chapter1';
import type { LevelDef } from './levels/types';
import { browserStore, finish, loadSave, pearlsOf, storeSave } from './logic/save';
import { createLevelMap, type LevelMap } from './map/levelMap';
import { createSession, type Session } from './play/session';
import { showIntro, showWin } from './ui/panels';
import './ui/style.css';

const MAX_FRAME = 0.05;

async function start(): Promise<void> {
  const host = document.getElementById('app')!;
  sound.listen();
  await loadAssets();
  const stage = createStage(host);
  const store = browserStore();
  let save = loadSave(store);
  let allOpen = false;
  let screen: LevelMap | Session | undefined;

  const swap = (make: () => LevelMap | Session): void => {
    screen?.dispose();
    host.classList.remove('in');
    screen = make();
    requestAnimationFrame(() => host.classList.add('in'));
  };
  const toMap = (): void => {
    sound.track('open');
    sound.surface(false);
    sound.hush(false);
    swap(() => createLevelMap(stage, host, CHAPTER_1, save, allOpen, {
      play,
      openAll() {
        allOpen = true;
        toMap();
      },
    }));
  };
  function play(level: LevelDef): void {
    swap(() => {
      const session = createSession(stage, host, level, pearlsOf(save, level.id), {
        map: toMap,
        again: () => play(level),
        finished(pearls) {
          save = finish(save, level.id, pearls);
          storeSave(store, save);
        },
        ask(stay) {
          sound.play('win');
          const next = CHAPTER_1[level.number];
          showWin(host.querySelector('.play')!, level, pearlsOf(save, level.id), { ...(next ? { next: () => play(next) } : {}), map: toMap, stay });
        },
      });
      showIntro(host.querySelector('.play')!, level, () => (session.paused = false));
      return session;
    });
  }

  // A new player goes straight into level 1: there is nothing to choose on the map yet.
  if (Object.keys(save.levels).length === 0) play(CHAPTER_1[0]!);
  else toMap();

  let last = 0;
  const frame = (ms: number): void => {
    const real = (ms - last) / 1000 || 1 / 60;
    last = ms;
    if (real < 0.5) stage.pace(real);
    screen?.frame(Math.min(MAX_FRAME, real), ms / 1000 + 3);
    stage.renderer.render(stage.scene, stage.camera);
  };
  stage.renderer.setAnimationLoop(frame);
  // For the bots in dev/play.mjs.
  Object.assign(window, { inkfish2: { stage, levels: CHAPTER_1, screen: () => screen, play: (n: number) => play(CHAPTER_1[n - 1]!), toMap, frame, sound, save: () => save } });
  document.getElementById('loading')?.remove();
}

start().catch((err: unknown) => {
  console.error('[inkfish2] could not start', err);
  const note = document.getElementById('loading');
  if (note) note.textContent = 'The sea could not load. Please reload the page.';
});
