import { PAPER_FILL } from '../../../../src/art/fish/kit';
import { INK, Pen, type Pt } from '../../../../src/art/pen';
import { createRng } from '../../../../src/logic/rng';
import { resample } from '../../kraken/whale';
import {
  bakeAll, bellyLines, blotchOf, clamp01, curve, drawBaleen, drawEye, drawFlexed, edgeAt, enterLocal, flexOf, lerpPt, livePen, paintBlotch, shade, shapePath, smooth, washOf,
  type Blotch, type Box, type Sheet, type Stops,
} from './baleenKit';
import type { RawWhale } from './contract';

/**
 * The fin whale, the second-longest animal alive, built like
 * foodchain/art/blueWhale.ts (the same lunge: the jaw drops ~83 degrees and
 * the pleated throat balloons) but its own animal: slimmer (about 11 times
 * as long as deep), a sharper V-shaped head, a falcate dorsal fin set two
 * thirds of the way back, the sharp "razorback" ridge down the tail stock,
 * and smooth dark grey-brown skin over a white belly, not the blue's dapple.
 * Its signature is lopsided: the RIGHT lower jaw is white and the LEFT one
 * dark. The video shows the left side, so the near jaw is dark, with a pale
 * chevron swept back over the shoulder; the white right jaw shows inside
 * the mouth and under the chin as the lunge opens.
 *
 * Local units: 3,016 chin to fluke tip, snout along +x, belly +y.
 */

// ---------------------------------------------------------------- the shape

const TOP = curve([
  { x: 1500, y: 4 }, { x: 1497, y: -6 }, { x: 1474, y: -13 }, { x: 1410, y: -19 }, { x: 1300, y: -27 }, { x: 1180, y: -38 }, { x: 1085, y: -50 },
  { x: 1058, y: -56 }, { x: 1040, y: -68 }, { x: 1024, y: -73 }, { x: 1008, y: -67 }, { x: 997, y: -62 }, { x: 984, y: -65 },
  { x: 950, y: -73 }, { x: 870, y: -87 }, { x: 720, y: -107 }, { x: 480, y: -122 }, { x: 200, y: -128 }, { x: -100, y: -124 },
  { x: -380, y: -114 }, { x: -620, y: -100 }, { x: -800, y: -86 }, { x: -960, y: -70 }, { x: -1100, y: -52 }, { x: -1200, y: -38 }, { x: -1250, y: -31 },
], 12);
const UPPER_LIP = curve([
  { x: 1500, y: 4 }, { x: 1497, y: 11 }, { x: 1450, y: 13 }, { x: 1320, y: 12 }, { x: 1180, y: 13 }, { x: 1060, y: 18 },
  { x: 980, y: 29 }, { x: 936, y: 41 }, { x: 910, y: 53 }, { x: 902, y: 59 },
]);
const NAVEL: Pt = { x: -20, y: 136 };
const ROOT = curve([{ x: 905, y: 84 }, { x: 780, y: 90 }, { x: 600, y: 98 }, { x: 400, y: 110 }, { x: 200, y: 122 }, NAVEL]);
const BELLY_AFT = curve([NAVEL, { x: -250, y: 128 }, { x: -550, y: 108 }, { x: -850, y: 78 }, { x: -1050, y: 54 }, { x: -1180, y: 38 }, { x: -1250, y: 31 }]);
const THROAT_SHUT = curve([
  { x: 1502, y: 46 }, { x: 1440, y: 63 }, { x: 1330, y: 87 }, { x: 1180, y: 112 }, { x: 1000, y: 132 }, { x: 800, y: 144 },
  { x: 560, y: 150 }, { x: 320, y: 148 }, { x: 140, y: 143 }, NAVEL,
]);
const LOWER_LIP = curve([
  { x: 902, y: 59 }, { x: 934, y: 41 }, { x: 982, y: 27 }, { x: 1060, y: 16 }, { x: 1180, y: 11 }, { x: 1320, y: 10 }, { x: 1450, y: 12 }, { x: 1506, y: 11 },
]);
const CHIN: readonly Pt[] = [{ x: 1514, y: 18 }, { x: 1517, y: 28 }, { x: 1513, y: 38 }, { x: 1502, y: 46 }];
const JAW_UNDER = curve([{ x: 1502, y: 46 }, { x: 1420, y: 57 }, { x: 1300, y: 64 }, { x: 1160, y: 72 }, { x: 1030, y: 78 }, { x: 950, y: 82 }, { x: 905, y: 84 }]);
const JAW_SHAPE: readonly Pt[] = [...LOWER_LIP, ...CHIN, ...JAW_UNDER.slice(1)];
const PIVOT: Pt = { x: 902, y: 66 };
const GAPE_MAX = 1.45;

