import type { WorldImages } from '../art/world/images';
import type { SoundBoard } from '../audio/sound';
import { MUSIC_LEVEL } from '../audio/musicPlan';
import { CATALOGUE } from '../design/catalogue';
import { SPECIES, type SpeciesId } from '../design/species';
import { stats } from '../design/stats';
import { BODY_SIZE_KEY, type BodySize, type CellDesign, type EyeLook, type InkName, type PartKind, type Pattern, type Trim, type Unlocked } from '../design/types';
import { PlayScene } from '../scenes/PlayScene';
import { InputHub } from '../scenes/input';
import { Editor, type EditorResult } from '../ui/editor/editor';
import { PickupCards } from '../ui/pickupCard';
import { Hud } from '../ui/hud';
import { openHint } from '../scenes/bossOpen';
import { showCard, toast } from '../ui/screens';
import { clear } from '../ui/dom';
import type { Sim, SimEvent, SimInput, SimView } from './contract';
import type { LevelMeta } from './levels';
import type { Stage } from './stage';

/**
 * One level being played: the play scene, the HUD around it, the pause
 * card, and the editor when the cell divides. Tells the app about rings and
 * divides as they happen (so they are saved at once) and how the level ended.
 */
export interface RunOutcome {
  readonly result: 'win' | 'lose' | 'quit';
  readonly seconds: number;
  /** DNA earned in the level and not yet banked by a mid-level editor. */
  readonly dna: number;
  readonly rings: readonly { part: string; tier: number }[];
  readonly cause?: string;
  readonly progress: string;
}

export interface RunHooks {
  end(o: RunOutcome): void;
  retry(): void;
  leave(o: RunOutcome): void;
  toggleSound(): boolean;
  /** The Sound card over the pause card; `done` runs when it closes. */
  soundCard(done: () => void): void;
  /** `seconds`: play time so far (pauses and the editor excluded). */
  ring(part: string, tier: number, seconds: number): void;
  /** Mid-level editor finished: save the design and the bank (DNA earned so far included). */
  redesign(r: EditorResult, banked: number): void;
  divided(seconds: number): void;
  /** The bank and unlocks for a mid-level editor. */
  bank(): { dna: number; unlocked: Unlocked; inks: readonly InkName[]; patterns: readonly Pattern[]; eyes: readonly EyeLook[]; trims: readonly Trim[]; seen: readonly string[]; bodySize: BodySize };
}

export interface RunParts {
  readonly stage: Stage;
  readonly hudRoot: HTMLElement;
  readonly cardRoot: HTMLElement;
  readonly toastRoot: HTMLElement;
  readonly editorRoot: HTMLElement;
  readonly sound: SoundBoard;
  readonly images: WorldImages;
  readonly touch: boolean;
  readonly phone: () => boolean;
  /** Dev only: something else steers. */
  readonly autopilot?: (view: SimView) => SimInput;
}

const HIT_VERB = { bite: 'bitten', stab: 'stung', zap: 'zapped' } as const;

export class PlayRun {
  private readonly scene: PlayScene;
  private readonly hud: Hud;
  private readonly hub: InputHub;
  private pausedCard = false;
  private editing = false;
  private over = false;
  private seconds = 0;
  private lastNow = performance.now();
  private banked = 0;
  private readonly rings: { part: string; tier: number }[] = [];
  private lastHit: string | null = null;
  private readonly onHidden = (): void => {
    if (document.hidden) this.pause();
  };

  private readonly pickups: PickupCards;

