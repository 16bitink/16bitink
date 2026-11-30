import { isPhone, type GameEvent, type GameHost, type LevelRef, type OfferPlace } from '@16bitink/game-sdk';
import { loadWorldImages, MENU_URL, type WorldImages } from '../art/world/images';
import { SoundBoard } from '../audio/sound';
import { ambientFor, MUSIC_LEVEL, trackFor, type MusicScreen } from '../audio/musicPlan';
import { quickMute, settingsOf, settingsWith, type SoundKind, type SoundSettings } from '../audio/soundSettings';
import { showSoundCard } from '../ui/soundCard';
import { CATALOGUE } from '../design/catalogue';
import { BODY_SIZE_KEY, type PartKind, type Tier } from '../design/types';
import { Editor } from '../ui/editor/editor';
import { clear, injectStyles } from '../ui/dom';
import { fillNewThumbs, newItemsHtml, upgradeNoteHtml, showBoot, showCard, showChapter, showLevelCard, showMenu, TURN_HTML } from '../ui/screens';
import { AccountSync } from './accountSync';
import type { LevelDef } from '../level/index';
import { createBot, createSim } from '../sim/index';
import type { SimInput, SimView } from './contract';
import type { Sim } from './contract';
import { chapterOne, installPaidChapters, LEVELS_PER_CHAPTER, type LevelEntry } from './levels';
import { PlayRun, type RunOutcome } from './playRun';
import { cleared, clearedGives, levelOpen, ownedOf, parseSave, recordClear, recordDesign, recordDna, recordReward, recordRing, recordSeen, replayRewards, SAVE_KEY, serializeSave, type SaveData } from './save';
import { colonyKeys, winNew, NO_NEW, noneNew, unseenKeys, upgradableParts, type NewItems, type Owned } from './unlocks';
import { chapterChips, chapterEntries, firstOpenChapter, MAX_CHAPTER } from './chapters';
import { levelFaces } from './levelFace';
import { Stage } from './stage';
import { DevMeter, PERF_ON } from '../scenes/perf';

/**
 * The whole game: boot → title → chapter plate → level card (redraw your
 * cell) → play → win/lose card → next. The end of level 10 offers the full
 * game (host.onBuy, respecting canBuy and price); owners see chapters 2-5 as
 * coming soon until host.loadContent brings them. Saved to host.storage
 * after every change and to the account (host.progress) soon after.
 */
const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

export class App {
  private readonly root: HTMLElement;
  private readonly meter: DevMeter | null;
  private readonly stageEl: HTMLElement;
  private readonly hudEl: HTMLElement;
  private readonly screen: HTMLElement;
  private readonly card: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly editorEl: HTMLElement;
  private readonly sound: SoundBoard;
  private readonly account: AccountSync;
  private readonly levels: readonly LevelEntry[];
  private paid: readonly LevelEntry[] = [];
  /** The chapter the map shows (the one of the level last opened). */
  private curChapter: number | null = null;
  private stage: Stage | null = null;
  private images: WorldImages | null = null;
  private save: SaveData;
  private note: string | null;
  private run: PlayRun | null = null;
  /** Gene rings that raised an owned tier during the current run (the win card's "new" list). */
  /** What the player owned when the running level began: the win card lists only what is new against it. */
  private ownedBefore: Owned | null = null;
  private ringsNew: { kind: PartKind; tier: Tier }[] = [];
  private editor: Editor | null = null;
  private readonly onResize = (): void => {
    this.root.classList.toggle('phone', this.phone());
  };

  constructor(parent: HTMLElement, private readonly host: GameHost) {
    injectStyles();
    this.root = document.createElement('div');
    this.root.className = TOUCH ? 'ikc touch' : 'ikc';
    this.root.innerHTML = `<div class="stage" hidden></div><div class="hud" hidden></div><div class="toasts"></div><div class="screen"></div><div class="screen card" hidden></div><div class="editor-layer"></div>${TURN_HTML}`;
    parent.appendChild(this.root);
    [this.stageEl, this.hudEl, this.toastEl, this.screen, this.card, this.editorEl] = Array.from(this.root.children) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    this.hudEl.style.inset = '0';
    // The FPS readout: host.devTools (DEV_UNLOCK on localhost) or ?perf in dev. ?perf adds the frame split.
    this.meter = host.devTools || PERF_ON ? new DevMeter(this.root, PERF_ON) : null;
    this.onResize();
    window.addEventListener('resize', this.onResize);
    const loaded = parseSave(this.read());
    this.save = loaded.save;
    this.note = loaded.problem ? 'Your saved game could not be read, so it starts fresh.' : null;
    this.account = new AccountSync(host.progress, { current: () => this.save, adopt: (s) => this.adopt(s) });
    this.sound = new SoundBoard(settingsOf(this.save));
    this.root.addEventListener('click', (e) => {
      if ((e.target as Element | null)?.closest?.('button')) this.sound.click();
    });
    this.levels = chapterOne();
    void this.boot();
  }

