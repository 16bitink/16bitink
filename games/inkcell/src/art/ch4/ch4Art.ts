import { baked } from '../canvasCache';
import { SHINE } from '../palette';
import { ellipse, INK, makeCanvas, Pen, type Pt } from '../pen';

/**
 * Chapter 4 (Winter Pond) things drawn with the Pen: the light shaft's
 * beams (soft warm rays, baked on black for ADD blending), ice crystal
 * lengths (faceted hexagonal prisms with a pointed tip and dendrite side
 * spurs), the frieze of crystals along the frozen rim, snow algae (rosy
 * cysts in a jelly coat), and the rolling ice bubble (a glass sphere whose
 * trapped bubbles turn with it under a fixed shine).
 */
export const BEAM = { px: 256 } as const;
export const CRYSTAL = { len: 256, dia: 64, tip: 96 } as const;
export const SNOW = { px: 112, r: 34, frames: 3 } as const;
export const ICEBALL = { px: 256, r: 108, frames: 3 } as const;
export const FRIEZE = { w: 256, h: 176 } as const;

export const BEAM_KEY = 'ch4-beam';
export const POOL_KEY = 'ch4-pool';
export const CRYSTAL_KEY = 'ch4-crystal';
export const CRYSTAL_TIP_KEY = 'ch4-crystal-tip';
export const SPUR_KEY = 'ch4-spur';
export const FRIEZE_KEYS = ['ch4-frieze-0', 'ch4-frieze-1', 'ch4-frieze-2'] as const;
export const snowKey = (f: number): string => `ch4-snow-${f % SNOW.frames}`;
export const iceBallKey = (f: number): string => `ch4-iceball-${f % ICEBALL.frames}`;
export const ICEBALL_SHINE_KEY = 'ch4-iceball-shine';

const ICE = { wash: '#e6f2f8', mid: '#bcd8e8', deep: '#5f87a6', glint: '#ffffff' };
const SNOWC = { wash: '#e27c6c', deep: '#8f3a3c', jelly: '#f6d6d0' };

function hash(n: number): () => number {
  let h = (n * 2654435761) >>> 0;
  return () => {
    h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    return (h % 10000) / 10000;
  };
}

/**
 * A shaft seen from above: warm rays slanting across a soft pool of light,
 * as translucent cream (normal blending: it lightens the cold water and
 * whatever swims in it). Fades to nothing at the rim.
 */
