import { closed, type Draw, pt, shade } from '../../../../src/art/kit';
import { PAPER_FILL } from '../../../../src/art/palette';
import type { Pt } from '../../../../src/art/pen';

/**
 * The trash a hermit crab moves into, drawn in the game's shell frame (see
 * src/art/frame.ts) so it stacks with the game's crab exactly as a shell
 * does: the crab's far legs, then this, then its head, near legs and claw.
 * Each lies on its side on the ground line with its open end low on the
 * right, where the crab comes out: a plastic bottle cap (ridged all round),
 * a drink can, and a small glass jar. Painted like the game's shells:
 * layered gradient washes, a glossy highlight, hatching on the shadow side,
 * thin interior ink and a firm outline. Local units, ground at d.g.
 */
export type TrashKind = 'cap' | 'can' | 'jar';

/** The game's player crab's body colour (crabArt.ts PLAYER_COLORS.body). */
const CRAB_BODY = '#d27a3a';

/** A cap's plastic: its lit side, its body colour, its shadow, and its inside. */
export interface CapColours {
  readonly light: string;
  readonly body: string;
  readonly dark: string;
  readonly inside: string;
}

export const BLUE_CAP: CapColours = { light: '#9fd3ff', body: '#2a86e6', dark: '#123f96', inside: '#0d2559' };
export const CAP_COLOURS: readonly CapColours[] = [
  BLUE_CAP,
  { light: '#ffb3a6', body: '#e2412f', dark: '#8e1a14', inside: '#4a0d0b' },
  { light: '#ffffff', body: '#e9ecef', dark: '#9aa3ad', inside: '#4b525b' },
  { light: '#c9f2b0', body: '#46b04a', dark: '#1d6a2a', inside: '#0e3315' },
  { light: '#fff1a8', body: '#f2c21c', dark: '#a8780a', inside: '#4d3605' },
  { light: '#ffc9f0', body: '#e45bb5', dark: '#8f2370', inside: '#43102f' },
];

/** A cylinder lying on its side: the open end's centre, its radii, and how far back the closed end is. */
interface Cylinder {
  readonly mouth: Pt;
  readonly rx: number;
  readonly ry: number;
  readonly length: number;
  /** The closed end is this much higher than the mouth (the cylinder tips a little). */
  readonly rise: number;
}

/** A point on a cylinder's surface: `along` 0 at the mouth .. 1 at the closed end, `phi` 0 top .. π bottom, on the side facing us. */
function onSide(c: Cylinder, along: number, phi: number): Pt {
  return pt(c.mouth.x - c.length * along - c.rx * Math.sin(phi), c.mouth.y - c.rise * along - c.ry * Math.cos(phi));
}

/** The ring round the open end, `n` points. */
function ring(c: Cylinder, k: number, n = 40, dx = 0): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return pt(c.mouth.x + dx + Math.cos(a) * c.rx * k, c.mouth.y + Math.sin(a) * c.ry * k);
  });
}

/** The silhouette of the body: along its top, round the closed end, back along the bottom, round the mouth's near half. */
function body(c: Cylinder, n = 18): Pt[] {
  const back = Array.from({ length: n + 1 }, (_, i) => onSide(c, 1, (i / n) * Math.PI));
  const front = Array.from({ length: n + 1 }, (_, i) => onSide(c, 0, Math.PI - (i / n) * Math.PI));
  return [...back, ...front];
}

/** A wash laid across the cylinder from top to bottom, so it reads as round. */
function roundWash(d: Draw, shape: readonly Pt[], c: Cylinder, stops: readonly (readonly [number, string])[], alpha = 1): void {
  const { ctx } = d.pen;
  const g = ctx.createLinearGradient(0, c.mouth.y - c.ry - c.rise, 0, c.mouth.y + c.ry);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  d.pen.clipped(shape, () => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(c.mouth.x - c.length - c.rx * 2 - 10, c.mouth.y - c.ry - c.rise - 10, c.length + c.rx * 4 + 20, c.ry * 2 + c.rise + 20);
    ctx.restore();
  });
}

