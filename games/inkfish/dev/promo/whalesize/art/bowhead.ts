import { INK, Pen, type Pt } from '../../../../src/art/pen';
import { createRng } from '../../../../src/logic/rng';
import {
  acrossThroat, bakeAll, blotchOf, clamp01, curve, drawBaleen, drawEye, drawFlexed, edgeAt, enterLocal, flexOf, livePen, paintBlotch, rotAbout, shade, shapePath, smooth, throatOf, washOf,
  type Blotch, type Box, type Sheet, type Stops, type ThroatSpec,
} from './baleenKit';
import type { RawWhale } from './contract';

/**
 * The bowhead, the Arctic's ice-breaking skim feeder, in the house's painted
 * pen and ink: stocky and jet black, the head a third of the body with the
 * crown of the blowholes standing up like a second hump, the upper jaw a
 * narrow bow and the huge lower lips rising high up the side of the head
 * to cover the longest baleen of any whale. A white chin, spotted with black
 * along its edge; a pale band on the tail stock; no dorsal fin, a smooth
 * back, broad paddle flippers and broad flukes. Black is painted with light,
 * not ink: a blue-grey sheen along the back and the lips, pale contour hairs.
 *
 * Its gulp is the skim: the lower lips drop away from the bow and the long
 * dark baleen curtain shows, the mouth open at the front.
 *
 * Local units: ~3,010 chin to fluke tip, snout along +x, belly +y.
 */

// ---------------------------------------------------------------- the shape

const TOP = curve([
  { x: 1500, y: 0 }, { x: 1496, y: -18 }, { x: 1470, y: -52 }, { x: 1420, y: -92 }, { x: 1340, y: -140 }, { x: 1240, y: -185 }, { x: 1120, y: -222 },
  { x: 990, y: -252 }, { x: 860, y: -274 }, { x: 740, y: -290 }, { x: 655, y: -300 }, { x: 590, y: -297 }, { x: 530, y: -287 }, { x: 470, y: -283 },
  { x: 380, y: -290 }, { x: 220, y: -308 }, { x: 40, y: -320 }, { x: -150, y: -320 }, { x: -350, y: -305 }, { x: -550, y: -272 }, { x: -750, y: -220 },
  { x: -920, y: -160 }, { x: -1060, y: -108 }, { x: -1170, y: -68 }, { x: -1230, y: -49 }, { x: -1262, y: -42 },
], 10);
/** The bow: the upper jaw's edge, snout tip to the corner of the mouth, arching high up the head. */
const ARCH = curve([
  { x: 1500, y: 0 }, { x: 1494, y: -10 }, { x: 1458, y: -44 }, { x: 1400, y: -78 }, { x: 1320, y: -108 }, { x: 1220, y: -130 }, { x: 1110, y: -140 },
  { x: 1000, y: -136 }, { x: 890, y: -118 }, { x: 790, y: -86 }, { x: 700, y: -42 }, { x: 620, y: 8 }, { x: 560, y: 52 }, { x: 515, y: 88 }, { x: 492, y: 106 },
]);
const CORNER: Pt = { x: 492, y: 106 };
/** The lower lip's top edge, corner to front, just over the bow. */
const LIP = [...ARCH].reverse().map((p) => ({ x: p.x, y: p.y + 3 }));
const CHIN: readonly Pt[] = curve([{ x: 1503, y: 4 }, { x: 1508, y: 26 }, { x: 1511, y: 70 }, { x: 1503, y: 130 }, { x: 1480, y: 190 }, { x: 1438, y: 245 }, { x: 1376, y: 292 }], 12);
const JAW_UNDER = curve([{ x: 1376, y: 292 }, { x: 1280, y: 330 }, { x: 1160, y: 358 }, { x: 1020, y: 372 }, { x: 880, y: 374 }, { x: 760, y: 366 }]);
/** The lower lip's back edge, from its underside up to the corner of the mouth. */
const LIP_BACK = curve([{ x: 760, y: 366 }, { x: 660, y: 342 }, { x: 586, y: 296 }, { x: 534, y: 226 }, { x: 506, y: 164 }, CORNER]);
const JAW_SHAPE: readonly Pt[] = [...LIP, ...CHIN.slice(1), ...JAW_UNDER.slice(1), ...LIP_BACK.slice(1, -1)];
const GAPE_MAX = 0.3;

