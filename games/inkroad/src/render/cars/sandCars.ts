import type Phaser from 'phaser';
import type { CityView, SandCarView } from '../../sim/types';
import { STEP } from '../../sim/constants';
import { dressCar } from './carDress';
import type { CarLayer } from './carLayer';
import { DEPTH } from '../depths';
import type { Pictures } from '../pictures';
import { projectY, TILT } from '../projection';
import { kitTexture } from '../site/kitTexture';
import { lorryLayers, vehicleKey, VEHICLE_PX, WORKER_TALL, type VehicleLayer } from '../site/vehicleKit';
import { crewWalkers, type Walker } from '../site/crewWalk';

/** A works lorry drawn from the kit: a plan box squashed by the camera's tilt, turned to its heading inside. */
interface Kit { readonly outer: Phaser.GameObjects.Container; readonly inner: Phaser.GameObjects.Container; readonly imgs: Phaser.GameObjects.Image[] }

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
  private readonly kits = new Map<number, Kit>();
  private readonly walkers = new Map<string, Phaser.GameObjects.Image>();
  private time = 0;
  private since = 0;
  private interval = STEP;
  private last = -1;

  constructor(private readonly scene: Phaser.Scene, private readonly cars: CarLayer, private readonly depth: number, private readonly pics: Pictures) {}

  update(city: CityView, dt: number, alpha: number): void {
    this.since += dt;
    this.time += dt;
    if (city.clock !== this.last) {
      if (this.last >= 0) this.interval += (Math.min(MAX_STEP_S, Math.max(1 / 120, this.since)) - this.interval) * EASE;
      this.last = city.clock;
      this.since = 0;
    }
    const t = Math.min(1, this.since / this.interval);
    const seen = new Set<number>();
    for (const v of city.sandCars ?? []) { seen.add(v.uid); this.draw(v, t, alpha); }
    for (const [uid, img] of this.imgs) if (!seen.has(uid)) { img.destroy(); this.imgs.delete(uid); }
    for (const [uid, k] of this.kits) if (!seen.has(uid)) { k.outer.destroy(true); this.kits.delete(uid); }
    this.walk(city, alpha);
  }

  /** The crews on foot between their buses and the gate (a figure goes only through a door or the gate). */
  private walk(city: CityView, alpha: number): void {
    const now = new Set<string>();
    for (const v of city.sandCars ?? []) for (const w of crewWalkers(v)) if (this.walker(w, alpha)) now.add(w.id);
    for (const [id, img] of this.walkers) if (!now.has(id)) { img.destroy(); this.walkers.delete(id); }
  }

  /** One figure, upright at its foot, sorted with the buildings; false while its picture is not loaded. */
  private walker(w: Walker, alpha: number): boolean {
    const key = vehicleKey(w.part);
    if (!kitTexture(this.scene, this.pics, key)) return false;
    let img = this.walkers.get(w.id);
    if (!img) { img = this.scene.add.image(0, 0, key).setOrigin(0.5, 1); this.walkers.set(w.id, img); }
    img.setTexture(key).setScale(WORKER_TALL / VEHICLE_PX[w.part][1]).setFlipX(w.flip).setPosition(w.x, projectY(w.y)).setDepth(DEPTH.upright + w.y).setAlpha(alpha);
    return true;
  }

  /** A works lorry with a load is drawn from the kit by its load and handling; false when the kit cannot draw it. */
  private drawKit(v: SandCarView, t: number, alpha: number, depth: number): boolean {
    const layers = lorryLayers(v, this.time);
    if (layers.length === 0 || !layers.every((l) => kitTexture(this.scene, this.pics, vehicleKey(l.part)))) return false;
    const k = this.kitOf(v.uid, layers.length);
    layers.forEach((l, i) => this.dressLayer(k.imgs[i]!, l));
    const a = v.a0 + (v.a - v.a0) * t;
    k.outer.setPosition(v.x0 + (v.x - v.x0) * t, projectY(v.y0 + (v.y - v.y0) * t)).setDepth(depth).setAlpha(alpha).setVisible(true);
    k.inner.setRotation(a);
    return true;
  }

  /** The kit box of a lorry, with as many pictures as its layers. */
  private kitOf(uid: number, n: number): Kit {
    let k = this.kits.get(uid);
    if (!k) {
      const inner = this.scene.add.container(0, 0);
      k = { outer: this.scene.add.container(0, 0, [inner]).setScale(1, TILT), inner, imgs: [] };
      this.kits.set(uid, k);
    }
    while (k.imgs.length < n) { const img = this.scene.add.image(0, 0, '__DEFAULT'); k.imgs.push(img); k.inner.add(img); }
    k.imgs.forEach((img, i) => img.setVisible(i < n));
    return k;
  }

  /** One layer's picture, evenly scaled to its plan width, at its place along the body. */
  private dressLayer(img: Phaser.GameObjects.Image, l: VehicleLayer): void {
    img.setTexture(vehicleKey(l.part)).setScale(l.w / VEHICLE_PX[l.part][0]).setPosition(l.u, 0);
  }

  private draw(v: SandCarView, t: number, alpha: number): void {
    // Inside a site it is drawn above the site's picture (never hidden under it), else with the cars.
    const depth = v.above !== undefined ? DEPTH.upright + v.above + ABOVE : this.depth;
    if (this.drawKit(v, t, alpha, depth)) { this.imgs.get(v.uid)?.setVisible(false); return; }
    this.kits.get(v.uid)?.outer.setVisible(false);
    let img = this.imgs.get(v.uid);
    if (!img) { img = this.scene.add.image(0, 0, '__DEFAULT'); this.imgs.set(v.uid, img); }
    img.setDepth(depth);
    const a = v.a0 + (v.a - v.a0) * t;
    dressCar(img, this.cars, v.kind, v.tint, v.x0 + (v.x - v.x0) * t, v.y0 + (v.y - v.y0) * t, a);
    img.setAlpha(alpha);
  }

  clear(): void {
    for (const img of this.imgs.values()) img.destroy();
    this.imgs.clear();
    for (const k of this.kits.values()) k.outer.destroy(true);
    this.kits.clear();
    for (const img of this.walkers.values()) img.destroy();
    this.walkers.clear();
  }
}