/** A long gloss along the lit top of the cylinder. */
function gloss(d: Draw, c: Cylinder, phi: number, from: number, to: number, w: number, alpha: number): void {
  const line = Array.from({ length: 10 }, (_, i) => onSide(c, from + ((to - from) * i) / 9, phi));
  d.pen.stroke(line, w, PAPER_FILL, alpha, false);
}

/** The hollow seen through the open end: dark, deepening towards the back, with the inner wall lit at the top. */
function hollow(d: Draw, c: Cylinder, lip: number, deep: string, wall: string): Pt[] {
  const inner = ring(c, lip);
  const { ctx } = d.pen;
  d.pen.fill(inner, deep, 1);
  d.pen.clipped(inner, () => {
    const g = ctx.createRadialGradient(c.mouth.x - c.rx * 0.6, c.mouth.y + c.ry * 0.15, 1, c.mouth.x, c.mouth.y, c.ry);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(c.mouth.x - c.rx * 2, c.mouth.y - c.ry * 2, c.rx * 4, c.ry * 4);
    // The crab's own body filling the opening, in shadow: it lives in there.
    const body = ring({ ...c, mouth: pt(c.mouth.x + c.rx * 0.15, c.mouth.y + c.ry * 0.22) }, 0.62);
    d.pen.fill(body, CRAB_BODY, 0.9);
    const shadow = ctx.createLinearGradient(0, c.mouth.y - c.ry * 0.5, 0, c.mouth.y + c.ry);
    shadow.addColorStop(0, 'rgba(20,10,30,0.75)');
    shadow.addColorStop(0.6, 'rgba(20,10,30,0.25)');
    shadow.addColorStop(1, 'rgba(20,10,30,0.45)');
    ctx.fillStyle = shadow;
    ctx.fillRect(c.mouth.x - c.rx * 2, c.mouth.y - c.ry * 2, c.rx * 4, c.ry * 4);
    d.pen.hair(closed(body), 0.6, d.ink, 0.45);
  });
  // The inner wall's far edge, lit along the top.
  d.pen.hair(ring(c, lip * 0.97, 40).slice(26, 36), 0.9, wall, 0.6);
  d.pen.hair(closed(inner), 0.8, d.ink, 0.85);
  return inner;
}

/** Where each home's opening is (drawing units, ground at d.g) and how deep its lip is: the crab comes out of it. */
export interface TrashMouth {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
  /** The inner edge of the rim, as a fraction of the opening. */
  readonly lip: number;
}

const CAP_CYL: Cylinder = { mouth: pt(16, 7), rx: 16, ry: 40, length: 32, rise: 2 };
const CAN_CYL: Cylinder = { mouth: pt(8, 6), rx: 13, ry: 39, length: 96, rise: 3 };
const JAR_CYL: Cylinder = { mouth: pt(-6, 4), rx: 15, ry: 42, length: 70, rise: 2 };
/** The jar's neck rises out of the middle of its shoulder (JAR_CYL's front face). */
const NECK_CYL: Cylinder = { mouth: pt(10, 6), rx: 10, ry: 27, length: 16, rise: 2 };
const LIPS: Readonly<Record<TrashKind, readonly [Cylinder, number]>> = { cap: [CAP_CYL, 0.84], can: [CAN_CYL, 0.86], jar: [NECK_CYL, 0.8] };

export const TRASH_MOUTH: Readonly<Record<TrashKind, TrashMouth>> = Object.fromEntries(
  Object.entries(LIPS).map(([kind, [c, lip]]) => [kind, { x: c.mouth.x, y: c.mouth.y, rx: c.rx, ry: c.ry, lip }]),
) as Record<TrashKind, TrashMouth>;

/** Points round the ring between `from` and `to` radians (0 = right, π/2 = bottom), at `k` of the opening. */
function arc(c: Cylinder, k: number, from: number, to: number, n = 24): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return pt(c.mouth.x + Math.cos(a) * c.rx * k, c.mouth.y + Math.sin(a) * c.ry * k);
  });
}

