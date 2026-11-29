import type Phaser from 'phaser';
import type { Pictures } from '../pictures';

/** Image px per plan px the kit's pictures are loaded at (they are sized by plan width anyway). */
const ART = 2;

/** Load a kit picture as a texture once, so every layer shares it; false while there is none (it is not drawn). */
export function kitTexture(scene: Phaser.Scene, pics: Pictures, key: string): boolean {
  if (scene.textures.exists(key)) return true;
  const pic = pics.painted(key, ART);
  if (!pic || !(pic.img instanceof HTMLImageElement)) return false;
  scene.textures.addImage(key, pic.img);
  return true;
}
