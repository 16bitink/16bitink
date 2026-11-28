import type Phaser from 'phaser';
import type { Id, Movement, Pt } from '../../sim/types';
import { clamp, unit } from '../geom';
import { project, TILT } from '../projection';
import { css, HAND, heat, INK } from '../style';
import { ctxOf, makeCanvas } from '../tiles';

/**
 * One badge per arm of a junction: a painted chip with a heat dot and the
 * seconds a car waits there. The default view of a selected junction.
 */
export const WAIT_FULL = 26; // seconds of waiting that read as red
const OUT = 15; // plan px from the stop line out along the arm
const RES = 3;
const BASE_H = 28; // css px
const FONT = 18;
const TAP_MIN = 44; // a thumb's width
const PAPER = 'rgba(251,245,230,0.96)';

export interface Approach {
  readonly road: Id;
  readonly cars: number;
  /** Mean seconds waited by the cars that wait (flyover cars never do). */
  readonly wait: number;
  readonly heat: number;
  /** The stop line, and the unit step away from the junction along the arm. */
  readonly at: Pt;
  readonly out: Pt;
  readonly moves: readonly Movement[];
}

const real = (m: Movement): boolean => m.arrow.length > 1 && m.fromRoad !== m.toRoad;

function approachOf(road: Id, moves: readonly Movement[]): Approach {
  const waiting = moves.filter((m) => !m.flyover);
  const cars = waiting.reduce((n, m) => n + m.cars, 0);
  const wait = cars > 0 ? waiting.reduce((n, m) => n + m.wait * m.cars, 0) / cars : 0;
  const a = moves[0]!.arrow;
  return { road, cars: moves.reduce((n, m) => n + m.cars, 0), wait, heat: clamp(wait / WAIT_FULL, 0, 1), at: a[0]!, out: unit(a[1]!, a[0]!), moves };
}

/** Each arm of the junction with its cars and mean wait, busiest first. Pure. */
export function approachesOf(all: readonly Movement[]): Approach[] {
  const by = new Map<Id, Movement[]>();
  for (const m of all.filter(real)) by.set(m.fromRoad, [...(by.get(m.fromRoad) ?? []), m]);
  return [...by].map(([road, moves]) => approachOf(road, moves)).sort((a, b) => b.cars - a.cars);
}

export const waitWords = (s: number): string => `${Math.round(s)} s`;

/** Badges grow a little with the cars, never past a finger's reading size. */
export const badgeScale = (cars: number, most: number): number => 0.9 + 0.25 * Math.sqrt(cars / Math.max(1, most));

interface Badge { readonly road: Id; readonly at: Pt; readonly img: Phaser.GameObjects.Image; readonly w: number; readonly h: number; readonly k: number }

export class Badges {
  private items: Badge[] = [];
  private serial = 0;
  private zoom = 1;

  constructor(private readonly scene: Phaser.Scene, private readonly depth: number) {}

  /** Repaint every badge; `open` is the arm being looked at (the rest step back). */
  set(list: readonly Approach[], open: Id | null): void {
    this.wipe();
    const most = Math.max(1, ...list.map((a) => a.cars));
    this.items = list.map((a) => this.make(a, badgeScale(a.cars, most), open));
  }

  wipe(): void {
    for (const b of this.items) {
      const key = b.img.texture.key;
      b.img.destroy();
      this.scene.textures.remove(key);
    }
    this.items = [];
  }

  /** Keep every badge one reading size on screen; `zoom` is CSS px per plan px. */
  update(zoom: number): void {
    this.zoom = zoom;
    for (const b of this.items) {
      const p = project({ x: b.at.x, y: b.at.y });
      b.img.setPosition(p.x, p.y).setScale(b.k / RES / zoom);
    }
  }

  /** The arm whose badge lies under a plan point. */
  hit(p: Pt): Id | null {
    for (const b of this.items) {
      const rx = Math.max(b.w * b.k, TAP_MIN) / 2 / this.zoom;
      const ry = Math.max(b.h * b.k, TAP_MIN) / 2 / this.zoom / TILT;
      if (Math.abs(p.x - b.at.x) <= rx && Math.abs(p.y - b.at.y) <= ry) return b.road;
    }
    return null;
  }

  private make(a: Approach, k: number, open: Id | null): Badge {
    const text = a.cars > 0 ? waitWords(a.wait) : 'none';
    const { canvas, w, h } = paintBadge(text, a, open === a.road, open !== null && open !== a.road);
    const key = `badge-${this.scene.sys.settings.key}-${this.serial++}`;
    this.scene.textures.addCanvas(key, canvas);
    const at = { x: a.at.x + a.out.x * OUT, y: a.at.y + a.out.y * OUT };
    const img = this.scene.add.image(0, 0, key).setDepth(this.depth).setScale(k / RES / this.zoom);
    return { road: a.road, at, img, w, h, k };
  }
}

/** A chip drawn by hand: paper, a heat dot, the seconds. */
function paintBadge(text: string, a: Approach, on: boolean, faint: boolean): { canvas: HTMLCanvasElement; w: number; h: number } {
  const measure = ctxOf(makeCanvas(1, 1));
  measure.font = `700 ${FONT}px ${HAND}`;
  const w = Math.ceil(measure.measureText(text).width) + 40;
  const h = BASE_H;
  const canvas = makeCanvas(w * RES, h * RES);
  const g = ctxOf(canvas);
  g.scale(RES, RES);
  g.globalAlpha = faint ? 0.55 : 1;
  g.beginPath();
  g.roundRect(2, 2, w - 4, h - 4, 9);
  g.fillStyle = PAPER;
  g.fill();
  g.lineWidth = on ? 3.2 : 1.6;
  g.strokeStyle = on ? '#2f8f92' : INK;
  g.stroke();
  g.beginPath();
  g.arc(16, h / 2, 6.5, 0, Math.PI * 2);
  g.fillStyle = css(a.cars > 0 ? heat(a.heat) : heat(0));
  g.fill();
  g.lineWidth = 1.2;
  g.strokeStyle = INK;
  g.stroke();
  g.font = `700 ${FONT}px ${HAND}`;
  g.fillStyle = INK;
  g.textBaseline = 'middle';
  g.fillText(text, 28, h / 2 + 1);
  return { canvas, w, h };
}
