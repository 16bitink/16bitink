// Rasterises one "piece" of a monster (a soft-unioned SDF shape, e.g. torso, a leg, the head):
// a watercolour fill lit by the shape's own bulge, fur tufts cut into the silhouette, ink hairs
// following the fur flow, and a pressure-varying outline that fades where the piece sinks into
// the piece it grows from (so a leg's line dies away into the body instead of a hard seam).
import { clamp, createRng, fbm, noise, rgba, shadeOf, smooth } from './core.js';
import { chaikin, hair, INK, inkLine, pathOf, resample } from './ink.js';

const LIGHT = (() => {
  const v = [-0.5, -0.68, 0.55];
  const l = Math.hypot(...v);
  return v.map((c) => c / l);
})();

/** Marching squares over a px grid; returns closed/open polylines in px. */
function contours(grid, W, H, x0, y0) {
  const pts = new Map();
  const segs = [];
  const v = (i, j) => grid[j * W + i];
  const edgePt = (key, ax, ay, av, bx, by, bv) => {
    if (!pts.has(key)) {
      const t = av / (av - bv);
      pts.set(key, { x: x0 + ax + (bx - ax) * t, y: y0 + ay + (by - ay) * t });
    }
    return key;
  };
  for (let j = 0; j < H - 1; j++) {
    for (let i = 0; i < W - 1; i++) {
      const a = v(i, j);
      const b = v(i + 1, j);
      const c = v(i + 1, j + 1);
      const d = v(i, j + 1);
      const cs = (a < 0 ? 8 : 0) | (b < 0 ? 4 : 0) | (c < 0 ? 2 : 0) | (d < 0 ? 1 : 0);
      if (cs === 0 || cs === 15) continue;
      const T = () => edgePt(2 * (j * W + i), i, j, a, i + 1, j, b);
      const B = () => edgePt(2 * ((j + 1) * W + i), i, j + 1, d, i + 1, j + 1, c);
      const L = () => edgePt(2 * (j * W + i) + 1, i, j, a, i, j + 1, d);
      const R = () => edgePt(2 * (j * W + i + 1) + 1, i + 1, j, b, i + 1, j + 1, c);
      const centre = (a + b + c + d) / 4 < 0;
      const add = (p, q) => segs.push([p(), q()]);
      switch (cs) {
        case 1: case 14: add(L, B); break;
        case 2: case 13: add(B, R); break;
        case 3: case 12: add(L, R); break;
        case 4: case 11: add(T, R); break;
        case 6: case 9: add(T, B); break;
        case 7: case 8: add(T, L); break;
        case 5: if (centre) { add(T, L); add(R, B); } else { add(T, R); add(L, B); } break;
        case 10: if (centre) { add(T, R); add(B, L); } else { add(T, L); add(R, B); } break;
        default: break;
      }
    }
  }
  const adj = new Map();
  segs.forEach((s, k) => {
    for (const e of s) {
      if (!adj.has(e)) adj.set(e, []);
      adj.get(e).push(k);
    }
  });
  const used = new Uint8Array(segs.length);
  const lines = [];
  const walk = (from, seg) => {
    const out = [];
    let cur = from;
    let k = seg;
    while (k !== undefined && !used[k]) {
      used[k] = 1;
      const [p, q] = segs[k];
      const next = p === cur ? q : p;
      out.push(next);
      cur = next;
      k = adj.get(cur).find((m) => !used[m]);
    }
    return out;
  };
  for (let k = 0; k < segs.length; k++) {
    if (used[k]) continue;
    const [p] = segs[k];
    const fwd = walk(p, k);
    const back = (() => {
      const m = adj.get(p).find((x) => !used[x]);
      return m === undefined ? [] : walk(p, m);
    })();
    const keys = [...back.reverse(), p, ...fwd];
    const closed = keys[0] === keys[keys.length - 1];
    const line = keys.map((e) => pts.get(e));
    if (line.length > 6) lines.push({ pts: closed ? line.slice(0, -1) : line, closed });
  }
  return lines;
}