/** Falcate: the leading edge sweeps up and back to a hooked tip, the trailing edge curves in. */
const DORSAL = curve([
  { x: -596, y: -98 }, { x: -640, y: -110 }, { x: -690, y: -130 }, { x: -726, y: -156 }, { x: -748, y: -172 }, { x: -758, y: -175 },
  { x: -750, y: -163 }, { x: -746, y: -142 }, { x: -754, y: -114 }, { x: -782, y: -86 },
], 7);
const FLUKES: readonly Pt[] = [
  ...curve([{ x: -1230, y: -33 }, { x: -1300, y: -72 }, { x: -1390, y: -136 }, { x: -1470, y: -180 }, { x: -1500, y: -192 }]),
  ...curve([{ x: -1500, y: -192 }, { x: -1468, y: -146 }, { x: -1430, y: -82 }, { x: -1402, y: -27 }, { x: -1392, y: 0 }]).slice(1),
  ...curve([{ x: -1392, y: 0 }, { x: -1402, y: 30 }, { x: -1440, y: 90 }, { x: -1476, y: 154 }, { x: -1492, y: 192 }]).slice(1),
  ...curve([{ x: -1492, y: 192 }, { x: -1458, y: 180 }, { x: -1380, y: 126 }, { x: -1300, y: 70 }, { x: -1230, y: 33 }]).slice(1),
];
const EYE = { x: 862, y: 30, r: 9 } as const;
const FIN_ROOT: Pt = { x: 742, y: 92 };

const CHIN_X = 1516;
const FLUKE_TIP_X = -1500;
const LOCAL_LEN = CHIN_X - FLUKE_TIP_X;
const CENTRE_X = (CHIN_X + FLUKE_TIP_X) / 2;

const BODY: readonly Pt[] = [
  ...TOP,
  ...[...BELLY_AFT].reverse(),
  ...[...ROOT].reverse().map((p) => ({ x: p.x, y: p.y + 9 * smooth(0, 220, p.x) })),
  ...[...UPPER_LIP].reverse(),
];

const topAt = (x: number): number => edgeAt(TOP, x);
const bottomAt = (x: number): number => (x < NAVEL.x ? edgeAt(BELLY_AFT, x) : x < 900 ? edgeAt(ROOT, x) : edgeAt(UPPER_LIP, x));

// ---------------------------------------------------------------- colours

const BACK = '#3c4148';
const BACK_A = 0.34;
const JAW_DARK = '#353a41';
const WHITE = '#f1efe8';
const RIGHT_JAW = '#ebe8de';
const LIGHT = '#e9eef1';
const LIGHT_RGB = '232,238,242';
const SHADOW_RGB = '10,14,22';
const CHEVRON_RGB = '196,204,210';
const SCAR_RGB = '214,220,224';
const GROOVE = '#2c333b';
const STRETCH = '#f4f2ec';
const LINING = '#6e4352';
const WOBBLE = 1.4;

const SHADE_Y: readonly [number, number] = [-130, 152];
const SHADE: Stops = [[0, `rgba(${LIGHT_RGB},0.3)`], [0.18, `rgba(${LIGHT_RGB},0.06)`], [0.5, `rgba(${SHADOW_RGB},0.06)`], [0.82, `rgba(${SHADOW_RGB},0.3)`], [1, `rgba(${SHADOW_RGB},0.22)`]];

/** How much of the flank (from the belly up) is white: lower towards the head on this, the dark left side. */
const whiteShare = (x: number): number => 0.42 - 0.2 * smooth(250, 950, x) - 0.08 * smooth(-800, -1200, x);

/** The dark back laid down in soft layers, so it melts into the white belly along the flank. */
function countershade(pen: Pen, from: number, to: number): void {
  for (let k = 0; k < 7; k++) {
    const line: Pt[] = [];
    for (let x = from; x >= to; x -= 20) {
      const top = topAt(x);
      const low = bottomAt(x);
      const d = low - top;
      const wave = 6 * Math.sin(x * 0.011 + k);
      line.push({ x, y: low - d * whiteShare(x) * (0.55 + k * 0.13) + wave });
    }
    const shape = [{ x: from, y: -400 }, ...line, { x: to, y: -400 }];
    pen.fill(shape, BACK, BACK_A + (k === 0 ? 0.12 : 0));
  }
}

