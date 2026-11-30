import type Phaser from 'phaser';
import type { CellDesign } from '../../design/types';
import { bodyKey } from '../bodyArt';
import { bodyFrameAt, partFrameAt, placements, type Placement } from '../compose';
import { UNIT_PX } from '../palette';
import { partKey } from '../parts';
import { ensureCellTextures } from '../textures';

/**
 * A cell in the play scene: the foundation's CellView, plus part frames
 * driven by what just happened (game feel) instead of only the clock:
 * jaws gape while hunting and snap shut on a bite, the jet vacuole squirts
 * on a dash, the shock organelle sparks on a zap.
 */
interface Sprite {
  readonly placement: Placement;
  readonly image: Phaser.GameObjects.Image;
}

/** Seconds each action shows. */
const SNAP = 0.14;
const SQUIRT = 0.36;
const SPARK = 0.6;

export class LiveCell {
  readonly container: Phaser.GameObjects.Container;
  private readonly body: Phaser.GameObjects.Image;
  private readonly sprites: readonly Sprite[];
  private snapUntil = -1;
  private squirtFrom = -1;
  private sparkUntil = -1;
  private gape = false;
  private tint: number | null = null;
  /** The 'glow' pattern breathes: its body sprite's alpha pulses slowly. */
  private readonly glows: boolean;

  constructor(scene: Phaser.Scene, readonly design: CellDesign, radiusPx: number, private readonly seed = 0) {
    ensureCellTextures(scene, design);
    const list = placements(design);
    const make = (p: Placement): Sprite => ({
      placement: p,
      image: scene.add.image(p.x * UNIT_PX, p.y * UNIT_PX, partKey({ ...p.variant, frame: 0 })).setOrigin(p.ox, p.oy).setRotation(p.rotation).setFlipY(p.flipY),
    });
    const under = list.filter((p) => p.depth < 0).map(make);
    this.body = scene.add.image(0, 0, bodyKey(design, 0));
    const over = list.filter((p) => p.depth > 0).map(make);
    this.sprites = [...under, ...over];
    this.container = scene.add.container(0, 0, [...under.map((s) => s.image), this.body, ...over.map((s) => s.image)]);
    this.glows = design.pattern === 'glow';
    this.setRadius(radiusPx);
  }

  /** Tints the whole cell (a poisoned cell turns green), or clears it with null. */
  setTint(color: number | null): this {
    if (color === this.tint) return this;
    this.tint = color;
    for (const im of [this.body, ...this.sprites.map((s) => s.image)]) {
      if (color === null) im.clearTint();
      else im.setTint(color);
    }
    return this;
  }

  setRadius(px: number): this {
    this.container.setScale(px / UNIT_PX);
    return this;
  }

  setFacing(rad: number): this {
    this.container.setRotation(rad);
    return this;
  }

  /** Jaws held wide (hunting, food near). */
  setGape(on: boolean): void {
    this.gape = on;
  }

  bite(t: number): void {
    this.snapUntil = t + SNAP;
  }

  dash(t: number): void {
    this.squirtFrom = t;
  }

  zap(t: number): void {
    this.sparkUntil = t + SPARK;
  }

  private frameOf(p: Placement, t: number): number {
    switch (p.part.kind) {
      case 'jaws':
        if (t < this.snapUntil) return 0;
        return this.gape ? 3 : 1 + (Math.floor(t * 2.5 + this.seed * 3) % 2);
      case 'jet': {
        const u = (t - this.squirtFrom) / SQUIRT;
        return u >= 0 && u < 1 ? 1 + Math.min(2, Math.floor(u * 3)) : 0;
      }
      case 'shock':
        return t < this.sparkUntil ? 1 + (Math.floor(t * 14) % 3) : 0;
      default:
        return partFrameAt(p, t, this.seed);
    }
  }

  /** `boilT`: the clock the ink boils by (slower in the cold); defaults to t. */
  update(t: number, boilT = t): void {
    this.body.setTexture(bodyKey(this.design, bodyFrameAt(boilT + this.seed)));
    if (this.glows) this.body.setAlpha(0.8 + 0.2 * (0.5 + 0.5 * Math.sin(t * 1.7 + this.seed * 6.3)));
    for (const { placement, image } of this.sprites) image.setTexture(partKey({ ...placement.variant, frame: this.frameOf(placement, t) }));
  }

  destroy(): void {
    this.container.destroy(true);
  }
}