  private phone(): boolean {
    return TOUCH && isPhone({ width: innerWidth, height: innerHeight });
  }

  private async boot(): Promise<void> {
    const bar = showBoot(this.screen);
    const label = 'Focusing the microscope…';
    this.host.loading?.progress(0, label);
    const pulled = this.account.pull();
    try {
      this.images = await loadWorldImages((f) => {
        bar(f * 0.8);
        this.host.loading?.progress(f * 0.8, label);
      });
      this.stage = new Stage(this.stageEl, this.images);
      await this.stage.ready;
    } catch (e) {
      console.error('[inkcell] could not start', e);
      this.host.loading?.failed?.(`boot: ${e instanceof Error ? e.message : String(e)}`);
      this.host.loading?.ready();
      showCard(this.card, 'InkCell', 'The microscope won’t focus', '<p>This browser could not load the game’s pictures or start its graphics (WebGL). Try another browser, or turn on hardware acceleration.</p>', [{ label: 'Back', run: () => this.host.onExit() }]);
      return;
    }
    await Promise.all([pulled, this.loadPaid()]);
    bar(1);
    // Dev only (?level=N): straight into level N, for screenshots and feel checks.
    const devLevel = import.meta.env.DEV ? this.entry(Number(new URLSearchParams(location.search).get('level'))) : undefined;
    if (devLevel?.def) this.start(devLevel);
    else this.menu();
    requestAnimationFrame(() => {
      this.host.loading?.ready();
      (window as unknown as { __ready?: boolean }).__ready = true;
    });
  }

  private async loadPaid(): Promise<void> {
    if (!this.host.unlocked) return;
    try {
      this.paid = installPaidChapters(await this.host.loadContent());
      this.replayPaid();
    } catch (e) {
      console.error('[inkcell] failed to load the full game', e);
    }
  }

  /** Pays again the rewards of cleared paid levels (a save from another device, or from before they paid). */
  private replayPaid(): void {
    const levels = this.paid.map((p) => ({ number: p.meta.n, reward: clearedGives((p.def as LevelDef | null) ?? undefined) }));
    const next = replayRewards(this.save, levels);
    if (next !== this.save) this.persist(next);
  }

  // Saving ------------------------------------------------------------------

  private read(): string | null {
    try {
      return this.host.storage?.getItem(SAVE_KEY) ?? null;
    } catch {
      return null;
    }
  }

  private adopt(s: SaveData): void {
    this.save = s;
    this.replayPaid();
    this.store();
  }

  private persist(s: SaveData): void {
    this.save = s;
    this.store();
    this.account.schedule();
  }

  private store(): void {
    try {
      this.host.storage?.setItem(SAVE_KEY, serializeSave(this.save));
    } catch (e) {
      console.warn('[inkcell] could not save', e);
    }
  }

  private track(e: GameEvent): void {
    try {
      this.host.track?.(e);
    } catch {
      // A stat must never break the game.
    }
  }

  private ref(entry: LevelEntry): LevelRef {
    return { level: entry.meta.id, n: entry.meta.n, name: entry.meta.name };
  }

  private settings(): SoundSettings {
    return settingsOf(this.save);
  }

  private applySettings(s: SoundSettings): void {
    this.persist({ ...this.save, sound: s.effects, music: s.music });
    this.sound.setSettings(s);
  }

  /** The quick mute (key M, the play HUD's speaker): anything on turns all off, all off turns all on. Returns whether anything is on. */
  private toggleSound(): boolean {
    this.applySettings(quickMute(this.settings()));
    return this.save.sound || this.save.music;
  }

  /** The Sound card over the current screen; Done runs `done`. */
  private soundCard(done: () => void): void {
    showSoundCard(this.card, () => this.settings(), {
      toggle: (kind: SoundKind) => this.applySettings(settingsWith(this.settings(), kind, !this.settings()[kind])),
      done: () => {
        clear(this.card);
        done();
      },
    });
  }