export function beamCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(BEAM.px, BEAM.px);
  const h = BEAM.px / 2;
  const pool = ctx.createRadialGradient(h, h, 0, h, h, h);
  pool.addColorStop(0, 'rgba(255, 238, 200, 0.5)');
  pool.addColorStop(0.6, 'rgba(255, 230, 186, 0.28)');
  pool.addColorStop(1, 'rgba(255, 230, 186, 0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, BEAM.px, BEAM.px);
  const rnd = hash(77);
  ctx.translate(h, h);
  ctx.rotate(-0.62);
  for (let i = 0; i < 9; i++) {
    const x = (rnd() - 0.5) * BEAM.px * 0.8;
    const w = 6 + rnd() * 18;
    const a = 0.25 + rnd() * 0.35;
    const g = ctx.createLinearGradient(0, -h, 0, h);
    g.addColorStop(0, 'rgba(255, 246, 222, 0)');
    g.addColorStop(0.35, `rgba(255, 246, 222, ${a})`);
    g.addColorStop(0.65, `rgba(255, 246, 222, ${a})`);
    g.addColorStop(1, 'rgba(255, 246, 222, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - w / 2, -h, w, BEAM.px);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'destination-in';
  const rim = ctx.createRadialGradient(h, h, h * 0.4, h, h, h);
  rim.addColorStop(0, 'rgba(0,0,0,1)');
  rim.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, BEAM.px, BEAM.px);
  return canvas;
}

/** The shaft's warm pool on the water: a soft amber disc (normal blending). */
export function poolCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(BEAM.px, BEAM.px);
  const h = BEAM.px / 2;
  const g = ctx.createRadialGradient(h, h, 0, h, h, h);
  g.addColorStop(0, 'rgba(255, 222, 160, 0.42)');
  g.addColorStop(0.55, 'rgba(250, 210, 140, 0.26)');
  g.addColorStop(0.85, 'rgba(246, 200, 130, 0.08)');
  g.addColorStop(1, 'rgba(246, 200, 130, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, BEAM.px, BEAM.px);
  return canvas;
}

/** A faceted prism outline, `len` long and `dia` thick, along +x from x0. */
function prism(x0: number, len: number, cy: number, dia: number, bevel: number): Pt[] {
  return [
    { x: x0, y: cy }, { x: x0 + bevel, y: cy - dia / 2 }, { x: x0 + len - bevel, y: cy - dia / 2 },
    { x: x0 + len, y: cy }, { x: x0 + len - bevel, y: cy + dia / 2 }, { x: x0 + bevel, y: cy + dia / 2 },
  ];
}

function shadeIce(pen: Pen, outline: readonly Pt[], x0: number, x1: number, cy: number, dia: number, seed: number): void {
  pen.fill(outline, ICE.wash, 0.92);
  pen.clipped(outline, () => {
    // the top facet lit, the bottom one in shade, a mid ridge
    pen.fill([{ x: x0, y: cy - dia }, { x: x1, y: cy - dia }, { x: x1, y: cy - dia * 0.18 }, { x: x0, y: cy - dia * 0.18 }], ICE.glint, 0.55);
    pen.fill([{ x: x0, y: cy + dia * 0.16 }, { x: x1, y: cy + dia * 0.16 }, { x: x1, y: cy + dia }, { x: x0, y: cy + dia }], ICE.mid, 0.75);
    pen.stipple(outline, 260, (_x, y) => Math.max(0, (y - cy) / dia + 0.25), 0.7, ICE.deep);
    pen.hair([{ x: x0, y: cy - dia * 0.17 }, { x: x1, y: cy - dia * 0.17 }], 1.4, ICE.deep, 0.5);
    pen.hair([{ x: x0, y: cy + dia * 0.16 }, { x: x1, y: cy + dia * 0.16 }], 1.2, ICE.deep, 0.45);
    const rnd = hash(seed);
    for (let i = 0; i < 3; i++) {
      const x = x0 + (x1 - x0) * (0.15 + rnd() * 0.7);
      pen.hair([{ x, y: cy - dia * 0.4 }, { x: x + dia * 0.25, y: cy }, { x: x + dia * 0.1, y: cy + dia * 0.3 }], 1, INK, 0.3);
    }
    pen.hair([{ x: x0 + dia * 0.4, y: cy - dia * 0.3 }, { x: x1 - dia * 0.4, y: cy - dia * 0.3 }], 2.4, SHINE, 0.85);
  });
}

/** One length of ice crystal (CRYSTAL.len × dia), stretched by the scene along a segment. */
export function crystalCanvas(): HTMLCanvasElement {
  const { len, dia } = CRYSTAL;
  return baked(CRYSTAL_KEY, len, dia + 8, (ctx) => {
    const cy = (dia + 8) / 2;
    const pen = new Pen(ctx, 9101, 0.5);
    const out = prism(0, len, cy, dia * 0.9, 6);
    shadeIce(pen, out, 0, len, cy, dia * 0.9, 31);
    // top and bottom edges only (the ends overlap the next length)
    pen.hair([out[1]!, out[2]!], 3, INK, 0.95);
    pen.hair([out[5]!, out[4]!], 3, INK, 0.95);
  });
}

/** The growing tip: a pointed hexagonal end, origin at its base (x 0). */
export function crystalTipCanvas(): HTMLCanvasElement {
  const { tip, dia } = CRYSTAL;
  return baked(CRYSTAL_TIP_KEY, tip, dia + 8, (ctx) => {
    const cy = (dia + 8) / 2;
    const pen = new Pen(ctx, 9203, 0.5);
    const d = dia * 0.9;
    const out: Pt[] = [{ x: 0, y: cy - d / 2 }, { x: tip * 0.45, y: cy - d / 2 }, { x: tip - 3, y: cy }, { x: tip * 0.45, y: cy + d / 2 }, { x: 0, y: cy + d / 2 }];
    shadeIce(pen, out, 0, tip, cy, d, 57);
    pen.hair([{ x: tip * 0.45, y: cy - d / 2 }, { x: tip * 0.62, y: cy - d * 0.05 }, { x: tip - 3, y: cy }], 1.2, ICE.deep, 0.6);
    pen.hair([out[0]!, out[1]!, out[2]!, out[3]!, out[4]!], 3, INK, 0.95);
  });
}

/** A dendrite spur (a small side crystal), origin at its root on the left. */
export function spurCanvas(): HTMLCanvasElement {
  return baked(SPUR_KEY, 96, 40, (ctx) => {
    const pen = new Pen(ctx, 9307, 0.5);
    const out: Pt[] = [{ x: 0, y: 12 }, { x: 60, y: 12 }, { x: 93, y: 20 }, { x: 60, y: 28 }, { x: 0, y: 28 }];
    shadeIce(pen, out, 0, 96, 20, 16, 71);
    pen.closed(out, 2.4, INK);
  });
}

/** A cluster of crystals on the frozen rim, growing up (inwards) from the bottom centre. */
export function friezeCanvas(v: number): HTMLCanvasElement {
  const { w, h } = FRIEZE;
  return baked(FRIEZE_KEYS[v % 3]!, w, h, (ctx) => {
    const pen = new Pen(ctx, 9400 + v * 61, 0.5);
    const rnd = hash(500 + v * 13);
    const n = 5 + (v % 2);
    const blades = Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + ((i + 0.5) / n - 0.5) * 2.1 + (rnd() - 0.5) * 0.25;
      const l = h * (0.45 + rnd() * 0.5) * (1 - Math.abs((i + 0.5) / n - 0.5) * 0.8);
      return { a, l, d: 14 + rnd() * 10, x: w / 2 + ((i + 0.5) / n - 0.5) * w * 0.5 };
    }).sort((p, q) => q.l - p.l);
    for (const b of blades) {
      ctx.save();
      ctx.translate(b.x, h - 4);
      ctx.rotate(b.a);
      const out: Pt[] = [{ x: 0, y: -b.d / 2 }, { x: b.l * 0.78, y: -b.d / 2 }, { x: b.l, y: 0 }, { x: b.l * 0.78, y: b.d / 2 }, { x: 0, y: b.d / 2 }];
      shadeIce(pen, out, 0, b.l, 0, b.d, Math.round(b.l));
      pen.closed(out, 2.2, INK);
      ctx.restore();
    }
    // frost crust at the foot
    const foot = ellipse(w / 2, h - 4, w * 0.36, 12, 20);
    pen.fill(foot, ICE.mid, 0.9);
    pen.stipple(foot, 160, () => 0.6, 0.8, ICE.deep);
    pen.closed(foot.filter((p) => p.y < h - 4), 2, INK);
  });
}

