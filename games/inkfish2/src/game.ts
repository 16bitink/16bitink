import type { GameHost, LevelRef, OfferPlace } from '@16bitink/game-sdk';
import { sound } from './audio/sound';
import { hasBiome, loadAssets, loadBiome } from './engine/assets';
import { createStage, type Stage } from './engine/stage';
import { COOP_LEVELS } from './coop/levels';
import { chapterOf, CHAPTERS, installPaid, LEVELS, type Chapter } from './levels/chapters';
import { readPaid } from './levels/paid';
import type { LevelDef } from './levels/types';
import { makeAccount } from './logic/account';
import { browserStore, finish, isDone, loadSave, nextLevel, pearlsOf, storeSave, useStore } from './logic/save';
import { createLevelMap, type LevelMap, type Teaser } from './map/levelMap';
import type { CrewMap } from './party/crewMap';
import type { Match } from './party/match';
import { createParty, invitedTo, type Party } from './party/party';
import { mapPictureOf } from './party/mapPicture';
import type { FishId } from './logic/evolve';
import { FISHES, openFishes, teamFishes } from './party/rules';
import { createSession, type Session } from './play/session';
import { button, el } from './ui/dom';
import { blockPinchZoom } from './ui/noZoom';
import { showOffer } from './ui/offer';
import { showIntro, showWin } from './ui/panels';
import './ui/style.css';
import './party/style.css';

const MAX_FRAME = 0.05;
/** How long the graphics may stay away before the player is asked to reload. */
const PICTURE_WAIT = 6000;
type Screen = LevelMap | Session | Match | CrewMap;

/** What the dev page and its bots may touch. The site only gets `destroy`. */
export interface Game {
  readonly stage: Stage;
  readonly party: Party;
  screen(): Screen | undefined;
  play(n: number): void;
  toMap(n?: number): void;
  /** The map of the levels for friends. */
  toFriends(): void;
  openAll(): void;
  save(): ReturnType<typeof loadSave>;
  frame(ms: number): void;
}
export interface Running { destroy(): void; readonly ready: Promise<Game | undefined> }

const refOf = (l: LevelDef): LevelRef => ({ level: l.id, n: l.number, name: l.name });

/** Runs the whole game inside `parent` until `destroy`. */
export function startGame(parent: HTMLElement, host: GameHost): Running {
  const root = el('div', 'inkfish2');
  blockPinchZoom(root);
  parent.append(root);
  let over = false;
  const undo: (() => void)[] = [];
  const destroy = (): void => {
    if (over) return;
    over = true;
    for (const f of undo.reverse()) f();
    root.remove();
  };
  const ready = run(root, host, () => over, (f) => void undo.push(f)).catch((err: unknown) => {
    console.error('[inkfish2] could not start', err);
    if (over) return undefined;
    host.loading?.failed?.(err instanceof Error ? err.message : String(err));
    const box = el('div', 'nostart');
    box.append(el('p', '', 'The sea could not load. Check your connection and reload the page.'), button('main', 'Back', () => host.onExit()));
    root.replaceChildren(box);
    host.loading?.ready();
    return undefined;
  });
  return { destroy, ready };
}

