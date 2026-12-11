import Phaser from 'phaser';
import { PlayScene, type PlayDeps } from '../scenes/PlayScene';
import { TILE_ART } from '../scenes/art';
import { VIEW } from '../sim/constants';

/** The game's one Phaser instance; play scenes come and go. */
export class Stage {
  readonly game: Phaser.Game;
  readonly ready: Promise<void>;
  private readonly resizer: ResizeObserver;
  private play: PlayScene | null = null;
  private serial = 0;

  constructor(private readonly el: HTMLElement, private readonly phone: () => boolean) {
    this.game = new Phaser.Game({
      type: Phaser.WEBGL, parent: el, width: this.w(), height: this.h(), backgroundColor: TILE_ART.background,
      scale: { mode: Phaser.Scale.NONE }, pixelArt: true, roundPixels: true,
      input: { keyboard: false, mouse: false, touch: false }, audio: { noAudio: true }, banner: false, scene: [],
    });
    this.ready = new Promise((resolve) => this.game.events.once(Phaser.Core.Events.READY, () => resolve()));
    this.resizer = new ResizeObserver(() => this.fit());
    this.resizer.observe(el);
  }

  private w(): number {
    return Math.max(1, this.el.clientWidth || innerWidth);
  }

  private h(): number {
    return Math.max(1, this.el.clientHeight || innerHeight);
  }

  /** Native view (VIEW) scaled to fit, whole steps on desktop; phones zoom in further. */
  zoom(): number {
    const fit = Math.min(this.w() / VIEW.w, this.h() / VIEW.h);
    if (this.phone()) return Math.max(1, fit * 1.4);
    return fit >= 1 ? Math.floor(fit) : fit;
  }

  private fit(): void {
    if (this.w() !== this.game.scale.width || this.h() !== this.game.scale.height) this.game.scale.resize(this.w(), this.h());
  }

  startPlay(deps: Omit<PlayDeps, 'zoom'>): PlayScene {
    this.endPlay();
    const scene = new PlayScene(`Play${++this.serial}`, { ...deps, zoom: () => this.zoom() });
    this.game.scene.add(scene.sys.settings.key, scene, true);
    this.play = scene;
    return scene;
  }

  endPlay(): void {
    if (!this.play) return;
    this.game.scene.remove(this.play.sys.settings.key);
    this.play = null;
  }

  destroy(): void {
    this.resizer.disconnect();
    this.endPlay();
    this.game.destroy(true);
  }
}
