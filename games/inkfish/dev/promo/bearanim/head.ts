import { clipped, dab, fill, FUR, inkLine, softLine } from './brush';
import { loop, pt, spline, type Pt } from './geom';
import { BEAR_PX, MUZZLE, parts } from './parts';
import { faceShift, type BearPose } from './pose';

/**
 * The bear's face: the painted muzzle with its nose (muzzle.png) laid on the head (head.png, skinned by bear.ts), both generated in #174's style. The muzzle slides with the 3/4 turn and climbs
 * when he looks up; its lower half stretches down as the jaw drops. The face is drawn in code, in #174's cartoon
 * manner: white eyes with a clean ink rim and pupils that look about, upper lids for blinks and the dopey half-lid,
 * soft ink brows, the mouth (dark red inside, pink tongue, two small white teeth, an ink rim) driven by the voice,
 * and round glasses. Head frame: origin at the head's centre, screen px.
 */

const INK = '#2a1a10';
const LID = '#8f5530';

interface EyeAt {
  readonly c: Pt;
  readonly rx: number;
  readonly ry: number;
  /** +1 for the near (screen-left) eye, -1 for the far one: brows' inner end is towards the muzzle. */
  readonly side: 1 | -1;
}

function eyes(pose: BearPose, f: Pt): readonly EyeAt[] {
  const squash = 1 - 0.08 * pose.up;
  return [
    { c: pt(-62 + f.x * 0.85, -64 + f.y * 0.8), rx: 27 * pose.eyeOpen, ry: 34 * pose.eyeOpen * squash, side: 1 },
    { c: pt(76 + f.x, -66 + f.y * 0.8), rx: 24 * (1 - 0.1 * pose.turn) * pose.eyeOpen, ry: 32 * pose.eyeOpen * squash, side: -1 },
  ];
}

const ellipsePts = (c: Pt, rx: number, ry: number, n = 32): Pt[] =>
  Array.from({ length: n }, (_, i) => pt(c.x + Math.cos((i / n) * Math.PI * 2) * rx, c.y + Math.sin((i / n) * Math.PI * 2) * ry));

function ring(ctx: CanvasRenderingContext2D, pts: readonly Pt[], w: number, colour = INK): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = w;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function eye(ctx: CanvasRenderingContext2D, e: EyeAt, pose: BearPose): void {
  const white = ellipsePts(e.c, e.rx, e.ry);
  fill(ctx, white, '#fffdf6');
  const pr = (Math.min(e.rx, e.ry) * 0.58) / pose.eyeOpen ** 0.8;
  const p = pt(e.c.x + pose.lookX * (e.rx - pr - 2), e.c.y + pose.lookY * (e.ry - pr - 2));
  clipped(ctx, white, () => {
    dab(ctx, e.c.x, e.c.y - e.ry, e.ry * 1.1, '190,180,165', 0.45);
    ctx.fillStyle = '#16100c';
    ctx.beginPath();
    ctx.arc(p.x, p.y, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x - pr * 0.32, p.y - pr * 0.36, pr * 0.34, 0, Math.PI * 2);
    ctx.fill();
    // the upper lid: the fur's colour coming down, its edge a firm ink line
    const lid = Math.max(pose.lid, pose.blink);
    if (lid > 0.01) {
      const edgeY = e.c.y - e.ry + 2 * e.ry * lid;
      const sag = 6 * (1 - lid) + 3;
      fill(ctx, [pt(e.c.x - e.rx - 4, e.c.y - e.ry - 6), pt(e.c.x + e.rx + 4, e.c.y - e.ry - 6), pt(e.c.x + e.rx + 4, edgeY - 2), ...spline([pt(e.c.x + e.rx + 4, edgeY - 2), pt(e.c.x, edgeY + sag), pt(e.c.x - e.rx - 4, edgeY - 2)], 8)], LID);
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      spline([pt(e.c.x - e.rx - 2, edgeY - 1), pt(e.c.x, edgeY + sag), pt(e.c.x + e.rx + 2, edgeY - 1)], 8).forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
      ctx.stroke();
      ctx.restore();
    }
  });
  ring(ctx, white, 3.6);
}

