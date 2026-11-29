import type Phaser from 'phaser';
import type { CityView } from '../../sim/types';
import type { PartSlot } from '../../city/build/yard';
import { TILT } from '../projection';

/**
 * A dev overlay of the construction sites' layouts (src/city/build/yard.ts), until part B paints the kit of parts:
 * the yard's stands and gate, and each part slot as a plain mark (a stockpile's size its fill, a frame cell its floors).
 * Shown with `?sites` in the page's address.
 */
const INK = 0x3a322b;
const COLOURS: Readonly<Record<PartSlot['kind'], number>> = {
  fence: 0x8a7a66, gate: 0xc0392b, cabin: 0x2e86c1, stockpile: 0xd4ac0d, stack: 0x7d3c98, frame: 0x566573, scaffold: 0x16a085, crane: 0xe67e22,
};
/** Redraw at most this often (frames): the sites change slowly. */
const EVERY = 30;

export const sitesOverlayOn = (): boolean => typeof location !== 'undefined' && new URLSearchParams(location.search).has('sites');

export class SitesDevLayer {
  private readonly g: Phaser.GameObjects.Graphics;
  private frame = 0;

  constructor(scene: Phaser.Scene, depth: number) {
    this.g = scene.add.graphics().setDepth(depth).setScale(1, TILT).setVisible(sitesOverlayOn());
  }

  /** Draw every site's yard stands and part slots. */
  update(city: CityView): void {
    if (!this.g.visible || this.frame++ % EVERY !== 0) return;
    this.g.clear();
    for (const s of city.sites ?? []) {
      for (const st of s.yard?.stands ?? []) this.g.lineStyle(1.5, INK, 0.8).strokeRect(st.at.x - 12, st.at.y - 4, 24, 8);
      for (const p of s.slots) this.slot(p);
    }
  }

  /** One slot as a small mark in its kind's colour. */
  private slot(p: PartSlot): void {
    const size = p.kind === 'frame' ? 4 + 2 * (p.built ?? 0) : p.kind === 'stockpile' || p.kind === 'stack' ? 3 + 8 * (p.fill ?? 0) : 4;
    if (p.kind === 'scaffold' && !p.shown) return;
    this.g.fillStyle(COLOURS[p.kind], 0.7).fillCircle(p.at.x, p.at.y, size);
  }

  destroy(): void { this.g.destroy(); }
}