const END: Pt = { x: 300, y: 402 };
const ROOT = curve([{ x: 760, y: 366 }, { x: 600, y: 386 }, { x: 450, y: 398 }, END]);
const THROAT: ThroatSpec = {
  shut: curve([{ x: 1376, y: 296 }, { x: 1280, y: 334 }, { x: 1160, y: 362 }, { x: 1020, y: 376 }, { x: 880, y: 378 }, { x: 760, y: 371 }, { x: 600, y: 390 }, { x: 450, y: 401 }, END]),
  under: JAW_UNDER, root: ROOT, pivot: CORNER, balloon: { base: 10, perLength: 0.04 }, samples: 56,
};
const BELLY_AFT = curve([END, { x: 100, y: 410 }, { x: -150, y: 400 }, { x: -400, y: 365 }, { x: -650, y: 300 }, { x: -850, y: 225 }, { x: -1000, y: 160 }, { x: -1120, y: 100 }, { x: -1210, y: 62 }, { x: -1262, y: 46 }]);

const FLUKES: readonly Pt[] = [
  ...curve([{ x: -1240, y: -44 }, { x: -1300, y: -100 }, { x: -1385, y: -185 }, { x: -1465, y: -250 }, { x: -1500, y: -268 }]),
  ...curve([{ x: -1500, y: -268 }, { x: -1476, y: -220 }, { x: -1446, y: -140 }, { x: -1420, y: -60 }, { x: -1402, y: 0 }]).slice(1),
  ...curve([{ x: -1402, y: 0 }, { x: -1420, y: 62 }, { x: -1446, y: 146 }, { x: -1474, y: 226 }, { x: -1494, y: 268 }]).slice(1),
  ...curve([{ x: -1494, y: 268 }, { x: -1460, y: 250 }, { x: -1384, y: 190 }, { x: -1300, y: 104 }, { x: -1240, y: 48 }]).slice(1),
];
const EYE = { x: 452, y: 80, r: 12 } as const;
const FIN_ROOT: Pt = { x: 330, y: 330 };

const CHIN_X = 1511;
const FLUKE_TIP_X = -1500;
const LOCAL_LEN = CHIN_X - FLUKE_TIP_X;
const CENTRE_X = (CHIN_X + FLUKE_TIP_X) / 2;

/** Everything but the lower lips (laid over it live): the bow, the cheek behind the lips, the body. */
const BODY: readonly Pt[] = [...TOP, ...[...BELLY_AFT].reverse(), ...[...ROOT].reverse().slice(1), ...LIP_BACK.slice(1), ...[...ARCH].reverse().slice(1)];

const topAt = (x: number): number => edgeAt(TOP, x);
const bottomAt = (x: number): number => (x < END.x ? edgeAt(BELLY_AFT, x) : x < 760 ? edgeAt(ROOT, x) : edgeAt(JAW_UNDER, x));

// ---------------------------------------------------------------- colours

const BLACK = '#16181c';
const SHEEN = '#a9b8c6';
const SHEEN_RGB = '150,168,186';
const SHADOW_RGB = '2,4,8';
const CHIN_WHITE = '#e6e3d9';
const WOBBLE = 1.4;

const SHADE_Y: readonly [number, number] = [-320, 410];
const SHADE: Stops = [[0, `rgba(${SHEEN_RGB},0.42)`], [0.1, `rgba(${SHEEN_RGB},0.2)`], [0.32, `rgba(${SHEEN_RGB},0.06)`], [0.6, `rgba(${SHEEN_RGB},0.04)`], [0.85, `rgba(${SHADOW_RGB},0.3)`], [1, `rgba(${SHADOW_RGB},0.2)`]];