function brow(ctx: CanvasRenderingContext2D, e: EyeAt, pose: BearPose): void {
  const y = e.c.y - e.ry - 16 - 20 * pose.brow;
  const inner = e.c.x + e.side * e.rx * 0.9;
  const outer = e.c.x - e.side * e.rx * 1.0;
  const pts = spline([pt(outer, y - pose.browTilt * 8 + 5), pt(e.c.x, y - 7), pt(inner, y + pose.browTilt * 11 + 2)], 10);
  ctx.save();
  ctx.strokeStyle = '#3a2010';
  ctx.lineCap = 'round';
  // a soft ink stroke, thicker in the middle
  for (const [w, a] of [[11, 0.9], [7, 1]] as const) {
    ctx.globalAlpha = a;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.slice(w > 8 ? 2 : 0, w > 8 ? -2 : undefined).forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.stroke();
  }
  ctx.restore();
}

function glasses(ctx: CanvasRenderingContext2D, es: readonly EyeAt[], pose: BearPose): void {
  if (pose.glasses <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, pose.glasses);
  const rims = es.map((e) => ({ c: e.c, rx: Math.max(e.rx, e.ry) * 0.92 + 13, ry: Math.max(e.rx, e.ry) * 0.92 + 12 }));
  for (const r of rims) {
    const rr = ellipsePts(r.c, r.rx, r.ry, 40);
    fill(ctx, rr, 'rgba(225,240,250,0.14)');
    clipped(ctx, rr, () => softLine(ctx, [pt(r.c.x - r.rx * 0.6, r.c.y - r.ry * 0.1), pt(r.c.x - r.rx * 0.1, r.c.y - r.ry * 0.7)], 8, '#ffffff', 0.55, 3));
    ring(ctx, rr, 6);
    ring(ctx, rr, 2, '#c9963c');
  }
  const [a, b] = rims as [typeof rims[0], typeof rims[0]];
  const line = (pts: readonly Pt[], w: number): void => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.stroke();
  };
  line(spline([pt(a.c.x + a.rx, a.c.y - 4), pt((a.c.x + a.rx + b.c.x - b.rx) / 2, Math.min(a.c.y, b.c.y) - 12), pt(b.c.x - b.rx, b.c.y - 4)], 6), 5);
  line([pt(a.c.x - a.rx, a.c.y - 6), pt(a.c.x - a.rx - 44, a.c.y - 20)], 4.5);
  line([pt(b.c.x + b.rx, b.c.y - 6), pt(b.c.x + b.rx + 34, b.c.y - 16)], 4);
  ctx.restore();
}

/** The muzzle laid on the face; its lower half stretched by the jaw. Returns where the mouth goes. */
function muzzle(ctx: CanvasRenderingContext2D, pose: BearPose, f: Pt): { readonly top: number; readonly bottom: number; readonly cx: number; readonly half: number } {
  const img = parts().img.muzzle;
  const k = BEAR_PX * MUZZLE.scale;
  const c = pt(14 + f.x * 1.05, 72 + f.y * 1.05);
  const squashUp = 1 - 0.1 * pose.up;
  const stretch = 1 + 0.75 * pose.gape;
  const x0 = c.x - MUZZLE.c.x * k;
  const yTop = c.y - MUZZLE.c.y * k * squashUp;
  const hTop = MUZZLE.split * k * squashUp;
  const hLow = (img.height - MUZZLE.split) * k * stretch;
  ctx.drawImage(img, 0, 0, img.width, MUZZLE.split, x0, yTop, img.width * k, hTop + 0.6);
  ctx.drawImage(img, 0, MUZZLE.split, img.width, img.height - MUZZLE.split, x0, yTop + hTop, img.width * k, hLow);
  return { top: yTop + hTop + 4, bottom: yTop + hTop + hLow, cx: x0 + MUZZLE.nose.x * k, half: img.width * k * 0.5 };
}