// ---------------------------------------------------------------- marks

/** A few pale scars: cookie-cutter ovals and the odd long scrape. */
const SCARS: readonly Blotch[] = (() => {
  const rng = createRng(9071);
  const out: Blotch[] = [];
  while (out.length < 45) {
    const x = -1200 + rng() * 2300;
    const top = topAt(x) + 6;
    const y = top + (bottomAt(x) - top) * (0.05 + rng() * 0.5);
    out.push(blotchOf(rng, x, y, 2 + rng() * rng() * 6, SCAR_RGB, 0.2, false, 1.3));
  }
  return out;
})();

/** The pale chevron: a soft grey band swept from behind the blowholes back and down over the shoulder. */
function chevron(pen: Pen): void {
  // A narrow arm from the back behind the blowholes, sweeping back and down the flank, soft-edged.
  const at = (u: number, off: number): Pt => {
    const x = 930 - 430 * u;
    const top = topAt(x);
    const d = bottomAt(x) - top;
    return { x: x - off * 0.5, y: top + 5 + d * 0.4 * u ** 0.9 + off };
  };
  for (let k = 0; k < 4; k++) {
    const w = 8 + k * 7;
    const swell = (i: number): number => Math.sin((Math.PI * i) / 15) ** 0.7;
    const band = [
      ...Array.from({ length: 16 }, (_, i) => at(i / 15, -w * swell(i))),
      ...Array.from({ length: 16 }, (_, i) => at(1 - i / 15, w * swell(15 - i))),
    ];
    pen.fill(band, `rgb(${CHEVRON_RGB})`, 0.1);
  }
}

/** The razorback: the sharp ridge down the tail stock, lit along its crest. */
function ridge(pen: Pen, ink: number): void {
  const crest = TOP.filter((p) => p.x < -780 && p.x > -1240);
  pen.hair(crest.map((p) => ({ x: p.x, y: p.y + 4 })), 3 * ink, LIGHT, 0.35);
  pen.hair(crest.map((p) => ({ x: p.x, y: p.y + 13 + 6 * smooth(-800, -1200, p.x) })), 1.2 * ink, INK, 0.4);
  // The keel under the stock.
  const keel = BELLY_AFT.filter((p) => p.x < -850);
  pen.hair(keel.map((p) => ({ x: p.x, y: p.y - 10 })), 1.1 * ink, INK, 0.3);
}

/** The narrow rostrum: its median ridge catching the light, the edge where it turns down, the hair follicles at the tip. */
function rostrum(pen: Pen, ink: number): void {
  const along = TOP.filter((p) => p.x > 1070 && p.x < 1490);
  pen.hair(along.map((p) => ({ x: p.x, y: p.y + 3 })), 3.4 * ink, LIGHT, 0.32);
  const edge = along.map((p) => ({ x: p.x, y: p.y + 5 + 7 * smooth(1488, 1090, p.x) }));
  pen.hair(edge, 1.3 * ink, INK, 0.5);
  for (let x = 1460; x > 1000; x -= (9 + pen.rng() * 14) * ink) {
    const y = edgeAt(edge, x) + 2 + pen.rng() * 3;
    const len = (0.25 + pen.rng() * 0.3) * (edgeAt(UPPER_LIP, x) - y);
    pen.hair([{ x, y }, { x: x - 2 - len * 0.3, y: y + len }], (0.6 + pen.rng() * 0.5) * ink, INK, 0.12 + pen.rng() * 0.14);
  }
  for (let i = 0; i < 9; i++) {
    const x = 1488 - i * 14 - pen.rng() * 6;
    const y = edgeAt(edge, x) + 5 + pen.rng() * Math.max(2, edgeAt(UPPER_LIP, x) - edgeAt(edge, x) - 10);
    pen.dot(x, y + 0.8, 2.2, '#161b22', 0.45);
    pen.dot(x - 0.5, y - 0.5, 1.4, '#c3ccd2', 0.6);
  }
  pen.hair(UPPER_LIP.slice(1, -3).map((p) => ({ x: p.x, y: p.y - 4 })), 2 * ink, '#9aa6ae', 0.3);
}

