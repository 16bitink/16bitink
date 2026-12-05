import Phaser from 'phaser';
import { birdKey, ensureBirdTextures, ensureFishTextures, fishKey } from '../art/textures';
import { bodyProportions } from '../art/fishArt';
import { isSquid } from '../art/squidArt';
import { bankRows, type MealCount, type MealTally } from '../logic/meals';
import { inkText } from './ui';

/** Kinds shown side by side; the rest fold into "+N more". */
export const BANK_KINDS = 6;
const CELL_W = 96;
const ICON = { w: 72, h: 44 } as const;
const SOFT_INK = '#5b5446';
/** A bird is drawn in the middle of a roomy canvas (wings can spread): fit the bird, not the canvas. */
const BIRD_ZOOM = 2.2;

/** A meal's picture, fitted into the icon box: fish by their body (fins and tail in), birds and squid by their whole drawing. */
function mealIcon(scene: Phaser.Scene, meal: MealCount, x: number, y: number): Phaser.GameObjects.Image {
  if (meal.kind === 'bird') {
    ensureBirdTextures(scene, [meal.id]);
    // Frame 1 has the wings down, clear of the heading above.
    const img = scene.add.image(x, y + 2, birdKey(meal.id, 1));
    return img.setScale(BIRD_ZOOM * Math.min(ICON.w / img.width, ICON.h / img.height));
  }
  ensureFishTextures(scene, [meal.id], ['light']);
  const img = scene.add.image(x, y, fishKey(meal.id, 'light', 0));
  if (isSquid(meal.id)) return img.setScale(Math.min(ICON.w / img.width, ICON.h / img.height));
  const a = bodyProportions(meal.id);
  return img.setScale(Math.min(ICON.w / (a.hl * 2.3), ICON.h / (a.hh * 3)));
}

/**
 * The food bank on the win card: a heading, then each kind you ate (most
 * eaten first) as a little drawing with its count under it. Nothing at all
 * when the level was won without a meal.
 */
export function foodBank(scene: Phaser.Scene, tally: MealTally, y: number): Phaser.GameObjects.GameObject[] {
  const { rows, others } = bankRows(tally, BANK_KINDS);
  if (!rows.length) return [];
  const cells = rows.length + (others > 0 ? 1 : 0);
  const left = -((cells - 1) * CELL_W) / 2;
  const parts: Phaser.GameObjects.GameObject[] = [inkText(scene, 0, y - 38, 'You ate', 26, SOFT_INK)];
  rows.forEach((meal, i) => {
    const x = left + i * CELL_W;
    parts.push(mealIcon(scene, meal, x, y), inkText(scene, x, y + 34, `×${meal.count}`, 28));
  });
  if (others > 0) parts.push(inkText(scene, left + rows.length * CELL_W, y + 4, `+${others} more`, 24, SOFT_INK));
  return parts;
}
