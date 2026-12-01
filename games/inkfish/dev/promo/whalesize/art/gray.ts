import { PAPER_FILL } from '../../../../src/art/fish/kit';
import { INK, Pen, type Pt } from '../../../../src/art/pen';
import { createRng, type Rng } from '../../../../src/logic/rng';
import {
  acrossThroat, bakeAll, bellyLines, blotchOf, clamp01, curve, drawBaleen, drawEye, drawFlexed, edgeAt, enterLocal, flexOf, livePen, paintBlotch, rotAbout, shade, shapePath, smooth, throatOf, washOf,
  type Blotch, type Box, type Sheet, type Stops, type ThroatSpec,
} from './baleenKit';
import type { RawWhale } from './contract';

/**
 * The gray whale, the bottom feeder, in the house's painted pen and ink:
 * slate grey dappled all over with white and pale-grey blotches and scars,
 * crusted with clusters of barnacles ringed by orange whale lice, thickest on
 * the head. No dorsal fin: a low hump two thirds of the way back, then the
 * row of "knuckles" down the tail stock. A narrow, gently arched head, a
 * little downturned at the tip, with a few short throat grooves (not a
 * rorqual's pleats), paddle-shaped pointed flippers, broad flukes.
 *
 * Its gulp is the scoop: the jaw drops a little, the throat swells, the
 * short cream baleen shows and a plume of sediment pours out of the side of
 * the mouth.
 *
 * Local units: ~3,015 chin to fluke tip, snout along +x, belly +y.
 */

// ---------------------------------------------------------------- the shape

const KNUCKLES = { from: -640, to: -1190, n: 9 } as const;

/** The top line, with the hump and the knuckles raised off a smooth back. */
const TOP: readonly Pt[] = curve([
  { x: 1505, y: 0 }, { x: 1501, y: -13 }, { x: 1482, y: -27 }, { x: 1420, y: -50 }, { x: 1320, y: -80 }, { x: 1200, y: -108 }, { x: 1080, y: -132 },
  { x: 990, y: -148 }, { x: 955, y: -156 }, { x: 900, y: -164 }, { x: 760, y: -186 }, { x: 560, y: -212 }, { x: 340, y: -232 }, { x: 100, y: -242 },
  { x: -120, y: -240 }, { x: -320, y: -232 }, { x: -430, y: -234 }, { x: -500, y: -248 }, { x: -560, y: -246 }, { x: -640, y: -226 },
  { x: -780, y: -190 }, { x: -920, y: -148 }, { x: -1050, y: -104 }, { x: -1150, y: -68 }, { x: -1215, y: -48 }, { x: -1255, y: -38 },
], 10).map((p) => {
  if (p.x > KNUCKLES.from || p.x < KNUCKLES.to) return p;
  const u = (p.x - KNUCKLES.from) / (KNUCKLES.to - KNUCKLES.from);
  const ph = u * KNUCKLES.n;
  const h = 15 * (1 - 0.55 * u);
  return { x: p.x, y: p.y - h * Math.max(0, Math.sin(Math.PI * (ph % 1))) ** 1.6 };
});
/** The crest of each knuckle. */
const KNUCKLE_AT: readonly number[] = Array.from({ length: KNUCKLES.n }, (_, i) => KNUCKLES.from + ((i + 0.5) / KNUCKLES.n) * (KNUCKLES.to - KNUCKLES.from));

/** The mouth line: arched, rising a little behind the tip, then curving down to the corner. */
const UPPER_LIP = curve([
  { x: 1505, y: 0 }, { x: 1501, y: 10 }, { x: 1452, y: 15 }, { x: 1350, y: 13 }, { x: 1250, y: 15 }, { x: 1150, y: 23 }, { x: 1062, y: 38 },
  { x: 996, y: 58 }, { x: 960, y: 77 }, { x: 946, y: 90 },
]);
const LOWER_LIP: readonly Pt[] = [...UPPER_LIP].reverse().map((p) => ({ x: p.x, y: p.y + 3 }));
const CHIN: readonly Pt[] = [{ x: 1508, y: 18 }, { x: 1510, y: 34 }, { x: 1503, y: 50 }, { x: 1494, y: 60 }];
const JAW_UNDER = curve([{ x: 1494, y: 60 }, { x: 1420, y: 92 }, { x: 1300, y: 122 }, { x: 1160, y: 145 }, { x: 1040, y: 158 }, { x: 962, y: 165 }]);
const JAW_SHAPE: readonly Pt[] = [...LOWER_LIP, ...CHIN, ...JAW_UNDER.slice(1)];
const PIVOT: Pt = { x: 946, y: 92 };
const GAPE_MAX = 0.34;

