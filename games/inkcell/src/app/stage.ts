import Phaser from 'phaser';
import { Backdrop } from '../art/world/backdrop';
import type { WorldImages } from '../art/world/images';
import type { PlayScene } from '../scenes/PlayScene';

/**
 * The game's one Phaser instance (transparent, at device resolution capped
 * at 2x) over the backdrop's 2D canvas, both filling the stage element.
 * Play scenes come and go; the backdrop lives as long as the stage.
 */
import { RenderScale, stageSize } from './renderScale';

export { stageSize } from './renderScale';

export class Stage {
  readonly game: Phaser.Game;
  readonly backdrop: Backdrop;
  readonly ready: Promise<void>;
  private readonly resizer: ResizeObserver;
  private play: PlayScene | null = null;
  private serial = 0;
  private readonly scale = new RenderScale();

  constructor(private readonly el: HTMLElement, images: WorldImages) {
    this.backdrop = new Backdrop(el, images);
    const s = this.size();
    this.game = new Phaser.Game({
      type: Phaser.WEBGL, parent: el, width: s.width, height: s.height, transparent: true, backgroundColor: 'rgba(0,0,0,0)',
      scale: { mode: Phaser.Scale.NONE, zoom: s.zoom },
      render: { antialias: true, powerPreference: 'high-performance' },
      input: { activePointers: 3 }, audio: { noAudio: true }, banner: false, scene: [],
    });
    this.ready = new Promise((resolve) => this.game.events.once(Phaser.Core.Events.READY, () => resolve()));
    this.game.events.on(Phaser.Core.Events.STEP, (_t: number, delta: number) => this.watch(delta));
    this.resizer = new ResizeObserver(() => this.fit());
    this.resizer.observe(el);
  }

  private size(): { width: number; height: number; zoom: number } {
    return stageSize(this.el.clientWidth || innerWidth, this.el.clientHeight || innerHeight, devicePixelRatio || 1, this.scale.value);
  }

  /** Adapts the render scale to the frame time while a level plays (see RenderScale). */
  private watch(delta: number): void {
    if (!this.play || document.hidden) return;
    if (this.scale.frame(delta)) this.fit();
  }

  /** The render scale step in use (0 = full), for the dev readout. */
  get renderScale(): number {
    return this.scale.value;
  }

  private fit(): void {
    const s = this.size();
    if (s.width !== this.game.scale.width || s.height !== this.game.scale.height) this.game.scale.resize(s.width, s.height);
    if (Math.abs(this.game.scale.zoom - s.zoom) > 1e-6) this.game.scale.setZoom(s.zoom);
    this.backdrop.resize(s.width, s.height);
  }

  startPlay(make: (key: string) => PlayScene): PlayScene {
    this.endPlay();
    this.fit();
    const scene = make(`Play${++this.serial}`);
    this.game.scene.add(scene.sys.settings.key, scene, true);
    this.play = scene;
    this.el.hidden = false;
    return scene;
  }

  endPlay(): void {
    if (!this.play) return;
    this.game.scene.remove(this.play.sys.settings.key);
    this.play = null;
  }

  destroy(): void {
    this.resizer.disconnect();
    this.game.destroy(true);
  }
}
