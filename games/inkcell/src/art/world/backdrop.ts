/**
 * The slide under the play scene, drawn on its own 2D canvas behind the
 * (transparent) Phaser canvas: dry glass everywhere, the water drop inside
 * its circle, the next sizes of life drifting blurred in the depth under a
 * veil of water, rain crests, and the meniscus bent along the drop's
 * edge (sliced from drop-edge.png so the border reads at every zoom). The
 * water and glass stay at screen scale (the medium), the drop moves with
 * the world; nothing is mirrored.
 */
import { CREST_STRIP, crestCanvas } from './rainArt';

export interface BackdropImages {
  readonly water: HTMLImageElement;
  readonly dry: HTMLImageElement;
  readonly edge: HTMLImageElement;
  readonly depth: readonly HTMLImageElement[];
}

export interface BackdropCam {
  /** World point at the screen centre. */
  readonly x: number;
  readonly y: number;
  /** Device px per world unit. */
  readonly zoom: number;
  /** World radius the view shows (eased), sets the meniscus' thickness. */
  readonly view: number;
  /** Water texture scale (1 = native, >1 while zooming out). */
  readonly tileScale: number;
}

export interface DepthSprite {
  readonly img: number;
  readonly x: number;
  readonly y: number;
  /** World height. */
  readonly size: number;
  readonly angle: number;
  readonly alpha: number;
}

/** A rain crest: the arc |p - (cx, cy)| = r (world), its band trailing towards the centre. */
export interface CrestMark {
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly band: number;
  readonly alpha: number;
}

const EDGE_LINE = 0.491;
const SLICE = 16;
/** Meniscus band thickness as a share of the view radius (constant on screen). */
const EDGE_SHARE = 0.17;
const DEPTH_TINT = '#2f5d68';
const VEIL_ALPHA = 0.5;
const WATER_GLAZE = '#d3e8e3';

/**
 * A canvas copy of an image. Chrome's GPU canvas samples an <img> source (and
 * any CanvasPattern under a transform) through a slow path: three scaled
 * full-screen pattern fills cost ~130 ms a frame at 2880×1656 on an M1. Canvas
 * sources drawn with drawImage stay on the fast path, so every picture the
 * backdrop draws is copied into a canvas once and tiled by hand.
 */
function toCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, img.naturalWidth || img.width);
  c.height = Math.max(1, img.naturalHeight || img.height);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/**
 * Fills the canvas with `src` repeated, as a 'repeat' pattern translated to
 * (ox, oy) and scaled by `scale` would, but with one drawImage per tile on
 * whole device pixels (no seams, the fast path).
 */
export function tileFill(ctx: CanvasRenderingContext2D, src: HTMLCanvasElement, ox: number, oy: number, scale: number): void {
  const { width, height } = ctx.canvas;
  const tw = Math.max(1, Math.round(src.width * scale));
  const th = Math.max(1, Math.round(src.height * scale));
  const x0 = Math.round(ox) - Math.ceil(Math.round(ox) / tw) * tw;
  const y0 = Math.round(oy) - Math.ceil(Math.round(oy) / th) * th;
  for (let y = y0; y < height; y += th) for (let x = x0; x < width; x += tw) ctx.drawImage(src, x, y, tw, th);
}

/** A soft, tinted copy of a silhouette: shrink, then grow back (a cheap blur that works in every browser). */
function softCopy(img: HTMLImageElement, tint: string): HTMLCanvasElement {
  const small = document.createElement('canvas');
  small.width = Math.max(8, Math.round(img.width / 7));
  small.height = Math.max(8, Math.round(img.height / 7));
  const s = small.getContext('2d')!;
  s.drawImage(img, 0, 0, small.width, small.height);
  s.globalCompositeOperation = 'source-in';
  s.fillStyle = tint;
  s.fillRect(0, 0, small.width, small.height);
  const mid = document.createElement('canvas');
  mid.width = Math.round(img.width / 2.5);
  mid.height = Math.round(img.height / 2.5);
  const m = mid.getContext('2d')!;
  m.imageSmoothingQuality = 'high';
  m.drawImage(small, 0, 0, mid.width, mid.height);
  return mid;
}

/** A chapter's look: its water tile, depth silhouettes and their tint, the water's glaze. */
export interface BackdropLook {
  readonly key: string;
  readonly water: HTMLImageElement;
  readonly depth: readonly HTMLImageElement[];
  readonly tint: string;
  readonly glaze: string;
}

interface BakedLook {
  readonly water: HTMLCanvasElement;
  readonly soft: readonly HTMLCanvasElement[];
  readonly glaze: string;
}