function mouth(ctx: CanvasRenderingContext2D, m: ReturnType<typeof muzzle>, pose: BearPose, boil: number): void {
  const g = pose.gape;
  const cx = m.cx - 4;
  const top = m.top + 6;
  const half = (34 + 30 * pose.wide) * (0.62 + 0.38 * Math.min(1, g * 2.2 + 0.15));
  const lift = 12 * pose.smile;
  const cl = pt(cx - half, top - lift);
  const cr = pt(cx + half * 0.92, top - lift);
  if (g > 0.04) {
    const depth = Math.min(g * 200, m.bottom - top - 26);
    const hole = loop([cl, pt(cx - half * 0.45, top + 5), pt(cx, top + 1), pt(cx + half * 0.45, top + 5), cr, pt(cr.x - 8, top + depth * 0.66), pt(cx, top + depth), pt(cl.x + 8, top + depth * 0.66)], 6);
    fill(ctx, hole, FUR.mouth);
    clipped(ctx, hole, () => {
      dab(ctx, cx, top + depth * 0.35, half * 0.9, '30,6,6', 0.75);
      ctx.fillStyle = FUR.tongue;
      ctx.beginPath();
      ctx.ellipse(cx + 6, top + depth * 0.98, half * 0.66, Math.max(8, depth * 0.38), 0, 0, Math.PI * 2);
      ctx.fill();
      dab(ctx, cx - half * 0.15, top + depth * 0.82, half * 0.3, '255,190,190', 0.55);
      if (g > 0.15) {
        for (const [x, s] of [[cl.x + 17, 1], [cr.x - 17, -1]] as const) {
          ctx.fillStyle = '#fffaf0';
          ctx.beginPath();
          ctx.moveTo(x - 8 * s, top - 3);
          ctx.lineTo(x + 9 * s, top - 1);
          ctx.lineTo(x + 1 * s, top + 12 + 6 * g);
          ctx.closePath();
          ctx.fill();
        }
      }
    });
    ring(ctx, hole, 4);
    return;
  }
  if (pose.tongue > 0.05) {
    const tp = loop([pt(cx + 2, top - 2), pt(cx + 38, top - 2), pt(cx + 36, top + 14 + 20 * pose.tongue), pt(cx + 20, top + 22 + 24 * pose.tongue), pt(cx + 4, top + 14 + 20 * pose.tongue)], 5);
    fill(ctx, tp, FUR.tongue);
    ring(ctx, tp, 3);
  }
  const dip = top + 5 + 16 * Math.max(0, pose.smile) - 6 * Math.min(0, pose.smile);
  const smile = spline([cl, pt(cx - half * 0.5, dip - 2), pt(cx, top + 4 + 4 * Math.max(0, pose.smile)), pt(cx + half * 0.5, dip - 2), cr], 6);
  inkLine(ctx, smile, 4.4, 1, boil, false, INK);
  inkLine(ctx, [pt(cx, top - 16), pt(cx, top + 2)], 3.4, 1, boil, false, INK);
}

/**
 * The holy salmon's light on his face: a warm wash from above over the crown, brow and cheeks,
 * clipped to the head, and a gold glint along the top of each glasses rim.
 */
function goldLight(ctx: CanvasRenderingContext2D, es: readonly EyeAt[], pose: BearPose, k: number): void {
  if (k <= 0.01) return;
  const skull = ellipsePts(pt(0, 6), 205, 196, 48);
  clipped(ctx, skull, () => {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const g = ctx.createRadialGradient(0, -230, 30, 0, -150, 260);
    g.addColorStop(0, `rgba(255, 205, 90, ${0.55 * k})`);
    g.addColorStop(1, 'rgba(255, 190, 70, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-240, -260, 480, 520);
    for (const [x, y] of [[-118, 52], [142, 40]] as const) dab(ctx, x, y, 70, '255,196,92', 0.28 * k);
    ctx.restore();
  });
  if (pose.glasses <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= k * Math.min(1, pose.glasses);
  ctx.strokeStyle = '#ffd86a';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const e of es) {
    const r = Math.max(e.rx, e.ry) * 0.92 + 13;
    ctx.beginPath();
    ctx.arc(e.c.x, e.c.y, r - 1, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  ctx.restore();
}

/** The face, in the head's frame (the head picture itself is a skinned mesh: bear.ts). */
export function drawHead(ctx: CanvasRenderingContext2D, pose: BearPose, boil: number): void {
  const f = faceShift(pose);
  const es = eyes(pose, f);
  const m = muzzle(ctx, pose, f);
  for (const e of es) eye(ctx, e, pose);
  for (const e of es) brow(ctx, e, pose);
  mouth(ctx, m, pose, boil);
  glasses(ctx, es, pose);
  goldLight(ctx, es, pose, pose.gild);
}