function splashguard(pen: Pen, ink: number): void {
  const crest = TOP.filter((p) => p.x > 995 && p.x < 1070);
  pen.hair(crest.map((p) => ({ x: p.x - 2, y: p.y + 8 })), 1.3 * ink, INK, 0.45);
  pen.hair(crest.filter((p) => p.x > 1018).map((p) => ({ x: p.x, y: p.y + 3 })), 3 * ink, LIGHT, 0.4);
  const slit = curve([{ x: 1004, y: -64 }, { x: 994, y: -57 }, { x: 982, y: -60 }, { x: 968, y: -68 }], 4);
  pen.fill([...slit, ...[...slit].reverse().map((p) => ({ x: p.x + 1, y: p.y - 5 }))], '#07090d', 0.9);
  pen.hair(slit, 1.5 * ink, INK, 0.9);
  pen.hair(slit.map((p) => ({ x: p.x, y: p.y + 4 })), 1.2 * ink, LIGHT, 0.35);
}

function paintFlukes(pen: Pen, ink: number): void {
  const { ctx } = pen;
  washOf(pen, FLUKES, BACK, 0.9, 4);
  pen.clipped(FLUKES, () => {
    // The underside of the lower lobe is pale.
    pen.fill([{ x: -1400, y: 30 }, { x: -1520, y: 200 }, { x: -1300, y: 100 }], WHITE, 0.25);
  });
  shade(ctx, FLUKES, -200, 200, [[0, `rgba(${LIGHT_RGB},0.18)`], [0.5, `rgba(${SHADOW_RGB},0.1)`], [1, `rgba(${SHADOW_RGB},0.4)`]]);
  pen.clipped(FLUKES, () => {
    for (let k = 0; k < 13; k++) {
      const u = k / 12;
      for (const lobe of [-1, 1]) {
        const tip = lobe < 0 ? { x: -1500, y: -192 } : { x: -1492, y: 192 };
        const from = { x: -1250, y: lobe * 12 };
        const to = { x: -1400 + (tip.x + 1400) * u, y: lobe * 4 + (tip.y - lobe * 4) * u };
        pen.hair([from, { x: (from.x + to.x) / 2 - 14, y: (from.y + to.y) / 2 }, to], 1.1 * ink, INK, 0.28);
      }
    }
  });
  pen.stroke(FLUKES.slice(1, -1), 4.5 * ink, INK, 1, true);
}

function drawDorsal(pen: Pen, ink: number): void {
  washOf(pen, DORSAL, BACK, 0.95, 2);
  shade(pen.ctx, DORSAL, -176, -90, [[0, `rgba(${LIGHT_RGB},0.22)`], [1, `rgba(${SHADOW_RGB},0.3)`]]);
  pen.hair(DORSAL.slice(1, 6).map((p) => ({ x: p.x + 2, y: p.y + 4 })), 2 * ink, LIGHT, 0.3);
  pen.stroke(DORSAL.slice(1, -1), 4 * ink, INK, 1, true);
}

function paintBody(ctx: CanvasRenderingContext2D, seed: number, ink: number): void {
  const pen = new Pen(ctx, seed, WOBBLE);
  paintFlukes(pen, ink);
  pen.fill(BODY, PAPER_FILL, 1);
  pen.clipped(BODY, () => {
    pen.fill(BODY, WHITE, 0.5);
    countershade(pen, 1520, -1260);
    // The head is dark down to the lip on this side.
    const g = ctx.createLinearGradient(980, 0, 1500, 0);
    g.addColorStop(0, `rgba(${SHADOW_RGB},0)`);
    g.addColorStop(1, `rgba(${SHADOW_RGB},0.16)`);
    ctx.fillStyle = g;
    ctx.fillRect(980, -100, 540, 180);
    chevron(pen);
    for (const b of SCARS) paintBlotch(ctx, b);
    shade(ctx, BODY, SHADE_Y[0], SHADE_Y[1], SHADE);
    bellyLines(pen, -60, -1150, bottomAt, (x) => bottomAt(x) - topAt(x), ink, 8, 0.4);
    pen.stipple(BODY, 3000, (x, y) => {
      const u = clamp01((y - topAt(x)) / Math.max(1, bottomAt(x) - topAt(x)));
      return 0.05 + 0.35 * u * u;
    }, 1.1 * Math.min(ink, 2), INK);
    for (let k = 1; k <= 3; k++) {
      pen.hair(TOP.filter((p) => p.x > -1000 && p.x < 960).map((p) => ({ x: p.x, y: p.y + 6 + k * 8 * ink })), (3 - k * 0.7) * ink, LIGHT, 0.26 - k * 0.06);
    }
    // Long, faint flank lines that follow the body, giving it its round.
    for (let r = 0; r < 4; r++) {
      const pts = TOP.filter((p) => p.x > -1100 && p.x < 900).map((p) => ({ x: p.x, y: p.y + (bottomAt(p.x) - p.y) * (0.3 + r * 0.08) }));
      pen.hair(pts, 1 * ink, INK, 0.08);
    }
    rostrum(pen, ink);
    ridge(pen, ink);
  });
  pen.stroke(TOP, 5.5 * ink, INK, 1, true);
  pen.stroke(BELLY_AFT, 5 * ink, INK, 1, true);
  pen.stroke(UPPER_LIP, 4 * ink, INK, 1, true);
  drawDorsal(pen, ink);
  splashguard(pen, ink);
  drawEye(pen, EYE, ink, LIGHT);
}