/** A few faint grey scars on the smooth black skin. */
const SCARS: readonly Blotch[] = (() => {
  const rng = createRng(8081);
  return Array.from({ length: 22 }, () => {
    const x = -1100 + rng() * 2000;
    const top = topAt(x) + 10;
    return blotchOf(rng, x, top + (bottomAt(x) - top) * rng() * 0.8, 2 + rng() * 6, '160,168,176', 0.13, false, 2);
  });
})();

/** The chin's black spots, crowded along the white patch's back edge. */
const CHIN_SPOTS: readonly Blotch[] = (() => {
  const rng = createRng(8111);
  const out: Blotch[] = [];
  for (let i = 0; i < 150; i++) {
    const y = -60 + rng() * 430;
    const edge = chinEdge(y);
    const into = rng() < 0.75 ? rng() * 90 : rng() * 260;
    out.push(blotchOf(rng, edge + into, y, 2.5 + rng() * rng() * 9, '26,28,32', 0.75, false, 0.9));
  }
  return out;
})();

/** The white chin's back edge (x) at height y on the lower lip: furthest back along the bottom. */
function chinEdge(y: number): number {
  return 1330 - 250 * clamp01((y + 60) / 440) + 26 * Math.sin(y * 0.045) + 14 * Math.sin(y * 0.13);
}

// ---------------------------------------------------------------- the body sprite

function paintFlukes(pen: Pen, ink: number): void {
  const { ctx } = pen;
  washOf(pen, FLUKES, BLACK, 0.97, 3);
  shade(ctx, FLUKES, -270, 270, [[0, `rgba(${SHEEN_RGB},0.3)`], [0.45, `rgba(${SHEEN_RGB},0.06)`], [1, `rgba(${SHADOW_RGB},0.3)`]]);
  pen.clipped(FLUKES, () => {
    for (let k = 0; k < 12; k++) {
      const u = k / 11;
      for (const lobe of [-1, 1]) {
        const tip = lobe < 0 ? { x: -1500, y: -268 } : { x: -1494, y: 268 };
        const from = { x: -1262, y: lobe * 16 };
        const to = { x: -1415 + (tip.x + 1415) * u, y: lobe * 6 + (tip.y - lobe * 6) * u };
        pen.hair([from, { x: (from.x + to.x) / 2 - 14, y: (from.y + to.y) / 2 }, to], 1.1 * ink, SHEEN, 0.12);
      }
    }
  });
  pen.hair(FLUKES.slice(2, 20).map((p) => ({ x: p.x + 3, y: p.y + 5 })), 2.4 * ink, SHEEN, 0.35);
  pen.stroke(FLUKES.slice(1, -1), 4.5 * ink, INK, 1, true);
}

/** The pale band round the tail stock, soft at both sides. */
function tailBand(pen: Pen): void {
  const g = pen.ctx.createLinearGradient(-1050, 0, -1250, 0);
  g.addColorStop(0, 'rgba(143,150,156,0)');
  g.addColorStop(0.45, 'rgba(143,150,156,0.5)');
  g.addColorStop(0.8, 'rgba(143,150,156,0.42)');
  g.addColorStop(1, 'rgba(143,150,156,0.1)');
  pen.ctx.fillStyle = g;
  pen.ctx.fillRect(-1260, -320, 215, 640);
}

/** The crown and its blowholes: a V-shaped pair, seen as a slit with a lit rim. */
function crown(pen: Pen, ink: number): void {
  const slit = curve([{ x: 676, y: -296 }, { x: 660, y: -290 }, { x: 640, y: -292 }, { x: 622, y: -298 }], 4);
  pen.fill([...slit, ...[...slit].reverse().map((p) => ({ x: p.x + 1, y: p.y - 6 }))], '#050608', 0.95);
  pen.hair(slit.map((p) => ({ x: p.x, y: p.y + 4 })), 1.6 * ink, SHEEN, 0.5);
  pen.hair(curve([{ x: 760, y: -272 }, { x: 660, y: -284 }, { x: 560, y: -278 }], 6), 1.2 * ink, SHEEN, 0.25);
}

