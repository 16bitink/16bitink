import { INK, makeCanvas, Pen, type Pt } from '../../../src/art/pen';
import { BOIL_FRAMES } from '../../../src/art/textures';
import { createRng } from '../../../src/logic/rng';
import { resample, spline } from '../kraken/whale';

/**
 * The herring, painted in the short's pen and ink: a slim silver body, steel
 * blue along the back, rows of thin scales, a big eye, an upturned jaw, one
 * small fin on the back and a deeply forked tail. Drawn in local units, 1,000
 * long, nose at +x 500; baked at a few sizes for the school, plain and in
 * the shade of the ball's far side.
 */

const curve = (pts: readonly Pt[], step = 14): Pt[] => {
  const s = spline(pts, 10);
  let len = 0;
  for (let i = 1; i < s.length; i++) len += Math.hypot(s[i]!.x - s[i - 1]!.x, s[i]!.y - s[i - 1]!.y);
  return resample(s, Math.max(3, Math.round(len / step)));
};

const TOP = curve([{ x: 498, y: 4 }, { x: 440, y: -32 }, { x: 340, y: -72 }, { x: 180, y: -106 }, { x: 0, y: -112 }, { x: -180, y: -84 }, { x: -310, y: -44 }, { x: -372, y: -26 }]);
const BOTTOM = curve([{ x: 498, y: 4 }, { x: 488, y: 26 }, { x: 420, y: 62 }, { x: 300, y: 102 }, { x: 120, y: 128 }, { x: -60, y: 114 }, { x: -220, y: 70 }, { x: -320, y: 34 }, { x: -372, y: 24 }]);
const BODY: readonly Pt[] = [...TOP, ...[...BOTTOM].reverse()];
const TAIL: readonly Pt[] = [
  ...curve([{ x: -352, y: -24 }, { x: -420, y: -66 }, { x: -500, y: -142 }]), ...curve([{ x: -500, y: -142 }, { x: -462, y: -60 }, { x: -424, y: 0 }]).slice(1),
  ...curve([{ x: -424, y: 0 }, { x: -458, y: 66 }, { x: -492, y: 150 }]).slice(1), ...curve([{ x: -492, y: 150 }, { x: -420, y: 70 }, { x: -352, y: 22 }]).slice(1),
];
const DORSAL = curve([{ x: 60, y: -108 }, { x: 34, y: -176 }, { x: 10, y: -182 }, { x: -20, y: -138 }, { x: -70, y: -102 }]);
const PELVIC = curve([{ x: 20, y: 118 }, { x: -20, y: 162 }, { x: -44, y: 160 }, { x: -40, y: 112 }]);
const ANAL = curve([{ x: -180, y: 80 }, { x: -220, y: 112 }, { x: -300, y: 60 }, { x: -300, y: 40 }]);
const PECTORAL = curve([{ x: 262, y: 66 }, { x: 190, y: 104 }, { x: 118, y: 108 }, { x: 190, y: 74 }, { x: 262, y: 58 }]);
const EYE = { x: 392, y: -8, r: 34 } as const;

export interface HerringLook {
  /** 0 calm .. 1 horrified: the eye widens, the brow lifts, the mouth drops open. */
  readonly worry?: number;
}

function paintFin(pen: Pen, shape: readonly Pt[], ink: number): void {
  pen.fill(shape, '#fffaf0', 0.95);
  pen.fill(shape, '#8fa6b4', 0.75);
  pen.clipped(shape, () => {
    const c = shape[0]!;
    for (const p of shape.filter((_, i) => i % 2 === 0)) pen.hair([c, p], 1.6 * ink, INK, 0.35);
  });
  pen.stroke([...shape, shape[0]!], 4.5 * ink, INK, 1, false);
}

