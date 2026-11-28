import type Phaser from 'phaser';
import type { CityView, Id, Movement, Pt } from '../../sim/types';
import { boxOf, clamp, dist, lineLength, nearestOnLine, pointAt, resample, soften, subLine } from '../geom';
import { project, TILT } from '../projection';
import { css, HAND, heat, INK } from '../style';
import { approachesOf, Badges, waitWords, WAIT_FULL } from './approaches';
import { turnName } from './turns';
import { ctxOf, makeCanvas } from '../tiles';

/**
 * The flow arrows of one junction. The default view is one badge per arm and
 * a single arrow, the movement that carries most of the waiting; opening an
 * arm shows its own turns, thin, coloured by their wait. Painted on a canvas
 * so they look drawn.
 */
const SCALE = 3;
const PAD = 16;
const MIN_W = 2.2;
const MAX_W = 8.5;
const THIN_W = 3.4;
const HEAD = 2.1;
const WORST_SHARE = 0.12;
const TEXT_CSS = 22;
const SMALL_CSS = 24;
const ALONG = 0.8; // how far along an arrow its seconds sit: short of the head, clear of the other arms' badges
const TEXT_MIN_CSS = 18;
const PICK = 9;

export interface DrawnArrow { readonly m: Movement; readonly line: readonly Pt[]; readonly width: number; readonly colour: number; readonly heat: number }

/** Movements as arrows, calmest first so the worst lies on top. Pure. */
export function arrowsOf(moves: readonly Movement[]): DrawnArrow[] {
  const most = Math.max(1, ...moves.map((m) => m.cars));
  return moves
    .filter((m) => m.arrow.length > 1 && m.fromRoad !== m.toRoad)
    .map((m) => {
      const h = m.flyover ? 0 : clamp(m.wait / WAIT_FULL, 0, 1);
      return { m, line: soften(m.arrow, 1), width: MIN_W + (MAX_W - MIN_W) * Math.sqrt(m.cars / most), colour: heat(h), heat: h };
    })
    .sort((a, b) => a.m.share - b.m.share);
}

export const worstOf = (arrows: readonly DrawnArrow[]): DrawnArrow | null => {
  const w = arrows[arrows.length - 1];
  return w && w.m.share >= WORST_SHARE && w.heat > 0.15 && !w.m.flyover ? w : null;
};

const sameTurn = (a: Movement, b: Movement): boolean => a.fromRoad === b.fromRoad && a.toRoad === b.toRoad;

export interface Shown {
  /** What is drawn: the worst turn, or the turns of the open arm, plus a picked turn. */
  readonly arrows: readonly DrawnArrow[];
  readonly worst: DrawnArrow | null;
}

/** Which arrows a junction shows: at most one by default, an arm's turns when it is open. Pure. */
export function shownOf(all: readonly DrawnArrow[], open: Id | null, picked: Movement | null): Shown {
  const worst = open === null ? worstOf(all) : null;
  const base = open !== null ? all.filter((a) => a.m.fromRoad === open).map((a) => ({ ...a, width: THIN_W })) : worst ? [worst] : [];
  const extra = picked && !base.some((a) => sameTurn(a.m, picked)) ? all.filter((a) => sameTurn(a.m, picked)) : [];
  return { arrows: [...base, ...extra], worst };
}

interface Label { readonly text: Phaser.GameObjects.Text; readonly at: Pt; readonly css: number; readonly up: number }

export class Arrows {
  node: Id | null = null;
  /** The arm whose turns are open, or null for the default view. */
  open: Id | null = null;
  private drawn: DrawnArrow[] = [];
  private images: Phaser.GameObjects.Image[] = [];
  private labels: Label[] = [];
  private readonly badges: Badges;
  private picked: Movement | null = null;
  private clock = 0;
  private serial = 0;

  constructor(private readonly scene: Phaser.Scene, private readonly depth: number) {
    this.badges = new Badges(scene, depth + 3);
  }

  show(city: CityView, node: Id): void {
    this.node = node;
    this.open = null;
    this.refresh(city);
  }