/** The band of rim between the opening's edge and its inner edge, from `from` to `to` radians. */
function rimBand(c: Cylinder, lip: number, from: number, to: number): Pt[] {
  return [...arc(c, 1, from, to), ...arc(c, lip, to, from)];
}

/**
 * The bottle cap, lying on its side with its open end towards us on the
 * right: a short skirt of glossy plastic with grip ridges running along it,
 * the flat top at the back out of sight, and the opening dark inside, with
 * the screw thread showing on the inner wall. The ridges end in small teeth
 * round the rim.
 */
export function drawCap(d: Draw, colours: CapColours = BLUE_CAP): void {
  const { pen } = d;
  const c = CAP_CYL;
  const shape = body(c);
  pen.fill(shape, PAPER_FILL, 1);
  roundWash(d, shape, c, [[0, colours.light], [0.2, colours.body], [0.6, colours.body], [0.88, colours.dark], [1, colours.dark]]);
  // Grip ridges along the skirt: a dark groove and a pale crest each, crowding together where the skirt turns away.
  const RIDGES = 30;
  for (let i = 1; i < RIDGES; i++) {
    const phi = (i / RIDGES) * Math.PI;
    pen.hair([onSide(c, 0.05, phi), onSide(c, 0.97, phi)], 0.55, colours.dark, 0.7);
    pen.hair([onSide(c, 0.05, phi + 0.045), onSide(c, 0.97, phi + 0.045)], 0.45, colours.light, 0.6 * Math.sin(phi));
  }
  shade(d, shape, 0.32);
  gloss(d, c, 0.55, 0.08, 0.92, 3.2, 0.85);
  gloss(d, c, 0.75, 0.12, 0.88, 1.3, 0.5);
  // The rim: a thick band of plastic, lit along its top.
  const rim = ring(c, 1);
  pen.fill(rim, colours.body, 1);
  pen.fill(rimBand(c, LIPS.cap[1], Math.PI * 0.95, Math.PI * 1.75), colours.light, 0.7);
  const inner = hollow(d, c, LIPS.cap[1], colours.inside, colours.light);
  // The screw thread on the inner wall, seen across the far side of the opening.
  pen.clipped(inner, () => {
    for (const k of [0.62, 0.48]) pen.hair(arc({ ...c, mouth: pt(c.mouth.x - c.rx * 0.35, c.mouth.y) }, k, Math.PI * 0.6, Math.PI * 1.4, 16), 0.8, colours.dark, 0.7);
  });
  // Teeth round the rim: the ridges' ends.
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const o = pt(c.mouth.x + Math.cos(a) * c.rx, c.mouth.y + Math.sin(a) * c.ry);
    const n = pt(c.mouth.x + Math.cos(a) * c.rx * 0.95, c.mouth.y + Math.sin(a) * c.ry * 0.95);
    pen.hair([o, n], 0.9, colours.dark, 0.8);
  }
  pen.stroke(closed(shape), 1.5, d.ink, 1);
  pen.stroke(closed(rim), 1.2, d.ink, 1);
  pen.stroke(arc(c, 0.95, Math.PI * 1.15, Math.PI * 1.45, 8), 1.4, PAPER_FILL, 0.85, false);
}

const CAN = { light: '#f4f6f8', metal: '#c5ccd3', dark: '#6d7781', paint: '#d8452f', paintDark: '#8a2318', paintLight: '#ff9e86' } as const;

