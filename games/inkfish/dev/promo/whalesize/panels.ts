import { INK, makeCanvas } from '../../../src/art/pen';
import { drawCard, drawText, INK_ON_PAPER, RED, YELLOW } from '../swallowyou/text';
import { drawMeal } from './art/meals';
import { whales } from './art/roster';
import { strike } from './hud';
import { blob, CARD, card, clipped, ease, fadeAt, line, pen, stamp } from './panelKit';
import { artery, birthday, heart, lance, ledger, loudest, lunch, tongue } from './panelsLate';
import { T } from './timeline';

/**
 * The cards that slide in over the stage's left side (where you stand) for a
 * few seconds each, from the first half of the video: the vaquita survey,
 * the bottlenose range, the narwhal's X-ray, the orca's two menus and the
 * "is a dolphin a whale?" card, the Essex log and the tape along the curves.
 * The later ones are panelsLate.ts's. `PANELS` lists them all, with their
 * windows, for render.ts and the pacing test.
 */

export interface Panel {
  readonly name: string;
  readonly from: number;
  readonly to: number;
  readonly draw: (ctx: CanvasRenderingContext2D, t: number, a: number) => void;
  /** Where the 560 x 595 left card lands and at what scale; LEFT by default. AS_DRAWN for cards that place themselves. */
  readonly place?: Place;
}

/** The card's top-left corner on the frame and its scale. */
export interface Place {
  readonly x: number;
  readonly y: number;
  readonly s: number;
}

/**
 * The left card, shrunk to 420 x 446 and tucked into the left edge (30..450 px across, 305..751 down): you stand
 * at x ≈ 470–590 from the orca on, so you, your YOU arrow and the step's whale all stay in view while it's up.
 */
export const LEFT: Place = { x: 30, y: 305, s: 0.75 };
/** Top right, over the bottlenose (you stand big and close on the left at that step). */
const TOP_RIGHT: Place = { x: 1390, y: 60, s: 0.8 };
const AS_DRAWN: Place = { x: CARD.x, y: CARD.y, s: 1 };

/** The survey card sits on the right of the frame (you stand under the left cards here), sliding in from the right. */
const SURVEY_DX = 1240;

function survey(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  ctx.save();
  ctx.translate(SURVEY_DX + 160 * (1 - a), 0);
  const c = card(ctx, a, '2025 SURVEY');
  // Counted up on "In 2025, a survey team saw at least SEVEN", landing on "SEVEN".
  const seen = Math.round(7 * ease((t - T.y2025 - 0.4) / 2.2));
  for (let k = 0; k < 7; k++) {
    const x = c.x - 252 + (k % 4) * 130 + (k >= 4 ? 65 : 0);
    // Faded through the pose (the contract's scratch canvas), never with globalAlpha on the frame.
    whales().vaquita.draw(ctx, { x, y: c.y + 140 + (k >= 4 ? 70 : 0), length: 100, gulp: 0, t: t + k, alpha: a * (k < seen ? 1 : 0.3) });
  }
  line(ctx, `AT LEAST ${seen} SEEN`, c.x, c.y + 290, 54, a * fadeAt(t, T.y2025 + 0.2));
  stamp(ctx, 'REPORTED', c.x, c.y + 365, t, T.y2025 + 2.6, a);
  line(ctx, 'MINIMUM COUNT, NOT A POPULATION ESTIMATE', c.x, c.y + 435, 26, a * fadeAt(t, T.y2025 + 2.8), 500);
  line(ctx, 'INCLUDING A MOTHER WITH HER CALF', c.x, c.y + 515, 32, a * fadeAt(t, T.mother));
  ctx.restore();
}

function range(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const c = card(ctx, a, '"BOTTLENOSE" IS A RANGE');
  const px = 112;
  const x0 = c.x - 250;
  const shrug = t > T.pick ? 0.06 * Math.sin((t - T.pick) * 9) * Math.max(0, 1 - (t - T.pick) / 1.2) : 0;
  ctx.save();
  ctx.translate(c.x, c.y + 380);
  ctx.rotate(shrug);
  ctx.translate(-c.x, -(c.y + 380));
  [1.8, 3.0, 4.0].forEach((m, k) => {
    const u = ease((t - T.range3 - 0.2 - k * 0.3) / 0.4);
    // Faded through the pose (the contract's scratch canvas), never with globalAlpha: column-drawn bodies stripe.
    if (u > 0) whales().bottlenose.draw(ctx, { x: x0, y: c.y + 140 + k * 85, length: m * px, gulp: 0, t: t + k, alpha: a * u });
  });
  pen(ctx, [[x0, c.y + 380], [x0 + 4 * px, c.y + 380]], 5, INK, a);
  for (const [m, label] of [[1.8, '6 FT (1.8 M)'], [4.0, '13 FT (4.0 M)']] as const) {
    pen(ctx, [[x0 + m * px, c.y + 368], [x0 + m * px, c.y + 392]], 5, INK, a);
    line(ctx, label, x0 + m * px, c.y + 420, 26, a);
  }
  ctx.restore();
  line(ctx, '300–1,400 LB (136–635 KG)', c.x, c.y + 490, 36, a * fadeAt(t, T.range3 + 2));
  stamp(ctx, 'REPORTED', c.x - 90, c.y + 555, t, T.range3 + 2.5, a);
  line(ctx, 'NOAA RANGE', c.x + 110, c.y + 557, 28, a * fadeAt(t, T.range3 + 2.7));
}