  hide(): void {
    this.node = null;
    this.open = null;
    this.picked = null;
    this.drawn = [];
    this.wipe();
  }

  /** Highlight one movement (the flyover tool's pick). */
  setPicked(m: Movement | null, city: CityView): void {
    this.picked = m;
    if (this.node !== null) this.refresh(city);
  }

  /** Open one arm's turns, or null to go back to the default view. */
  openApproach(road: Id | null, city: CityView): void {
    if (this.node === null) return;
    this.open = road;
    this.refresh(city);
  }

  /** Open an arm, or close it when it is already open (a second tap). */
  toggleApproach(road: Id, city: CityView): void {
    this.openApproach(this.open === road ? null : road, city);
  }

  /** A tap on a badge opens that arm; true when it hit one. */
  tapApproach(p: Pt, city: CityView): boolean {
    const road = this.node === null ? null : this.badges.hit(p);
    if (road === null) return false;
    this.toggleApproach(road, city);
    return true;
  }

  refresh(city: CityView): void {
    if (this.node === null) return;
    const moves = city.movements(this.node);
    const all = arrowsOf(moves);
    this.wipe();
    this.badges.set(approachesOf(moves), this.open);
    const shown = shownOf(all, this.open, this.picked);
    this.drawn = [...shown.arrows];
    if (this.drawn.length === 0) return;
    const rest = this.drawn.filter((a) => a !== shown.worst);
    if (rest.length > 0) this.paint(rest, false);
    if (shown.worst) this.paint([shown.worst], true);
    this.addLabels(city, shown);
  }

  private wipe(): void {
    for (const i of this.images) {
      const key = i.texture.key;
      i.destroy();
      this.scene.textures.remove(key);
    }
    this.images = [];
    for (const l of this.labels) l.text.destroy();
    this.labels = [];
    this.badges.wipe();
  }

  private paint(arrows: readonly DrawnArrow[], worst: boolean): void {
    const box = boxOf(arrows.flatMap((a) => [...a.line]), PAD);
    const c = makeCanvas((box.x1 - box.x0) * SCALE, (box.y1 - box.y0) * SCALE);
    const g = ctxOf(c);
    g.setTransform(SCALE, 0, 0, SCALE, -box.x0 * SCALE, -box.y0 * SCALE);
    g.lineJoin = 'round';
    for (const a of arrows) this.arrow(g, a);
    const key = `arrows-${this.scene.sys.settings.key}-${this.serial++}`;
    this.scene.textures.addCanvas(key, c);
    const img = this.scene.add.image(box.x0, box.y0 * TILT, key).setOrigin(0).setScale(1 / SCALE, TILT / SCALE).setDepth(this.depth + (worst ? 1 : 0));
    img.setData('worst', worst);
    this.images.push(img);
  }

  private arrow(g: CanvasRenderingContext2D, a: DrawnArrow): void {
    const faint = this.picked !== null && this.picked !== a.m && !sameTurn(this.picked, a.m);
    const path = arrowPath(a.line, a.width);
    g.globalAlpha = faint ? 0.35 : 1;
    g.lineWidth = a.m.flyover ? 1 : 2.4;
    g.strokeStyle = 'rgba(250,244,230,0.9)';
    g.stroke(path);
    g.fillStyle = css(a.colour);
    g.globalAlpha = faint ? 0.25 : a.m.flyover ? 0.4 : 0.9;
    g.fill(path);
    g.globalAlpha = faint ? 0.3 : 0.9;
    g.strokeStyle = INK;
    g.lineWidth = 0.8;
    if (a.m.flyover) g.setLineDash([4, 3]);
    g.stroke(path);
    g.setLineDash([]);
    g.globalAlpha = 1;
  }