/** A drink can on its side: silver ends with their rolled seams, a red painted band, no label, open at the crab's end. */
export function drawCan(d: Draw): void {
  const c = CAN_CYL;
  const shape = body(c);
  d.pen.fill(shape, PAPER_FILL, 1);
  roundWash(d, shape, c, [[0, CAN.light], [0.25, CAN.metal], [0.7, CAN.metal], [1, CAN.dark]]);
  // The painted band between the necks.
  const band: Pt[] = [
    ...Array.from({ length: 19 }, (_, i) => onSide(c, 0.86, (i / 18) * Math.PI)),
    ...Array.from({ length: 19 }, (_, i) => onSide(c, 0.16, Math.PI - (i / 18) * Math.PI)),
  ];
  d.pen.clipped(shape, () => {
    d.pen.fill(band, CAN.paint, 1);
    roundWash(d, band, c, [[0, CAN.paintLight], [0.3, CAN.paint], [0.75, CAN.paint], [1, CAN.paintDark]], 0.9);
    // A plain pale stripe round the band, so it reads as a printed can without any words.
    const stripe: Pt[] = [
      ...Array.from({ length: 19 }, (_, i) => onSide(c, 0.6, (i / 18) * Math.PI)),
      ...Array.from({ length: 19 }, (_, i) => onSide(c, 0.5, Math.PI - (i / 18) * Math.PI)),
    ];
    d.pen.fill(stripe, '#f7e7c4', 0.85);
  });
  // The rolled seams near each end.
  for (const along of [0.06, 0.12, 0.92]) {
    const seam = Array.from({ length: 19 }, (_, i) => onSide(c, along, (i / 18) * Math.PI));
    d.pen.hair(seam, 0.6, d.ink, 0.6);
  }
  shade(d, shape, 0.35);
  gloss(d, c, 0.55, 0.04, 0.97, 3, 0.85);
  gloss(d, c, 0.75, 0.1, 0.9, 1.2, 0.45);
  const rim = ring(c, 1);
  d.pen.fill(rim, CAN.metal, 1);
  hollow(d, c, LIPS.can[1], '#2a2f36', CAN.light);
  d.pen.stroke(closed(shape), 1.5, d.ink, 1);
  d.pen.stroke(closed(rim), 1.2, d.ink, 1);
  d.pen.stroke(ring(c, 0.95, 40).slice(24, 32), 1.4, PAPER_FILL, 0.9, false);
}

const GLASS = { light: '#e7fff2', body: '#8fd1b4', dark: '#3f8a72', inside: '#2f6f5e' } as const;

/**
 * A small sea-green glass jar on its side, its threaded neck at the crab's
 * end rising out of the middle of its rounded shoulder, so jar, shoulder and
 * neck are one piece of glass; frosted, so nothing shows through it.
 */
export function drawJar(d: Draw): void {
  const jar = JAR_CYL;
  const neck = NECK_CYL;
  const jarShape = body(jar);
  d.pen.fill(jarShape, PAPER_FILL, 1);
  roundWash(d, jarShape, jar, [[0, GLASS.light], [0.2, GLASS.body], [0.7, GLASS.body], [1, GLASS.dark]], 0.95);
  // Frosted glass: soft pale flecks of wear.
  d.pen.stipple(jarShape, 160, () => 0.6, 0.6, '#f2fff8');
  shade(d, jarShape, 0.3);
  // Glass shines: two long bright streaks and a sharp glint.
  gloss(d, jar, 0.55, 0.1, 0.9, 4, 0.9);
  gloss(d, jar, 0.7, 0.2, 0.75, 1.6, 0.6);
  gloss(d, jar, 2.4, 0.3, 0.7, 2, 0.35);
  d.pen.stroke(closed(jarShape), 1.4, d.ink, 1);
  // The shoulder, facing us: the glass domes in towards the neck, lit at the top left.
  const shoulder = ring(jar, 1);
  d.pen.fill(shoulder, GLASS.body, 1);
  d.pen.clipped(shoulder, () => {
    const { ctx } = d.pen;
    const g = ctx.createRadialGradient(jar.mouth.x - jar.rx * 0.3, jar.mouth.y - jar.ry * 0.45, 2, jar.mouth.x, jar.mouth.y, jar.ry);
    g.addColorStop(0, GLASS.light);
    g.addColorStop(0.55, GLASS.body);
    g.addColorStop(1, GLASS.dark);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = g;
    ctx.fillRect(jar.mouth.x - jar.rx * 2, jar.mouth.y - jar.ry * 2, jar.rx * 4, jar.ry * 4);
    ctx.globalAlpha = 1;
  });
  d.pen.stipple(shoulder, 50, () => 0.6, 0.6, '#f2fff8');
  shade(d, shoulder, 0.25);
  d.pen.stroke(arc(jar, 0.88, Math.PI * 1.1, Math.PI * 1.5, 10), 2, PAPER_FILL, 0.6, false);
  d.pen.stroke(closed(shoulder), 1.3, d.ink, 1);
  // The neck, standing on the shoulder.
  const neckShape = body(neck);
  d.pen.fill(neckShape, PAPER_FILL, 1);
  roundWash(d, neckShape, neck, [[0, GLASS.light], [0.2, GLASS.body], [0.7, GLASS.body], [1, GLASS.dark]], 0.95);
  // A soft shadow where the neck meets the shoulder.
  d.pen.hair(Array.from({ length: 13 }, (_, i) => onSide(neck, 1, 0.15 + (i / 12) * (Math.PI - 0.3))), 1.6, GLASS.dark, 0.5);
  // The screw thread on the neck.
  for (const along of [0.25, 0.5, 0.75]) d.pen.hair(Array.from({ length: 13 }, (_, i) => onSide(neck, along, 0.2 + (i / 12) * (Math.PI - 0.4))), 0.6, GLASS.dark, 0.8);
  const rim = ring(neck, 1);
  d.pen.fill(rim, GLASS.body, 1);
  hollow(d, neck, LIPS.jar[1], GLASS.inside, GLASS.light);
  d.pen.stroke(closed(neckShape), 1.2, d.ink, 1);
  d.pen.stroke(closed(rim), 1.1, d.ink, 1);
  d.pen.stroke(ring(neck, 0.92, 40).slice(24, 32), 1.4, PAPER_FILL, 0.9, false);
}

