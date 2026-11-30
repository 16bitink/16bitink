import { drawCell, partCenter } from '../../art/compose';
import { drawMeniscus } from '../../art/world/backdrop';
import type { WorldImages } from '../../art/world/images';
import { CATALOGUE, type Slot } from '../../design/catalogue';
import { pointAt, radiusAt } from '../../design/geometry';
import type { CellDesign, PartKind, Tier } from '../../design/types';
import { slotAllows } from '../../design/validate';
import { UNIT_PX } from '../../art/palette';
import { partCanvas, partLayout } from '../../art/parts';

/**
 * The editor's slide: the specimen big in a drop of water under a
 * protractor reticle (front and back marked; while a part is dragged, its
 * allowed arc is washed teal and the rest madder), the cell drawn with
 * drawCell, the selected part ringed, and body handles in the Look tab.
 * Coordinates: the cell faces right, `layout()` maps body units to px.
 */
export interface SlideLayout {
  readonly cx: number;
  readonly cy: number;
  /** Cell radius, px. */
  readonly r: number;
  /** Drop radius, px. */
  readonly drop: number;
}

export interface SlideState {
  readonly design: CellDesign;
  readonly time: number;
  /** Slot to wash on the reticle while a part is dragged. */
  readonly slot: Slot | null;
  /** Angle of a part being placed or moved (pulse ring), or null. */
  readonly ghostAngle: number | null;
  readonly selected: number | null;
  /** A part that fits nowhere near the pointer: drawn red at (x, y) px. */
  readonly red: { readonly kind: PartKind; readonly tier: Tier; readonly x: number; readonly y: number; readonly remove: boolean } | null;
  readonly handles: boolean;
}

const RETICLE = 2.2;
const INK = '#1b1a1f';

export function slideLayout(w: number, h: number): SlideLayout {
  const short = Math.min(w, h);
  return { cx: w / 2, cy: h / 2, r: short * 0.17, drop: short * 0.455 };
}

/** Handle positions (px): length at the back tip, bulge above the body. */
export function handlePoints(l: SlideLayout, d: CellDesign): { aspect: { x: number; y: number }; bulge: { x: number; y: number } } {
  const back = radiusAt(d.body, Math.PI);
  const side = pointAt(d, -Math.PI / 2);
  return {
    aspect: { x: l.cx - (back + 0.55) * l.r, y: l.cy },
    bulge: { x: l.cx + d.body.bulge * l.r * 0.8, y: l.cy + (side.y - 0.55) * l.r },
  };
}

export class Slide {
  private readonly redCache = new Map<string, HTMLCanvasElement>();

  constructor(private readonly ctx: CanvasRenderingContext2D, private readonly images: WorldImages) {}

  /**
   * The still parts of the slide (glass, water, light, meniscus), baked once
   * per canvas size: pattern fills and the meniscus' hundreds of slices from
   * <img> sources are slow in Chrome's GPU canvas (the editor ran at ~18 fps
   * at 2x), a blit is not.
   */
  private bg: { key: string; under: HTMLCanvasElement; over: HTMLCanvasElement } | null = null;