export class Backdrop {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private water: HTMLCanvasElement;
  private dry: HTMLCanvasElement;
  private edge: HTMLCanvasElement;
  private soft: readonly HTMLCanvasElement[];
  private glaze = WATER_GLAZE;
  private base: BakedLook;
  /** Chapter looks baked once each (canvas copies, soft silhouettes). */
  private readonly looks = new Map<string, BakedLook>();
  private crest: HTMLCanvasElement;
  private look: BackdropLook | null = null;

  constructor(parent: HTMLElement, private readonly images: BackdropImages) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'backdrop';
    parent.prepend(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
    this.water = toCanvas(images.water);
    this.dry = toCanvas(images.dry);
    this.edge = toCanvas(images.edge);
    this.soft = images.depth.map((img) => softCopy(img, DEPTH_TINT));
    this.base = { water: this.water, soft: this.soft, glaze: WATER_GLAZE };
    this.crest = crestCanvas();
    // A phone that let go of the GPU while minimised hands the baked copies back blank: bake them again on return.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.rebake();
    });
  }

  private rebake(): void {
    this.water = toCanvas(this.images.water);
    this.dry = toCanvas(this.images.dry);
    this.edge = toCanvas(this.images.edge);
    this.soft = this.images.depth.map((img) => softCopy(img, DEPTH_TINT));
    this.base = { water: this.water, soft: this.soft, glaze: WATER_GLAZE };
    this.crest = crestCanvas();
    this.looks.clear();
    this.setLook(this.look);
  }

  /** Switches to a chapter's water and depth (null = the puddle of chapter 1). Bakes a look the first time. */
  setLook(look: BackdropLook | null): void {
    this.look = look;
    let b = this.base;
    if (look) {
      b = this.looks.get(look.key) ?? {
        water: toCanvas(look.water),
        soft: look.depth.length ? look.depth.map((img) => softCopy(img, look.tint)) : this.base.soft,
        glaze: look.glaze,
      };
      this.looks.set(look.key, b);
    }
    this.water = b.water;
    this.soft = b.soft;
    this.glaze = b.glaze;
  }

  resize(w: number, h: number): void {
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  /** Screen position (device px) of a world point. */
  private sx(cam: BackdropCam, x: number): number {
    return this.canvas.width / 2 + (x - cam.x) * cam.zoom;
  }

  private sy(cam: BackdropCam, y: number): number {
    return this.canvas.height / 2 + (y - cam.y) * cam.zoom;
  }

  /**
   * `shift` (world units): how far the water itself has been shoved by passing
   * crests; the water tile and the veil move with it.
   */
  draw(cam: BackdropCam, dropR: number, depth: readonly DepthSprite[], crest: CrestMark | null, shift: { readonly x: number; readonly y: number }, dpr: number): void {
    const { ctx, canvas } = this;
    const { width: w, height: h } = canvas;
    const cx = this.sx(cam, 0);
    const cy = this.sy(cam, 0);
    const R = dropR * cam.zoom;
    // Dry glass: drifts with the world at a third of its speed, never scaled.
    const ds = dpr * 0.75;
    ctx.globalAlpha = 1;
    tileFill(ctx, this.dry, (-cam.x * cam.zoom) / 3, (-cam.y * cam.zoom) / 3, ds);
    // A soft shadow the drop casts on the glass.
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + R * 0.012, R * 1.01, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(70, 92, 96, 0.10)';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    const ws = dpr * 0.62 * cam.tileScale;
    tileFill(ctx, this.water, w / 2 + (shift.x - cam.x) * cam.zoom, h / 2 + (shift.y - cam.y) * cam.zoom, ws);
    // A pale teal glaze, so the drop reads as water against the dry glass.
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = this.glaze;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    this.drawDepth(cam, depth);
    // The veil of water between the depth and the focal plane.
    ctx.globalAlpha = VEIL_ALPHA;
    tileFill(ctx, this.water, w / 2 + (shift.x * 1.15 - cam.x * 1.04) * cam.zoom + 97, h / 2 + (shift.y * 1.15 - cam.y * 1.04) * cam.zoom + 53, ws * 1.18);
    ctx.globalAlpha = 1;
    this.drawCrest(cam, crest);
    // Light gathers in the middle of the drop and dims towards the meniscus.
    const g = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
    g.addColorStop(0, 'rgba(255, 252, 240, 0)');
    g.addColorStop(1, 'rgba(110, 150, 158, 0.16)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    this.drawEdge(cam, dropR);
    this.vignette();
  }

  private drawDepth(cam: BackdropCam, depth: readonly DepthSprite[]): void {
    const { ctx } = this;
    for (const d of depth) {
      const img = this.soft[d.img % this.soft.length];
      if (!img || d.alpha <= 0.01) continue;
      const hgt = d.size * cam.zoom;
      const wid = (hgt * img.width) / img.height;
      const x = this.sx(cam, d.x);
      const y = this.sy(cam, d.y);
      if (x + wid < 0 || x - wid > this.canvas.width || y + hgt < 0 || y - hgt > this.canvas.height) continue;
      ctx.save();
      ctx.globalAlpha = d.alpha;
      ctx.translate(x, y);
      ctx.rotate(d.angle);
      ctx.drawImage(img, -wid / 2, -hgt / 2, wid, hgt);
      ctx.restore();
    }
  }

  /**
   * A rain crest: tiles of the baked crest strip laid along its arc (a huge
   * circle, so a gentle curve on screen), each turned to the tangent with the
   * crest leading. Only tiles near the screen are drawn (one drawImage each,
   * canvas source on the fast path).
   */
  private drawCrest(cam: BackdropCam, c: CrestMark | null): void {
    if (!c || c.alpha <= 0.01) return;
    const { ctx, canvas } = this;
    const z = cam.zoom;
    const half = Math.hypot(canvas.width, canvas.height) / 2 / z; // world radius of the screen
    const dc = Math.hypot(cam.x - c.cx, cam.y - c.cy);
    if (Math.abs(dc - c.r) > half + c.band) return;
    const strip = this.crest;
    const s = (c.band * z) / CREST_STRIP.band; // strip px → device px
    const tileW = strip.width * s;
    const tileWorld = tileW / z;
    const phi0 = Math.atan2(cam.y - c.cy, cam.x - c.cx);
    const n = Math.ceil((half * 2) / tileWorld) + 1;
    ctx.save();
    ctx.globalAlpha = c.alpha;
    for (let k = -n; k <= n; k++) {
      // tiles sit at whole arc steps from a fixed angle, so they do not crawl as the camera moves
      const step = tileWorld / c.r;
      const phi = (Math.round(phi0 / step) + k) * step;
      const x = c.cx + Math.cos(phi) * c.r;
      const y = c.cy + Math.sin(phi) * c.r;
      if (Math.hypot(x - cam.x, y - cam.y) > half + tileWorld) continue;
      const th = phi + Math.PI / 2;
      const cos = Math.cos(th);
      const sin = Math.sin(th);
      ctx.setTransform(cos, sin, -sin, cos, this.sx(cam, x), this.sy(cam, y));
      ctx.drawImage(strip, -tileW / 2 - 0.5, -CREST_STRIP.crest * s, tileW + 1, strip.height * s);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.restore();
  }

  private drawEdge(cam: BackdropCam, dropR: number): void {
    drawMeniscus(this.ctx, this.edge, this.sx(cam, 0), this.sy(cam, 0), dropR * cam.zoom, cam.view * EDGE_SHARE * cam.zoom);
  }

  /** The microscope's lamp: corners of the view a shade darker. */
  private vignette(): void {
    const { ctx, canvas } = this;
    const { width: w, height: h } = canvas;
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.hypot(w, h) / 2);
    g.addColorStop(0, 'rgba(40, 36, 30, 0)');
    g.addColorStop(1, 'rgba(40, 36, 30, 0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}

/**
 * The meniscus round a circle (centre cx, cy, radius R, all px): thin slices
 * of the edge strip, each turned to the circle's tangent with the water side
 * inwards, so the drawn line bends with the drop. Off-canvas slices are skipped.
 */
export function drawMeniscus(ctx: CanvasRenderingContext2D, edge: CanvasImageSource & { readonly width: number; readonly height: number }, cx: number, cy: number, R: number, bandPx: number): void {
  const { width, height } = ctx.canvas;
  const sliceTarget = (bandPx / edge.height) * SLICE;
  const count = Math.max(24, Math.round((Math.PI * 2 * R) / Math.max(0.5, sliceTarget)));
  const dTheta = (Math.PI * 2) / count;
  const sliceW = dTheta * R;
  const perTile = Math.floor(edge.width / SLICE);
  const margin = bandPx + sliceW;
  for (let i = 0; i < count; i++) {
    const th = i * dTheta;
    const x = cx + Math.cos(th) * R;
    const y = cy + Math.sin(th) * R;
    if (x < -margin || x > width + margin || y < -margin || y > height + margin) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(th + Math.PI / 2);
    ctx.drawImage(edge, (i % perTile) * SLICE, 0, SLICE, edge.height, -sliceW / 2 - 0.6, -EDGE_LINE * bandPx, sliceW + 1.2, bandPx);
    ctx.restore();
  }
}