// ---------------------------------------------------------------- baking

const BODY_BOX: Box = { x0: -1530, x1: 1530, y0: -215, y1: 215 };
const SIZES = [0.08, 0.18, 0.36, 0.56] as const;
let sheets: Sheet[][] | null = null;
const sheetsNow = (): Sheet[][] => (sheets ??= bakeAll(BODY_BOX, SIZES, paintBody, 7303));

// ---------------------------------------------------------------- the lunge (live)

const rotJaw = (p: Pt, a: number): Pt => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const dx = p.x - PIVOT.x;
  const dy = p.y - PIVOT.y;
  return { x: PIVOT.x + dx * c - dy * s, y: PIVOT.y + dx * s + dy * c };
};

const POUCH_SAMPLES = 64;
const PLEATS = 26;
const SHUT_CHORD = { from: THROAT_SHUT[0]!, len: Math.hypot(NAVEL.x - THROAT_SHUT[0]!.x, NAVEL.y - THROAT_SHUT[0]!.y) };
const SHUT_PROFILE = THROAT_SHUT.map((p) => {
  const d = { x: (NAVEL.x - SHUT_CHORD.from.x) / SHUT_CHORD.len, y: (NAVEL.y - SHUT_CHORD.from.y) / SHUT_CHORD.len };
  const rel = { x: p.x - SHUT_CHORD.from.x, y: p.y - SHUT_CHORD.from.y };
  return { t: (rel.x * d.x + rel.y * d.y) / SHUT_CHORD.len, off: rel.x * d.y - rel.y * d.x };
});
const BALLOON = { base: 55, perLength: 0.28 } as const;

interface Pouch { readonly inner: readonly Pt[]; readonly outer: readonly Pt[]; readonly shape: readonly Pt[] }

function pouchOf(a: number, throat: number): Pouch {
  const under = JAW_UNDER.map((p) => rotJaw(p, a));
  const chin = under[0]!;
  const chord = { x: NAVEL.x - chin.x, y: NAVEL.y - chin.y };
  const len = Math.hypot(chord.x, chord.y);
  const n = { x: chord.y / len, y: -chord.x / len };
  const ratio = len / SHUT_CHORD.len;
  const fill = Math.max(throat, 0.3 * (a / GAPE_MAX));
  const height = fill * (BALLOON.base + BALLOON.perLength * len);
  const outer = resample(
    SHUT_PROFILE.map(({ t, off }) => {
      const u = clamp01(t);
      const bulge = off * ratio + height * Math.sin(Math.PI * u ** 0.72) ** (0.9 + 1.3 * u);
      return { x: chin.x + chord.x * t + n.x * bulge, y: chin.y + chord.y * t + n.y * bulge };
    }),
    POUCH_SAMPLES,
  );
  const inner = resample([...under, ...ROOT], POUCH_SAMPLES);
  return { inner, outer, shape: [...inner, ...[...outer].reverse()] };
}

function softened(line: readonly Pt[], half: number): Pt[] {
  if (half < 1) return [...line];
  return line.map((p, i) => {
    if (i === 0 || i === line.length - 1) return p;
    const h = Math.min(half, i, line.length - 1 - i);
    let x = 0;
    let y = 0;
    for (let j = i - h; j <= i + h; j++) {
      x += line[j]!.x;
      y += line[j]!.y;
    }
    return { x: x / (2 * h + 1), y: y / (2 * h + 1) };
  });
}

const pleatAt = (p: Pouch, k: number): Pt[] => softened(p.inner, Math.round(2 + k * 12)).map((q, i) => lerpPt(q, p.outer[i]!, k));

