import { isPhone, type GameHost } from '@16bitink/game-sdk';
import { chapterDone } from '../sim/goals';
import { Loop, type LoopResult } from '../sim/loop';
import { freshProfile, type Profile } from '../sim/profile';
import { withScene } from '../sim/progress';
import { bindShadow } from '../sim/shadows';
import type { SimEvent } from '../sim/state';
import { setProfile } from '../sim/world';
import { injectCss } from '../ui/css';
import { showDialog } from '../ui/dialog';
import { h } from '../ui/dom';
import { Hud } from '../ui/hud';
import { showJournal } from '../ui/journal';
import { Keys, mergeInputs, type Command } from '../ui/keys';
import { showChapterEnd, showDoor, showEndCard, showPause, showTitle } from '../ui/screens';
import { TouchControls } from '../ui/touch';
import { devProfile, type DevOptions } from './dev';
import { loadProfile, saveProfile } from './save';
import { SCENES } from './scenes';
import { Stage } from './stage';

const SOUND_KEY = 'inkshadow.sound';

/** The flow: title → loop 1 → end card → door → loop → … → chapter end. Owns no rules (src/sim does). */
export class App {
  private readonly wrap: HTMLDivElement;
  private readonly ui: HTMLDivElement;
  private readonly stage: Stage;
  private readonly keys: Keys;
  private readonly touch = new TouchControls();
  private readonly hud: Hud;
  private readonly style: HTMLStyleElement;
  private profile: Profile;
  private readonly hasSave: boolean;
  private loop: Loop | null = null;
  private paused = false;
  private debug = false;
  private sound: boolean;
  private raf = 0;
  private closeScreen: (() => void) | null = null;

  constructor(parent: HTMLElement, private readonly host: GameHost, private readonly dev: DevOptions = {}) {
    this.style = injectCss();
    const stageEl = h('div');
    stageEl.style.cssText = 'position:absolute;inset:0';
    this.ui = h('div', 'is-root');
    this.wrap = h('div', '', '', [stageEl, this.ui]);
    this.wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#2a241e';
    parent.appendChild(this.wrap);
    const saved = loadProfile(host.storage);
    this.profile = devProfile(dev) ?? saved.profile;
    this.hasSave = saved.found || dev.profile !== undefined;
    this.sound = host.storage?.getItem(SOUND_KEY) !== 'off';
    this.stage = new Stage(stageEl, () => isPhone({ width: innerWidth, height: innerHeight }));
    this.keys = new Keys((c) => this.command(c));
    this.hud = new Hud(() => this.openJournal(), () => this.toggleSound(), this.sound);
    this.hud.el.hidden = true;
    this.touch.el.hidden = true;
    this.ui.append(this.hud.el, this.touch.el);
    void this.stage.ready.then(() => this.boot());
  }

  private boot(): void {
    if (this.dev.autoplay) return this.next();
    this.closeScreen = showTitle(this.ui, this.hasSave, () => this.next(), () => {
      this.profile = freshProfile();
      saveProfile(this.host.storage, this.profile);
      this.next();
    });
    this.ready();
  }

  private ready(): void {
    (window as unknown as { __ready?: boolean }).__ready = true;
  }

  /** Loop 1 starts straight away; every later loop starts at the door. */
  private next(): void {
    this.closeScreen = null;
    if (this.profile.loopCount === 0 || this.dev.autoplay) return this.play(this.profile);
    this.closeScreen = showDoor(this.ui, this.profile, (p) => {
      this.closeScreen = null;
      this.play(p);
    });
  }

  private play(p: Profile): void {
    this.profile = p;
    const loop = new Loop(p, this.dev.seed !== undefined ? { seed: this.dev.seed } : {});
    if (this.dev.shadow) bindShadow(loop.w, { species: 'toad', elite: false, boss: false, rarity: 3, traits: ['Sturdy', 'Echo'], power: 2, level: 3, dealt: 0 });
    this.loop = loop;
    this.paused = false;
    this.stage.startPlay({
      loop,
      input: () => (this.paused ? loop.w.prev : mergeInputs(this.keys.read(), this.touch.read())),
      onEvents: (ev) => this.onEvents(ev),
      onEnded: () => this.onEnded(),
      paused: () => this.paused,
      debug: () => this.debug,
    });
    this.hud.el.hidden = false;
    this.touch.el.hidden = false;
    this.tick();
    this.ready();
  }

