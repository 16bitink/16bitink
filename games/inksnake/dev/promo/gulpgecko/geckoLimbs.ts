import { closed, type Draw, oval, pt, ribbon } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { FootPose } from './geckoPose';
import { TOKAY as T } from './geckoArt';
import { at, G, type Map } from './geckoFrame';
import { LEG, type LegName } from './shape';

/**
 * The tokay's legs: two bones from shoulder or hip to the foot (the elbow
 * back, the knee forward, a lizard's sprawl), and five-toed feet whose
 * broad toe pads (lamellae) hold the bark. A toe peels off the tip first
 * and curls up, its ridged underside showing; at the pop a few ink ticks
 * spring off it.
 */

const TOE_SHARE = [0.55, 0.85, 1, 1.05, 0.8] as const;
const FAN = 0.36;

const sub = (a: Pt, b: Pt): Pt => pt(a.x - b.x, a.y - b.y);
const len = (v: Pt): number => Math.hypot(v.x, v.y);

/** The elbow or knee: on the side `bend` asks for (+1 towards the tail, −1 towards the snout), the bones never over-stretched. */
function joint(root: Pt, foot: Pt, l1: number, l2: number, bend: number): { j: Pt; f: Pt } {
  const v = sub(foot, root);
  const reach = (l1 + l2) * 0.985;
  const d0 = len(v) || 1e-6;
  const f = d0 > reach ? pt(root.x + (v.x / d0) * reach, root.y + (v.y / d0) * reach) : foot;
  const d = Math.min(d0, reach);
  const base = Math.atan2(v.y, v.x);
  const cos = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const options = [base + Math.acos(cos), base - Math.acos(cos)].map((th) => pt(root.x + Math.cos(th) * l1, root.y + Math.sin(th) * l1));
  const j = options.sort((p, q) => bend * (q.x - p.x) || p.y - q.y)[0]!;
  return { j, f };
}

/** One toe: from the palm out, curling up off the bark as it peels (`k`), its underside's ridges showing. */
function toe(d: Draw, base: Pt, dir: number, length: number, k: number, far: boolean): Pt {
  const { pen } = d;
  const up = Math.cos(dir) >= 0 ? -1 : 1;
  const curl = Math.min(1.12, k) * 2.3 * up;
  const n = 6;
  const spine: Pt[] = [base];
  const step = (length * (1 - 0.2 * Math.min(1, k))) / n;
  for (let i = 1; i <= n; i++) {
    const th = dir + (curl * i) / n;
    const p = spine[i - 1]!;
    spine.push(pt(p.x + Math.cos(th) * step, p.y + Math.sin(th) * step));
  }
  const w = (u: number): number => (0.8 + 1.25 * Math.sin(Math.min(1, u * 1.1) * Math.PI * 0.82)) * (far ? 0.85 : 1);
  const shape = ribbon(spine, w).shape;
  const peeled = Math.min(1, k);
  pen.fill(shape, PAPER_FILL, 1);
  pen.fill(shape, T.base, 0.95 * (1 - peeled * 0.6));
  if (peeled > 0) pen.fill(shape, '#ccd2e2', peeled * 0.95);
  pen.clipped(shape, () => {
    // The pad's lamellae: across the broad part, faint from above, plain on the peeled underside.
    for (let i = 2; i < n; i++) {
      const p = spine[i]!;
      const q = spine[i + 1]!;
      for (const s of [0.3, 0.7]) {
        const c = pt(p.x + (q.x - p.x) * s, p.y + (q.y - p.y) * s);
        const nx = -(q.y - p.y);
        const ny = q.x - p.x;
        const l = Math.hypot(nx, ny) || 1;
        const half = w((i + s) / n) * 1.05;
        pen.hair([pt(c.x - (nx / l) * half, c.y - (ny / l) * half), pt(c.x + (nx / l) * half, c.y + (ny / l) * half)], 0.12, T.lamella, 0.3 + 0.6 * peeled);
      }
    }
    glaze(pen.ctx, spine[2]!.x, spine[2]!.y, 0.9, 0.5, 0, T.light, 0.5 * (1 - peeled));
  });
  pen.stroke(closed(shape), 0.34, d.ink, 1, false);
  const tip = spine[n]!;
  pen.hair([tip, pt(tip.x + Math.cos(dir + curl) * 0.6, tip.y + Math.sin(dir + curl) * 0.6)], 0.16, '#efe6cf', 0.9);
  return spine[n]!;
}

/** The limb as one tapering piece of skin round the bent joint: thick at the root, a knob at the elbow or knee, slim at the wrist. */
function limbSpine(root: Pt, j: Pt, f: Pt): Pt[] {
  const mix = (p: Pt, q: Pt, k: number): Pt => pt(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k);
  const [j1, j2] = [mix(j, root, 0.22), mix(j, f, 0.22)];
  const out: Pt[] = [];
  const n1 = 8;
  for (let i = 0; i < n1; i++) out.push(mix(root, j1, i / n1));
  for (let i = 0; i < 6; i++) {
    const k = i / 6;
    const u = 1 - k;
    out.push(pt(u * u * j1.x + 2 * u * k * j.x + k * k * j2.x, u * u * j1.y + 2 * u * k * j.y + k * k * j2.y));
  }
  for (let i = 0; i <= n1; i++) out.push(mix(j2, f, i / n1));
  return out;
}

