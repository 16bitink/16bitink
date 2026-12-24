import { sound } from './audio/sound';
import { hasBiome, loadAssets, loadBiome } from './engine/assets';
import { createStage } from './engine/stage';
import { chapterOf, CHAPTERS, LEVELS, type Chapter } from './levels/chapters';
import type { LevelDef } from './levels/types';
import { browserStore, finish, isDone, loadSave, nextLevel, pearlsOf, storeSave } from './logic/save';
import { createLevelMap, type LevelMap } from './map/levelMap';
import type { Match } from './party/match';
import { createParty, invitedTo } from './party/party';
import { openFishes } from './party/rules';
import { createSession, type Session } from './play/session';
import { el } from './ui/dom';
import { showIntro, showWin } from './ui/panels';
import './ui/style.css';
import './party/style.css';

const MAX_FRAME = 0.05;

async function start(): Promise<void> {
  const host = document.getElementById('app')!;
  sound.listen();
  await loadAssets();
  const stage = createStage(host);
  const store = browserStore();
  let save = loadSave(store);
  let allOpen = false;
  let screen: LevelMap | Session | Match | undefined;

  const swap = (make: () => LevelMap | Session | Match): void => {
    screen?.dispose();
    host.classList.remove('in');
    screen = make();
    requestAnimationFrame(() => host.classList.add('in'));
  };
  /** The chapter you are waiting for. Calling it stops the wait. */
  let stopWaiting: (() => void) | undefined;
  /** Goes there now, or as soon as that chapter's pictures are here. The screen you are on stays until then. */
  const enter = (chapter: Chapter, then: () => void): void => {
    if (hasBiome(chapter.biome)) return then();
    if (stopWaiting) return;
    const from = screen;
    const note = el('div', 'loading-note', `Loading ${chapter.name}…`);
    host.append(note);
    let wanted = true;
    const stop = (): void => {
      wanted = false;
      stopWaiting = undefined;
      note.remove();
    };
    stopWaiting = stop;
    loadBiome(chapter.biome).then(() => {
      if (!wanted) return;
      stop();
      // You may have gone somewhere else while it loaded.
      if (screen === from) then();
    }).catch((err: unknown) => {
      console.error('[inkfish2] could not load a chapter', err);
      if (!wanted) return;
      stop();
      // Right after the game opens there is no screen to stay on: chapter 1 is always here.
      if (!screen) toMap(CHAPTERS[0]!);
      note.textContent = 'This chapter could not load. Check your connection and try again.';
      host.append(note);
      setTimeout(() => note.remove(), 5000);
    });
  };
  const toMap = (chapter: Chapter): void => enter(chapter, () => {
    sound.track('open');
    sound.surface(false);
    sound.hush(false);
    swap(() => createLevelMap(stage, host, chapter, save, allOpen, {
      play,
      go: toMap,
      friends: () => party.open(),
      openAll() {
        allOpen = true;
        toMap(chapter);
      },
    }));
  });
  function play(level: LevelDef): void {
    enter(chapterOf(level.id), () => begin(level));
  }
  function begin(level: LevelDef): void {
    const back = (): void => toMap(chapterOf(level.id));
    swap(() => {
      const session = createSession(stage, host, level, pearlsOf(save, level.id), {
        map: back,
        again: () => play(level),
        finished(pearls) {
          save = finish(save, level.id, pearls);
          storeSave(store, save);
        },
        ask(stay) {
          sound.play('win');
          const next = LEVELS[level.number];
          showWin(host.querySelector('.play')!, level, pearlsOf(save, level.id), { ...(next ? { next: () => play(next) } : {}), map: back, stay: () => (stopWaiting?.(), stay()) });
        },
      });
      showIntro(host.querySelector('.play')!, level, () => (session.paused = false));
      return session;
    });
  }

  const homeMap = (): void => toMap(chapterOf(nextLevel(save, LEVELS.map((l) => l.id))));
  const party = createParty({
    stage, host, home: homeMap,
    openFishes: () => openFishes((n) => allOpen || isDone(save, LEVELS[n - 1]!.id)),
    show(make) {
      stopWaiting?.();
      swap(make);
    },
  });

  const invited = invitedTo(location.hash);
  if (invited) {
    homeMap();
    party.open(invited);
  }
  // A new player goes straight into level 1: there is nothing to choose on the map yet.
  else if (Object.keys(save.levels).length === 0) play(LEVELS[0]!);
  else homeMap();
  // The same page may be asked to open another invitation.
  window.addEventListener('hashchange', () => {
    const code = invitedTo(location.hash);
    if (!code || party.link) return;
    homeMap();
    party.open(code);
  });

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
  Object.assign(window, { inkfish2: { stage, levels: LEVELS, screen: () => screen, play: (n: number) => play(LEVELS[n - 1]!), toMap: (n = 1) => toMap(CHAPTERS[n - 1]!), ready: () => Promise.all(CHAPTERS.map((c) => loadBiome(c.biome))), frame, sound, save: () => save, party } });
  document.getElementById('loading')?.remove();
  // The later chapters' pictures come in the background, one after the other, so their doors open at once. Should one fail, its door tries again.
  for (const c of CHAPTERS) await loadBiome(c.biome).catch((err: unknown) => console.warn(`[inkfish2] chapter ${c.number} not loaded yet`, err));
}

start().catch((err: unknown) => {
  console.error('[inkfish2] could not start', err);
  const note = document.getElementById('loading');
  if (note) note.textContent = 'The sea could not load. Please reload the page.';
});