const END: Pt = { x: 420, y: 246 };
const ROOT = curve([{ x: 962, y: 165 }, { x: 850, y: 186 }, { x: 720, y: 210 }, { x: 560, y: 232 }, END]);
const THROAT: ThroatSpec = {
  shut: curve([{ x: 1494, y: 60 }, { x: 1420, y: 100 }, { x: 1300, y: 140 }, { x: 1150, y: 172 }, { x: 1000, y: 196 }, { x: 850, y: 214 }, { x: 700, y: 229 }, { x: 560, y: 240 }, END]),
  under: JAW_UNDER, root: ROOT, pivot: PIVOT, balloon: { base: 14, perLength: 0.05 }, samples: 56,
};
const BELLY_AFT = curve([END, { x: 200, y: 254 }, { x: 0, y: 253 }, { x: -250, y: 240 }, { x: -500, y: 208 }, { x: -750, y: 160 }, { x: -950, y: 112 }, { x: -1100, y: 72 }, { x: -1200, y: 50 }, { x: -1255, y: 40 }]);

const FLUKES: readonly Pt[] = [
  ...curve([{ x: -1236, y: -40 }, { x: -1300, y: -86 }, { x: -1385, y: -160 }, { x: -1462, y: -210 }, { x: -1500, y: -224 }]),
  ...curve([{ x: -1500, y: -224 }, { x: -1478, y: -186 }, { x: -1440, y: -120 }, { x: -1430, y: -70 }, { x: -1404, y: -28 }, { x: -1394, y: 0 }]).slice(1),
  ...curve([{ x: -1394, y: 0 }, { x: -1404, y: 30 }, { x: -1432, y: 74 }, { x: -1440, y: 126 }, { x: -1476, y: 190 }, { x: -1494, y: 222 }]).slice(1),
  ...curve([{ x: -1494, y: 222 }, { x: -1456, y: 206 }, { x: -1380, y: 152 }, { x: -1300, y: 88 }, { x: -1236, y: 44 }]).slice(1),
];
const EYE = { x: 908, y: 62, r: 10 } as const;
const FIN_ROOT: Pt = { x: 790, y: 196 };

const CHIN_X = 1510;
const FLUKE_TIP_X = -1500;
const LOCAL_LEN = CHIN_X - FLUKE_TIP_X;
const CENTRE_X = (CHIN_X + FLUKE_TIP_X) / 2;

const BODY: readonly Pt[] = [
  ...TOP,
  ...[...BELLY_AFT].reverse(),
  ...[...ROOT].reverse().map((p) => ({ x: p.x, y: p.y + 10 })),
  ...[...UPPER_LIP].reverse(),
];

const topAt = (x: number): number => edgeAt(TOP, x);
const bottomAt = (x: number): number => (x < END.x ? edgeAt(BELLY_AFT, x) : x < 960 ? edgeAt(ROOT, x) : edgeAt(UPPER_LIP, x));

// ---------------------------------------------------------------- colours

const SLATE = '#69737a';
const WASH = 0.9;
const LIGHT = '#eef1f0';
const LIGHT_RGB = '236,240,238';
const SHADOW_RGB = '14,20,26';
const PALE_RGB = '226,230,226';
const DARK_RGB = '34,40,46';
const BARNACLE = '#e6dec6';
const BARNACLE_SHADE = '#a79d82';
const LOUSE = '#e3913f';
const LOUSE_DARK = '#9c5220';
const WOBBLE = 1.4;

const SHADE_Y: readonly [number, number] = [-250, 255];
const SHADE: Stops = [[0, `rgba(${LIGHT_RGB},0.3)`], [0.2, `rgba(${LIGHT_RGB},0.06)`], [0.5, `rgba(${SHADOW_RGB},0.08)`], [0.82, `rgba(${SHADOW_RGB},0.4)`], [1, `rgba(${SHADOW_RGB},0.3)`]];

