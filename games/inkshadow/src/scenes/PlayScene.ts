import Phaser from 'phaser';
import { STEP, TILE } from '../sim/constants';
import type { Loop } from '../sim/loop';
import type { Input, SimEvent } from '../sim/state';
import { followCamera, type CamState } from './camera';
import { drawDebug } from './debug';
import { drawActors, drawDark, drawTiles } from './draw';
import { PhaserRenderer } from './renderer';

export interface PlayDeps {
  readonly loop: Loop;
  readonly input: () => Input;
  readonly onEvents: (ev: readonly SimEvent[]) => void;
  readonly onEnded: () => void;
  readonly zoom: () => number;
  readonly paused: () => boolean;
  readonly debug: () => boolean;
}

/** The one play scene: steps the sim at a fixed 60 Hz and draws it. It owns no rules. */
export class PlayScene extends Phaser.Scene {
  private r!: PhaserRenderer;
  private acc = 0;
  private tilesVersion = -1;
  private cam: CamState = { x: 0, y: 0, look: 0 };
  private endedSent = false;

  constructor(key: string, private readonly deps: PlayDeps) {
    super({ key });
  }

  create(): void {
    this.r = new PhaserRenderer(this);
    const b = this.deps.loop.w.flint.body;
    this.cam = { x: b.x - 200, y: b.y - 150, look: 0 };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.r.destroy());
  }

  override update(_time: number, delta: number): void {
    const { loop } = this.deps;
    if (!this.deps.paused() && !loop.ended) {
      this.acc += Math.min(delta, 100) / 1000;
      let n = 0;
      while (this.acc >= STEP && n++ < 6 && !loop.ended) {
        this.acc -= STEP;
        const ev = loop.step(this.deps.input());
        if (ev.length) this.deps.onEvents([...ev]);
      }
    }
    if (loop.ended && !this.endedSent) {
      this.endedSent = true;
      this.deps.onEnded();
    }
    this.draw(delta / 1000);
  }

  private draw(dt: number): void {
    const w = this.deps.loop.w;
    if (w.tilesVersion !== this.tilesVersion) {
      this.tilesVersion = w.tilesVersion;
      this.r.clearStatic();
      drawTiles(this.r, w);
    }
    this.r.begin();
    drawActors(this.r, w);
    drawDark(this.r, w);
    if (this.deps.debug()) drawDebug(this.r, w);
    this.r.end();
    this.follow(dt);
  }

  private follow(dt: number): void {
    const cam = this.cameras.main;
    const z = this.deps.zoom();
    if (cam.zoom !== z) cam.setZoom(z);
    const vw = cam.width / z;
    const vh = cam.height / z;
    const f = this.deps.loop.w.flint;
    const grid = this.deps.loop.w.grid;
    this.cam = followCamera(this.cam, f.body.x + f.body.w / 2, f.body.y + f.body.h / 2, f.facing, dt, vw, vh, grid.w * TILE, grid.h * TILE);
    cam.centerOn(Math.round(this.cam.x + vw / 2), Math.round(this.cam.y + vh / 2));
  }
}