/** The narrow bow: lit along its crest, its edge over the lips catching the light. */
function bow(pen: Pen, ink: number): void {
  const crest = TOP.filter((p) => p.x > 700 && p.x < 1490);
  pen.hair(crest.map((p) => ({ x: p.x, y: p.y + 5 })), 4 * ink, SHEEN, 0.35);
  pen.hair(ARCH.slice(2, -2).map((p) => ({ x: p.x, y: p.y - 6 })), 2.4 * ink, SHEEN, 0.3);
  // Faint lines down the side of the bow, turning it from the light.
  for (let x = 1460; x > 640; x -= (12 + pen.rng() * 16) * ink) {
    const y0 = topAt(x) + 10;
    const y1 = edgeAt(ARCH, x) - 4;
    if (y1 - y0 < 12) continue;
    pen.hair([{ x, y: y0 + (y1 - y0) * 0.3 }, { x: x - 6, y: y0 + (y1 - y0) * (0.65 + pen.rng() * 0.3) }], 0.8 * ink, SHEEN, 0.12);
  }
}

function paintBody(ctx: CanvasRenderingContext2D, seed: number, ink: number): void {
  const pen = new Pen(ctx, seed, WOBBLE);
  paintFlukes(pen, ink);
  washOf(pen, BODY, BLACK, 0.97, 5);
  pen.clipped(BODY, () => {
    tailBand(pen);
    for (const b of SCARS) paintBlotch(ctx, b);
    shade(ctx, BODY, SHADE_Y[0], SHADE_Y[1], SHADE);
    // Contour hairs that follow the round of the body, in light, not ink.
    for (let r = 1; r <= 7; r++) {
      const pts = TOP.filter((p) => p.x > -1180 && p.x < 520).map((p) => ({ x: p.x, y: p.y + (bottomAt(p.x) - p.y) * (0.06 + r * 0.035) }));
      pen.hair(pts, (1.6 - r * 0.12) * ink, SHEEN, 0.16 - r * 0.015);
    }
    for (let r = 1; r <= 6; r++) {
      const pts: Pt[] = [];
      for (let x = 260; x >= -1150; x -= 26) pts.push({ x, y: bottomAt(x) - r * 9 * ink });
      pen.hair(pts, 1 * ink, SHEEN, 0.08);
    }
    pen.stipple(BODY, 1600, (x, y) => 0.25 * clamp01(1 - (y - topAt(x)) / 160), 1.1 * Math.min(ink, 2), SHEEN);
    bow(pen, ink);
  });
  pen.stroke(TOP, 5.5 * ink, INK, 1, true);
  pen.stroke(BELLY_AFT, 5 * ink, INK, 1, true);
  pen.stroke(ARCH, 4 * ink, INK, 1, true);
  pen.hair(TOP.filter((p) => p.x > -1200 && p.x < 1480).map((p) => ({ x: p.x, y: p.y + 4 })), 1.6 * ink, SHEEN, 0.35);
  crown(pen, ink);
  // The eye, just above and behind the corner of the mouth, in pale folds.
  for (let k = 0; k < 3; k++) pen.hair(curve([{ x: EYE.x - 30 - k * 8, y: EYE.y + 4 }, { x: EYE.x, y: EYE.y - 20 - k * 7 }, { x: EYE.x + 30 + k * 8, y: EYE.y + 2 }], 5), 1.1 * ink, SHEEN, 0.3 - k * 0.07);
  pen.dot(EYE.x, EYE.y, EYE.r * 1.9, '#3b434c', 0.5);
  drawEye(pen, EYE, ink, SHEEN, '#0c0b0c');
}

const BODY_BOX: Box = { x0: -1530, x1: 1530, y0: -340, y1: 425 };
const SIZES = [0.08, 0.18, 0.36, 0.56] as const;
let sheets: Sheet[][] | null = null;
const sheetsNow = (): Sheet[][] => (sheets ??= bakeAll(BODY_BOX, SIZES, paintBody, 9107));

// ---------------------------------------------------------------- live: the mouth, the throat, the lips, the flipper

const rotJaw = (p: Pt, a: number): Pt => rotAbout(p, CORNER, a);

