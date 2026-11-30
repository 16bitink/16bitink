/** InkCell art: Pen-drawn cells, parts and food, baked lazily and shared by Phaser and 2D canvases. */
export { Pen, INK, PAPER } from './pen';
export { UNIT_PX, BOIL_FRAMES, BOIL_FPS, WASHES, PART_WASH } from './palette';
export { BODY_TEX, bodyCanvas, bodyKey, drawBody } from './bodyArt';
export { PART_ART, partCanvas, partKey, partLayout, EYE_FRAMES, EYE_INSET, type PartVariant } from './parts';
export { placements, bodyFrameAt, partFrameAt, drawCell, type Placement, type Pose } from './compose';
export {
  FOOD_SIZE, PLANT_SHAPES, RING_FPS, RING_FRAMES, foodTexSize, plantCanvas, plantKey, proteinCanvas, proteinKey, ringCanvas, ringKey,
  type PlantShape,
} from './foodArt';
export { ensureTexture, ensureCellTextures, ensureFoodTextures } from './textures';
export { CellView } from './cellView';