// ---------------------------------------------------------------- mottling, barnacles, lice

const MOTTLE: readonly Blotch[] = (() => {
  const rng = createRng(4021);
  const out: Blotch[] = [];
  while (out.length < 950) {
    const x = -1240 + rng() * 2730;
    const top = topAt(x) + 4;
    const y = top + (bottomAt(x) - top) * rng();
    const light = rng() < 0.72;
    const r = (4 + rng() * rng() * 26) * (x > 1000 ? 0.75 : 1) * (x < -900 ? 0.7 : 1);
    out.push(blotchOf(rng, x, y, r, light ? PALE_RGB : DARK_RGB, light ? 0.34 : 0.18, light));
  }
  // A few broad pale patches, so the dapple isn't even all over.
  for (let i = 0; i < 26; i++) {
    const x = -1100 + rng() * 2400;
    const top = topAt(x) + 10;
    out.push(blotchOf(rng, x, top + (bottomAt(x) - top) * rng() * 0.75, 36 + rng() * 50, PALE_RGB, 0.12, true, 1.5));
  }
  return out;
})();

/** Rings left where barnacles fell off: pale circles. */
const SCAR_RINGS: readonly { x: number; y: number; r: number }[] = (() => {
  const rng = createRng(4049);
  return Array.from({ length: 70 }, () => {
    const x = -900 + rng() * 2300;
    const top = topAt(x) + 8;
    return { x, y: top + (bottomAt(x) - top) * rng() * 0.7, r: 5 + rng() * 6 };
  });
})();

interface Barnacle { readonly x: number; readonly y: number; readonly r: number; readonly rot: number }
interface Cluster { readonly barnacles: readonly Barnacle[]; readonly lice: readonly Barnacle[] }

function clusterOf(rng: Rng, cx: number, cy: number, n: number, spread: number): Cluster {
  const barnacles: Barnacle[] = [];
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * spread;
    barnacles.push({ x: cx + Math.cos(a) * d * 1.4, y: cy + Math.sin(a) * d * 0.8, r: 7 + rng() * 9, rot: rng() * Math.PI });
  }
  const lice: Barnacle[] = [];
  for (let i = 0; i < n * 1.6; i++) {
    const a = rng() * Math.PI * 2;
    const d = spread * (0.6 + rng() * 0.7);
    lice.push({ x: cx + Math.cos(a) * d * 1.4, y: cy + Math.sin(a) * d * 0.8, r: 2.6 + rng() * 2, rot: rng() * Math.PI });
  }
  return { barnacles, lice };
}

/** Clusters on the body: thickest on the rostrum and round the blowholes, a few on the back and the hump. */
const BODY_CLUSTERS: readonly Cluster[] = (() => {
  const rng = createRng(4093);
  const spots: readonly (readonly [number, number, number, number])[] = [
    [1430, -22, 10, 22], [1350, -46, 18, 34], [1250, -72, 16, 32], [1150, -94, 14, 28], [1050, -118, 12, 26], [1180, -40, 9, 20], [1300, -12, 6, 14],
    [990, -100, 7, 18], [1000, 20, 6, 16],
    [870, -140, 10, 26], [760, -110, 6, 18], [620, -180, 9, 22], [430, -200, 7, 20], [200, -130, 5, 16], [-80, -205, 6, 18],
    [-480, -222, 8, 20], [-300, -120, 4, 14], [-760, -150, 5, 14], [1060, 0, 6, 16],
  ];
  return spots.map(([x, y, n, s]) => clusterOf(rng, x, y, n, s));
})();
const JAW_CLUSTERS: readonly Cluster[] = (() => {
  const rng = createRng(4111);
  return [clusterOf(rng, 1380, 48, 9, 18), clusterOf(rng, 1210, 92, 7, 18), clusterOf(rng, 1470, 34, 4, 10)];
})();

