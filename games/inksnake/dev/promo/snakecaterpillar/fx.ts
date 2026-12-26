import type { Draw } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { CAPTION_FONT } from '../captions';
import { ramp, VIDEO } from '../short';
import { AT, BONK, CUT, FREEZE, shadowAt, wrap } from './story';

/** The things laid over the picture: the FAKE tag, the ring round the hind legs, the shadow, the bonk, the fangs that are not there. */

const INK = '#1a130d';

function lettering(ctx: CanvasRenderingContext2D, text: string, size: number, fill: string, edge: string, width: number): void {
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = edge;
  ctx.lineWidth = width;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
}

/** How far the tag has slapped on: over-size, then on, then it springs off again with the next words. */
export const tagAt = (time: number): { readonly on: number; readonly off: number } => {
  const t = wrap(time);
  return { on: ramp(t, AT.fake - 0.03, AT.fake + 0.09), off: ramp(t, 4.34, 4.6) };
};

/** A paper tag slapped on beside the false eye, its string still swinging. */
export function fakeTag(d: Draw, time: number, eye: Pt): void {
  const { on, off } = tagAt(time);
  if (on <= 0 || off >= 1) return;
  const { ctx } = d.pen;
  const t = wrap(time) - AT.fake;
  const wobble = 0.13 * Math.exp(-6 * Math.max(0, t)) * Math.sin(t * 34);
  ctx.save();
  ctx.translate(Math.min(770, eye.x + 235) + off * 420, eye.y - 235 - off * 260 + off * off * 500);
  ctx.rotate(-0.12 + wobble + off * 1.9);
  const k = 2.1 - 1.1 * on;
  ctx.scale(k, k);
  ctx.globalAlpha = Math.min(1, on * 2);
  const w = 205;
  const h = 92;
  const shape: Pt[] = [{ x: -w + 46, y: -h }, { x: w, y: -h + 5 }, { x: w - 4, y: h }, { x: -w + 46, y: h - 3 }, { x: -w - 24, y: 14 }];
  d.pen.fill(shape.map((p) => ({ x: p.x + 12, y: p.y + 16 })), '#0a1410', 0.38);
  d.pen.fill(shape, '#fbf0cf', 1);
  shape.forEach((p, i) => d.pen.stroke([p, shape[(i + 1) % shape.length]!], 8, INK, 1, false));
  const inner = shape.map((p) => ({ x: p.x * 0.92 + 4, y: p.y * 0.84 }));
  inner.forEach((p, i) => d.pen.stroke([p, inner[(i + 1) % inner.length]!], 4, '#c2371f', 0.9, false));
  d.pen.dot(-w + 30, 10, 13, INK);
  ctx.translate(26, 6);
  lettering(ctx, 'FAKE', 154, '#c9301a', '#fbf0cf', 2);
  ctx.restore();
  if (off > 0) return;
  // Its string, tied round the "eye".
  d.pen.stroke([{ x: eye.x + 90, y: eye.y - 80 }, { x: eye.x + 92 + wobble * 90, y: eye.y - 160 }, { x: Math.min(770, eye.x + 235) - 172, y: eye.y - 212 }], 7, '#f3e3b0', on, false);
}

/** A pen ring drawn round something, as the words name it. */
export function ring(d: Draw, at: Pt, rx: number, ry: number, u: number, fade: number): void {
  if (u <= 0 || fade <= 0) return;
  const n = 48;
  const pts = Array.from({ length: Math.max(2, Math.ceil(n * 1.12 * u)) }, (_, i) => {
    const a = -2.2 + (i / n) * Math.PI * 2;
    const k = 1 + 0.05 * Math.sin(i * 0.21) + (i / n) * 0.05;
    return { x: at.x + Math.cos(a) * rx * k, y: at.y + Math.sin(a) * ry * k };
  });
  d.pen.stroke(pts, 19, INK, 0.9 * fade, false);
  d.pen.stroke(pts, 11, '#ffd24a', fade, false);
}

/** The shadow of a big bird sweeping over the twig: soft, dark, wings out. */
export function wingShadow(ctx: CanvasRenderingContext2D, time: number): void {
  const u = shadowAt(time);
  if (u === null) return;
  const x = -760 + u * 2600;
  const y = 700 - 60 * Math.sin(u * Math.PI);
  const beat = Math.sin(u * 16) * 46;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.3 * Math.sin(Math.PI * u) + 0.1;
  ctx.fillStyle = '#1c3a34';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = '#17302c';
  ctx.filter = 'blur(16px)';
  ctx.translate(x, y);
  ctx.rotate(0.1);
  ctx.beginPath();
  ctx.moveTo(430, 10);
  ctx.quadraticCurveTo(300, -80, 190, -60);
  ctx.quadraticCurveTo(60, -420 - beat, -170, -560 - beat);
  ctx.quadraticCurveTo(-130, -300, -130, -70);
  ctx.quadraticCurveTo(-300, -50, -520, -90);
  ctx.lineTo(-480, 10);
  ctx.lineTo(-520, 100);
  ctx.quadraticCurveTo(-300, 60, -130, 70);
  ctx.quadraticCurveTo(-130, 300, -170, 540 + beat);
  ctx.quadraticCurveTo(60, 420 + beat, 190, 60);
  ctx.quadraticCurveTo(300, 70, 430, 10);
  ctx.fill();
  ctx.restore();
}