  constructor(private readonly parts: RunParts, private readonly meta: LevelMeta, private readonly sim: Sim, private readonly hooks: RunHooks, soundOn: boolean) {
    this.pickups = new PickupCards(parts.toastRoot);
    const area = parts.stage.game.canvas.parentElement ?? parts.hudRoot;
    this.hub = new InputHub(area, parts.touch, { pause: () => this.togglePause(), mute: () => hooks.toggleSound() });
    this.hud = new Hud(parts.hudRoot, {
      pause: () => this.pause(),
      sound: () => hooks.toggleSound(),
      press: (b) => this.hub.press(b),
      stick: (v) => this.hub.setStick(v),
    }, soundOn, parts.touch);
    parts.hudRoot.hidden = false;
    parts.hudRoot.parentElement?.classList.toggle('no-divide', meta.divide === false);
    const design = sim.view.player.design;
    this.hud.setDesign(design, stats(design).buttons);
    this.hud.update(sim.view);
    this.scene = parts.stage.startPlay((key) => new PlayScene({
      key, sim, autopilot: parts.autopilot, images: parts.images, backdrop: parts.stage.backdrop, hub: this.hub, sound: parts.sound, phone: parts.phone(), seed: meta.n,
      hooks: {
        paused: () => this.pausedCard || this.editing || this.over,
        events: (ev, view) => this.onEvents(ev, view),
        divided: (d) => this.openDivideEditor(d),
      },
    }));
    parts.sound.setHum(true);
    document.addEventListener('visibilitychange', this.onHidden);
    const tick = (): void => {
      if (this.over) return;
      const now = performance.now();
      if (!this.pausedCard && !this.editing) this.seconds += Math.min(0.25, (now - this.lastNow) / 1000);
      this.lastNow = now;
      this.hud.update(this.sim.view);
      this.bossHint(this.sim.view);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private bossHinted = false;
  /** The first time a boss opens: say what to do. */
  private bossHint(view: SimView): void {
    if (this.bossHinted) return;
    const text = openHint(view.boss);
    if (!text) return;
    this.bossHinted = true;
    toast(this.parts.toastRoot, text);
  }

  private progress(view: SimView): string {
    return `size ${view.sizeStep + 1}, goal ${view.goal.progress}/${view.goal.target}, rings ${this.rings.length}`;
  }

  private onEvents(ev: readonly SimEvent[], view: SimView): void {
    for (const e of ev) {
      switch (e.type) {
        case 'bite':
        case 'stab':
        case 'zap':
          if (e.target === 0) this.lastHit = `${HIT_VERB[e.type]} by ${this.speciesOf(e.by, view)}`;
          break;
        case 'ring': {
          const before = this.hooks.bank();
          const owned = e.part === BODY_SIZE_KEY ? (before.bodySize > 1 ? before.bodySize : 0) : (before.unlocked[e.part as PartKind] ?? 0);
          const first = !before.seen.includes('note:mutation');
          this.rings.push({ part: e.part, tier: e.tier });
          this.hooks.ring(e.part, e.tier, Math.round(this.seconds));
          this.pickups.show({
            part: e.part, tier: e.tier, ink: view.player.design.ink, owned: owned,
            canDivide: this.meta.divide !== false, first, phone: this.parts.touch,
          });
          break;
        }
        case 'grow':
          toast(this.parts.toastRoot, e.sizeStep + 1 >= (view.steps ?? 0) && (view.steps ?? 0) > 2 ? 'Full size!' : 'You grew!', `Size ${e.sizeStep + 1}`);
          break;
        case 'divideReady':
          toast(this.parts.toastRoot, 'Ready to divide', this.parts.touch ? 'Tap Divide' : 'Press E or click Divide');
          break;
        case 'won':
          this.finish('win', view);
          break;
        case 'lost':
          this.finish('lose', view);
          break;
        default:
          break;
      }
    }
  }

  /** "a Nipper", "Whirly": shown on the lose card ("You were bitten by a Nipper."). */
  private speciesOf(id: number, view: SimView): string {
    if (view.boss && id < 0) return view.boss.kind === 'whirly' ? 'Whirly' : `the ${view.boss.kind}`;
    const c = view.cells.find((x) => x.id === id);
    return c ? `a ${SPECIES[c.species as SpeciesId]?.name ?? c.species}` : 'a hunter';
  }

  private outcome(result: RunOutcome['result'], view: SimView): RunOutcome {
    return {
      result, seconds: Math.round(this.seconds), dna: Math.max(0, view.dna - this.banked), rings: this.rings,
      ...(result === 'lose' ? { cause: this.lastHit ?? 'out of lives' } : {}),
      progress: this.progress(view),
    };
  }

  private finish(result: 'win' | 'lose', view: SimView): void {
    if (this.over) return;
    this.over = true;
    this.parts.sound.play(result === 'win' ? 'win' : 'lose');
    this.parts.sound.setHum(false);
    const o = this.outcome(result, view);
    setTimeout(() => this.hooks.end(o), result === 'win' ? 900 : 700);
  }

  private openDivideEditor(design: CellDesign): void {
    this.editing = true;
    this.hooks.divided(Math.round(this.seconds));
    const { dna, unlocked, inks, patterns, eyes, trims, seen, bodySize } = this.hooks.bank();
    const earned = Math.max(0, this.sim.view.dna - this.banked);
    new Editor(this.parts.editorRoot, {
      design, bank: dna + earned, unlocked, inks, patterns, eyes, trims, bodySize, seen, images: this.parts.images, sound: this.parts.sound,
      title: 'Your daughter cell', kicker: 'Mitosis · spend protein, then swim on',
    }, (r) => {
      this.banked = this.sim.view.dna;
      this.hooks.redesign(r, this.banked);
      this.scene.resumeDivide(r.design);
      this.hud.setDesign(r.design, stats(r.design).buttons);
      this.editing = false;
      this.lastNow = performance.now();
    });
  }

  private togglePause(): void {
    if (this.pausedCard) this.resume();
    else this.pause();
  }

  pause(): void {
    if (this.over || this.editing || this.pausedCard) return;
    this.pausedCard = true;
    this.parts.sound.setHum(false);
    this.parts.sound.setMusicLevel(MUSIC_LEVEL.paused);
    const sound = (): void => {
      this.hooks.soundCard(() => {
        this.pausedCard = false;
        this.pause();
      });
    };
    showCard(this.parts.cardRoot, `Level ${this.meta.n}`, 'Paused', `<p>${this.meta.goal}</p>`, [
      { label: 'Resume', run: () => this.resume(), kind: 'big go' },
      { label: 'Restart', run: () => this.hooks.retry() },
      { label: 'Levels', run: () => this.hooks.leave(this.outcome('quit', this.sim.view)), kind: 'plain' },
      { label: 'Sound', run: sound, kind: 'plain' },
    ]);
  }

  private resume(): void {
    this.pausedCard = false;
    this.lastNow = performance.now();
    this.parts.sound.setMusicLevel(MUSIC_LEVEL.play);
    this.parts.sound.setHum(true);
    clear(this.parts.cardRoot);
  }

  destroy(): void {
    this.over = true;
    this.pickups.destroy();
    this.parts.sound.setHum(false);
    document.removeEventListener('visibilitychange', this.onHidden);
    this.hub.destroy();
    this.parts.stage.endPlay();
    this.parts.hudRoot.innerHTML = '';
    this.parts.hudRoot.hidden = true;
  }
}