export function paintHerring(ctx: CanvasRenderingContext2D, seed: number, ink: number, look: HerringLook = {}): void {
  const pen = new Pen(ctx, seed, 1.4);
  const worry = look.worry ?? 0;
  for (const fin of [TAIL, DORSAL, PELVIC, ANAL]) paintFin(pen, fin, ink);
  pen.fill(BODY, '#fffaf0', 1);
  const g = ctx.createLinearGradient(0, -115, 0, 130);
  for (const [at, c] of [[0, '#17384f'], [0.2, '#2f6580'], [0.36, '#8fb4c2'], [0.5, '#dfe9ea'], [0.72, '#f4f5ef'], [1, '#aebcc2']] as const) g.addColorStop(at, c);
  pen.clipped(BODY, () => {
    ctx.fillStyle = g;
    ctx.fillRect(-520, -200, 1040, 400);
    // Scales, in rows of thin arcs, and the shading under the belly.
    if (ink < 3) {
      for (let row = -4; row <= 4; row++) {
        for (let x = 250; x > -350; x -= 27) {
          const y = row * 23 + ((x / 27) & 1 ? 6 : -6);
          pen.hair([{ x, y: y - 11 }, { x: x - 9, y }, { x, y: y + 11 }], 1.3 * ink, INK, 0.28);
        }
      }
      for (let r = 1; r <= 6; r++) pen.hair(BOTTOM.slice(4).map((p) => ({ x: p.x, y: p.y - r * 6 })), 1.4 * ink, INK, 0.42 - r * 0.06);
      const rng = createRng(808);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let i = 0; i < 34; i++) {
        ctx.beginPath();
        ctx.ellipse(260 - rng() * 560, -30 + rng() * 60, 10 + rng() * 16, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    pen.hair(TOP.map((p) => ({ x: p.x, y: p.y + 14 })), 5 * ink, '#cfe6ee', 0.45);
  });
  pen.hair(curve([{ x: 300, y: -72 }, { x: 266, y: -20 }, { x: 268, y: 40 }, { x: 306, y: 92 }]), 4 * ink, INK, 0.8);
  pen.hair(curve([{ x: 340, y: -46 }, { x: 320, y: 0 }, { x: 330, y: 64 }]), 2.4 * ink, INK, 0.5);
  pen.stroke(BODY, 6 * ink, INK, 1, true);
  paintFin(pen, PECTORAL, ink * 0.8);
  if (worry > 0.02) {
    // The mouth dropped open.
    const gape = curve([{ x: 500, y: 2 }, { x: 456, y: 14 }, { x: 430, y: 30 }, { x: 446, y: 30 + 32 * worry }, { x: 486, y: 28 + 50 * worry }], 6);
    pen.fill(gape, '#4a2430', 1);
    const jaw = curve([{ x: 430, y: 30 }, { x: 446, y: 30 + 32 * worry }, { x: 486, y: 28 + 50 * worry }, { x: 476, y: 44 + 54 * worry }, { x: 430, y: 44 + 40 * worry }, { x: 396, y: 66 }], 6);
    pen.fill(jaw, '#dfe9ea', 1);
    pen.stroke([...jaw, jaw[0]!], 5 * ink, INK, 1, false);
    pen.stroke(gape.slice(0, 8), 5 * ink, INK, 1, false);
  } else pen.stroke(curve([{ x: 500, y: 6 }, { x: 470, y: 22 }, { x: 440, y: 30 }]), 4 * ink, INK, 1, false);
  const r = EYE.r * (1 + 0.45 * worry);
  const ring = Array.from({ length: 22 }, (_, i) => ({ x: EYE.x + r * Math.cos((i / 22) * 6.283), y: EYE.y + r * Math.sin((i / 22) * 6.283) }));
  pen.fill(ring, '#f3ecd2', 1);
  pen.fill(ring, '#d8c37c', 0.45);
  pen.stroke([...ring, ring[0]!], 4.5 * ink, INK, 1, false);
  pen.dot(EYE.x + 5, EYE.y, r * (0.58 - 0.2 * worry), '#0b0c12');
  pen.dot(EYE.x + 5 + r * 0.16, EYE.y - r * 0.2, r * 0.16, '#ffffff');
}

const HALF_H = 195;
const SIZES = [90, 190, 420, 1000] as const;
interface Baked { readonly plain: readonly HTMLCanvasElement[]; readonly shade: readonly HTMLCanvasElement[] }
let baked: readonly Baked[] | null = null;
let horrified: readonly HTMLCanvasElement[] | null = null;

function bake(len: number, f: number, look: HerringLook = {}, shade = false): HTMLCanvasElement {
  const k = len / 1000;
  const { canvas, ctx } = makeCanvas(Math.ceil(1040 * k), Math.ceil(HALF_H * 2 * k));
  ctx.scale(k, k);
  ctx.translate(520, HALF_H);
  paintHerring(ctx, 3301 + f * 977, len >= 1000 ? 1 : Math.min(4.2, Math.max(1.2, 380 / len)), look);
  if (shade) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(14,52,92,0.55)';
    ctx.fillRect(-520, -HALF_H, 1040, HALF_H * 2);
  }
  return canvas;
}

export function prepareHerring(): void {
  if (baked) return;
  const frames = Array.from({ length: BOIL_FRAMES }, (_, f) => f);
  baked = SIZES.map((len) => ({ plain: frames.map((f) => bake(len, f)), shade: frames.map((f) => bake(len, f, {}, true)) }));
  horrified = frames.map((f) => bake(1000, f, { worry: 1 }));
}

export interface HerringAt extends Pt {
  readonly length: number;
  readonly angle?: number;
  /** Across the body: negative heads left, under 1 is turned away. */
  readonly squeeze?: number;
  readonly shade?: boolean;
  readonly worried?: boolean;
  readonly alpha?: number;
}

export function drawHerring(ctx: CanvasRenderingContext2D, p: HerringAt, boil: number): void {
  prepareHerring();
  const at = SIZES.findIndex((s) => s >= p.length);
  const set = baked![at < 0 ? SIZES.length - 1 : at]!;
  const sheet = p.worried ? horrified! : p.shade ? set.shade : set.plain;
  const c = sheet[((boil % BOIL_FRAMES) + BOIL_FRAMES) % BOIL_FRAMES]!;
  const k = p.length / 1000;
  ctx.save();
  if (p.alpha !== undefined) ctx.globalAlpha *= p.alpha;
  ctx.translate(p.x, p.y);
  ctx.scale(Math.sign(p.squeeze ?? 1) || 1, 1);
  ctx.rotate(p.angle ?? 0);
  ctx.scale(Math.abs(p.squeeze ?? 1), 1);
  ctx.drawImage(c, -520 * k, -HALF_H * k, 1040 * k, HALF_H * 2 * k);
  ctx.restore();
}

/**
 * One big herring with its body bent, `bend` radians nose to tail (+ curls the head up and back): the baked drawing laid
 * slice by slice along the curve of its spine. Pinned at the middle of the body.
 */
export function drawBentHerring(ctx: CanvasRenderingContext2D, p: HerringAt & { readonly bend: number }, boil: number): void {
  prepareHerring();
  const c = (p.worried ? horrified! : baked![SIZES.length - 1]!.plain)[boil % BOIL_FRAMES]!;
  const k = p.length / 1000;
  const step = 8;
  // The spine: the front bends hardest; angles from the middle outwards.
  const angleAt = (x: number): number => -p.bend * (x > 0 ? 0.62 * (x / 500) ** 1.3 : 0.38 * (x / 500));
  const spine = (x: number): Pt => {
    let px = 0;
    let py = 0;
    const n = Math.ceil(Math.abs(x) / step);
    const d = n ? x / n : 0;
    for (let i = 0; i < n; i++) {
      const a = angleAt((i + 0.5) * d);
      px += d * Math.cos(a);
      py += d * Math.sin(a);
    }
    return { x: px, y: py };
  };
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(k * (p.squeeze ?? 1), k);
  ctx.rotate(p.angle ?? 0);
  for (let sx = 0; sx < c.width; sx += step) {
    const w = Math.min(step + 2, c.width - sx);
    const x = sx - 520;
    const at = spine(x);
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(angleAt(x));
    ctx.drawImage(c, sx, 0, w, c.height, 0, -HALF_H, w, c.height);
    ctx.restore();
  }
  ctx.restore();
}

/** A ball of herring round (x, y), `r` across half: each fish circles its own ring, those behind in the shade. `half` picks the far or near side. */
export function drawBall(
  ctx: CanvasRenderingContext2D, b: { x: number; y: number; r: number; tall?: number; fish: number; count: number; turn: number }, boil: number, half: 'far' | 'near',
): void {
  const rng = createRng(20261226);
  for (let i = 0; i < b.count; i++) {
    const v = 1 - (2 * (i + 0.5)) / b.count;
    const shell = 0.35 + 0.65 * Math.cbrt(rng());
    const speed = 0.8 + 0.5 * rng();
    const wob = rng() * 6.28;
    const a = i * 2.39996 + b.turn * speed;
    const near = Math.sin(a) > 0;
    if (near !== (half === 'near')) continue;
    const flat = Math.sqrt(1 - v * v) * shell;
    const vx = -Math.sin(a);
    drawHerring(ctx, {
      x: b.x + b.r * flat * Math.cos(a), y: b.y + b.r * (b.tall ?? 0.9) * v * shell + b.r * 0.12 * Math.sin(a) + 5 * Math.sin(b.turn * 3 + wob),
      length: b.fish * (near ? 1.1 : 0.85), angle: 0.42 * Math.sin(wob + b.turn * 0.6), squeeze: Math.sign(vx) * Math.max(0.35, Math.abs(vx)), shade: !near,
    }, boil + i);
  }
}
