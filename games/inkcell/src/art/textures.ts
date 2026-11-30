import type Phaser from 'phaser';
import type { CellDesign } from '../design/types';
import { bodyCanvas, bodyKey } from './bodyArt';
import { placements } from './compose';
import { PLANT_SHAPES, plantCanvas, plantKey, pollenCanvas, pollenKey, POLLEN_KINDS, proteinCanvas, proteinKey, ringCanvas, ringKey, RING_FRAMES } from './foodArt';
import { BOIL_FRAMES } from './palette';
import { PART_ART, partCanvas, partKey } from './parts';

/**
 * Phaser textures made lazily from the baked canvases. Keys:
 *   cell-body-<bodyHash>-<frame>                       body, BODY_TEX square, centred
 *   cell-part-<kind>-<tier>-<frame>                    part, origin from partLayout()
 *   cell-part-eyespot-<tier>-<look>-<l|r>-<frame>      eyes (look and side)
 *   cell-food-plant-<shape>-<frame>, cell-food-protein-<frame>, cell-food-pollen-<variant>-<frame>, cell-ring-<frame>
 */

/** Adds texture `key` from a canvas once; returns the key. */
export function ensureTexture(scene: Phaser.Scene, key: string, make: () => HTMLCanvasElement): string {
  if (!scene.textures.exists(key)) scene.textures.addImage(key, make() as unknown as HTMLImageElement);
  return key;
}

/** Bakes every texture a design needs (body boil frames and every part frame). */
export function ensureCellTextures(scene: Phaser.Scene, design: CellDesign): void {
  for (let f = 0; f < BOIL_FRAMES; f++) ensureTexture(scene, bodyKey(design, f), () => bodyCanvas(design, f));
  for (const p of placements(design)) {
    for (let frame = 0; frame < PART_ART[p.part.kind].frames; frame++) {
      const v = { ...p.variant, frame };
      ensureTexture(scene, partKey(v), () => partCanvas(v));
    }
  }
}

/** Bakes plant food, protein beads, pollen grains and the gene ring. */
export function ensureFoodTextures(scene: Phaser.Scene): void {
  for (let f = 0; f < BOIL_FRAMES; f++) {
    for (const shape of PLANT_SHAPES) ensureTexture(scene, plantKey(shape, f), () => plantCanvas(shape, f));
    ensureTexture(scene, proteinKey(f), () => proteinCanvas(f));
    for (let v = 0; v < POLLEN_KINDS; v++) ensureTexture(scene, pollenKey(v, f), () => pollenCanvas(v, f));
  }
  for (let f = 0; f < RING_FRAMES; f++) ensureTexture(scene, ringKey(f), () => ringCanvas(f));
}
