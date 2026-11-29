import type Phaser from 'phaser';
import type { CityView, Id, Lot } from '../../sim/types';
import type { Pictures } from '../pictures';
import { DEPTH } from '../depths';
import { projectY, TILT } from '../projection';
import { JIB_PIVOT, partKey, PART_PX, type PartName } from '../site/kit';
import { sitePieces, type Piece } from '../site/sitePieces';

/**
 * Construction sites painted from the kit of parts (src/render/site/sitePieces.ts): upright parts sorted with the
 * buildings by their foot, ground decals flat under the cars, the crane's jib in plan at its seat, easing round to its
 * target. A site's parts stay until its lot opens with its own picture (lots.ts pops it), then they are cleared.
 */
/** Image px per plan px the kit's pictures are loaded at (they are sized by plan width anyway). */
const ART = 2;
/** Rebuild the pieces at most this often (frames): stock and progress change slowly. */
const EVERY = 20;
/** Radians a jib turns per second at most (a tower crane slews about a turn a minute of city time). */
const SLEW = 0.6;
const CABLE = 0x3a322b;

interface Shown { piece: Piece; img: Phaser.GameObjects.Image; box?: Phaser.GameObjects.Container; angle?: number }
interface SiteMemo { level: number; pieces: Piece[] }

export class SiteParts {
  private readonly ground: Phaser.GameObjects.Container;
  private readonly cables: Phaser.GameObjects.Graphics;
  private readonly shown = new Map<string, Shown>();
  private readonly memo = new Map<Id, SiteMemo>();
  private frame = 0;
  private alpha = 1;

  constructor(private readonly scene: Phaser.Scene, private readonly pics: Pictures) {
    this.ground = scene.add.container(0, 0).setDepth(DEPTH.flat + 0.5).setScale(1, TILT);
    this.cables = scene.add.graphics().setDepth(DEPTH.upright);
  }

  /** Bring every site's parts up to date; turn the jibs a little every frame. */
  update(city: CityView, dt: number, fade: number): void {
    if (this.frame++ % EVERY === 0) this.sync(city);
    if (Math.abs(fade - this.alpha) > 0.005) { this.alpha = fade; for (const s of this.shown.values()) s.img.setAlpha(fade); }
    this.slew(dt);
  }

  /** The pieces of every site now, and of a finished one until its lot opens. */
  private sync(city: CityView): void {
    const lots = new Map<Id, Lot>(city.lots.map((l) => [l.id, l]));
    for (const v of city.sites ?? []) {
      const l = lots.get(v.lot);
      if (l) this.memo.set(v.lot, { level: l.level, pieces: sitePieces(v, l) });
    }
    for (const [id, m] of this.memo) if (lots.get(id)?.level !== m.level) this.memo.delete(id);
    const want = new Map<string, Piece>();
    for (const m of this.memo.values()) for (const p of m.pieces) want.set(p.id, p);
    for (const [id, s] of this.shown) if (!want.has(id) || want.get(id)!.part !== s.piece.part) this.drop(id, s);
    for (const p of want.values()) this.place(p);
  }

  /** Make or move one piece's image. */
  private place(p: Piece): void {
    if (!this.texture(p.part)) return;
    const old = this.shown.get(p.id);
    const s = old ?? this.make(p);
    s.piece = p;
    const [iw, ih] = PART_PX[p.part];
    const k = p.w / iw;
    if (p.plan === 'ground') { s.img.setPosition(p.x, p.y).setScale(k).setRotation(p.rot ?? 0); return; }
    if (p.plan === 'high') {
      s.box!.setPosition(p.x, projectY(p.y, p.z ?? 0)).setDepth(DEPTH.upright + (p.sort ?? p.y));
      s.img.setScale(k);
      s.angle ??= p.rot ?? 0;
      return;
    }
    s.img.setPosition(p.x, projectY(p.y, p.z ?? 0)).setScale(k).setDepth(DEPTH.upright + (p.sort ?? p.y));
    if (p.crop) s.img.setCrop(0, ih * p.crop[0], iw, ih * (p.crop[1] - p.crop[0]));
  }

  /** A new image for a piece, in the ground container, a jib's own plan container, or upright on the scene. */
  private make(p: Piece): Shown {
    const key = partKey(p.part);
    if (p.plan === 'ground') {
      const img = this.scene.add.image(0, 0, key).setAlpha(this.alpha);
      this.ground.add(img);
      return this.keep(p, img);
    }
    if (p.plan === 'high') {
      const img = this.scene.add.image(0, 0, key).setOrigin(JIB_PIVOT, 0.5).setAlpha(this.alpha);
      const box = this.scene.add.container(0, 0, [img]).setScale(1, TILT);
      return this.keep(p, img, box);
    }
    return this.keep(p, this.scene.add.image(0, 0, key).setOrigin(0.5, 1).setAlpha(this.alpha));
  }

  private keep(p: Piece, img: Phaser.GameObjects.Image, box?: Phaser.GameObjects.Container): Shown {
    const s: Shown = { piece: p, img, ...(box ? { box } : {}) };
    this.shown.set(p.id, s);
    return s;
  }

  /** Jibs turn towards their targets at a crane's slewing speed; hooks hang under their trolley; cables are redrawn. */
  private slew(dt: number): void {
    this.cables.clear();
    for (const s of this.shown.values()) {
      if (s.piece.plan !== 'high' || s.angle === undefined) continue;
      const target = s.piece.rot ?? 0;
      const d = Math.atan2(Math.sin(target - s.angle), Math.cos(target - s.angle));
      s.angle += Math.sign(d) * Math.min(Math.abs(d), SLEW * dt);
      s.img.setRotation(s.angle);
    }
    for (const s of this.shown.values()) if (s.piece.part === 'crane-hook') this.hang(s);
  }

  /** A hook under its jib's trolley (the jib of the same crane), with its cable up to the trolley. */
  private hang(s: Shown): void {
    const p = s.piece;
    if (!p.pivot || p.reach === undefined || p.hang === undefined) return;
    const jib = this.shown.get(p.id.replace(/\.h$/, '.j'));
    const a = jib?.angle ?? 0;
    const x = p.pivot.x + Math.cos(a) * p.reach, y = p.pivot.y + Math.sin(a) * p.reach;
    const hookTop = projectY(y, p.z ?? 0) - (PART_PX['crane-hook'][1] * p.w) / PART_PX['crane-hook'][0];
    s.img.setPosition(x, projectY(y, p.z ?? 0));
    this.cables.lineStyle(0.6, CABLE, 0.8 * this.alpha).lineBetween(x, projectY(y, p.hang), x, hookTop);
    this.cables.setDepth(DEPTH.upright + (p.sort ?? y) - 0.001);
  }

  private drop(id: string, s: Shown): void {
    s.box ? s.box.destroy(true) : s.img.destroy();
    this.shown.delete(id);
  }

  /** Load a part's picture as a texture once; false while there is none (that part is not drawn). */
  private texture(part: PartName): boolean {
    const tex = partKey(part);
    if (this.scene.textures.exists(tex)) return true;
    const pic = this.pics.painted(tex, ART);
    if (!pic || !(pic.img instanceof HTMLImageElement)) return false;
    this.scene.textures.addImage(tex, pic.img);
    return true;
  }

  clear(): void {
    for (const [id, s] of this.shown) this.drop(id, s);
    this.memo.clear();
    this.ground.removeAll(true);
    this.cables.clear();
  }
}
