import type Phaser from 'phaser';
import { CELL } from '../../sim/constants';
import type { CityView, Lot } from '../../sim/types';
import { HOLD_CELLS } from '../../city/desert/siteYard';
import type { Pictures } from '../pictures';
import { TILT, projectY } from '../projection';

/**
 * The port's land gate (the coordinator, November 29, after Jebel Ali and Khalifa Port), painted from the kit of parts
 * (src/art/img/part-port-*): a gatehouse canopy over the access road's check-in lanes with lane islands under it and
 * its barrier arms raised, and the lorry holding area's worn ground at the delivery spot's east end, across the street
 * from the access road's foot (src/city/desert/siteYard.ts). Pictures are scaled evenly (never stretched).
 */
const GATEHOUSE = 'part/port-gatehouse';
const BARRIER = 'part/port-barrier';
const ISLAND = 'part/port-island';
const HOLDING = 'part/port-holding';
/** Image px per plan px of the kit (2x). */
const ART = 2;
/** Plan px the gatehouse canopy spans: the access road and a booth's width each side. */
const CANOPY_W = 84;
/** Plan px north of the access road's foot where the gatehouse's front stands (between the loop and the road-reserve band: nothing of it stands in the band). */
const GATE_BACK = CELL * 1.8;
/** Plan px across the lanes of the islands under the canopy (between the check-in lanes and down the middle). */
const ISLANDS = [-20, 0, 20] as const;
/** Plan px long an island is drawn (the canopy's depth and a little). */
const ISLAND_LEN = 34;
/** Plan px long a barrier arm is drawn, and its raised angle (radians from the east, up the screen). */
const ARM_LEN = 22;
const ARM_UP = -1.35;
/** Holding-area decal: its ground fades out, so it is drawn a little past the area (evenly scaled). */
const HOLD_SPREAD = 1.15;
const HOLD_ALPHA = 0.9;

export class PortGate {
  private readonly flat: Phaser.GameObjects.Container;
  private readonly upright: Phaser.GameObjects.Image[] = [];
  private shown: string | null = null;
  private readonly ready: boolean;

  constructor(private readonly scene: Phaser.Scene, pics: Pictures, depth: number, private readonly uprightDepth: number) {
    this.flat = scene.add.container(0, 0).setDepth(depth).setScale(1, TILT);
    this.ready = [GATEHOUSE, BARRIER, ISLAND, HOLDING].every((key) => addTexture(scene, pics, key));
  }

  /** Draw the gate once the city has a port entrance and its delivery spot (again only if they moved). */
  update(city: CityView): void {
    if (!this.ready) return;
    const e = city.def.growth?.works.entrance;
    const spot = holdLot(city);
    const key = e && spot ? `${e[0]},${e[1]},${spot.gx},${spot.w}` : '';
    if (key === this.shown) return;
    this.clear();
    this.shown = key;
    if (!e) return;
    this.drawGate({ x: e[0] * CELL, y: e[1] * CELL - GATE_BACK });
    if (spot) this.drawHolding(spot);
  }

  /** The canopy upright over the lanes, the islands flat under it, the arms raised at its front. */
  private drawGate(at: { x: number; y: number }): void {
    for (const dx of ISLANDS) this.flat.add(this.flatImage(ISLAND, at.x + dx, at.y - ISLAND_LEN / 2, ISLAND_LEN).setRotation(Math.PI / 2));
    const bottom = projectY(at.y);
    for (const side of [-1, 1] as const) {
      // Each arm's post at the kerb, the arm raised over its lanes (the east one painted mirrored, its post at its right).
      const arm = this.scene.add.image(at.x + side * (CANOPY_W / 2 - 6), bottom, BARRIER.replace('/', '-')).setOrigin(side > 0 ? 1 : 0, 0.5);
      arm.setScale(ARM_LEN / arm.width).setFlipX(side > 0).setRotation(side > 0 ? -ARM_UP : ARM_UP).setDepth(this.uprightDepth + at.y + 2);
      this.upright.push(arm);
    }
    const canopy = this.scene.add.image(at.x, bottom, GATEHOUSE.replace('/', '-')).setOrigin(0.5, 1);
    canopy.setScale(CANOPY_W / canopy.width).setDepth(this.uprightDepth + at.y + 1);
    this.upright.push(canopy);
  }

  /** The holding area's worn ground over its cells of the delivery spot's lane. */
  private drawHolding(spot: Lot): void {
    const x0 = (spot.gx + spot.w - HOLD_CELLS) * CELL;
    const w = HOLD_CELLS * CELL * HOLD_SPREAD;
    const decal = this.flatImage(HOLDING, x0 + (HOLD_CELLS * CELL) / 2, (spot.gy + spot.h / 2) * CELL, w).setAlpha(HOLD_ALPHA);
    this.flat.addAt(decal, 0);
  }

  /** A plan-view part centred at a point, `len` plan px long (evenly scaled). */
  private flatImage(key: string, x: number, y: number, len: number): Phaser.GameObjects.Image {
    const img = this.scene.add.image(x, y, key.replace('/', '-'));
    return img.setScale(len / img.width);
  }

  clear(): void {
    this.shown = null;
    this.flat.removeAll(true);
    for (const img of this.upright) img.destroy();
    this.upright.length = 0;
  }
}

/** The works' delivery spot, whose east end is the holding area (the easternmost works line). */
function holdLot(city: CityView): Lot | undefined {
  return city.lots.filter((l) => l.look === 'worksyard').sort((a, b) => b.gx - a.gx)[0];
}

/** Load a painted part as a texture once; false when there is no picture (nothing of the gate is drawn). */
function addTexture(scene: Phaser.Scene, pics: Pictures, key: string): boolean {
  const tex = key.replace('/', '-');
  if (scene.textures.exists(tex)) return true;
  const pic = pics.painted(key, ART);
  if (!pic || !(pic.img instanceof HTMLImageElement)) return false;
  scene.textures.addImage(tex, pic.img);
  return true;
}
