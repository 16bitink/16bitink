import { baked } from '../canvasCache';
import { SHINE } from '../palette';
import { INK, Pen, type Pt } from '../pen';

/**
 * Rain art, baked once:
 * - the crest strip: one tile of the wave seen from above, the crest a
 *   bright foam line with an ink edge on top, the disturbed band trailing
 *   below it (wavy ink hairlines, a darker wash fading out). It repeats
 *   seamlessly along x; the backdrop lays tiles along the crest's arc.
 * - the shadow: a soft dark blob (the falling drop's shadow) the scene
 *   stretches over the impact side of the screen.
 * - the edge arrow: a pen-drawn ink arrow with a raindrop behind it.
 */
export const CREST_STRIP = { w: 1024, h: 320, crest: 52, band: 250 } as const;
export const RAIN_SHADOW_KEY = 'fx-rain-shadow';
export const RAIN_ARROW_KEY = 'fx-rain-arrow';
export const RAIN_ARROW = { w: 128, h: 96, tipX: 120 } as const;
const SHADOW_PX = 256;

/** A wavy line across the strip, periodic in x so tiles meet. */
function wave(y: number, amp: number, periods: number, phase: number, steps = 64): Pt[] {
  const { w } = CREST_STRIP;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const x = (i / steps) * w;
    return { x, y: y + Math.sin((x / w) * Math.PI * 2 * periods + phase) * amp + Math.sin((x / w) * Math.PI * 2 * (periods * 2 + 1) + phase * 1.7) * amp * 0.35 };
  });
}

export function crestCanvas(): HTMLCanvasElement {
  const { w, h, crest, band } = CREST_STRIP;
  return baked('fx-rain-crest', w, h, (ctx) => {
    const pen = new Pen(ctx, 9101, 0.15);
    // the disturbed band: a teal-grey wash darkest just behind the crest
    const g = ctx.createLinearGradient(0, crest - 10, 0, crest + band);
    g.addColorStop(0, 'rgba(40, 82, 94, 0.30)');
    g.addColorStop(0.35, 'rgba(46, 92, 104, 0.16)');
    g.addColorStop(1, 'rgba(46, 92, 104, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, crest - 6, w, band + 6);
    // a pale glint just ahead of the crest (the water heaped up)
    const lead = ctx.createLinearGradient(0, crest - 40, 0, crest);
    lead.addColorStop(0, 'rgba(255, 253, 246, 0)');
    lead.addColorStop(1, 'rgba(255, 253, 246, 0.45)');
    ctx.fillStyle = lead;
    ctx.fillRect(0, crest - 40, w, 40);
    // trailing ripples: hairlines that thin and fade with distance
    for (let k = 0; k < 7; k++) {
      const y = crest + 26 + k * 30 + k * k * 1.5;
      const fade = 1 - k / 7;
      pen.hair(wave(y, 5 + k * 1.2, 3 + (k % 3), k * 1.9), 2.2 * fade + 0.6, INK, 0.5 * fade);
      if (k < 4) pen.hair(wave(y - 6, 4, 3 + (k % 3), k * 1.9 + 0.3), 2.4 * fade, SHINE, 0.7 * fade);
    }
    // the crest: a thick foam line with an ink edge on its leading side
    const top = wave(crest, 4, 4, 0.6, 96);
    pen.stroke(top.map((p) => ({ x: p.x, y: p.y + 6 })), 11, SHINE, 0.95, false);
    pen.stroke(top, 4.2, INK, 0.9, false);
    pen.hair(top.map((p) => ({ x: p.x, y: p.y + 12 })), 1.6, INK, 0.45);
    // foam curls along the crest, spaced so the tile repeats
    const curls = 16;
    for (let i = 0; i < curls; i++) {
      const x = ((i + 0.5) / curls) * w;
      const y = top[Math.round((x / w) * 96)]!.y;
      const s = 9 + (i % 3) * 3;
      const curl = Array.from({ length: 9 }, (_, j) => {
        const a = Math.PI * 1.1 + (j / 8) * Math.PI * 1.3;
        return { x: x + Math.cos(a) * s, y: y + 10 + Math.sin(a) * s * 0.7 };
      });
      pen.hair(curl, 1.8, INK, 0.65);
      pen.dot(x + s * 0.9, y + 22, 2.4, SHINE, 0.9);
    }
  });
}

/** The falling drop's shadow: a soft round dark wash, no edge. */
export function shadowCanvas(): HTMLCanvasElement {
  return baked(RAIN_SHADOW_KEY, SHADOW_PX, SHADOW_PX, (ctx) => {
    const c = SHADOW_PX / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, 'rgba(22, 34, 44, 0.85)');
    g.addColorStop(0.55, 'rgba(22, 34, 44, 0.6)');
    g.addColorStop(0.8, 'rgba(22, 34, 44, 0.25)');
    g.addColorStop(1, 'rgba(22, 34, 44, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SHADOW_PX, SHADOW_PX);
  });
}

export const shadowScale = (px: number): number => px / SHADOW_PX;

/** Edge arrow pointing +x (tip at tipX, mid height) with a raindrop in its crook. */
export function rainArrowCanvas(): HTMLCanvasElement {
  const { w, h, tipX } = RAIN_ARROW;
  return baked(RAIN_ARROW_KEY, w, h, (ctx) => {
    const pen = new Pen(ctx, 9203, 0.5);
    const cy = h / 2;
    const head: Pt[] = [{ x: tipX - 34, y: cy - 26 }, { x: tipX, y: cy }, { x: tipX - 34, y: cy + 26 }, { x: tipX - 24, y: cy }];
    pen.fill(head, '#cfe6ea', 1);
    pen.closed(head, 3.2, INK);
    pen.stroke([{ x: tipX - 58, y: cy }, { x: tipX - 22, y: cy }], 4.5, INK, 1, false);
    // the raindrop: a teardrop with its point towards the arrow
    const drop: Pt[] = Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      const r = 15 * (1 - 0.55 * Math.max(0, Math.cos(a)) ** 3);
      return { x: 30 + Math.cos(a) * r * 1.25, y: cy + Math.sin(a) * r };
    });
    pen.fill(drop, '#9fd0dc', 1);
    pen.fill(drop.slice(13, 22), '#5b9eb0', 0.6);
    pen.closed(drop, 2.6, INK);
    pen.dot(24, cy - 5, 3.2, SHINE, 1);
  });
}