  /** The music and ambient bed for a screen (see musicPlan). */
  private music(screen: MusicScreen, chapter = this.curChapter ?? 1, boss = false): void {
    this.sound.setMusic(trackFor(screen, chapter, boss));
    this.sound.setAmbient(ambientFor(screen, chapter));
    this.sound.setMusicLevel(screen === 'play' ? MUSIC_LEVEL.play : MUSIC_LEVEL.screens);
  }

  private buy(where: OfferPlace): void {
    this.account.flush();
    this.host.onBuy(where);
  }

  private get canBuy(): boolean {
    return this.host.canBuy !== false && !this.host.unlocked;
  }

  // Screens -----------------------------------------------------------------

  private endRun(): void {
    this.run?.destroy();
    this.run = null;
    this.stageEl.hidden = true;
    this.root.classList.remove('playing');
  }

  menu(): void {
    this.endRun();
    this.music('menu');
    clear(this.card);
    showMenu(this.screen, { menuUrl: MENU_URL, sound: this.save.sound || this.save.music, started: this.save.done.length > 0, note: this.note }, {
      play: () => this.chapter(),
      sound: () => this.soundCard(() => this.menu()),
      exit: () => this.host.onExit(),
    });
  }

  chapter(ch?: number): void {
    this.endRun();
    clear(this.card);
    const owned = this.host.unlocked === true;
    const all = [...this.levels, ...this.paid];
    const open = (n: number): boolean => all.some((l) => l.meta.n === n && l.def != null);
    const chapter = Math.min(MAX_CHAPTER, Math.max(1, ch ?? this.curChapter ?? firstOpenChapter(all, (n) => cleared(this.save, n))));
    this.curChapter = chapter;
    this.music('map', chapter);
    if (!owned && this.canBuy) this.track({ type: 'offer_view', where: 'map' });
    showChapter(this.screen, {
      chapter, levels: chapterEntries(all, chapter), done: (n) => cleared(this.save, n),
      open: (n) => open(n) && levelOpen(this.save, n, this.host.allLevelsOpen === true),
      chips: chapterChips(all, chapter, owned, this.canBuy), price: this.host.price, sound: this.save.sound || this.save.music, design: this.save.design,
      faces: levelFaces(chapterEntries(all, chapter).map((m) => all.find((l) => l.meta.n === m.n)?.def ?? null), chapter),
    }, {
      level: (n) => this.levelCard(n),
      back: () => this.menu(),
      sound: () => this.soundCard(() => this.chapter(chapter)),
      locked: () => this.offer('locked'),
      chapter: (c) => this.chapter(c),
    });
  }

  private entry(n: number): LevelEntry | undefined {
    return this.levels.find((l) => l.meta.n === n) ?? this.paid.find((l) => l.meta.n === n);
  }

  levelCard(n: number): void {
    const entry = this.entry(n);
    if (!entry) return this.chapter();
    this.endRun();
    clear(this.card);
    this.curChapter = entry.meta.chapter;
    this.music('card', entry.meta.chapter);
    showLevelCard(this.screen, { meta: entry.meta, design: this.save.design, dna: this.save.dna, canEdit: true, hasNew: this.hasNew(), upgradeReady: upgradableParts(this.save.design, this.save.unlocked).length > 0 }, {
      start: () => this.start(entry),
      edit: () => this.openEditor(() => this.levelCard(n)),
      back: () => this.chapter(),
    });
  }

  private hasNew(): boolean {
    return unseenKeys(ownedOf(this.save), this.save.seen).length > 0;
  }

  private openEditor(after: () => void, highlight?: PartKind): void {
    if (!this.images) return;
    this.music('editor');
    this.editor = new Editor(this.editorEl, {
      design: this.save.design, bank: this.save.dna, unlocked: this.save.unlocked, inks: this.save.inks, patterns: this.save.patterns, eyes: this.save.eyes, trims: this.save.trims, bodySize: this.save.bodySize, seen: this.save.seen, images: this.images, sound: this.sound,
      highlight, title: 'Redraw your cell', kicker: 'Plate of your cell · spend protein on parts',
    }, (r) => {
      this.editor = null;
      this.persist(recordDesign(this.save, r.design, r.bank, Date.now(), r.viewed));
      after();
    });
  }