/** Each home's rim colour, for the lip drawn over the crab. */
const RIM_COLOUR = (kind: TrashKind, colours: CapColours): string => (kind === 'cap' ? colours.body : kind === 'can' ? CAN.metal : GLASS.body);

/**
 * Drawn over the crab, so it comes out of its home rather than standing in
 * front of it: the shadow deep in the opening falling over the back of the
 * crab's body, and the near half of the rim, the lip it climbs over.
 */
export function drawTrashLip(d: Draw, kind: TrashKind, colours: CapColours = BLUE_CAP): void {
  const [c, lip] = LIPS[kind];
  const { pen } = d;
  const { ctx } = pen;
  const inner = ring(c, lip);
  pen.clipped(inner, () => {
    const g = ctx.createLinearGradient(c.mouth.x - c.rx * lip, 0, c.mouth.x, 0);
    g.addColorStop(0, 'rgba(12,8,24,0.8)');
    g.addColorStop(0.5, 'rgba(12,8,24,0.3)');
    g.addColorStop(1, 'rgba(12,8,24,0)');
    ctx.fillStyle = g;
    ctx.fillRect(c.mouth.x - c.rx * 2, c.mouth.y - c.ry * 2, c.rx * 4, c.ry * 4);
  });
  const band = rimBand(c, lip, Math.PI * 0.5, Math.PI * 1.5);
  pen.fill(band, RIM_COLOUR(kind, colours), 1);
  if (kind === 'cap') pen.fill(rimBand(c, lip, Math.PI * 0.95, Math.PI * 1.5), colours.light, 0.7);
  shade(d, band, 0.2);
  pen.stroke(arc(c, 1, Math.PI * 0.5, Math.PI * 1.5), 1.2, d.ink, 1, false);
  pen.hair(arc(c, lip, Math.PI * 0.5, Math.PI * 1.5), 0.8, d.ink, 0.85);
  pen.stroke(arc(c, 0.95, Math.PI * 1.15, Math.PI * 1.45, 8), 1.4, PAPER_FILL, 0.85, false);
}

export function drawTrash(d: Draw, kind: TrashKind, colours: CapColours = BLUE_CAP): void {
  if (kind === 'cap') drawCap(d, colours);
  else if (kind === 'can') drawCan(d);
  else drawJar(d);
}