const GROOVES = (() => {
  const rng = createRng(5531);
  return Array.from({ length: PLEATS - 1 }, (_, i) => {
    const short = rng() < 0.2;
    return { k: (i + 1 + (rng() - 0.5) * 0.5) / PLEATS, w: 0.7 + rng() * 0.6, from: short && rng() < 0.5 ? 0.15 + rng() * 0.3 : 0, to: short ? 0.55 + rng() * 0.35 : 1 };
  });
})();

function drawPouch(ctx: CanvasRenderingContext2D, pen: Pen, a: number, throat: number, ink: number): void {
  const pouch = pouchOf(a, throat);
  const { shape } = pouch;
  const stretch = clamp01(throat * 0.9 + (a / GAPE_MAX) * 0.35);
  pen.fill(shape, PAPER_FILL, 1);
  pen.fill(shape, WHITE, 0.6);
  pen.clipped(shape, () => {
    // Grey along the root under the dark flank and the jaw, fading out over the white.
    for (let k = 0; k < 5; k++) pen.fill([...pouch.inner, ...[...pouch.inner].reverse().map((p, i) => lerpPt(p, [...pouch.outer].reverse()[i]!, 0.12 + k * 0.07))], BACK, 0.09);
    const chin = pouch.inner[0]!;
    const g = ctx.createLinearGradient(chin.x, chin.y, NAVEL.x, NAVEL.y);
    g.addColorStop(0, `rgba(60,66,74,0.4)`);
    g.addColorStop(0.35, `rgba(60,66,74,0.08)`);
    g.addColorStop(1, `rgba(60,66,74,0)`);
    ctx.fillStyle = g;
    shapePath(ctx, shape);
    ctx.fill();
    shade(ctx, shape, SHADE_Y[0], SHADE_Y[1] + 60, [[0, `rgba(${SHADOW_RGB},0)`], [0.6, `rgba(${SHADOW_RGB},0.06)`], [1, `rgba(${SHADOW_RGB},0.28)`]]);
    if (stretch > 0.02) {
      for (let i = 0; i < PLEATS; i++) {
        const a0 = pleatAt(pouch, (i + 0.25) / PLEATS);
        const a1 = pleatAt(pouch, (i + 0.7) / PLEATS);
        pen.fill([...a0, ...a1.reverse()], STRETCH, 0.2 * stretch);
      }
    }
    if (throat > 0.02) {
      for (let r = 1; r <= 8; r++) pen.hair(pleatAt(pouch, 1 - r * 0.012), (1.2 + throat) * ink, INK, 0.3 * throat * (1 - r / 10));
      const mid = pouch.outer[Math.round(POUCH_SAMPLES * 0.4)]!;
      const top = pouch.inner[Math.round(POUCH_SAMPLES * 0.4)]!;
      const sh = ctx.createLinearGradient(top.x, top.y, mid.x, mid.y);
      sh.addColorStop(0, `rgba(${SHADOW_RGB},0)`);
      sh.addColorStop(0.6, `rgba(${SHADOW_RGB},${(0.1 * throat).toFixed(3)})`);
      sh.addColorStop(1, `rgba(${SHADOW_RGB},${(0.32 * throat).toFixed(3)})`);
      ctx.fillStyle = sh;
      shapePath(ctx, shape);
      ctx.fill();
    }
    GROOVES.forEach((gr, i) => {
      const pleat = pleatAt(pouch, gr.k);
      const part = pleat.slice(Math.floor(gr.from * (pleat.length - 1)), Math.ceil(gr.to * (pleat.length - 1)) + 1);
      pen.hair(part, (1 + 1.2 * stretch) * gr.w * ink, GROOVE, (0.3 + 0.4 * stretch) * (0.75 + 0.25 * gr.w));
      if (stretch > 0.2 && i % 2 === 0) pen.hair(pleatAt(pouch, gr.k + 0.35 / PLEATS).slice(2, -2), 1.4 * ink, '#ffffff', 0.3 * stretch);
    });
    pen.stipple(shape, Math.round(200 + 400 * throat), (x, y) => 0.1 + 0.3 * clamp01(Math.hypot(x - NAVEL.x, y - NAVEL.y) / 900), 1.1 * ink, INK);
  });
  pen.hair(ROOT, 1.2 * ink, INK, 0.35);
  pen.stroke(pouch.outer, 5 * ink, INK, 1, true);
}