/** Inserts fur tufts along a contour: sawtooth tips swept along the fur flow. */
function tufted(line, piece, view, rng) {
  const { s } = view;
  const out = [];
  const n = line.length;
  let gap = 0;
  for (let i = 0; i < n; i++) {
    const p = line[i];
    out.push(p);
    const u = view.toU(p);
    const amp = (piece.tuft ? piece.tuft(u.x, u.y) : 0) * s;
    gap -= 1;
    if (amp < 0.8 || gap > 0) continue;
    gap = Math.max(2, Math.round((amp * (0.9 + rng() * 0.9)) / 2));
    const g = gradU(piece.sdf, u.x, u.y);
    const prev = line[(i - 1 + n) % n];
    const next = line[(i + 1) % n];
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    const fa = piece.flow ? piece.flow(u.x, u.y) : 0;
    const along = Math.sign(Math.cos(fa) * tx + Math.sin(fa) * ty) || 1;
    const a = amp * (0.55 + rng() * 0.75);
    out.push({ x: p.x + g.x * a + tx * along * a * 0.9, y: p.y + g.y * a + ty * along * a * 0.9, tip: true });
  }
  return out;
}

/** One Chaikin pass that keeps the tuft-tip flag, so tufts read as soft clumps, not thorns. */
function softTufts(pts) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25, tip: a.tip });
    out.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75, tip: b.tip });
  }
  return out;
}

export function gradU(sdf, x, y, e = 0.35) {
  const gx = sdf(x + e, y) - sdf(x - e, y);
  const gy = sdf(x, y + e) - sdf(x, y - e);
  const l = Math.hypot(gx, gy) || 1;
  return { x: gx / l, y: gy / l };
}

function fadeAt(piece, x, y) {
  let a = 1;
  for (const f of piece.fadeInto ?? []) {
    const dep = -f.sdf(x, y);
    a *= 1 - (1 - (f.min ?? 0)) * smooth(f.from, f.to, dep);
  }
  return a;
}