/** Snow algae: a rosy cyst (Chlamydomonas nivalis) in a pale jelly coat. */
export function snowCanvas(f: number): HTMLCanvasElement {
  return baked(snowKey(f), SNOW.px, SNOW.px, (ctx) => {
    const c = SNOW.px / 2;
    const pen = new Pen(ctx, 9500 + f * 977, 0.8);
    const jelly = ellipse(c, c, SNOW.r * 1.45, SNOW.r * 1.4, 28);
    pen.fill(jelly, SNOWC.jelly, 0.45);
    pen.hair([...jelly, jelly[0]!], 1.2, SNOWC.deep, 0.35);
    const body = ellipse(c, c, SNOW.r, SNOW.r * 0.94, 26);
    pen.fill(body, SNOWC.wash, 1);
    pen.stipple(body, 240, (x, y) => Math.max(0.05, ((x - c) + (y - c)) / (SNOW.r * 2) + 0.4), 0.8, SNOWC.deep);
    pen.dot(c + 4, c + 3, SNOW.r * 0.32, '#b44f4c', 0.55);
    pen.dot(c - SNOW.r * 0.4, c - SNOW.r * 0.38, 4, SHINE, 0.95);
    pen.closed(body, 2.6, INK);
  });
}

/** The ice bubble's body (turns with RockView.spin): glass, a cold rim and trapped air. */
export function iceBallCanvas(f: number): HTMLCanvasElement {
  return baked(iceBallKey(f), ICEBALL.px, ICEBALL.px, (ctx) => {
    const c = ICEBALL.px / 2;
    const R = ICEBALL.r;
    const pen = new Pen(ctx, 9600 + f * 977, 0.6);
    const g = ctx.createRadialGradient(c - R * 0.2, c - R * 0.2, R * 0.2, c, c, R);
    g.addColorStop(0, 'rgba(236,246,252,0.55)');
    g.addColorStop(0.75, 'rgba(196,222,238,0.72)');
    g.addColorStop(1, 'rgba(120,160,192,0.9)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, R, 0, Math.PI * 2);
    ctx.fill();
    const shape = ellipse(c, c, R, R, 40);
    const rnd = hash(41);
    pen.clipped(shape, () => {
      // trapped air: small bubbles in a drifting string
      for (let i = 0; i < 11; i++) {
        const a = rnd() * Math.PI * 2;
        const d = Math.sqrt(rnd()) * R * 0.75;
        const r = 3 + rnd() * 9;
        const x = c + Math.cos(a) * d;
        const y = c + Math.sin(a) * d;
        pen.circle(x, y, r, 1.4, ICE.deep);
        pen.dot(x - r * 0.35, y - r * 0.35, Math.max(1, r * 0.25), SHINE, 0.9);
      }
      // a frost fracture plane
      pen.hair([{ x: c - R * 0.7, y: c + R * 0.2 }, { x: c - R * 0.1, y: c + R * 0.05 }, { x: c + R * 0.25, y: c + R * 0.35 }, { x: c + R * 0.75, y: c + R * 0.3 }], 1.2, '#ffffff', 0.8);
      pen.stipple(shape, 500, (x, y) => Math.max(0, Math.hypot(x - c, y - c) / R - 0.62) * 2.2, 0.7, ICE.deep);
    });
    pen.closed(shape, 3.2, INK);
  });
}

/** The ice bubble's fixed shine (does not turn): a crescent highlight and a rim glint. */
export function iceBallShineCanvas(): HTMLCanvasElement {
  return baked(ICEBALL_SHINE_KEY, ICEBALL.px, ICEBALL.px, (ctx) => {
    const c = ICEBALL.px / 2;
    const R = ICEBALL.r;
    const pen = new Pen(ctx, 9700, 0.4);
    const arc = Array.from({ length: 14 }, (_, i) => {
      const a = Math.PI * (1.05 + 0.45 * (i / 13));
      return { x: c + Math.cos(a) * R * 0.78, y: c + Math.sin(a) * R * 0.78 };
    });
    pen.hair(arc, 9, SHINE, 0.75);
    pen.dot(c - R * 0.45, c - R * 0.5, 7, SHINE, 1);
    const low = Array.from({ length: 10 }, (_, i) => {
      const a = Math.PI * (0.15 + 0.4 * (i / 9));
      return { x: c + Math.cos(a) * R * 0.86, y: c + Math.sin(a) * R * 0.86 };
    });
    pen.hair(low, 3, SHINE, 0.55);
  });
}

/** Every chapter 4 bake, as [key, maker]. */
export function ch4Bakes(): readonly (readonly [string, () => HTMLCanvasElement])[] {
  return [
    [BEAM_KEY, beamCanvas], [POOL_KEY, poolCanvas], [CRYSTAL_KEY, crystalCanvas], [CRYSTAL_TIP_KEY, crystalTipCanvas], [SPUR_KEY, spurCanvas],
    ...FRIEZE_KEYS.map((k, i) => [k, () => friezeCanvas(i)] as const),
    ...Array.from({ length: SNOW.frames }, (_, f) => [snowKey(f), () => snowCanvas(f)] as const),
    ...Array.from({ length: ICEBALL.frames }, (_, f) => [iceBallKey(f), () => iceBallCanvas(f)] as const),
    [ICEBALL_SHINE_KEY, iceBallShineCanvas],
  ];
}