/** The near (left) lower jaw: dark, like the back. */
function drawJaw(ctx: CanvasRenderingContext2D, pen: Pen, a: number, ink: number): void {
  ctx.save();
  ctx.translate(PIVOT.x, PIVOT.y);
  ctx.rotate(a);
  ctx.translate(-PIVOT.x, -PIVOT.y);
  // The white right jaw, a sliver under the chin as the lunge opens.
  const peek = clamp01((a / GAPE_MAX) * 3);
  if (peek > 0) {
    const under = JAW_SHAPE.map((p) => ({ x: p.x + 6, y: p.y + 9 * peek }));
    pen.fill(under, RIGHT_JAW, 1);
    pen.stroke([...CHIN, ...JAW_UNDER.slice(1, -6)].map((p) => ({ x: p.x + 6, y: p.y + 9 * peek })), 3 * ink, INK, peek, false);
  }
  washOf(pen, JAW_SHAPE, JAW_DARK, 0.92, 3);
  pen.clipped(JAW_SHAPE, () => {
    shade(ctx, JAW_SHAPE, 0, 90, [[0, `rgba(${LIGHT_RGB},0.12)`], [0.6, `rgba(${SHADOW_RGB},0.08)`], [1, `rgba(${SHADOW_RGB},0.35)`]]);
    for (let k = 1; k <= 3; k++) pen.hair(JAW_UNDER.slice(1, -1).map((p) => ({ x: p.x, y: p.y - k * 6 * ink })), 1 * ink, INK, 0.35 - k * 0.08);
    pen.stipple(JAW_SHAPE, 220, (_x, y) => clamp01((y - 25) / 60) * 0.5 + 0.05, 1.1 * ink, INK);
  });
  pen.hair(LOWER_LIP.slice(5).map((p) => ({ x: p.x, y: p.y + 4 })), 2.2 * ink, '#8d99a2', 0.4);
  for (const p of [{ x: 1500, y: 24 }, { x: 1486, y: 33 }, { x: 1468, y: 22 }, { x: 1448, y: 31 }, { x: 1428, y: 23 }]) {
    pen.dot(p.x, p.y + 0.8, 2.2, '#11151a', 0.45);
    pen.dot(p.x - 0.5, p.y - 0.5, 1.4, '#b9c3c9', 0.6);
  }
  pen.stroke([...LOWER_LIP.slice(1), ...CHIN], 4.5 * ink, INK, 1, true);
  pen.hair(JAW_UNDER.slice(0, -2), 2 * ink, INK, 0.7);
  ctx.restore();
}

const FAR_JAW = 0.84;

function drawCavity(ctx: CanvasRenderingContext2D, pen: Pen, a: number, ink: number): void {
  const cavity = [...UPPER_LIP, ...LOWER_LIP.map((p) => rotJaw(p, a))];
  const front = lerpPt(UPPER_LIP[0]!, rotJaw(LOWER_LIP[LOWER_LIP.length - 1]!, a), 0.5);
  const across = ctx.createLinearGradient(PIVOT.x, PIVOT.y, front.x, front.y);
  across.addColorStop(0, 'rgba(10,4,8,1)');
  across.addColorStop(0.6, 'rgba(22,10,20,0.95)');
  across.addColorStop(1, 'rgba(30,16,34,0.5)');
  ctx.save();
  shapePath(ctx, cavity);
  ctx.fillStyle = across;
  ctx.fill();
  ctx.restore();
  pen.clipped(cavity, () => {
    const floor = [...LOWER_LIP.map((p) => rotJaw(p, a)), ...LOWER_LIP.map((p) => rotJaw(p, a * FAR_JAW)).reverse()];
    pen.fill(floor, LINING, 0.7);
    for (let i = 1; i <= 3; i++) pen.hair(LOWER_LIP.slice(2).map((p) => rotJaw(p, a * (1 - i * 0.025))), 1.2 * ink, '#3a1e2a', 0.45);
  });
  pen.clipped(cavity, () => {
    // The far, RIGHT lower jaw: white, seen inside the mouth.
    const far = JAW_SHAPE.map((p) => rotJaw(p, a * FAR_JAW));
    pen.fill(far, RIGHT_JAW, 0.95);
    shade(ctx, far, PIVOT.y - 200, PIVOT.y + 400, [[0, 'rgba(20,10,16,0.1)'], [1, 'rgba(20,10,16,0.35)']]);
    pen.hair(LOWER_LIP.slice(1).map((p) => rotJaw(p, a * FAR_JAW)), 2 * ink, INK, 0.5);
    // Left baleen: slate grey, streaked yellowish-white.
    drawBaleen(pen, UPPER_LIP, {
      lenAt: (u) => 14 + 82 * smooth(0.02, 0.8, u) * (1 - 0.3 * smooth(0.88, 1, u)),
      colourAt: (u) => (u < 0.22 ? '#4a4a48' : '#26292e'),
      edge: '#c2b48c', fringe: '#9c8f74', gum: '#5b646c', lean: 0.28, count: 104,
    }, ink);
  });
  pen.stroke(UPPER_LIP, 4 * ink, INK, 1, false);
}