function drawCavity(ctx: CanvasRenderingContext2D, pen: Pen, a: number, ink: number): void {
  const lip = LIP.map((p) => rotJaw(p, a));
  const cavity = [...ARCH, ...lip];
  ctx.save();
  shapePath(ctx, cavity);
  const g = ctx.createLinearGradient(CORNER.x, CORNER.y, 1500, 120);
  g.addColorStop(0, 'rgba(8,4,6,1)');
  g.addColorStop(0.7, 'rgba(20,10,14,0.96)');
  g.addColorStop(1, 'rgba(34,22,28,0.7)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  pen.clipped(cavity, () => {
    // The long dark baleen curtain, longest mid-bow, its fringe combed back.
    drawBaleen(pen, ARCH, {
      lenAt: (u) => 30 + 470 * Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.8 * (1 - 0.35 * smooth(0.75, 1, u)),
      colourAt: (u) => (u < 0.1 ? '#2a2a2e' : '#1a1b1f'),
      edge: '#55575f', fringe: '#7d7468', gum: '#3a3036', lean: 0.12, count: 120,
    }, ink);
    // The fringe's mat, a lighter haze where the bristles cross.
    shade(ctx, cavity, -60, 300, [[0, 'rgba(120,110,96,0)'], [0.6, 'rgba(120,110,96,0.12)'], [1, 'rgba(120,110,96,0.2)']]);
  });
  pen.stroke(ARCH, 4 * ink, INK, 1, false);
}

function drawThroat(ctx: CanvasRenderingContext2D, pen: Pen, a: number, fill: number, ink: number): void {
  const th = throatOf(THROAT, a, fill);
  washOf(pen, th.shape, BLACK, 0.97);
  pen.clipped(th.shape, () => {
    shade(ctx, th.shape, 250, 460, [[0, `rgba(${SHEEN_RGB},0.08)`], [1, `rgba(${SHADOW_RGB},0.3)`]]);
    pen.hair(acrossThroat(th, 0.5), 1 * ink, SHEEN, 0.12);
  });
  pen.stroke(th.outer, 5 * ink, INK, 1, true);
}

/** The huge lower lips: black, rising to the bow, the white chin spotted along its edge. */
function drawLips(ctx: CanvasRenderingContext2D, pen: Pen, a: number, ink: number): void {
  ctx.save();
  ctx.translate(CORNER.x, CORNER.y);
  ctx.rotate(a);
  ctx.translate(-CORNER.x, -CORNER.y);
  washOf(pen, JAW_SHAPE, BLACK, 0.97, 3);
  pen.clipped(JAW_SHAPE, () => {
    // The white chin, soft-edged, then its spots.
    for (let k = 0; k < 4; k++) {
      const edge = Array.from({ length: 30 }, (_, i) => {
        const y = -170 + (i / 29) * 580;
        return { x: chinEdge(y) + 18 - k * 9, y };
      });
      pen.fill([{ x: 1600, y: -170 }, ...edge, { x: 1600, y: 410 }], CHIN_WHITE, k === 3 ? 0.9 : 0.22);
    }
    for (const b of CHIN_SPOTS.slice(0, 40)) paintBlotch(ctx, { ...b, rx: b.rx * 3, ry: b.ry * 2.4, alpha: 0.06, rgb: '90,96,104' });
    for (const b of CHIN_SPOTS) paintBlotch(ctx, b);
    // The lip's big round: lit along its top, falling into shadow at the bottom.
    shade(ctx, JAW_SHAPE, SHADE_Y[0], SHADE_Y[1], SHADE);
    for (let r = 1; r <= 6; r++) {
      const pts = LIP.slice(2, -6).map((p) => ({ x: p.x, y: p.y + r * 34 }));
      pen.hair(pts, 1 * ink, SHEEN, 0.14 - r * 0.015);
    }
    pen.hair(LIP.slice(1, -2).map((p) => ({ x: p.x, y: p.y + 8 })), 3.2 * ink, SHEEN, 0.32);
    pen.hair(LIP.slice(1, -2).map((p) => ({ x: p.x, y: p.y + 18 })), 2 * ink, SHEEN, 0.14);
    pen.stipple(JAW_SHAPE, 300, (x) => (x > 1150 ? 0.4 : 0.15), 1.1 * ink, INK);
  });
  pen.stroke([...LIP.slice(1), ...CHIN.slice(1)], 4.5 * ink, INK, 1, true);
  pen.hair(JAW_UNDER, 2.2 * ink, INK, 0.7);
  pen.hair(LIP_BACK.slice(0, -2), 1.4 * ink, SHEEN, 0.18);
  ctx.restore();
}