/** Draws one piece. Returns its outline polylines (px) for later use. */
export function renderPiece(ctx, piece, view) {
  const { s } = view;
  const b = piece.bounds;
  const x0 = Math.floor(view.ox + b.x0 * s) - 6;
  const y0 = Math.floor(view.oy + b.y0 * s) - 6;
  const W = Math.ceil((b.x1 - b.x0) * s) + 12;
  const H = Math.ceil((b.y1 - b.y0) * s) + 12;
  const grid = new Float32Array(W * H);
  const ux = (i) => (x0 + i - view.ox) / s;
  const uy = (j) => (y0 + j - view.oy) / s;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const d = i === 0 || j === 0 || i === W - 1 || j === H - 1 ? 1 : piece.sdf(ux(i), uy(j)) * s;
    grid[j * W + i] = d;
  }
  const rng = createRng(piece.seed ?? 7);
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const octx = off.getContext('2d');
  const img = octx.createImageData(W, H);
  const shadow = octx.createImageData(W, H);
  const marks = new Float32Array(W * H);
  const margin = 8;
  const R = (piece.R ?? 20) * s;
  for (let j = 1; j < H - 1; j++) {
    for (let i = 1; i < W - 1; i++) {
      const k = j * W + i;
      const d = grid[k];
      if (d > margin) continue;
      const x = ux(i);
      const y = uy(j);
      let gx = grid[k + 1] - grid[k - 1];
      let gy = grid[k + W] - grid[k - W];
      const gl = Math.hypot(gx, gy) || 1;
      gx /= gl;
      gy /= gl;
      const depth = clamp(-d / R);
      const e = 1 - depth;
      const nz = Math.sqrt(Math.max(0, 1 - e * e));
      const nx = gx * e;
      const ny = gy * e;
      const nl = Math.hypot(nx, ny, nz) || 1;
      const lam = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / nl;
      const al = piece.albedo(x, y);
      marks[k] = al[3] ?? 0;
      let lit = 0.76 + 0.34 * lam;
      // Pigment pools at the edge of a wash.
      lit -= 0.07 * (1 - smooth(0, 3.5, -d));
      for (const o of piece.occluders ?? []) {
        const od = o(x, y) * s;
        if (od > 0 && od < 9) lit -= 0.2 * (1 - od / 9) ** 2;
      }
      lit *= 1 - (piece.shade ?? 0);
      lit *= 1 + (fbm(x * 0.09, y * 0.09, 5) - 0.5) * 0.1 + (noise(x * 1.7, y * 1.7, 9) - 0.5) * 0.05;
      const sh = shadeOf(al, 0.62);
      const t = clamp((1 - lit) * 1.9);
      let c = lit < 1 ? [al[0] + (sh[0] - al[0]) * t, al[1] + (sh[1] - al[1]) * t, al[2] + (sh[2] - al[2]) * t] : al.slice(0, 3);
      if (lit > 1) c = c.map((v) => v + (255 - v) * (lit - 1) * 1.4);
      const p = k * 4;
      img.data[p] = c[0];
      img.data[p + 1] = c[1];
      img.data[p + 2] = c[2];
      const fa = fadeAt(piece, x, y);
      img.data[p + 3] = 255 * fa;
      shadow.data[p + 3] = 255 * fa * smooth(0.5, 0.05, lam) * (d < 0 ? 1 : 0);
    }
  }
  octx.putImageData(img, 0, 0);
  const hatchCanvas = piece.hatch === false ? null : hatchLayer(shadow, W, H, piece, view);
  let lines = contours(grid, W, H, x0, y0).map((l) => {
    let pts = chaikin(l.pts, l.closed);
    pts = resample(pts, 1.6, l.closed);
    return { pts, closed: l.closed };
  });
  view.toU = (p) => ({ x: (p.x - view.ox) / s, y: (p.y - view.oy) / s });
  const shapes = lines.map((l) => (piece.tuft ? softTufts(tufted(l.pts, piece, view, rng)) : l.pts));
  ctx.save();
  ctx.beginPath();
  shapes.forEach((p) => pathOf(ctx, p));
  ctx.clip();
  ctx.drawImage(off, x0, y0);
  if (hatchCanvas) ctx.drawImage(hatchCanvas, x0, y0);
  if (piece.texture === 'fur') furHairs(ctx, piece, view, { grid, marks, W, H, x0, y0 }, rng);
  if (piece.texture === 'skin') skinDots(ctx, piece, view, { grid, W, H, x0, y0 }, rng);
  if (piece.detail) piece.detail(ctx, view);
  ctx.restore();
  if (piece.outline !== false) {
    shapes.forEach((pts, li) => {
      const lw = (piece.ink ?? 1.8) * view.line;
      const info = pts.map((p) => {
        const u = view.toU(p);
        const g = gradU(piece.sdf, u.x, u.y);
        // Shadow side (facing away from the light) gets the heavier line.
        const away = clamp(g.x * -LIGHT[0] * 1.2 + g.y * -LIGHT[1] * 1.2, -1, 1);
        return { w: lw * (0.75 + 0.45 * away) * (p.tip ? 0.45 : 1), a: fadeAt(piece, u.x, u.y) * (piece.lineAlpha ? piece.lineAlpha(u.x, u.y) : 1) };
      });
      const closed = lines[li].closed;
      inkLine(ctx, pts, { closed, width: (i) => info[i].w, alpha: (i) => info[i].a, seed: (piece.seed ?? 1) + li, wobble: 0.45 * view.line });
      inkLine(ctx, pts, { closed, width: (i) => info[i].w * 0.4, alpha: (i) => info[i].a * 0.25, seed: (piece.seed ?? 1) + 50 + li, wobble: 1.1 * view.line });
    });
  }
  if (piece.after) piece.after(ctx, view);
  return { lines: shapes, grid, W, H, x0, y0 };
}

