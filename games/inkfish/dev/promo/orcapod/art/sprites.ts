/**
 * The painted orcas of "Your Life as Every Rank in an Orca Pod": PNGs in
 * art/cut/<id>.png, transparent, facing RIGHT. These are the only orca art in
 * the video (nothing orca-shaped is code-drawn). Every one is placed by the
 * middle of its opaque box and its length on screen (snout to fluke tips),
 * and never sits still: a slow swim bob, a tail flex on the rear third (the
 * PNG drawn in thin vertical strips, each strip lifted on a travelling sine
 * that grows toward the flukes) and a gentle pitch.
 *
 * FEATURES are measured off the PNGs (fractions of the opaque box, facing
 * right): where the fin tip, the head, the saddle and the belly are, so
 * arrows, crowns, rulers and salmon hats land on the painting.
 */

export const ORCA_IDS = ['newborn', 'juvenile', 'sprouter', 'mother', 'bull', 'grandma', 'pair', 'salmon', 'pilot', 'falsekiller', 'narwhal', 'beluga'] as const;
export type OrcaId = (typeof ORCA_IDS)[number];

const PNGS = import.meta.glob('./cut/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

interface Loaded {
  readonly img: HTMLImageElement;
  readonly box: Box;
}

/** Feature points as fractions of the opaque box (facing right; y 0 = top of the fin). */
interface Features {
  /** Fin tip. */
  readonly fin: readonly [number, number];
  /** Where the fin meets the back (its base, at the fin's x). */
  readonly finBase: number;
  /** Top of the head, just behind the eye. */
  readonly head: readonly [number, number];
  readonly eyePatch: readonly [number, number];
  readonly saddle: readonly [number, number];
  readonly belly: readonly [number, number];
}

const F = (fin: number, finBase: number, head: readonly [number, number], eyePatch: readonly [number, number], saddle: readonly [number, number], belly: readonly [number, number]): Features => ({
  fin: [fin, 0], finBase, head, eyePatch, saddle, belly,
});

export const FEATURES: Readonly<Record<OrcaId, Features>> = {
  newborn: F(0.49, 0.2, [0.84, 0.22], [0.86, 0.42], [0.4, 0.32], [0.52, 0.72]),
  juvenile: F(0.49, 0.28, [0.84, 0.3], [0.85, 0.46], [0.4, 0.36], [0.53, 0.73]),
  sprouter: F(0.47, 0.38, [0.84, 0.42], [0.85, 0.52], [0.38, 0.46], [0.51, 0.66]),
  mother: F(0.46, 0.36, [0.84, 0.4], [0.85, 0.52], [0.38, 0.44], [0.51, 0.64]),
  bull: F(0.49, 0.47, [0.84, 0.5], [0.84, 0.6], [0.38, 0.52], [0.53, 0.72]),
  grandma: F(0.47, 0.34, [0.84, 0.36], [0.85, 0.5], [0.38, 0.42], [0.53, 0.6]),
  pair: F(0.45, 0.3, [0.84, 0.34], [0.85, 0.48], [0.37, 0.4], [0.54, 0.7]),
  salmon: F(0.47, 0.2, [0.84, 0.3], [0.84, 0.4], [0.4, 0.3], [0.58, 0.63]),
  // the menopause comparison's other toothed whales (art/raw/sheet-b.png): only placed, never pinned to
  pilot: F(0.42, 0.25, [0.9, 0.3], [0.9, 0.4], [0.4, 0.3], [0.55, 0.75]),
  falsekiller: F(0.42, 0.25, [0.9, 0.3], [0.9, 0.4], [0.4, 0.3], [0.55, 0.75]),
  narwhal: F(0.4, 0.1, [0.7, 0.3], [0.7, 0.4], [0.4, 0.3], [0.5, 0.75]),
  beluga: F(0.4, 0.1, [0.9, 0.3], [0.9, 0.4], [0.4, 0.3], [0.55, 0.75]),
};

/** Lengths in feet the video draws each at (script.md's line-up). */
export const FEET: Readonly<Record<OrcaId, number>> = { newborn: 7, juvenile: 12, sprouter: 17, mother: 21, bull: 24, grandma: 21, pair: 21, salmon: 3, pilot: 18, falsekiller: 18, narwhal: 21, beluga: 14 };

const loaded: Partial<Record<OrcaId, Loaded>> = {};

function opaqueBox(img: HTMLImageElement): Box {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const { data, width, height } = g.getImageData(0, 0, c.width, c.height);
  let x0 = width, y0 = height, x1 = 0, y1 = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3]! < 128) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 <= x0 || y1 <= y0) throw new Error(`orcapod: ${img.src} has no opaque pixels`);
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Loads every PNG once (throws if one is missing: there are no stand-ins for the painted orcas). */
export async function prepareOrcas(): Promise<void> {
  await Promise.all(ORCA_IDS.map(async (id) => {
    if (loaded[id]) return;
    const url = PNGS[`./cut/${id}.png`];
    if (!url) throw new Error(`orcapod: art/cut/${id}.png is missing`);
    const img = new Image();
    img.src = url;
    await img.decode();
    loaded[id] = { img, box: opaqueBox(img) };
  }));
}