/** The X-ray card sits low on the right, under the lifted narwhal: you and its tusk (over your head) stay clear on the left. */
const XRAY_BOX = { x: 700, y: 565, w: 1160, h: 400 } as const;

function xray(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const c = card(ctx, a, 'THE TUSK IS A TOOTH', '#d9e6ee', XRAY_BOX);
  const L = 560;
  const tusk = 0.59 * L * 0.62;
  const snout = { x: c.x - 20, y: c.y + 190 };
  clipped(ctx, c, () => {
    whales().narwhal.draw(ctx, { x: snout.x, y: snout.y, length: L, gulp: 0, t, extra: 0.62, alpha: a });
    // The X-ray: the head goes see-through blue, the tooth glows rooted on the left side of the skull.
    const ray = fadeAt(t, T.tooth + 0.2, 0.5);
    ctx.save();
    ctx.globalAlpha = a * ray * 0.55;
    ctx.fillStyle = '#7fb6d9';
    ctx.beginPath();
    ctx.ellipse(snout.x + 85, snout.y + 8, 100, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    pen(ctx, [[snout.x + 100, snout.y - 4], [snout.x - tusk, snout.y - 12]], 13, '#ffe28a', a * ray);
    const n = Math.floor(30 * ease((t - T.nerves) / 1));
    for (let k = 0; k < n; k++) {
      const u = ((k * 0.618 + t * 0.6) % 1);
      const x = snout.x + 90 - u * (tusk + 90);
      ctx.save();
      ctx.globalAlpha = a * (0.5 + 0.5 * Math.sin(t * 9 + k));
      ctx.fillStyle = '#fff6c0';
      ctx.beginPath();
      ctx.arc(x, snout.y - 8 + Math.sin(k) * 4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
  line(ctx, 'LEFT CANINE', snout.x - tusk - 170, snout.y - 6, 34, a * fadeAt(t, T.canine));
  pen(ctx, [[snout.x - tusk - 75, snout.y - 8], [snout.x - tusk - 14, snout.y - 11]], 4, INK, a * fadeAt(t, T.canine), [8, 6]);
  line(ctx, 'MILLIONS OF NERVE ENDINGS', c.x - 190, c.y + 335, 36, a * fadeAt(t, T.nerves));
  stamp(ctx, 'REPORTED', c.x + 180, c.y + 337, t, T.nerves + 0.6, a);
  line(ctx, '(2014 STUDY)', c.x + 370, c.y + 339, 28, a * fadeAt(t, T.nerves + 0.8), 500);
  // On "toothache": an ice pack slaps onto the tip.
  const ice = fadeAt(t, T.toothache, 0.15);
  if (ice > 0) {
    const x = snout.x - tusk + 10;
    ctx.save();
    ctx.translate(x, snout.y - 14 - (1 - ice) * 80);
    ctx.rotate(-0.2);
    drawCard(ctx, -36, -26, 72, 52, a, '#9fd8ff');
    ctx.restore();
    line(ctx, 'OUCH', x, snout.y - 60, 26, a * ice);
  }
}

function menu(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const c = card(ctx, a, 'ONE SPECIES, TWO MENUS');
  pen(ctx, [[c.x, c.y + 100], [c.x, c.y + 560]], 4, INK, a, [10, 8]);
  line(ctx, 'RESIDENTS', c.x - 140, c.y + 130, 36, a * fadeAt(t, T.salmon7 - 0.6));
  line(ctx, "BIGG'S", c.x + 140, c.y + 130, 36, a * fadeAt(t, T.biggs));
  ctx.save();
  ctx.globalAlpha = a * fadeAt(t, T.salmon7 - 0.4);
  drawMeal(ctx, 'salmon', c.x - 140, c.y + 300, 220, 1, t);
  ctx.globalAlpha = a * fadeAt(t, T.biggs + 0.2);
  drawMeal(ctx, 'seal', c.x + 140, c.y + 300, 200, -1, t);
  ctx.restore();
  line(ctx, 'SALMON', c.x - 140, c.y + 430, 32, a * fadeAt(t, T.salmon7));
  line(ctx, 'SEALS', c.x + 140, c.y + 430, 32, a * fadeAt(t, T.biggs + 0.6));
  stamp(ctx, 'REPORTED', c.x, c.y + 530, t, T.biggs + 1, a);
}

function argue(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const c = card(ctx, a, 'DOES A DOLPHIN COUNT AS A WHALE?');
  whales().orca.draw(ctx, { x: c.x - 220, y: c.y + 220, length: 440, gulp: 0, t, alpha: a });
  for (const [k, label, fill] of [[-1, 'WHALE', '#9fd8ff'], [1, 'NOT A WHALE', YELLOW]] as const) {
    const u = fadeAt(t, T.countAs + 0.6 + (k + 1) * 0.2);
    drawCard(ctx, c.x + k * 130 - 115, c.y + 400, 230, 80, a * u, fill);
    drawText(ctx, label, { x: c.x + k * 130, y: c.y + 440, size: 34, maxWidth: 210 }, 700, a * u, INK_ON_PAPER);
  }
  line(ctx, 'TELL ME IN THE COMMENTS', c.x, c.y + 540, 32, a * fadeAt(t, T.countAs + 1.6));
}

function essex(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const c = card(ctx, a, "SHIP'S LOG · ESSEX · 1820", '#efe1bb');
  for (let k = 0; k < 6; k++) pen(ctx, [[c.x - 220, c.y + 110 + k * 30], [c.x + 220 - (k % 3) * 40, c.y + 110 + k * 30]], 2, '#8a7a5a', a);
  line(ctx, '85 FT (25.9 M)', c.x, c.y + 300, 48, a * fadeAt(t, T.eightyFive + 0.4));
  stamp(ctx, 'CLAIMED', c.x, c.y + 360, t, T.claimed, a, 34);
  // The tape gag: along the curved back it reads longer than straight.
  const tape = fadeAt(t, T.curves - 0.3, 0.5);
  if (tape > 0) {
    const x0 = c.x - 250;
    const x1 = c.x + 230;
    const y = c.y + 520;
    const curve = Array.from({ length: 21 }, (_, i): [number, number] => [x0 + ((x1 - x0) * i) / 20, y - 70 * Math.sin((Math.PI * i) / 20)]);
    blob(ctx, [...curve, [x1, y], [x0, y]], '#59626e', a * tape, 3);
    pen(ctx, curve, 8, YELLOW, a * tape);
    pen(ctx, [[x0, y + 14], [x1, y + 14]], 6, RED, a * tape);
    line(ctx, 'ALONG THE CURVES: LONGER', c.x, c.y + 410, 28, a * tape);
    strike(ctx, c.x, c.y + 300, 330, t, T.curves + 1.2, a);
  }
}

export const PANELS: readonly Panel[] = [
  { name: 'survey', from: T.rare - 0.1, to: T.step2 - 0.4, draw: survey, place: AS_DRAWN },
  { name: 'range', from: T.range3 - 0.2, to: T.step4 - 0.3, draw: range, place: TOP_RIGHT },
  { name: 'xray', from: T.tooth - 0.3, to: T.dives - 0.3, draw: xray, place: AS_DRAWN },
  { name: 'menu', from: T.whatEats - 0.2, to: T.twist5 - 0.1, draw: menu },
  { name: 'argue', from: T.countAs - 0.2, to: T.nobody, draw: argue },
  { name: 'essex', from: T.eightyFive + 0.3, to: T.guinness - 0.3, draw: essex },
  { name: 'lance', from: T.in2007 - 0.2, to: T.eyeLens - 0.3, draw: lance },
  { name: 'birthday', from: T.eyeLens - 0.1, to: T.step12 - 0.5, draw: birthday },
  { name: 'lunch', from: T.twoTons - 0.2, to: T.verified - 0.3, draw: lunch, place: AS_DRAWN },
  { name: 'ledger', from: T.y1909 - 0.4, to: T.suspicion - 0.2, draw: ledger },
  { name: 'heart', from: T.heart - 0.2, to: T.swim - 0.2, draw: heart },
  { name: 'artery', from: T.swim - 0.2, to: T.tongue - 0.2, draw: artery },
  { name: 'tongue', from: T.tongue - 0.2, to: T.loudest - 0.2, draw: tongue },
  { name: 'loudest', from: T.loudest - 0.2, to: T.biggestEver - 0.4, draw: loudest },
];

let layer: CanvasRenderingContext2D | null = null;

/** A panel drawn in the left card's frame, moved and scaled to its place. */
function placed(ctx: CanvasRenderingContext2D, p: Panel, t: number, a: number): void {
  const at = p.place ?? LEFT;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(at.s, at.s);
  ctx.translate(-CARD.x, -CARD.y);
  p.draw(ctx, t, a);
  ctx.restore();
}

/** Each live panel; while fading, drawn on a layer first (the paintings set their own alpha). */
export function drawPanels(ctx: CanvasRenderingContext2D, t: number): void {
  for (const p of PANELS) {
    const a = ease((t - p.from) / 0.35) * (1 - ease((t - p.to) / 0.35));
    if (a <= 0) continue;
    if (a >= 1) {
      placed(ctx, p, t, 1);
      continue;
    }
    layer ??= makeCanvas(1920, 1080).ctx;
    layer.clearRect(0, 0, 1920, 1080);
    placed(layer, p, t, a);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.drawImage(layer.canvas, 0, 0);
    ctx.restore();
  }
}