/** Diagonal pen hatching, masked to the shadow side of the piece. */
function hatchLayer(shadow, W, H, piece, view) {
  const mask = document.createElement('canvas');
  mask.width = W;
  mask.height = H;
  mask.getContext('2d').putImageData(shadow, 0, 0);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const h = c.getContext('2d');
  const gap = 3.2 * view.line;
  const ang = piece.hatchAngle ?? 0.85;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const span = W + H;
  h.strokeStyle = 'rgba(27,26,31,1)';
  h.lineWidth = 0.55 * view.line;
  h.lineCap = 'round';
  for (let o = -span; o < span; o += gap) {
    h.beginPath();
    h.moveTo(W / 2 - dy * o - dx * span, H / 2 + dx * o - dy * span);
    h.lineTo(W / 2 - dy * o + dx * span, H / 2 + dx * o + dy * span);
    h.stroke();
  }
  h.globalCompositeOperation = 'destination-in';
  h.drawImage(mask, 0, 0);
  h.globalCompositeOperation = 'source-over';
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const o = out.getContext('2d');
  o.globalAlpha = piece.hatchAlpha ?? 0.32;
  o.drawImage(c, 0, 0);
  return out;
}

function furHairs(ctx, piece, view, f, rng) {
  const { grid, marks, W, H, x0, y0 } = f;
  const s = view.s;
  const area = W * H;
  const count = Math.round(area * (piece.hairDensity ?? 0.09));
  const len = (piece.hairLen ?? 2.6) * Math.sqrt(s) * 1.5;
  const base = piece.hairColor ?? INK;
  for (let n = 0; n < count; n++) {
    const i = 1 + Math.floor(rng() * (W - 2));
    const j = 1 + Math.floor(rng() * (H - 2));
    const k = j * W + i;
    const d = grid[k];
    if (d > -0.5) continue;
    const x = x0 + i;
    const y = y0 + j;
    const u = view.toU({ x, y });
    const mark = marks[k];
    const edge = 1 - smooth(0, 5, -d);
    const al = piece.albedo(u.x, u.y);
    const lum = (al[0] * 0.3 + al[1] * 0.55 + al[2] * 0.15) / 255;
    const fa = (piece.flow ? piece.flow(u.x, u.y) : 0) + (rng() - 0.5) * 0.5;
    const l = len * (0.6 + rng() * 0.8) * (1 + edge * 0.4);
    const fade = fadeAt(piece, u.x, u.y);
    if (mark > 0.35 && rng() < 0.85) {
      hair(ctx, x, y, fa, l * 1.1, 0.9 * view.line, shadeOf(al, 0.5), 0.55 * fade, (rng() - 0.5) * 1.5);
    } else if (lum > 0.78 && rng() < 0.55) {
      hair(ctx, x, y, fa, l, 0.8 * view.line, [255, 252, 244], 0.55 * fade, (rng() - 0.5) * 1.5);
    } else if (rng() < 0.35 + edge * 0.5) {
      hair(ctx, x, y, fa, l, 0.6 * view.line, base, (0.14 + edge * 0.18) * fade, (rng() - 0.5) * 1.5);
    } else if (rng() < 0.4) {
      hair(ctx, x, y, fa, l, 0.8 * view.line, [255, 250, 240], 0.28 * fade, (rng() - 0.5) * 1.5);
    }
  }
}

function skinDots(ctx, piece, view, f, rng) {
  const { grid, W, H, x0, y0 } = f;
  const count = Math.round(W * H * (piece.dotDensity ?? 0.12));
  for (let n = 0; n < count; n++) {
    const i = 1 + Math.floor(rng() * (W - 2));
    const j = 1 + Math.floor(rng() * (H - 2));
    const d = grid[j * W + i];
    if (d > -0.5) continue;
    const x = x0 + i;
    const y = y0 + j;
    const u = view.toU({ x, y });
    const edge = 1 - smooth(0, 10, -d);
    const g = gradU(piece.sdf, u.x, u.y);
    const shadowSide = clamp(g.x * 0.5 + g.y * 0.7, 0, 1);
    const p = 0.12 + edge * 0.5 * (0.4 + shadowSide);
    if (rng() > p) continue;
    const al = piece.albedo(u.x, u.y);
    ctx.fillStyle = rgba(shadeOf(al, 0.42), 0.4 + rng() * 0.4);
    ctx.beginPath();
    ctx.arc(x, y, (0.35 + rng() * 0.45) * view.line, 0, Math.PI * 2);
    ctx.fill();
  }
}