function limb(d: Draw, root: Pt, j: Pt, f: Pt, w0: number, w1: number, w2: number, far: boolean): void {
  const { pen } = d;
  // Into the body a little at the root, so the shoulder or thigh swells out of the flank.
  const inside = pt(root.x + (root.x - j.x) * 0.2, root.y + (root.y - j.y) * 0.2);
  const spine = [inside, ...limbSpine(root, j, f)];
  const n = spine.length - 1;
  const knee = 9 / n;
  const width = (u: number): number => (u < knee ? w0 * (1.15 - 0.3 * (u / knee)) + 0 : u < 15 / n ? w1 * 1.08 : w1 + (w2 - w1) * ((u - 15 / n) / (1 - 15 / n)));
  const { shape, top, bot } = ribbon(spine, width);
  pen.fill(shape, PAPER_FILL, 1);
  pen.fill(shape, far ? T.flank : T.base, 0.96);
  pen.clipped(shape, () => {
    pen.crescent(shape, pt(0.3, -0.9), () => pen.fill(shape, T.deep, 0.32));
    for (const k of [4, 12, 18]) glaze(pen.ctx, spine[k]!.x, spine[k]!.y - 0.4, w1 * 0.8, w1 * 0.35, 0, T.light, 0.45);
    if (!far) {
      const s = spine[5]!;
      pen.fill(oval(s.x, s.y, w0 * 0.22, w0 * 0.17, 10), T.orange, 0.85);
      const s2 = spine[17]!;
      pen.fill(oval(s2.x, s2.y, w1 * 0.2, w1 * 0.16, 10), T.orange, 0.8);
    }
    // The skin's folds inside the bend.
    const c = spine[11]!;
    pen.hair([pt(c.x - w1 * 0.25, c.y - w1 * 0.1), pt(c.x + w1 * 0.05, c.y + w1 * 0.3)], 0.14, d.ink, 0.5);
  });
  pen.stroke(top.slice(2), 0.44, d.ink, 0.95, false);
  pen.stroke(bot.slice(2), 0.44, d.ink, 0.95, false);
  if (far) pen.fill(shape, T.deep, 0.18);
}

/** One leg, its foot posed as `foot` says. */
export function drawLeg(d: Draw, m: Map, name: LegName, foot: FootPose): void {
  const { pen } = d;
  const leg = LEG[name];
  const far = leg.far;
  const root = at(m, leg.root);
  const want = m(foot.at.a, foot.at.h);
  const { j, f } = joint(root, want, leg.upper / G, leg.lower / G, leg.bend);
  const hind = name.startsWith('hind');
  const [w0, w1, w2] = [(hind ? 34 : 30) / G, (hind ? 24 : 22) / G, (hind ? 17 : 16) / G].map((w) => (far ? w * 0.85 : w)) as [number, number, number];
  // The toes first, under the wrist; then the palm and the limb over them.
  const down = Math.PI / 2 + leg.spread;
  const toeLen = leg.toe / G;
  if (foot.lift < 0.5) glaze(pen.ctx, f.x, f.y + 0.4, toeLen * 1.4, toeLen * 0.6, 0, '#1a140c', 0.3 * (1 - foot.lift * 2));
  // Stuck toes lie under the palm; peeled ones curl up over it.
  const toes = (peeled: boolean): void => foot.toes.forEach((k, i) => {
    if (k >= 0.5 !== peeled) return;
    const dir = down + (i - 2) * FAN * foot.splay;
    const base = pt(f.x + Math.cos(dir) * w2 * 0.6, f.y + Math.sin(dir) * w2 * 0.6);
    toe(d, base, dir, toeLen * TOE_SHARE[i]!, k, far);
  });
  toes(false);
  const palm = oval(f.x, f.y, w2 * 0.75, w2 * 0.62, 14);
  pen.fill(palm, T.base, 1);
  pen.stroke(closed(palm), 0.3, d.ink, 0.7, false);
  toes(true);
  limb(d, root, j, f, w0, w1, w2, far);
}

/** Where a foot's toe tips are, stuck flat (for the pops' ticks). */
export function toeTips(m: Map, name: LegName, foot: FootPose): readonly Pt[] {
  const leg = LEG[name];
  const root = at(m, leg.root);
  const { f } = joint(root, m(foot.at.a, foot.at.h), leg.upper / G, leg.lower / G, leg.bend);
  const down = Math.PI / 2 + leg.spread;
  return TOE_SHARE.map((s, i) => {
    const dir = down + (i - 2) * FAN * foot.splay;
    const r = (leg.toe / G) * s + 0.8;
    return pt(f.x + Math.cos(dir) * r, f.y + Math.sin(dir) * r);
  });
}

/** A toe's pop: ink ticks springing off its tip and a fleck or two of bark, `s` seconds after it. */
export function drawPop(d: Draw, tip: Pt, s: number, seed: number): void {
  if (s < 0 || s > 0.22) return;
  const { pen } = d;
  const k = s / 0.22;
  const out = 1 - (1 - k) ** 2;
  for (let i = 0; i < 3; i++) {
    const th = -Math.PI / 2 + (i - 1) * 0.75 + Math.sin(seed * 3.1) * 0.3;
    const r0 = 2 + 3 * out;
    const r1 = 4 + 7 * out;
    pen.hair([pt(tip.x + Math.cos(th) * r0, tip.y + Math.sin(th) * r0), pt(tip.x + Math.cos(th) * r1, tip.y + Math.sin(th) * r1)], 1 * (1 - k * 0.5), d.ink, 1 - k * 0.8);
  }
  for (let i = 0; i < 2; i++) {
    const vx = (i ? 1.6 : -1.2) + Math.sin(seed) * 0.5;
    pen.dot(tip.x + vx * k * 3, tip.y - 2.2 * k + 5 * k * k, 0.32, '#6b5434', 1 - k);
  }
}
