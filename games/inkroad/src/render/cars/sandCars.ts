import type Phaser from 'phaser';
import type { CityView, SandCarView } from '../../sim/types';
import { STEP } from '../../sim/constants';
import { dressCar } from './carDress';
import type { CarLayer } from './carLayer';
import { DEPTH } from '../depths';

/**
 * Vehicles driving over the sand (src/city/desert/sandDrive.ts): drawn with the car pictures between the pose at the
 * step before and now, so they glide at 60 fps like the road's cars.
 */
const EASE = 0.2;
const MAX_STEP_S = 0.14;
/** Just above the site's picture (sorted by its foot, the lot's south edge). */
const ABOVE = 0.5;

export class SandCars {
  private readonly imgs = new Map<number, Phaser.GameObjects.Image>();
  private since = 0;
  private interval = STEP;
  private last = -1;

  constructor(private readonly scene: Phaser.Scene, private readonly cars: CarLayer, private readonly depth: number) {}

  update(city: CityView, dt: number, alpha: number): void {
    this.since += dt;
    if (city.clock !== this.last) {
      if (this.last >= 0) this.interval += (Math.min(MAX_STEP_S, Math.max(1 / 120, this.since)) - this.interval) * EASE;
      this.last = city.clock;
      this.since = 0;
    }
    const t = Math.min(1, this.since / this.interval);
    const seen = new Set<number>();
    for (const v of city.sandCars ?? []) { seen.add(v.uid); this.draw(v, t, alpha); }
    for (const [uid, img] of this.imgs) if (!seen.has(uid)) { img.destroy(); this.imgs.delete(uid); }
  }

  private draw(v: SandCarView, t: number, alpha: number): void {
    let img = this.imgs.get(v.uid);
    if (!img) { img = this.scene.add.image(0, 0, '__DEFAULT'); this.imgs.set(v.uid, img); }
    // Inside a site it is drawn above the site's picture (never hidden under it), else with the cars.
    img.setDepth(v.above !== undefined ? DEPTH.upright + v.above + ABOVE : this.depth);
    const a = v.a0 + (v.a - v.a0) * t;
    dressCar(img, this.cars, v.kind, v.tint, v.x0 + (v.x - v.x0) * t, v.y0 + (v.y - v.y0) * t, a);
    img.setAlpha(alpha);
  }

  clear(): void {
    for (const img of this.imgs.values()) img.destroy();
    this.imgs.clear();
  }
}