/** A burst of pen strokes from where the nose hits the lens, the word, and a few stars going round after. */
export function bonk(d: Draw, time: number, head: Pt): void {
  const u = wrap(time) - BONK;
  if (u < 0 || u > 1.05) return;
  const { ctx } = d.pen;
  const c = { x: 540, y: 800 };
  if (u < 0.52) {
    const fade = 1 - ramp(u, 0.36, 0.52);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + 0.05 * Math.sin(i * 7);
      const r0 = 470 + 70 * Math.sin(i * 5.3) + u * 260;
      const r1 = r0 + 130 + 90 * Math.sin(i * 3.1) ** 2;
      const line = [{ x: c.x + Math.cos(a) * r0, y: c.y + Math.sin(a) * r0 }, { x: c.x + Math.cos(a) * r1, y: c.y + Math.sin(a) * r1 }];
      d.pen.stroke(line, 58, INK, fade, false);
      d.pen.stroke(line, 34, '#fff3c0', fade, false);
    }
    ctx.save();
    ctx.translate(540, 380);
    const pop = 1 + 0.5 * Math.exp(-u * 16) * Math.cos(u * 40);
    ctx.scale(pop, pop);
    ctx.rotate(-0.08);
    ctx.globalAlpha = fade;
    lettering(ctx, 'BONK!', 250, '#ffd24a', INK, 40);
    ctx.restore();
  } else {
    const show = ramp(u, 0.52, 0.62) * (1 - ramp(u, 0.92, 1.05));
    for (let i = 0; i < 5; i++) {
      const a = u * 7 + (i / 5) * Math.PI * 2;
      const p = { x: head.x + Math.cos(a) * 360, y: head.y + Math.sin(a) * 80 };
      const star = Array.from({ length: 11 }, (_, k) => ({ x: p.x + Math.sin((k * Math.PI) / 5) * (k % 2 ? 17 : 40), y: p.y - Math.cos((k * Math.PI) / 5) * (k % 2 ? 17 : 40) }));
      d.pen.fill(star, '#ffd24a', show);
      d.pen.stroke(star, 6, INK, show, false);
    }
  }
}

/** The fangs it hasn't got: sketched under the snout in dashes, then they drop off. */
export function noFangs(d: Draw, time: number, snout: Pt): void {
  const t = wrap(time);
  const show = ramp(t, AT.no - 0.04, AT.no + 0.1);
  if (show <= 0 || t >= CUT.bird) return;
  const fall = Math.max(0, t - AT.fangs - 0.16);
  for (const side of [-1, 1] as const) {
    const x = snout.x + side * (82 + fall * 130);
    const y = snout.y + 10 - 330 * fall + 2300 * fall * fall;
    const a = side * fall * 5;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const shape = [[-27, 0], [27, 0], [17, 78], [-side * 9, 150], [-17, 78]].map(([px, py]) => ({ x: x + px! * c - (py! - 60) * s, y: y + 60 + px! * s + (py! - 60) * c }));
    d.pen.fill(shape, '#fffaf0', 0.92 * show);
    const loop = [...shape, shape[0]!];
    d.pen.stroke(loop, 8, INK, show, false);
    d.pen.hair([{ x: (shape[0]!.x + shape[4]!.x) / 2 + 12 * c, y: (shape[0]!.y + shape[4]!.y) / 2 + 12 * s }, { x: (shape[3]!.x + shape[4]!.x) / 2, y: (shape[3]!.y + shape[4]!.y) / 2 }], 5, '#c9b98e', 0.9 * show);
  }
}

/** A line of white all round: the bird's fright. */
export function fright(d: Draw, time: number, at: Pt): void {
  const t = wrap(time);
  const u = (t - FREEZE.from) / 0.5;
  if (u < 0 || u > 1) return;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (0.98 - i * 0.12);
    const r = 150 + 34 * ramp(u, 0, 0.3) + (i % 2) * 20;
    const line = [{ x: at.x + Math.cos(a) * r, y: at.y + Math.sin(a) * r }, { x: at.x + Math.cos(a) * (r + 56), y: at.y + Math.sin(a) * (r + 56) }];
    d.pen.stroke(line, 62, INK, 1 - ramp(u, 0.7, 1), false);
    d.pen.stroke(line, 38, '#fff6d6', 1 - ramp(u, 0.7, 1), false);
  }
}