/** The broad paddle flipper, rounded at the tip. */
function drawFlipper(ctx: CanvasRenderingContext2D, pen: Pen, phase: number, ink: number): void {
  const ang = Math.PI - 0.72 + 0.06 * Math.sin(phase * 0.5);
  const dir = { x: Math.cos(ang), y: Math.sin(ang) };
  const nrm = { x: -dir.y, y: dir.x };
  const len = 330;
  const at = (u: number, side: number): Pt => {
    const w = (u < 0.3 ? 52 + 70 * u : 73 * Math.sqrt(Math.max(0, 1 - ((u - 0.3) / 0.7) ** 2)) + 1) * (side < 0 ? 0.8 : 1) * side;
    return { x: FIN_ROOT.x + dir.x * len * u + nrm.x * w, y: FIN_ROOT.y + dir.y * len * u + nrm.y * w };
  };
  const lead = Array.from({ length: 25 }, (_, i) => at(i / 24, -1));
  const trail = Array.from({ length: 25 }, (_, i) => at(1 - i / 24, 1));
  const shape = [...lead, ...trail];
  washOf(pen, shape, BLACK, 0.97);
  pen.clipped(shape, () => {
    const g = ctx.createLinearGradient(FIN_ROOT.x, FIN_ROOT.y, FIN_ROOT.x + dir.x * len, FIN_ROOT.y + dir.y * len);
    g.addColorStop(0, `rgba(${SHADOW_RGB},0.4)`);
    g.addColorStop(0.4, `rgba(${SHEEN_RGB},0.12)`);
    g.addColorStop(1, `rgba(${SHEEN_RGB},0.04)`);
    ctx.fillStyle = g;
    shapePath(ctx, shape);
    ctx.fill();
    pen.hair(lead.slice(3, -3).map((p) => ({ x: p.x + nrm.x * 6, y: p.y + nrm.y * 6 })), 3 * ink, SHEEN, 0.35);
  });
  pen.stroke([...lead.slice(1), ...trail.slice(0, -1)], 3.6 * ink, INK, 1, true);
}

// ---------------------------------------------------------------- the painting

const BEND_FROM = -250;
const WAG = 50;

export const BOWHEAD: RawWhale = {
  id: 'bowhead',
  name: 'BOWHEAD',
  painted: true,
  build: { depth: 0.26, head: 'bow', dorsal: 'none', flipper: 0.1 },
  mouth: { along: 0.06, below: 0.06 },
  prepare: () => {
    sheetsNow();
  },
  draw(ctx, len, gulp, t, beat) {
    const all = sheetsNow();
    const g = clamp01(gulp);
    ctx.save();
    const p = enterLocal(ctx, len, LOCAL_LEN, CENTRE_X, SIZES, t);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    drawFlexed(ctx, all[p.size]![p.boil]!, BEND_FROM, flexOf(BEND_FROM, FLUKE_TIP_X, WAG, beat));
    const a = g * GAPE_MAX;
    if (a > 0.005) drawCavity(ctx, livePen(ctx, 9400, 1, p.boil), a, p.ink);
    drawThroat(ctx, livePen(ctx, 9400, 2, p.boil), a, g * 0.3, p.ink);
    drawLips(ctx, livePen(ctx, 9400, 3, p.boil), a, p.ink);
    drawFlipper(ctx, livePen(ctx, 9400, 4, p.boil), beat, p.ink);
    ctx.restore();
  },
};
