import { headDiscs } from '../../sim/turningHead';
import Phaser from 'phaser';
import { CELL } from '../../sim/constants';
import type { CityView, TrackCell } from '../../sim/types';
import type { Pictures } from '../pictures';
import { TILT, projectY } from '../projection';

/**
 * What the desert keeps on its sand (the owner, November 28): tyre tracks where vehicles drove off the road, darker
 * with use, and the player's road reserve, a pale chalk hatch with survey pegs at its corners. Painted pieces laid in
 * plan on a flat container (squashed like the ground); the pegs stand upright.
 */
const TRACKS = ['ground/track-1', 'ground/track-2', 'ground/track-3'] as const;
const RESERVE = 'ground/reserve';
const PEG = 'prop/survey-peg';
const ART = 2;
const SPRITE = 4;
/** Darkest a track is drawn (painted ruts over sand). */
const TRACK_ALPHA = 0.85;
const RESERVE_ALPHA = 0.85;
/** A stamp a little longer than a cell, so neighbours overlap into one track. */
const STAMP = 1.75;
const PEG_EVERY = 3;

export class DesertMarks {
  private readonly flat: Phaser.GameObjects.Container;
  private readonly pegs: Phaser.GameObjects.Image[] = [];
  private tracks: readonly TrackCell[] | undefined;
  private reserve: ReadonlySet<string> | undefined;
  private readonly ready: boolean;

  constructor(private readonly scene: Phaser.Scene, pics: Pictures, depth: number, private readonly pegDepth: number) {
    this.flat = scene.add.container(0, 0).setDepth(depth).setScale(1, TILT);
    let ok = true;
    for (const key of [...TRACKS, RESERVE, PEG]) {
      const tex = key.replaceAll('/', '-');
      if (scene.textures.exists(tex)) continue;
      const pic = pics.painted(key, key === PEG ? SPRITE : ART);
      if (pic && pic.img instanceof HTMLImageElement) scene.textures.addImage(tex, pic.img); else ok = false;
    }
    this.ready = ok;
  }

  /** Redraw what changed (both lists are replaced when they change). */
  update(city: CityView): void {
    if (!this.ready || (city.tracks === this.tracks && city.reserve === this.reserve)) return;
    this.tracks = city.tracks;
    this.reserve = city.reserve;
    this.flat.removeAll(true);
    for (const p of this.pegs) p.destroy();
    this.pegs.length = 0;
    for (const t of city.tracks ?? []) this.stampTrack(t);
    this.drawReserve(city.reserve ?? new Set(), headDiscs(city));
  }

  private stampTrack(t: TrackCell): void {
    const key = TRACKS[(t.gx * 7 + t.gy * 13) % TRACKS.length]!.replaceAll('/', '-');
    const img = this.scene.add.image(t.x ?? t.gx * CELL, t.y ?? t.gy * CELL, key).setScale(STAMP / ART, 1 / ART).setRotation(t.a).setAlpha(TRACK_ALPHA * t.wear);
    this.flat.add(img);
  }

  private drawReserve(cells: ReadonlySet<string>, heads: readonly { readonly x: number; readonly y: number; readonly r: number }[]): void {
    for (const k of cells) {
      const [gx = 0, gy = 0] = k.split(',').map(Number);
      // A turning head is paving: no survey hatch or peg drawn over its circle.
      if (heads.some((d) => Math.hypot(d.x - gx * CELL, d.y - gy * CELL) < d.r + CELL / 2)) continue;
      this.flat.add(this.scene.add.image(gx * CELL, gy * CELL, RESERVE.replaceAll('/', '-')).setScale(1 / ART).setAlpha(RESERVE_ALPHA));
      // A peg at every few cells along the edge of the reserve, where a neighbour is not reserved.
      const edge = !cells.has(`${gx + 1},${gy}`) || !cells.has(`${gx - 1},${gy}`) || !cells.has(`${gx},${gy + 1}`) || !cells.has(`${gx},${gy - 1}`);
      if (edge && (gx + gy) % PEG_EVERY === 0) {
        const peg = this.scene.add.image(gx * CELL, projectY(gy * CELL), PEG.replaceAll('/', '-')).setOrigin(0.5, 1).setScale(1 / SPRITE).setDepth(this.pegDepth + gy * CELL);
        this.pegs.push(peg);
      }
    }
  }

  clear(): void {
    this.flat.removeAll(true);
    for (const p of this.pegs) p.destroy();
    this.pegs.length = 0;
    this.tracks = this.reserve = undefined;
  }
}