  /** The worst turn says its share and name; an open arm's turns say their seconds at the head. */
  private addLabels(city: CityView, shown: Shown): void {
    const j = city.junctions.find((q) => q.id === this.node);
    if (shown.worst && this.picked === null && j) { // a picked turn has its price there
      const w = shown.worst;
      this.label(`${Math.round(w.m.share * 100)}% of the waiting\n${turnName(city.roads, j, w.m).replace(/^F/, 'f')}`, pointAt(w.line, lineLength(w.line) * 0.42), TEXT_CSS, '#7d1f15', 1.25);
    }
    if (this.open === null) return;
    for (const a of shown.arrows) {
      if (a.m.flyover) continue;
      this.label(waitWords(a.m.wait), pointAt(a.line, lineLength(a.line) * ALONG), SMALL_CSS, css(darker(a.colour)), 0.75);
    }
  }

  private label(text: string, at: Pt, size: number, colour: string, up: number): void {
    const t = this.scene.add.text(0, 0, text, { fontFamily: HAND, fontSize: `${size * 2}px`, fontStyle: '700', color: colour, align: 'center', stroke: '#fbf5e6', strokeThickness: 10 })
      .setOrigin(0.5, up).setDepth(this.depth + 4);
    this.labels.push({ text: t, at, css: size, up });
  }

  /** `zoom` is CSS px per plan px. */
  update(dt: number, zoom: number): void {
    this.clock += dt;
    const pulse = 0.72 + 0.28 * Math.sin(this.clock * 5.2);
    for (const i of this.images) i.setAlpha(i.getData('worst') ? pulse : 0.94);
    this.badges.update(zoom);
    for (const l of this.labels) {
      const p = project(l.at);
      l.text.setPosition(p.x, p.y).setScale(Math.max(TEXT_MIN_CSS, l.css) / (l.css * 2) / zoom);
    }
  }

  /** The movement whose arrow is nearest a plan point. */
  pick(p: Pt): Movement | null {
    let best: Movement | null = null;
    let d = Infinity;
    for (const a of this.drawn) {
      const k = nearestOnLine(a.line, p).d - a.width / 2;
      if (k < PICK && k < d) { d = k; best = a.m; }
    }
    return best;
  }

  /** The movement whose tail and head best match a drag. */
  pickDrag(from: Pt, to: Pt): Movement | null {
    let best: Movement | null = null;
    let d = Infinity;
    for (const a of this.drawn) {
      const k = dist(a.line[0]!, from) + dist(a.line[a.line.length - 1]!, to);
      if (k < d) { d = k; best = a.m; }
    }
    return best;
  }
}

/** The same colour a shade down, so seconds read on paper. */
const darker = (c: number): number => ((c >> 16) * 0.62) << 16 | (((c >> 8) & 255) * 0.62) << 8 | ((c & 255) * 0.62);

/** A tapering body with a head, as one outline. */
export function arrowOutline(line: readonly Pt[], width: number): Pt[] {
  const len = lineLength(line);
  const head = Math.min(len * 0.45, width * HEAD);
  const body = resample(subLine(line, 0, len - head * 0.8), 6);
  const left: Pt[] = [];
  const right: Pt[] = [];
  body.forEach((p, i) => {
    const w = (width / 2) * (0.62 + 0.38 * (i / Math.max(1, body.length - 1)));
    left.push({ x: p.x + Math.sin(p.a) * w, y: p.y - Math.cos(p.a) * w });
    right.push({ x: p.x - Math.sin(p.a) * w, y: p.y + Math.cos(p.a) * w });
  });
  const n = body[body.length - 1]!;
  const wing = Math.max(width * 1.05, 4);
  const tip = pointAt(line, len);
  return [
    ...left, { x: n.x + Math.sin(n.a) * wing, y: n.y - Math.cos(n.a) * wing }, { x: tip.x, y: tip.y },
    { x: n.x - Math.sin(n.a) * wing, y: n.y + Math.cos(n.a) * wing }, ...right.reverse(),
  ];
}

function arrowPath(line: readonly Pt[], width: number): Path2D {
  const p = new Path2D();
  arrowOutline(line, width).forEach((q, i) => (i === 0 ? p.moveTo(q.x, q.y) : p.lineTo(q.x, q.y)));
  p.closePath();
  return p;
}