function get(id: OrcaId): Loaded {
  const l = loaded[id];
  if (!l) throw new Error(`orcapod: ${id} not loaded (call prepareOrcas first)`);
  return l;
}

/** Height over length of the opaque box (fin tip to lowest flipper). */
export const aspect = (id: OrcaId): number => get(id).box.h / get(id).box.w;

export interface Pose {
  /** Middle of the opaque box on screen. */
  readonly x: number;
  readonly y: number;
  /** Length on screen, px. */
  readonly len: number;
  readonly t: number;
  /** 1 faces right (the PNG's way), -1 left. */
  readonly face?: 1 | -1;
  readonly alpha?: number;
  /** Extra pitch, radians, nose up positive. */
  readonly tilt?: number;
  /** Swim strength 0..1.5 (0 = drifting, still breathing). */
  readonly swim?: number;
  /** Phase offset so a group doesn't move in lockstep. */
  readonly seed?: number;
  /** A flat colour over the painting (the locked "?" slot, the ghost). */
  readonly flat?: string;
}

const STRIPS = 30;
/** Where the flex starts, from the flukes (fraction of the length). */
const REAR = 0.42;
const scratch = (): CanvasRenderingContext2D => {
  scratchCtx ??= Object.assign(document.createElement('canvas'), { width: 2600, height: 2000 }).getContext('2d')!;
  return scratchCtx;
};
let scratchCtx: CanvasRenderingContext2D | null = null;

/** The swim offsets (bob px, pitch rad) at t, shared so props can ride along. */
export function swimOf(p: Pose): { readonly dy: number; readonly rot: number } {
  const s = p.swim ?? 1;
  const ph = p.t * 1.15 + (p.seed ?? 0);
  return { dy: p.len * (0.010 + 0.006 * s) * Math.sin(ph), rot: (p.tilt ?? 0) + 0.018 * Math.sin(ph + 1.1) * (0.5 + s * 0.5) };
}

function paint(ctx: CanvasRenderingContext2D, l: Loaded, p: Pose): void {
  const { img, box } = l;
  const s = p.swim ?? 1;
  const beat = p.t * (2.2 + 0.8 * s) + (p.seed ?? 0) * 1.7;
  const amp = (0.022 + 0.02 * s) * box.h;
  const sw = box.w / STRIPS;
  // The front (no flex) in one piece, so no strip seams show on the body.
  const rearStrips = Math.ceil(REAR * STRIPS);
  const fx = box.x + rearStrips * sw;
  ctx.drawImage(img, fx, box.y, box.x + box.w - fx, box.h, fx - box.x - box.w / 2, -box.h / 2, box.x + box.w - fx, box.h);
  // The rear in thin strips, each 2 px wider than its slot and drawn over the one behind it, so the joins stay solid.
  for (let i = rearStrips - 1; i >= 0; i--) {
    const u = (i + 0.5) / STRIPS;
    const rear = (REAR - u) / REAR;
    const dy = amp * rear * rear * Math.sin(beat - rear * 2.2);
    const sx = box.x + i * sw;
    ctx.drawImage(img, sx, box.y, sw + 2, box.h, sx - box.x - box.w / 2, -box.h / 2 + dy, sw + 2, box.h);
  }
}

/** Draws one painted orca (or the salmon), alive. */
export function drawOrca(ctx: CanvasRenderingContext2D, id: OrcaId, p: Pose): void {
  const alpha = p.alpha ?? 1;
  if (alpha <= 0 || p.len < 2) return;
  const l = get(id);
  const k = p.len / l.box.w;
  const { dy, rot } = swimOf(p);
  const face = p.face ?? 1;
  if (!p.flat) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(p.x, p.y + dy);
    ctx.rotate(face * -rot);
    ctx.scale(face * k, k);
    paint(ctx, l, p);
    ctx.restore();
    return;
  }
  // Flat: paint on the scratch canvas, flood it with the colour, then stamp it.
  const g = scratch();
  const wPx = Math.ceil(p.len * 1.1) + 20;
  const hPx = Math.ceil(p.len * aspect(id) * 1.2) + 20;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, wPx, hPx);
  g.save();
  g.translate(wPx / 2, hPx / 2);
  g.scale(face * k, k);
  paint(g, l, p);
  g.restore();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = p.flat;
  g.fillRect(0, 0, wPx, hPx);
  g.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(p.x, p.y + dy);
  ctx.rotate(face * -rot);
  ctx.drawImage(g.canvas, 0, 0, wPx, hPx, -wPx / 2, -hPx / 2, wPx, hPx);
  ctx.restore();
}

/** A feature point on screen for a pose (follows facing and the bob; ignores the small pitch). */
export function featureAt(id: OrcaId, p: Pose, f: readonly [number, number]): { readonly x: number; readonly y: number } {
  const h = p.len * aspect(id);
  const face = p.face ?? 1;
  const { dy } = swimOf(p);
  return { x: p.x + face * (f[0] - 0.5) * p.len, y: p.y + dy + (f[1] - 0.5) * h };
}

/** The y of the middle that puts the box's bottom on `ground`. */
export const onGround = (id: OrcaId, len: number, ground: number): number => ground - (len * aspect(id)) / 2;

/** The fin's height on screen (tip to base) for a length. */
export const finHeight = (id: OrcaId, len: number): number => FEATURES[id].finBase * aspect(id) * len;