  private layers(l: SlideLayout, dpr: number): { under: HTMLCanvasElement; over: HTMLCanvasElement } {
    const { width, height } = this.ctx.canvas;
    const key = `${width}x${height}|${l.cx}|${l.cy}|${l.drop}|${dpr}`;
    if (this.bg?.key === key) return this.bg;
    const make = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      return [c, c.getContext('2d')!];
    };
    const [under, ctx] = make();
    const w = width / dpr;
    const h = height / dpr;
    const dry = ctx.createPattern(this.images.dry, 'repeat');
    const water = ctx.createPattern(this.images.water, 'repeat');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (dry) {
      dry.setTransform(new DOMMatrix().scale(0.75));
      ctx.fillStyle = dry;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.beginPath();
    ctx.arc(l.cx, l.cy, l.drop, 0, Math.PI * 2);
    ctx.clip();
    if (water) {
      water.setTransform(new DOMMatrix().translate(l.cx, l.cy).scale(0.62));
      ctx.fillStyle = water;
      ctx.fillRect(0, 0, w, h);
    }
    const g = ctx.createRadialGradient(l.cx, l.cy - l.drop * 0.2, l.drop * 0.1, l.cx, l.cy, l.drop);
    g.addColorStop(0, 'rgba(255, 253, 244, 0.35)');
    g.addColorStop(1, 'rgba(90, 135, 145, 0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const [over, octx] = make();
    drawMeniscus(octx, this.images.edge, l.cx * dpr, l.cy * dpr, l.drop * dpr, l.drop * dpr * 0.16);
    this.bg = { key, under, over };
    return this.bg;
  }

  /** Drops the baked glass and red ghosts: a phone that let go of the GPU while minimised hands them back blank. */
  invalidate(): void {
    this.bg = null;
    this.redCache.clear();
  }

  draw(l: SlideLayout, s: SlideState, dpr: number): void {
    const { ctx } = this;
    const { under, over } = this.layers(l, dpr);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.drawImage(under, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    ctx.beginPath();
    ctx.arc(l.cx, l.cy, l.drop, 0, Math.PI * 2);
    ctx.clip();
    this.reticle(l, s.slot);
    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(over, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCell(ctx, s.design, { x: l.cx, y: l.cy, radius: l.r, facing: 0, time: s.time });
    if (s.ghostAngle !== null) this.ring(l, s.design, s.ghostAngle, s.time, '#3d7d74');
    if (s.selected !== null) {
      const p = s.design.parts[s.selected];
      if (p) {
        this.ring(l, s.design, p.angle, s.time, INK, p.kind, p.tier);
        if (p.mirror) this.ring(l, s.design, -p.angle, s.time, INK, p.kind, p.tier);
      }
    }
    if (s.handles) this.handles(l, s.design);
    if (s.red) this.redGhost(s.red, l);
    ctx.restore();
  }

  /** The protractor: ticks every 10°, front and back named, the dragged part's slot washed. */
  private reticle(l: SlideLayout, slot: Slot | null): void {
    const { ctx } = this;
    const R = l.r * RETICLE;
    if (slot) {
      for (let i = 0; i < 72; i++) {
        const a0 = (i / 72) * Math.PI * 2 - Math.PI;
        const a1 = a0 + (Math.PI * 2) / 72;
        const ok = slotAllows(slot, (a0 + a1) / 2);
        ctx.beginPath();
        ctx.arc(l.cx, l.cy, R, a0, a1 + 0.002);
        ctx.strokeStyle = ok ? 'rgba(61, 125, 116, 0.55)' : 'rgba(154, 68, 48, 0.28)';
        ctx.lineWidth = 10;
        ctx.stroke();
      }
    }
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(l.cx, l.cy, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(l.cx, l.cy, R + 4, 0, Math.PI * 2);
    ctx.lineWidth = 0.5;
    ctx.stroke();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const long = i % 3 === 0 ? 9 : 4;
      ctx.beginPath();
      ctx.moveTo(l.cx + Math.cos(a) * (R - long), l.cy + Math.sin(a) * (R - long));
      ctx.lineTo(l.cx + Math.cos(a) * R, l.cy + Math.sin(a) * R);
      ctx.lineWidth = i % 9 === 0 ? 1.6 : 0.8;
      ctx.stroke();
    }
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = INK;
    ctx.font = 'italic 600 15px "Cormorant Garamond", "Iowan Old Style", Palatino, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('front', l.cx + R - 30, l.cy - 12);
    ctx.fillText('back', l.cx - R + 28, l.cy - 12);
    ctx.globalAlpha = 1;
  }

  /** A dashed pulsing ring round a part, where it is drawn (eyes sit inside the membrane). */
  private ring(l: SlideLayout, d: CellDesign, angle: number, t: number, color: string, kind?: PartKind, tier?: Tier): void {
    const { ctx } = this;
    const p = kind && tier ? partCenter(d, kind, tier, angle) : pointAt(d, angle);
    const size = kind === 'eyespot' ? 0.2 : 0.32;
    const pulse = 1 + 0.12 * Math.sin(t * 6);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(l.cx + p.x * l.r, l.cy + p.y * l.r, l.r * size * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private handles(l: SlideLayout, d: CellDesign): void {
    const { ctx } = this;
    const hp = handlePoints(l, d);
    for (const [pt, vertical] of [[hp.aspect, false], [hp.bulge, false]] as const) {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#f4eddc';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      if (vertical) ctx.rotate(Math.PI / 2);
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.moveTo(-4, -3.5);
      ctx.lineTo(-7.5, 0);
      ctx.lineTo(-4, 3.5);
      ctx.moveTo(4, -3.5);
      ctx.lineTo(7.5, 0);
      ctx.lineTo(4, 3.5);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** A part that fits nowhere near the pointer: the part alone, washed red, pointing away from the cell. */
  private redGhost(red: NonNullable<SlideState['red']>, l: SlideLayout): void {
    const { ctx } = this;
    const key = `${red.kind}-${red.tier}`;
    let pic = this.redCache.get(key);
    if (!pic) {
      const src = partCanvas({ kind: red.kind, tier: red.tier, frame: 0, look: 'bright', side: 1 });
      pic = document.createElement('canvas');
      pic.width = src.width;
      pic.height = src.height;
      const c = pic.getContext('2d')!;
      c.drawImage(src, 0, 0);
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = 'rgba(176, 60, 40, 0.6)';
      c.fillRect(0, 0, pic.width, pic.height);
      this.redCache.set(key, pic);
    }
    const lay = partLayout(red.kind, red.tier);
    const angle = Math.atan2(red.y - l.cy, red.x - l.cx);
    const scale = l.r / UNIT_PX;
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.translate(red.x, red.y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.drawImage(pic, -lay.ox * pic.width, -lay.oy * pic.height);
    ctx.restore();
    if (red.remove) {
      const s = Math.max(10, l.r * 0.22);
      ctx.save();
      ctx.strokeStyle = '#9a4430';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(red.x - s, red.y - s);
      ctx.lineTo(red.x + s, red.y + s);
      ctx.moveTo(red.x + s, red.y - s);
      ctx.lineTo(red.x - s, red.y + s);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/** The design's slot for a kind (for the reticle wash). */
export const slotOf = (kind: PartKind): Slot => CATALOGUE[kind].slot;