  private createSim(entry: LevelEntry): Sim {
    if (!entry.def) throw new Error(`level ${entry.meta.n} is not built`);
    const seed = (entry.meta.n * 2654435761 + Date.now()) >>> 0;
    return createSim(entry.def as LevelDef, this.save.design, seed, { colony: this.save.colony, unlocked: { ...this.save.unlocked, [BODY_SIZE_KEY]: this.save.bodySize } });
  }

  /** Dev only (?bot): the sim's bot plays, for screenshots and feel checks. */
  private autopilot(entry: LevelEntry): ((v: SimView) => SimInput) | undefined {
    if (!import.meta.env.DEV || !new URLSearchParams(location.search).has('bot') || !entry.def) return undefined;
    const bot = createBot(entry.def as LevelDef, 'novice', 7);
    return (v) => bot.input(v);
  }

  start(entry: LevelEntry): void {
    if (!this.stage || !this.images) return;
    this.endRun();
    clear(this.card);
    clear(this.screen);
    this.root.classList.add('playing');
    this.stageEl.hidden = false;
    let sim: Sim;
    try {
      sim = this.createSim(entry);
    } catch (e) {
      console.error('[inkcell] could not start the level', e);
      this.host.filesMissing?.();
      showCard(this.card, `Level ${entry.meta.n}`, 'This drop dried up', '<p>The level could not start. Try again in a moment.</p>', [{ label: 'Levels', run: () => this.chapter() }]);
      return;
    }
    this.music('play', entry.meta.chapter, (entry.def as LevelDef).boss != null);
    this.ringsNew = [];
    this.ownedBefore = ownedOf(this.save);
    this.track({ type: 'level_start', ...this.ref(entry) });
    const ref = this.ref(entry);
    this.run = new PlayRun({
      autopilot: this.autopilot(entry),
      stage: this.stage, hudRoot: this.hudEl, cardRoot: this.card, toastRoot: this.toastEl, editorRoot: this.editorEl, sound: this.sound,
      images: this.images, touch: TOUCH, phone: () => this.phone(),
    }, entry.meta, sim, {
      end: (o) => this.ended(entry, o),
      retry: () => this.start(entry),
      leave: (o) => {
        this.track({ type: 'level_end', ...ref, result: 'quit', seconds: o.seconds, progress: o.progress });
        this.persist(recordDna(this.save, o.dna, Date.now()));
        this.chapter();
      },
      toggleSound: () => this.toggleSound(),
      soundCard: (done) => this.soundCard(done),
      ring: (part, tier, seconds) => {
        if (part !== BODY_SIZE_KEY && (this.save.unlocked[part as PartKind] ?? 0) < tier) this.ringsNew = [...this.ringsNew, { kind: part as PartKind, tier: tier as Tier }];
        this.persist(recordSeen(recordRing(this.save, part, tier), ['note:mutation']));
        this.track({ type: 'level_progress', ...ref, seconds, progress: `ring ${part} ${tier}` });
      },
      divided: (seconds) => this.track({ type: 'level_progress', ...ref, seconds, progress: 'divided' }),
      redesign: (r) => this.persist(recordDesign(this.save, r.design, r.bank, Date.now(), r.viewed)),
      bank: () => ({ dna: this.save.dna, unlocked: this.save.unlocked, inks: this.save.inks, patterns: this.save.patterns, eyes: this.save.eyes, trims: this.save.trims, seen: this.save.seen, bodySize: this.save.bodySize }),
    }, this.save.sound || this.save.music);
  }

  private ended(entry: LevelEntry, o: RunOutcome): void {
    const ref = this.ref(entry);
    this.track({ type: 'level_end', ...ref, result: o.result, seconds: o.seconds, ...(o.cause ? { cause: o.cause } : {}), progress: o.progress });
    let s = recordDna(this.save, o.dna, Date.now());
    let fresh: NewItems = NO_NEW;
    if (o.result === 'win') {
      const reward = (entry.def as LevelDef | null)?.reward;
      fresh = winNew(this.ownedBefore ?? ownedOf(s), reward, this.ringsNew);
      s = recordReward(recordClear(s, entry.meta.n), reward);
      s = recordSeen(s, colonyKeys(s.colony)); // the win card itself shows colony rewards, so they are not "new" in the editor
    }
    this.persist(s);
    if (o.result === 'win') this.winCard(entry, o, fresh);
    else this.loseCard(entry, o);
  }