function paintCluster(pen: Pen, c: Cluster, ink: number): void {
  // Orange whale lice crawling round the barnacles' edges.
  for (const l of c.lice) {
    pen.dot(l.x + 0.6, l.y + 0.8, l.r * 1.1, LOUSE_DARK, 0.5);
    pen.dot(l.x, l.y, l.r, LOUSE, 0.9);
  }
  for (const b of c.barnacles) {
    const { ctx } = pen;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);
    // The shadow it casts, the crusty cone, the dark opening at its top.
    ctx.fillStyle = 'rgba(16,20,24,0.35)';
    ctx.beginPath();
    ctx.ellipse(1.5, 2.5, b.r * 1.05, b.r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = BARNACLE;
    ctx.beginPath();
    ctx.ellipse(0, 0, b.r, b.r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = BARNACLE_SHADE;
    ctx.beginPath();
    ctx.ellipse(0.8, 1.2, b.r * 0.62, b.r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a4438';
    ctx.beginPath();
    ctx.ellipse(0.4, 0.6, b.r * 0.32, b.r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 0.9 * ink;
    ctx.beginPath();
    ctx.ellipse(0, 0, b.r, b.r * 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    // The plates' ridges.
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 0.6 * ink;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * b.r * 0.4, Math.sin(a) * b.r * 0.3);
      ctx.lineTo(Math.cos(a) * b.r * 0.95, Math.sin(a) * b.r * 0.76);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- the body sprite

function paintFlukes(pen: Pen, ink: number): void {
  const { ctx } = pen;
  washOf(pen, FLUKES, SLATE, WASH, 4);
  pen.clipped(FLUKES, () => {
    for (const b of MOTTLE.slice(0, 60)) paintBlotch(ctx, b, { x: -1260 - ((b.x + 1240) % 230), y: b.y * 0.9 });
  });
  shade(ctx, FLUKES, -230, 230, [[0, `rgba(${LIGHT_RGB},0.16)`], [0.5, `rgba(${SHADOW_RGB},0.12)`], [1, `rgba(${SHADOW_RGB},0.46)`]]);
  pen.clipped(FLUKES, () => {
    for (let k = 0; k < 13; k++) {
      const u = k / 12;
      for (const lobe of [-1, 1]) {
        const tip = lobe < 0 ? { x: -1500, y: -224 } : { x: -1494, y: 222 };
        const from = { x: -1255, y: lobe * 14 };
        const to = { x: -1410 + (tip.x + 1410) * u, y: lobe * 4 + (tip.y - lobe * 4) * u };
        pen.hair([from, { x: (from.x + to.x) / 2 - 14, y: (from.y + to.y) / 2 }, to], 1.1 * ink, INK, 0.28);
      }
    }
  });
  pen.stroke(FLUKES.slice(1, -1), 4.5 * ink, INK, 1, true);
}

/** The hump and the knuckles: each crest lit, a soft shadow behind it. */
function ridge(pen: Pen, ink: number): void {
  const hump = TOP.filter((p) => p.x < -420 && p.x > -650);
  pen.hair(hump.map((p) => ({ x: p.x, y: p.y + 5 })), 3.4 * ink, LIGHT, 0.35);
  pen.hair(hump.map((p) => ({ x: p.x - 10, y: p.y + 22 })), 1.1 * ink, INK, 0.3);
  KNUCKLE_AT.forEach((x, i) => {
    const y = topAt(x);
    const w = 30 * (1 - i * 0.04);
    pen.hair(curve([{ x: x + w * 0.5, y: y + 6 }, { x, y: y + 3 }, { x: x - w * 0.5, y: y + 7 }], 4), 2.4 * ink, LIGHT, 0.4);
    pen.hair(curve([{ x: x - w * 0.15, y: y + 6 }, { x: x - w * 0.45, y: y + 14 }, { x: x - w * 0.6, y: y + 22 }], 4), 1 * ink, INK, 0.35);
  });
}

/** The arched rostrum: its crest catching the light, the edge where it turns down, short strokes down its side. */
function rostrum(pen: Pen, ink: number): void {
  const along = TOP.filter((p) => p.x > 980 && p.x < 1495);
  pen.hair(along.map((p) => ({ x: p.x, y: p.y + 4 })), 3.6 * ink, LIGHT, 0.3);
  const edge = along.map((p) => ({ x: p.x, y: p.y + 10 + 14 * smooth(1490, 1000, p.x) }));
  pen.hair(edge, 1.2 * ink, INK, 0.35);
  for (let x = 1470; x > 980; x -= (10 + pen.rng() * 14) * ink) {
    const y = edgeAt(edge, x) + 2 + pen.rng() * 3;
    const len = (0.2 + pen.rng() * 0.3) * (edgeAt(UPPER_LIP, x) - y);
    pen.hair([{ x, y }, { x: x - 2 - len * 0.3, y: y + len }], (0.6 + pen.rng() * 0.5) * ink, INK, 0.1 + pen.rng() * 0.12);
  }
  pen.hair(UPPER_LIP.slice(1, -3).map((p) => ({ x: p.x, y: p.y - 5 })), 2.2 * ink, '#b9c1c3', 0.3);
}

/** The paired blowholes in a shallow dip, V-shaped from above, seen here as a dark slit with a lit rim. */
function blowholes(pen: Pen, ink: number): void {
  const slit = curve([{ x: 985, y: -146 }, { x: 968, y: -140 }, { x: 948, y: -144 }, { x: 930, y: -152 }], 4);
  pen.fill([...slit, ...[...slit].reverse().map((p) => ({ x: p.x + 1, y: p.y - 6 }))], '#0b0e12', 0.85);
  pen.hair(slit, 1.5 * ink, INK, 0.85);
  pen.hair(slit.map((p) => ({ x: p.x, y: p.y + 4 })), 1.2 * ink, LIGHT, 0.35);
}

function paintBody(ctx: CanvasRenderingContext2D, seed: number, ink: number): void {
  const pen = new Pen(ctx, seed, WOBBLE);
  paintFlukes(pen, ink);
  washOf(pen, BODY, SLATE, WASH, 6);
  pen.clipped(BODY, () => {
    for (const b of MOTTLE) paintBlotch(ctx, b);
    for (const s of SCAR_RINGS) {
      ctx.strokeStyle = `rgba(${PALE_RGB},0.4)`;
      ctx.lineWidth = s.r * 0.35;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.r, s.r * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    shade(ctx, BODY, SHADE_Y[0], SHADE_Y[1], SHADE);
    bellyLines(pen, 380, -1150, bottomAt, (x) => bottomAt(x) - topAt(x), ink, 9, 0.45);
    pen.stipple(BODY, 3800, (x, y) => {
      const u = clamp01((y - topAt(x)) / Math.max(1, bottomAt(x) - topAt(x)));
      return 0.06 + 0.45 * u * u;
    }, 1.1 * Math.min(ink, 2), INK);
    for (let k = 1; k <= 3; k++) {
      pen.hair(TOP.filter((p) => p.x > -420 && p.x < 900).map((p) => ({ x: p.x, y: p.y + 7 + k * 9 * ink })), (3 - k * 0.7) * ink, LIGHT, 0.26 - k * 0.06);
    }
    rostrum(pen, ink);
    ridge(pen, ink);
    for (const c of BODY_CLUSTERS) paintCluster(pen, c, ink);
  });
  pen.stroke(TOP, 5.5 * ink, INK, 1, true);
  pen.stroke(BELLY_AFT, 5 * ink, INK, 1, true);
  pen.stroke(UPPER_LIP, 4 * ink, INK, 1, true);
  blowholes(pen, ink);
  drawEye(pen, EYE, ink, LIGHT);
}

const BODY_BOX: Box = { x0: -1530, x1: 1530, y0: -290, y1: 285 };
const SIZES = [0.08, 0.18, 0.36, 0.56] as const;
let sheets: Sheet[][] | null = null;
const sheetsNow = (): Sheet[][] => (sheets ??= bakeAll(BODY_BOX, SIZES, paintBody, 6203));

// ---------------------------------------------------------------- live: the mouth, the throat, the jaw, the flipper, the plume

const rotJaw = (p: Pt, a: number): Pt => rotAbout(p, PIVOT, a);

function drawCavity(ctx: CanvasRenderingContext2D, pen: Pen, a: number, ink: number): void {
  const lower = LOWER_LIP.map((p) => rotJaw(p, a));
  const cavity = [...UPPER_LIP, ...lower];
  ctx.save();
  shapePath(ctx, cavity);
  const g = ctx.createLinearGradient(PIVOT.x, PIVOT.y, 1505, 40);
  g.addColorStop(0, 'rgba(12,6,8,1)');
  g.addColorStop(0.7, 'rgba(26,14,18,0.95)');
  g.addColorStop(1, 'rgba(40,26,26,0.6)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  pen.clipped(cavity, () => {
    // The big tongue on the floor of the mouth.
    pen.fill([...lower, ...[...lower].reverse().map((p) => ({ x: p.x - 10, y: p.y - 18 }))], '#8a5a5e', 0.75);
    drawBaleen(pen, UPPER_LIP, {
      lenAt: (u) => 10 + 46 * smooth(0.02, 0.55, u) * (1 - 0.35 * smooth(0.85, 1, u)),
      colourAt: (u) => (u < 0.5 ? '#ddd0a4' : '#d2c497'),
      edge: '#f6efd6', fringe: '#c8b98e', gum: '#7a6a66', lean: 0.22, count: 90,
    }, ink);
  });
  pen.stroke(UPPER_LIP, 4 * ink, INK, 1, false);
}

function drawThroat(ctx: CanvasRenderingContext2D, pen: Pen, a: number, fill: number, ink: number): void {
  const th = throatOf(THROAT, a, fill);
  washOf(pen, th.shape, SLATE, WASH);
  pen.clipped(th.shape, () => {
    for (const b of MOTTLE.slice(200, 260)) paintBlotch(ctx, b, acrossThroat(th, 0.5)[Math.floor(((b.x + 1240) / 2730) * (th.inner.length - 1))]!);
    shade(ctx, th.shape, SHADE_Y[0], SHADE_Y[1], SHADE);
    // Two to five short grooves under the chin.
    [0.3, 0.52, 0.72].forEach((k, i) => {
      const line = acrossThroat(th, k);
      const from = Math.floor(line.length * (0.06 + i * 0.03));
      const to = Math.floor(line.length * (0.42 - i * 0.05));
      pen.hair(line.slice(from, to), (1.4 + fill * 2) * ink, INK, 0.45);
      pen.hair(line.slice(from + 1, to - 1).map((p) => ({ x: p.x, y: p.y + 3 })), 1.2 * ink, LIGHT, 0.25);
    });
    pen.stipple(th.shape, 260, () => 0.35, 1.1 * ink, INK);
  });
  pen.hair(ROOT, 1.2 * ink, INK, 0.3);
  pen.stroke(th.outer, 5 * ink, INK, 1, true);
}

function drawJaw(ctx: CanvasRenderingContext2D, pen: Pen, a: number, ink: number): void {
  ctx.save();
  ctx.translate(PIVOT.x, PIVOT.y);
  ctx.rotate(a);
  ctx.translate(-PIVOT.x, -PIVOT.y);
  washOf(pen, JAW_SHAPE, SLATE, WASH, 3);
  pen.clipped(JAW_SHAPE, () => {
    for (const b of MOTTLE) if (b.x > 960 && b.x < 1500 && b.y > 20 && b.y < 170) paintBlotch(ctx, b, { x: b.x, y: edgeAt(LOWER_LIP, b.x) + 6 + ((b.y - 20) / 150) * (edgeAt(JAW_UNDER, b.x) - edgeAt(LOWER_LIP, b.x) - 8) });
    shade(ctx, JAW_SHAPE, 0, 170, [[0, `rgba(${LIGHT_RGB},0.12)`], [0.6, `rgba(${SHADOW_RGB},0.12)`], [1, `rgba(${SHADOW_RGB},0.4)`]]);
    for (let k = 1; k <= 3; k++) pen.hair(JAW_UNDER.slice(1, -1).map((p) => ({ x: p.x, y: p.y - k * 7 * ink })), 1 * ink, INK, 0.35 - k * 0.08);
    pen.stipple(JAW_SHAPE, 240, (_x, y) => clamp01((y - 30) / 120) * 0.6 + 0.05, 1.1 * ink, INK);
    for (const c of JAW_CLUSTERS) paintCluster(pen, c, ink);
  });
  pen.stroke([...LOWER_LIP.slice(1), ...CHIN], 4.5 * ink, INK, 1, true);
  pen.hair(JAW_UNDER.slice(0, -2), 2 * ink, INK, 0.65);
  ctx.restore();
}

/** The paddle flipper: broad and pointed, mottled, pale along its trailing edge. */
function drawFlipper(ctx: CanvasRenderingContext2D, pen: Pen, phase: number, ink: number): void {
  const ang = Math.PI - 0.6 + 0.06 * Math.sin(phase * 0.5);
  const dir = { x: Math.cos(ang), y: Math.sin(ang) };
  const nrm = { x: -dir.y, y: dir.x };
  const len = 315;
  const at = (u: number, side: number): Pt => {
    const w = (u < 0.3 ? 40 + 80 * u : 64 * ((1 - u) / 0.7) ** 0.7 + 2) * (side < 0 ? 0.75 : 1) * side;
    return { x: FIN_ROOT.x + dir.x * len * u + nrm.x * w, y: FIN_ROOT.y + dir.y * len * u + nrm.y * w };
  };
  const lead = Array.from({ length: 23 }, (_, i) => at(i / 22, -1));
  const trail = Array.from({ length: 23 }, (_, i) => at(1 - i / 22, 1));
  const shape = [...lead, ...trail];
  washOf(pen, shape, SLATE, WASH);
  pen.clipped(shape, () => {
    for (const b of MOTTLE.slice(300, 330)) paintBlotch(ctx, b, at(((b.x + 1240) / 2730) * 0.9, (b.y % 2) - 0.5));
    const g = ctx.createLinearGradient(FIN_ROOT.x, FIN_ROOT.y, FIN_ROOT.x + dir.x * len, FIN_ROOT.y + dir.y * len);
    g.addColorStop(0, `rgba(${SHADOW_RGB},0.45)`);
    g.addColorStop(0.3, `rgba(${SHADOW_RGB},0.12)`);
    g.addColorStop(1, `rgba(${SHADOW_RGB},0.3)`);
    ctx.fillStyle = g;
    shapePath(ctx, shape);
    ctx.fill();
    pen.hair(trail.slice(2, -3).map((p) => ({ x: p.x - nrm.x * 5, y: p.y - nrm.y * 5 })), 4 * ink, '#e2e6e4', 0.5);
  });
  pen.stroke([...lead.slice(1), ...trail.slice(0, -1)], 3.6 * ink, INK, 1, true);
}

/** Sediment pouring out of the side of the mouth through the baleen, billowing up and back. */
function drawPlume(ctx: CanvasRenderingContext2D, g: number, t: number): void {
  if (g < 0.04) return;
  const rng = createRng(733);
  ctx.save();
  for (let i = 0; i < 22; i++) {
    const seed = rng();
    const u = (t * 0.32 + seed) % 1;
    const src = UPPER_LIP[Math.floor(UPPER_LIP.length * (0.15 + 0.75 * rng()))]!;
    const x = src.x - 420 * u - 40 * rng();
    const y = src.y + 40 - 110 * u * (0.4 + 0.8 * rng());
    const r = 30 + 120 * u * (0.6 + 0.6 * rng());
    const a = g * 0.7 * Math.sin(Math.PI * Math.min(1, u * 1.25 + 0.08));
    if (a <= 0.005) continue;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(204,184,140,${a.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(184,164,120,${(a * 0.55).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(170,150,110,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Grains and flecks pouring out between the baleen.
  ctx.fillStyle = 'rgb(96,80,56)';
  for (let i = 0; i < 90; i++) {
    const u = (t * 0.5 + rng()) % 1;
    const src = UPPER_LIP[Math.floor(UPPER_LIP.length * (0.15 + 0.8 * rng()))]!;
    ctx.globalAlpha = g * 0.8 * (1 - u);
    ctx.fillRect(src.x - 380 * u * rng(), src.y + 40 - 100 * u * rng(), 4, 4);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the painting

const BEND_FROM = -200;
const WAG = 44;

export const GRAY_WHALE: RawWhale = {
  id: 'gray',
  name: 'GRAY WHALE',
  painted: true,
  build: { depth: 0.18, head: 'rorqual', dorsal: 'hump', flipper: 0.12 },
  mouth: { along: 0.05, below: 0.035 },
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
    if (a > 0.005) drawCavity(ctx, livePen(ctx, 6400, 1, p.boil), a, p.ink);
    drawThroat(ctx, livePen(ctx, 6400, 2, p.boil), a, g * 0.6, p.ink);
    drawJaw(ctx, livePen(ctx, 6400, 3, p.boil), a, p.ink);
    drawFlipper(ctx, livePen(ctx, 6400, 4, p.boil), beat, p.ink);
    drawPlume(ctx, g, t);
    ctx.restore();
  },
};