/** The near flipper: small, slim and pointed, dark above, pale along its trailing edge. */
function drawFlipper(ctx: CanvasRenderingContext2D, pen: Pen, phase: number, ink: number): void {
  const ang = Math.PI - 0.52 + 0.06 * Math.sin(phase * 0.5);
  const dir = { x: Math.cos(ang), y: Math.sin(ang) };
  const nrm = { x: -dir.y, y: dir.x };
  const len = 300;
  const at = (u: number, side: number): Pt => {
    const w = (u < 0.15 ? 22 + 36 * u : 28 * (1 - u) ** 0.8 + 1.5) * side;
    const bow = 9 * Math.sin(Math.PI * u);
    return { x: FIN_ROOT.x + dir.x * len * u + nrm.x * (w + bow), y: FIN_ROOT.y + dir.y * len * u + nrm.y * (w + bow) };
  };
  const lead = Array.from({ length: 23 }, (_, i) => at(i / 22, -1));
  const trail = Array.from({ length: 23 }, (_, i) => at(1 - i / 22, 1));
  const root = Array.from({ length: 7 }, (_, i) => {
    const s = Math.PI / 2 + (Math.PI * (i + 1)) / 8;
    return { x: FIN_ROOT.x + dir.x * Math.cos(s) * 14 - nrm.x * Math.sin(s) * 22, y: FIN_ROOT.y + dir.y * Math.cos(s) * 14 - nrm.y * Math.sin(s) * 22 };
  });
  const shape = [...lead, ...trail, ...root];
  washOf(pen, shape, BACK, 0.9);
  const g = ctx.createLinearGradient(FIN_ROOT.x, FIN_ROOT.y, FIN_ROOT.x + dir.x * len, FIN_ROOT.y + dir.y * len);
  pen.clipped(shape, () => {
    g.addColorStop(0, `rgba(${SHADOW_RGB},0.4)`);
    g.addColorStop(0.25, `rgba(${SHADOW_RGB},0.1)`);
    g.addColorStop(1, `rgba(${SHADOW_RGB},0.25)`);
    ctx.fillStyle = g;
    shapePath(ctx, shape);
    ctx.fill();
    for (let k = 1; k <= 3; k++) pen.hair(Array.from({ length: 12 }, (_, i) => lerpPt(at((i / 11) * 0.9, -1), at((i / 11) * 0.9, 1), 0.3 + k * 0.16)), 0.9 * ink, INK, 0.28);
    pen.hair(trail.slice(2, -3).map((p) => ({ x: p.x - nrm.x * 4, y: p.y - nrm.y * 4 })), 4 * ink, '#e4e8ea', 0.55);
  });
  pen.stroke([...lead.slice(1), ...trail], 3.4 * ink, INK, 1, true);
  pen.hair(root, 1.6 * ink, INK, 0.5);
}

// ---------------------------------------------------------------- the painting

const BEND_FROM = -150;
const WAG = 40;

export const FIN_WHALE: RawWhale = {
  id: 'fin',
  name: 'FIN WHALE',
  painted: true,
  build: { depth: 0.1, head: 'rorqual', dorsal: 'small', flipper: 0.1 },
  mouth: { along: 0.04, below: 0.045 },
  prepare: () => {
    sheetsNow();
  },
  draw(ctx, len, gulp, t, beat) {
    const all = sheetsNow();
    ctx.save();
    const p = enterLocal(ctx, len, LOCAL_LEN, CENTRE_X, SIZES, t);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    drawFlexed(ctx, all[p.size]![p.boil]!, BEND_FROM, flexOf(BEND_FROM, FLUKE_TIP_X, WAG, beat));
    const a = clamp01(gulp) * GAPE_MAX;
    if (a > 0.01) drawCavity(ctx, livePen(ctx, 8300, 1, p.boil), a, p.ink);
    drawPouch(ctx, livePen(ctx, 8300, 2, p.boil), a, clamp01(gulp) * 0.9, p.ink);
    drawJaw(ctx, livePen(ctx, 8300, 3, p.boil), a, p.ink);
    drawFlipper(ctx, livePen(ctx, 8300, 4, p.boil), beat, p.ink);
    ctx.restore();
  },
};