  private tick(): void {
    cancelAnimationFrame(this.raf);
    const frame = (): void => {
      if (!this.loop) return;
      this.hud.update(this.loop.w);
      this.raf = requestAnimationFrame(frame);
    };
    frame();
  }

  private onEvents(ev: readonly SimEvent[]): void {
    for (const e of ev) {
      if (e.type === 'scene') void this.scene(e.id);
      else if (e.type === 'toast') this.hud.toast(e.text);
      else if (e.type === 'say') this.hud.toast(`${e.who === 'moss' ? 'Moss' : 'Flint'}: “${e.text}”`);
      else if (e.type === 'levelUp') this.hud.toast(`Level ${e.level}`);
      else if (e.type === 'bind') this.hud.toast(e.won ? 'The shadow is yours' : 'The shadow slips away');
      else if (e.type === 'goal') this.hud.toast('Goal done!');
    }
  }

  /** A scene dialog pauses the loop. The sim already marked it seen. */
  private async scene(id: string): Promise<void> {
    const lines = SCENES[id];
    if (!lines) return;
    this.paused = true;
    await showDialog(this.ui, lines);
    this.paused = false;
  }

  private onEnded(): void {
    const loop = this.loop;
    if (!loop) return;
    const result = loop.finish();
    this.loop = null;
    cancelAnimationFrame(this.raf);
    this.profile = result.profile;
    saveProfile(this.host.storage, this.profile);
    this.hud.el.hidden = true;
    this.touch.el.hidden = true;
    this.closeScreen = showEndCard(this.ui, result, () => void this.afterLoop(result));
    this.ready();
  }

  private async afterLoop(r: LoopResult): Promise<void> {
    this.stage.endPlay();
    await this.onceScene('wake', r.profile.loopCount >= 1);
    if (chapterDone(this.profile) && !this.profile.scenesSeen.includes('chapterEnd')) {
      await this.onceScene('chapterEnd', true);
      this.host.track?.({ type: 'offer_view', where: 'free_end' });
      this.closeScreen = showChapterEnd(this.ui, {
        canBuy: this.host.canBuy !== false, unlocked: this.host.unlocked, price: this.host.price,
        onBuy: () => this.host.onBuy('free_end'), onKeep: () => this.next(),
      });
      return;
    }
    this.next();
  }

  private async onceScene(id: string, when: boolean): Promise<void> {
    if (!when || this.profile.scenesSeen.includes(id)) return;
    this.profile = withScene(this.profile, id);
    saveProfile(this.host.storage, this.profile);
    await showDialog(this.ui, SCENES[id] ?? []);
  }

  private command(c: Command): void {
    if (c === 'debug') this.debug = !this.debug;
    else if (c === 'sound') this.toggleSound();
    else if (!this.loop || this.closeScreen) return;
    else if (c === 'journal' && !this.paused) this.openJournal();
    else if (c === 'pause' && !this.paused) this.pause();
  }

  private openJournal(): void {
    if (!this.loop || this.paused) return;
    this.paused = true;
    showJournal(this.ui, this.loop.w.profile, () => (this.paused = false));
  }

  private pause(): void {
    const loop = this.loop;
    if (!loop) return;
    this.paused = true;
    showPause(this.ui, {
      onResume: () => (this.paused = false),
      onJournal: () => showJournal(this.ui, loop.w.profile, () => (this.paused = false)),
      onSound: () => {
        this.toggleSound();
        this.paused = false;
      },
      soundOn: this.sound,
      onGiveUp: () => {
        this.paused = false;
        loop.quit();
      },
      onExit: () => this.host.onExit(),
    });
  }

  private toggleSound(): void {
    this.sound = !this.sound;
    this.host.storage?.setItem(SOUND_KEY, this.sound ? 'on' : 'off');
    this.hud.setSound(this.sound);
  }

  /** Dev only: the live world (window.__game). */
  get world(): Loop['w'] | null {
    return this.loop?.w ?? null;
  }

  /** Dev only: replace the kept profile mid-loop. */
  setLiveProfile(p: Profile): void {
    if (this.loop) setProfile(this.loop.w, p);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.keys.destroy();
    this.stage.destroy();
    this.style.remove();
    this.wrap.remove();
  }
}
