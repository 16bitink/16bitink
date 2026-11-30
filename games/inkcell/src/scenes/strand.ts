import type Phaser from 'phaser';
import { CRUST_FRAMES, crustKey } from '../art/ch3/ch3Art';
import { UNIT_PX } from '../art/palette';
import { WEED_CELL, WEED_FRAMES, weedKey } from '../art/world/weedArt';
import type { WeedView } from '../app/contract';

const WU = UNIT_PX;

/**
 * A wall along a polyline, built once: algae cells (or, for a crust wall,
 * lengths of mineral crust) laid end to end, overlapping at the joints.
 * Each image keeps its boil offset in data 'k' and its kind in 'crust'.
 */
  /** A filament: pen-drawn algae cells laid end to end along the strand, a little overlapped at the joints. */
export function buildStrand(scene: Phaser.Scene, layer: Phaser.GameObjects.Container, w: WeedView): Phaser.GameObjects.Container {
    const c = scene.add.container(0, 0);
    layer.addAt(c, 0);
    const dia = w.r * 2 * WU;
    const sy = dia / WEED_CELL.dia;
    const crust = (w as { kind?: string }).kind === 'crust';
    let k = 0;
    const last = w.points.length - 1;
    for (let i = 1; i <= last; i++) {
      // segments reach past inner bends so the cells overlap there instead of opening a gap
      const p0 = w.points[i - 1]!;
      const p1 = w.points[i]!;
      const l0 = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
      const ext = w.r * 0.45;
      const ux = (p1.x - p0.x) / l0;
      const uy = (p1.y - p0.y) / l0;
      const a = i > 1 ? { x: p0.x - ux * ext, y: p0.y - uy * ext } : p0;
      const b = i < last ? { x: p1.x + ux * ext, y: p1.y + uy * ext } : p1;
      const len = Math.hypot(b.x - a.x, b.y - a.y) * WU;
      const n = Math.max(1, Math.round(len / (dia * 2.1)));
      const cellLen = len / n;
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      for (let j = 0; j < n; j++) {
        const u = (j + 0.5) / n;
        const im = scene.add.image(a.x * WU + (b.x - a.x) * WU * u, a.y * WU + (b.y - a.y) * WU * u, weedKey(k % WEED_FRAMES))
          // cells overlap by a hair so the strand never shows gaps at its bends; alternate cells flip so the spiral varies
          .setScale(((cellLen + dia * 0.12) / WEED_CELL.len) * (k % 2 ? -1 : 1), sy * (k % 3 === 1 ? -1 : 1))
          .setRotation(ang).setData('k', k % WEED_FRAMES).setData('crust', crust);
        if (crust) im.setTexture(crustKey(k % CRUST_FRAMES));
        c.add(im);
        k += 1;
      }
    }
    return c;
  }