  private winCard(entry: LevelEntry, o: RunOutcome, fresh: NewItems): void {
    const n = entry.meta.n;
    const next = this.entry(n + 1);
    const lastFree = n === LEVELS_PER_CHAPTER && !next; // the end of chapter 1 for a free player (owners with chapter 2 installed go on)
    const upKind = fresh.parts.find((f) => this.save.design.parts.some((p) => p.kind === f.kind && p.tier < f.tier));
    const found = newItemsHtml(fresh) + upgradeNoteHtml(upKind);
    const firstNote = this.save.seen.includes('note:protein') ? '' : '<p class="dim" style="font-size:16px">Proteins build parts. DNA tells your cell what to build.</p>';
    const body = `<p style="font-size:22px">+ ${o.dna} protein <span class="dim">· ${this.save.dna} in the bank</span></p>${found}${firstNote}`;
    if (firstNote) this.persist(recordSeen(this.save, ['note:protein']));
    const redraw = { label: 'Redraw your cell', run: () => this.openEditor(() => this.winCard(entry, o, fresh), upKind?.kind) };
    const buttons = lastFree
      ? [...(noneNew(fresh) ? [] : [{ ...redraw, kind: 'big go' as const }]), { label: 'Onwards', run: () => this.chapterEnd(), kind: noneNew(fresh) ? 'big go' as const : undefined }]
      : [
          { ...redraw, kind: noneNew(fresh) ? undefined : 'big go' as const },
          ...(next ? [{ label: `Level ${n + 1}`, run: () => this.levelCard(n + 1), kind: noneNew(fresh) ? 'big go' as const : undefined }] : []),
          { label: 'Levels', run: () => this.chapter(), kind: 'plain' as const },
        ];
    showCard(this.card, `Level ${n} · ${entry.meta.name}`, entry.meta.boss ? (n === LEVELS_PER_CHAPTER ? 'Whirly is out of puff!' : 'The boss is beaten!') : 'Well swum!', body, buttons);
    fillNewThumbs(this.card, this.save.design);
  }

  private loseCard(entry: LevelEntry, o: RunOutcome): void {
    showCard(this.card, `Level ${entry.meta.n} · ${entry.meta.name}`, 'Back to a spore', `<p>${o.cause === 'out of lives' || !o.cause ? 'Out of lives.' : `You were ${o.cause}.`} Your design and protein are kept.</p><p class="dim">+ ${o.dna} protein banked</p>`, [
      { label: 'Try again', run: () => this.start(entry), kind: 'big go' },
      { label: 'Redraw your cell', run: () => this.openEditor(() => this.loseCard(entry, o)) },
      { label: 'Levels', run: () => this.chapter(), kind: 'plain' },
    ]);
  }

  /** After level 10: the offer (free players who can buy), else chapters 2-5 coming soon. */
  private chapterEnd(): void {
    if (this.canBuy) return this.offer('free_end');
    showCard(this.card, 'Chapter I · Puddle', 'The puddle is yours', '<p>Next: the Tide Pool, the Hot Spring, the Winter Pond and the Old Lake. These chapters are coming soon.</p>', [
      { label: 'Levels', run: () => this.chapter(), kind: 'big go' },
    ]);
  }

  private offer(where: OfferPlace): void {
    if (!this.canBuy) return;
    this.track({ type: 'offer_view', where });
    const parts = (['jet', 'plates', 'shock', 'sucker', 'toxin', 'feelers'] as PartKind[]).map((k) => CATALOGUE[k].name).join(', ');
    const price = this.host.price ? `<p class="offer-price">${this.host.price}</p><p class="dim">one-time, no ads, no sign-up to play</p>` : '';
    showCard(this.card, 'The full game', 'Four more drops of water', `<p>40 more levels: the Tide Pool, the Hot Spring, the Winter Pond and the Old Lake, with ${parts}, every tier 3 and four more bosses.</p>${price}`, [
      { label: 'Get the full game', run: () => this.buy(where), kind: 'big go' },
      { label: 'Not now', run: () => this.chapter(), kind: 'plain' },
    ]);
  }

  destroy(): void {
    window.removeEventListener('resize', this.onResize);
    this.account.flush();
    this.editor?.destroy();
    this.endRun();
    this.stage?.destroy();
    this.meter?.destroy();
    this.root.remove();
  }
}