async function run(root: HTMLElement, host: GameHost, over: () => boolean, onEnd: (f: () => void) => void): Promise<Game | undefined> {
  useStore(host.storage);
  sound.reread();
  onEnd(sound.listen());
  const store = browserStore();
  let save = loadSave(store);
  const account = makeAccount(host.progress, {
    current: () => save,
    adopt(both) {
      save = both;
      storeSave(store, save);
    },
  });
  onEnd(account.flush);
  installPaid([]);
  /** Brings the paid chapters. The site only gives them to owners. */
  const loadPaid = async (): Promise<boolean> => {
    if (!host.unlocked) return false;
    try {
      installPaid(readPaid(await host.loadContent()));
      return true;
    } catch (err) {
      console.error('[inkfish2] the full game did not load', err);
      return false;
    }
  };
  await Promise.all([loadAssets((done) => host.loading?.progress(done * 0.95, 'Filling the sea…')), loadPaid(), account.pull()]);
  if (over()) return undefined;

  const stage = createStage(root);
  onEnd(stage.dispose);
  let allOpen = host.allLevelsOpen === true;
  const canBuy = host.canBuy !== false && !host.unlocked;
  let screen: Screen | undefined;
  onEnd(() => screen?.dispose());

  const swap = (make: () => Screen): void => {
    screen?.dispose();
    root.classList.remove('in');
    screen = make();
    requestAnimationFrame(() => root.classList.add('in'));
  };
  const tell = (text: string): HTMLElement => {
    const note = el('div', 'loading-note', text);
    note.setAttribute('role', 'status');
    root.append(note);
    return note;
  };

  /** The offer is on the screen. */
  let offering = false;
  function offer(where: OfferPlace, then: () => void = () => undefined): void {
    offering = true;
    host.track?.({ type: 'offer_view', where });
    const close = showOffer(root, { price: host.price, signedIn: host.signedIn === true }, {
      buy() {
        account.flush();
        host.onBuy(where);
      },
      close() {
        offering = false;
        close();
        then();
      },
    });
  }

  /** The chapter you are waiting for. Calling it stops the wait. */
  let stopWaiting: (() => void) | undefined;
  /** Goes there now, or as soon as that chapter's pictures are here. The screen you are on stays until then. */
  const enter = (chapter: Chapter, then: () => void): void => {
    if (hasBiome(chapter.biome)) return then();
    if (stopWaiting) return;
    const from = screen;
    const note = tell(`Loading ${chapter.name}…`);
    let wanted = true;
    const stop = (): void => {
      wanted = false;
      stopWaiting = undefined;
      note.remove();
    };
    stopWaiting = stop;
    loadBiome(chapter.biome).then(() => {
      if (!wanted || over()) return;
      stop();
      // You may have gone somewhere else while it loaded.
      if (screen === from) then();
    }).catch((err: unknown) => {
      console.error('[inkfish2] could not load a chapter', err);
      if (!wanted || over()) return;
      stop();
      // Right after the game opens there is no screen to stay on: chapter 1 is always here.
      if (!screen) toMap(CHAPTERS[0]!);
      host.filesMissing?.();
      const sorry = tell('This chapter could not load. Check your connection and try again.');
      setTimeout(() => sorry.remove(), 5000);
    });
  };
  /** An owner whose chapters did not come tries once more. */
  const retryPaid = (): void => {
    const from = screen;
    const note = tell('Loading the full game…');
    loadPaid().then((ok) => {
      if (over()) return;
      note.remove();
      if (ok) return screen === from ? toMap(CHAPTERS[1]!) : undefined;
      const sorry = tell('The full game could not load. Check your connection and try again.');
      setTimeout(() => sorry.remove(), 5000);
    });
  };
  const coopDone = (): number => (allOpen ? COOP_LEVELS.length : Math.max(0, ...COOP_LEVELS.filter((l) => isDone(save, l.id)).map((l) => l.number)));
  const fishesAlone = (): FishId[] => openFishes((n) => allOpen || (LEVELS[n - 1] !== undefined && isDone(save, LEVELS[n - 1]!.id)), host.unlocked);
  /** The next level for friends, shown beside the levels alone. */
  const teaser = (): Teaser | undefined => {
    const level = COOP_LEVELS[coopDone()];
    // The boss at the end of the chapter has the next fish.
    const fish = level && FISHES.find((f) => f.together >= level.number && f.together <= COOP_LEVELS.length && !teamFishes(coopDone(), fishesAlone()).includes(f.id));
    const prize = fish && (fish.together === level.number ? `Win the ${fish.name}` : `The ${fish.name} waits at level ${fish.together}`);
    return level && { name: level.name, picture: mapPictureOf(level.id), ...(prize ? { prize } : {}) };
  };
  const toMap = (chapter: Chapter): void => enter(chapter, () => {
    sound.track('open');
    sound.surface(false);
    sound.hush(false);
    swap(() => createLevelMap(stage, root, chapter, save, allOpen, party.link ? undefined : teaser(), {
      play,
      go: toMap,
      friends: () => party.open(),
      exit() {
        if (!party.mayExit()) return;
        account.flush();
        host.onExit();
      },
      ...(canBuy ? { offer: () => offer('locked') } : {}),
      ...(host.unlocked ? { retry: retryPaid } : {}),
      ...(host.signedIn === false && host.onSignIn && Object.keys(save.levels).length ? { signIn: () => host.onSignIn!() } : {}),
    }));
    party.beside(root.querySelector('.maphead')!, false);
  });
  function play(level: LevelDef): void {
    enter(chapterOf(level.id), () => begin(level));
  }
  function begin(level: LevelDef): void {
    const back = (): void => toMap(chapterOf(level.id));
    /** The end of the free part: what lies beyond comes before the map. */
    const last = canBuy && level.number === LEVELS.length;
    let won = false;
    let lost = false;
    swap(() => {
      const session = createSession(stage, root, level, pearlsOf(save, level.id), {
        map: back,
        again: () => play(level),
        finished(pearls) {
          if (!won) host.track?.({ type: 'level_end', ...refOf(level), result: 'win', seconds: Math.round(session.seconds) });
          won = true;
          save = finish(save, level.id, pearls);
          storeSave(store, save);
          // At once: people close the page right after a win.
          account.changed();
          account.flush();
        },
        ask(stay) {
          sound.play('win');
          const next = LEVELS[level.number];
          const beyond = next ? { next: () => play(next) } : last ? { beyond: () => offer('free_end', back) } : {};
          showWin(root.querySelector('.play')!, level, pearlsOf(save, level.id), { ...beyond, map: back, stay: () => (stopWaiting?.(), stay()) });
        },
        lost() {
          lost = true;
          if (!won) host.track?.({ type: 'level_end', ...refOf(level), result: 'lose', seconds: Math.round(session.seconds), progress: `size ${session.world.step}/${level.full}` });
        },
        left() {
          if (!won && !lost) host.track?.({ type: 'level_end', ...refOf(level), result: 'quit', seconds: Math.round(session.seconds), progress: `size ${session.world.step}/${level.full}` });
        },
      });
      showIntro(root.querySelector('.play')!, level, () => (session.paused = false));
      host.track?.({ type: 'level_start', ...refOf(level) });
      return session;
    });
    party.beside(root.querySelector('.play .info')!, true);
  }

  const homeMap = (): void => toMap(chapterOf(nextLevel(save, LEVELS.map((l) => l.id))));
  const party = createParty({
    stage, host: root,
    save: () => save,
    alone: homeMap,
    held: () => offering,
    stay: () => stopWaiting?.(),
    exit() {
      account.flush();
      host.onExit();
    },
    track: host.track,
    coop: coopDone,
    finished(level, pearls) {
      save = finish(save, level, pearls);
      storeSave(store, save);
      account.changed();
      account.flush();
    },
    owner: host.unlocked || allOpen,
    ...(canBuy ? { offer: () => offer('map') } : {}),
    openFishes: fishesAlone,
    show(make) {
      stopWaiting?.();
      swap(make);
    },
  });
  onEnd(party.quit);

  const invited = invitedTo(location.hash);
  if (invited) party.open(invited);
  // A new player goes straight into level 1: there is nothing to choose on the map yet.
  else if (Object.keys(save.levels).length === 0) play(LEVELS[0]!);
  else homeMap();
  // The same page may be asked to open another invitation.
  const invite = (): void => {
    const code = invitedTo(location.hash);
    if (code) party.open(code);
  };
  window.addEventListener('hashchange', invite);
  onEnd(() => window.removeEventListener('hashchange', invite));
  onEnd(stage.onLost(() => {
    // Phones take the graphics away from a page in the background. They mostly come back by themselves.
    window.dispatchEvent(new Event('blur'));
    const note = tell('One moment, the picture is coming back…');
    const timer = setTimeout(() => (note.textContent = 'The picture did not come back. Please reload the page. Your finished levels are saved.'), PICTURE_WAIT);
    return () => {
      clearTimeout(timer);
      note.remove();
    };
  }));

  let before = 0;
  const frame = (ms: number): void => {
    const real = (ms - before) / 1000 || 1 / 60;
    before = ms;
    if (real < 0.5) stage.pace(real);
    screen?.frame(Math.min(MAX_FRAME, real), ms / 1000 + 3);
    stage.renderer.render(stage.scene, stage.camera);
  };
  stage.renderer.setAnimationLoop(frame);
  requestAnimationFrame(() => host.loading?.ready());
  loadRest(over).catch((err: unknown) => console.warn('[inkfish2] a chapter is not loaded yet', err));
  return {
    stage, party, frame,
    screen: () => screen,
    play: (n) => play(LEVELS[n - 1]!),
    toMap: (n = 1) => toMap(CHAPTERS[n - 1]!),
    toFriends: () => party.open(),
    openAll() {
      allOpen = true;
      homeMap();
    },
    save: () => save,
  };
}

/** The later chapters' pictures come in the background, one after the other, so their doors open at once. Should one fail, its door tries again. */
async function loadRest(over: () => boolean): Promise<void> {
  for (const c of CHAPTERS) if (c.levels.length && !over()) await loadBiome(c.biome);
}
