import Phaser from 'phaser';
import type { CellDesign } from '../design/types';
import { bodyKey } from './bodyArt';
import { bodyFrameAt, partFrameAt, placements, type Placement } from './compose';
import { UNIT_PX } from './palette';
import { partKey } from './parts';
import { ensureCellTextures } from './textures';

interface PartSprite {
  readonly placement: Placement;
  readonly sprite: Phaser.GameObjects.Image;
}

/**
 * A whole cell in Phaser: a container holding the part sprites under the
 * body, the body, and the parts over it, placed by src/design geometry.
 * Set its world position on `container`, then call setFacing / setRadius /
 * update(seconds) each frame. Textures are baked on first use.
 */
export class CellView {
  readonly container: Phaser.GameObjects.Container;
  private readonly body: Phaser.GameObjects.Image;
  private readonly parts: readonly PartSprite[];

  constructor(scene: Phaser.Scene, readonly design: CellDesign, radius: number, private readonly seed = 0) {
    ensureCellTextures(scene, design);
    const list = placements(design);
    const make = (p: Placement): PartSprite => {
      const sprite = scene.add
        .image(p.x * UNIT_PX, p.y * UNIT_PX, partKey({ ...p.variant, frame: 0 }))
        .setOrigin(p.ox, p.oy)
        .setRotation(p.rotation)
        .setFlipY(p.flipY);
      return { placement: p, sprite };
    };
    const under = list.filter((p) => p.depth < 0).map(make);
    this.body = scene.add.image(0, 0, bodyKey(design, 0));
    const over = list.filter((p) => p.depth > 0).map(make);
    this.parts = [...under, ...over];
    this.container = scene.add.container(0, 0, [...under.map((s) => s.sprite), this.body, ...over.map((s) => s.sprite)]);
    this.setRadius(radius);
  }

  /** On-screen radius of the cell (px). */
  setRadius(px: number): this {
    this.container.setScale(px / UNIT_PX);
    return this;
  }

  /** Facing angle (rad, 0 = +x). */
  setFacing(rad: number): this {
    this.container.setRotation(rad);
    return this;
  }

  /** Advances the boil and every part's animation to time `t` (seconds). */
  update(t: number): void {
    this.body.setTexture(bodyKey(this.design, bodyFrameAt(t + this.seed)));
    for (const { placement, sprite } of this.parts) {
      sprite.setTexture(partKey({ ...placement.variant, frame: partFrameAt(placement, t, this.seed) }));
    }
  }

  destroy(): void {
    this.container.destroy(true);
  }
}
