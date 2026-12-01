import { INK, PAPER } from '../../../src/art/pen';
import { drawYouFigure } from '../sharksize/art/you';
import { drawCard, drawText, YELLOW } from '../swallowyou/text';
import { strike } from './hud';
import { blob, CARD, card, ease, fadeAt, line, pen, stamp } from './panelKit';
import { T } from './timeline';

/**
 * The later left-side cards: the bowhead's bomb-lance tip on a museum card
 * and its birthday card, the fin whale's lunchbox, the blue whale's 1909
 * ledger, the car that shrinks into a golf cart (the heart), the artery you
 * can't swim through, the tongue on a scale against an elephant, and the
 * "loudest animal?" scrap. No whale is ever shown dead: records are pages,
 * tape and a lance tip only.
 */

export function lance(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const c = card(ctx, a, 'MUSEUM CARD', '#efe6d0');
  // A small rusted bomb-lance tip.
  const tip = fadeAt(t, T.in2007 + 0.4);
  blob(ctx, [[c.x - 160, c.y + 160], [c.x + 80, c.y + 140], [c.x + 160, c.y + 165], [c.x + 80, c.y + 190], [c.x - 160, c.y + 170]], '#8a4f2a', a * tip, 4);
  pen(ctx, [[c.x - 120, c.y + 150], [c.x - 120, c.y + 182]], 3, '#5a2e14', a * tip);
  line(ctx, 'FOUND 2007', c.x, c.y + 260, 38, a * fadeAt(t, T.in2007 + 0.6));
  line(ctx, 'LANCE TYPE PATENTED 1879', c.x, c.y + 320, 34, a * fadeAt(t, T.patented));
  line(ctx, 'SHOT ~1890', c.x, c.y + 375, 34, a * fadeAt(t, T.patented + 1));
  line(ctx, 'WHALE AGED ~115–130', c.x, c.y + 440, 40, a * fadeAt(t, T.aged));
  stamp(ctx, 'ESTIMATED', c.x, c.y + 505, t, T.aged + 1.2, a);
  line(ctx, 'OVER A CENTURY OF SWIMMING AFTER', c.x, c.y + 565, 28, a * fadeAt(t, T.century), 500);
}

export function birthday(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const c = card(ctx, a, 'HAPPY BIRTHDAY?', '#f6e3ec');
  const n = Math.round(200 * ease((t - T.overTwoHundred + 1.4) / 1.4));
  line(ctx, `OVER ${n} YEARS`, c.x, c.y + 150, 60, a * fadeAt(t, T.eyeLens + 0.3));
  line(ctx, 'EYE-LENS ESTIMATE (1999)', c.x, c.y + 220, 30, a * fadeAt(t, T.eyeLens + 0.6), 500);
  stamp(ctx, 'ESTIMATED', c.x, c.y + 275, t, T.overTwoHundred + 0.4, a);
  // A wide, fuzzy range bar: no exact number.
  for (let k = 0; k < 12; k++) {
    ctx.save();
    ctx.globalAlpha = a * fadeAt(t, T.overTwoHundred) * 0.12;
    ctx.fillStyle = '#c0506e';
    ctx.fillRect(c.x - 40 - k * 16, c.y + 320, 80 + k * 32, 30);
    ctx.restore();
  }
  line(ctx, 'NOAA: MAY LIVE OVER 200 YEARS', c.x, c.y + 420, 32, a * fadeAt(t, T.noaa11));
  stamp(ctx, 'REPORTED', c.x, c.y + 475, t, T.noaa11 + 0.5, a);
  // One candle on "whichever one it is".
  const candle = fadeAt(t, T.happy + 0.8);
  if (candle > 0) {
    blob(ctx, [[c.x - 70, c.y + 600], [c.x + 70, c.y + 600], [c.x + 70, c.y + 545], [c.x - 70, c.y + 545]], '#f2c2d2', a * candle, 3);
    blob(ctx, [[c.x - 6, c.y + 545], [c.x + 6, c.y + 545], [c.x + 6, c.y + 505], [c.x - 6, c.y + 505]], PAPER, a * candle, 2);
    blob(ctx, [[c.x, c.y + 478 + 3 * Math.sin(t * 14)], [c.x + 8, c.y + 495], [c.x, c.y + 503], [c.x - 8, c.y + 495]], '#ffb23e', a * candle, 1.5);
  }
}

/** The lunch card sits top right, over the lifted fin whale: you, its head and the lunge stay clear below-left. */
const LUNCH_BOX = { x: 1120, y: 110, w: 740, h: 420 } as const;

/** A red lunchbox, shaded: lit from the top left, a darker lid, a brass clasp, a two-tone handle and a shadow under it. */
function lunchbox(ctx: CanvasRenderingContext2D, cx: number, top: number, w: number, h: number, a: number): void {
  if (a <= 0) return;
  const x = cx - w / 2;
  ctx.save();
  ctx.globalAlpha *= a;
  // The shadow it casts on the card.
  ctx.fillStyle = 'rgba(40,30,20,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx + 10, top + h + 8, w * 0.55, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // The handle: a dark bar with a lighter top edge.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const handle = (): void => {
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.2, top + 2);
    ctx.lineTo(cx - w * 0.16, top - h * 0.26);
    ctx.lineTo(cx + w * 0.16, top - h * 0.26);
    ctx.lineTo(cx + w * 0.2, top + 2);
  };
  handle();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 15;
  ctx.stroke();
  handle();
  ctx.strokeStyle = '#3b3f46';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.translate(0, -2);
  handle();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.translate(0, 2);
  // The body: a top-left light falling off to a deep red.
  const body = ctx.createLinearGradient(x, top, x + w * 0.5, top + h);
  body.addColorStop(0, '#f2554a');
  body.addColorStop(0.55, '#d8312b');
  body.addColorStop(1, '#8e1a17');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(x, top, w, h, 14);
  ctx.fill();
  // The lid: the top third, a shade darker, its rim lit.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, top, w, h, 14);
  ctx.clip();
  ctx.fillStyle = 'rgba(90,10,10,0.22)';
  ctx.fillRect(x, top, w, h * 0.3);
  ctx.fillStyle = 'rgba(255,220,210,0.35)';
  ctx.fillRect(x, top + h * 0.3, w, 4);
  // A soft sheen down the front and a shadowed right side.
  const sheen = ctx.createLinearGradient(x, 0, x + w, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.18, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.3, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.82, 'rgba(60,0,0,0)');
  sheen.addColorStop(1, 'rgba(60,0,0,0.3)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, top + h * 0.3 + 4, w, h);
  ctx.restore();
  // The seam under the lid, the outline.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 4, top + h * 0.3);
  ctx.lineTo(x + w - 4, top + h * 0.3);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(x, top, w, h, 14);
  ctx.stroke();
  // The brass clasp on the seam.
  const clasp = ctx.createLinearGradient(0, top + h * 0.22, 0, top + h * 0.42);
  clasp.addColorStop(0, '#ffe9a0');
  clasp.addColorStop(1, '#b8892a');
  ctx.fillStyle = clasp;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.08, top + h * 0.22, w * 0.16, h * 0.2, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function lunch(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const c = card(ctx, a, "A FIN WHALE'S DAY", PAPER, LUNCH_BOX);
  const box = fadeAt(t, T.twoTons);
  lunchbox(ctx, c.x - 220, c.y + 150, 210, 140, a * box);
  // Script: "UP TO 2 TONS · 4,000 LB (~1.8 TONNES) A DAY · REPORTED", in two lines. No count-up: every frame reads the real number.
  line(ctx, 'UP TO 2 TONS · 4,000 LB', c.x + 110, c.y + 165, 46, a * box, 700, 450);
  line(ctx, '(~1.8 TONNES) A DAY', c.x + 110, c.y + 225, 36, a * box, 700, 450);
  stamp(ctx, 'REPORTED', c.x + 110, c.y + 290, t, T.twoTons + 1.2, a);
  line(ctx, 'KRILL · HERRING · CAPELIN', c.x, c.y + 370, 32, a * fadeAt(t, T.krill12), 500, 600);
}

export function ledger(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const c = card(ctx, a, 'OLD WHALING LEDGER', '#efe1bb');
  for (let k = 0; k < 4; k++) pen(ctx, [[c.x - 220, c.y + 100 + k * 26], [c.x + 200 - (k % 2) * 60, c.y + 100 + k * 26]], 2, '#8a7a5a', a);
  line(ctx, '1909 · 33.58 M (110.2 FT)', c.x, c.y + 230, 40, a * fadeAt(t, T.y1909));
  stamp(ctx, 'REPORTED', c.x - 90, c.y + 290, t, T.y1909 + 0.6, a);
  line(ctx, 'GUINNESS', c.x + 100, c.y + 292, 30, a * fadeAt(t, T.y1909 + 0.6));
  const clip = fadeAt(t, T.official);
  drawCard(ctx, c.x - 200, c.y + 330, 400, 60, a * clip, '#ffffff');
  line(ctx, 'NOAA PAGE: UP TO 110 FT', c.x, c.y + 362, 30, a * clip);
  line(ctx, 'WHALING DATA:', c.x, c.y + 450, 32, a * fadeAt(t, T.eightyEight));
  line(ctx, '88 BLUE WHALES OVER 98 FT (30 M)', c.x, c.y + 500, 34, a * fadeAt(t, T.eightyEight + 0.3));
  stamp(ctx, 'REPORTED', c.x, c.y + 565, t, T.eightyEight + 1, a);
}

/** A side-on car outline (dashed) or a golf cart, `w` px long, wheels on y. */
function vehicle(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, cart: boolean, a: number): void {
  const h = w * (cart ? 0.62 : 0.36);
  const body: [number, number][] = cart
    ? [[x, y - h * 0.25], [x, y - h * 0.55], [x + w, y - h * 0.55], [x + w, y - h * 0.25]]
    : [[x, y - h * 0.3], [x + w * 0.05, y - h * 0.62], [x + w * 0.28, y - h * 0.66], [x + w * 0.38, y - h], [x + w * 0.72, y - h], [x + w * 0.85, y - h * 0.62], [x + w, y - h * 0.55], [x + w, y - h * 0.3]];
  // Paper ink on the heart's dark card (the dashed car and the solid golf cart alike).
  pen(ctx, [...body, body[0]!], 5, PAPER, a, cart ? undefined : [14, 10]);
  if (cart) pen(ctx, [[x + w * 0.1, y - h * 0.55], [x + w * 0.1, y - h], [x + w * 0.9, y - h], [x + w * 0.9, y - h * 0.55]], 5, PAPER, a);
  for (const wx of [0.2, 0.8]) {
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 5;
    if (!cart) ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(x + w * wx, y - h * 0.18, h * 0.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function heart(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  // A dark card: its title in paper ink, like its lines.
  const c = card(ctx, a, 'THE SIZE OF A CAR?', '#2a3644', CARD, { fill: PAPER, halo: '#06101c' });
  const u = ease((t - T.golf + 0.4) / 0.9);
  if (u < 1) vehicle(ctx, c.x - 240 + 60 * u, c.y + 330, 480 * (1 - 0.45 * u), false, a * (1 - u));
  if (u > 0) {
    vehicle(ctx, c.x - 130, c.y + 330, 260, true, a * u);
    blob(ctx, [[c.x, c.y + 300], [c.x - 50, c.y + 250], [c.x - 30, c.y + 220], [c.x, c.y + 238], [c.x + 30, c.y + 220], [c.x + 50, c.y + 250]], '#c43a3a', a * u, 3);
  }
  const ink = { fill: PAPER, halo: '#06101c' };
  const lines: readonly [string, number, number, number][] = [['PRESERVED HEART · ~400 LB (~180 KG)', 400, 32, T.preserved + 0.6], ['GUINNESS: 440 LB (199.5 KG)', 520, 26, T.golf + 0.8], ['BIGGEST HEART KNOWN', 580, 34, T.heartKnown]];
  for (const [text, y, size, at] of lines) drawText(ctx, text, { x: c.x, y: c.y + y, size, maxWidth: 520 }, 700, a * fadeAt(t, at), ink);
  stamp(ctx, 'MEASURED', c.x, c.y + 460, t, T.preserved + 1, a);
}

export function artery(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const c = card(ctx, a, 'SWIM THROUGH ITS ARTERY?');
  const cx = c.x + 120;
  const cy = c.y + 260;
  const r = 70;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#7a1f2a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f3d6d0';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // A swimmer slides toward it and sticks: only a head-sized circle fits.
  const slide = ease((t - T.swim) / 1.2);
  ctx.save();
  ctx.globalAlpha = a * 0.9;
  ctx.translate(c.x - 250 + 150 * slide, cy);
  ctx.rotate(Math.PI / 2);
  drawYouFigure(ctx, 0, 0, 260, t);
  ctx.restore();
  const head = fadeAt(t, T.headFits);
  pen(ctx, Array.from({ length: 25 }, (_, i): [number, number] => [cx + 22 * Math.cos((i / 24) * Math.PI * 2), cy + 22 * Math.sin((i / 24) * Math.PI * 2)]), 5, YELLOW, a * head);
  line(ctx, 'MAIN ARTERY ~9 IN (23 CM) ACROSS', c.x, c.y + 440, 32, a * fadeAt(t, T.artery + 0.5));
  stamp(ctx, 'REPORTED', c.x, c.y + 500, t, T.artery + 1.2, a);
  line(ctx, 'YOUR HEAD: YES · THE REST OF YOU: NO', c.x, c.y + 565, 28, a * fadeAt(t, T.restOf));
  if (t > T.restOf) strike(ctx, c.x - 100, cy, 200, t, T.restOf + 0.3, a);
}

export function tongue(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const c = card(ctx, a, 'ITS TONGUE');
  const tilt = 0.06 * Math.sin(t * 2.2);
  ctx.save();
  ctx.translate(c.x, c.y + 260);
  ctx.rotate(tilt);
  pen(ctx, [[-220, 0], [220, 0]], 7, INK, a);
  blob(ctx, [[-200, -10], [-200, -60], [-120, -90], [-40, -60], [-40, -10]], '#e48a9a', a, 4);
  blob(ctx, [[60, -10], [70, -90], [110, -120], [190, -115], [215, -70], [200, -10], [180, -10], [175, -40], [100, -40], [95, -10]], '#8d8f96', a * fadeAt(t, T.elephant), 4);
  ctx.restore();
  pen(ctx, [[c.x, c.y + 260], [c.x, c.y + 360]], 7, INK, a);
  line(ctx, 'TONGUE ~6,000–8,800 LB (2.7–4 TONNES)', c.x, c.y + 420, 30, a * fadeAt(t, T.tongue + 0.6));
  stamp(ctx, 'ESTIMATED', c.x, c.y + 470, t, T.tongue + 1.1, a);
  line(ctx, 'ELEPHANT ~6,000–13,000 LB (2.7–6 TONNES)', c.x, c.y + 530, 28, a * fadeAt(t, T.elephant));
  stamp(ctx, 'SOURCES DIFFER', c.x, c.y + 580, t, T.elephant + 0.4, a, 24);
}

export function loudest(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const c = card(ctx, a, '"LOUDEST ANIMAL ON EARTH"', '#efe1bb');
  stamp(ctx, 'HALF TRUE', c.x, c.y + 130, t, T.halfTrue, a, 36);
  // The two dB bars from the sperm whale's spectacle flash back.
  const bars = fadeAt(t, T.halfTrue + 0.8);
  const base = c.y + 400;
  for (const [k, db, label] of [[-1, 236, 'SPERM CLICK 236 DB'], [1, 188, 'BLUE CALL ~188 DB']] as const) {
    const h = (db - 100) * 1.4 * bars;
    blob(ctx, [[c.x + k * 110 - 50, base], [c.x + k * 110 + 50, base], [c.x + k * 110 + 50, base - h], [c.x + k * 110 - 50, base - h]], k < 0 ? '#e0a03a' : '#5b8fb5', a * bars, 3);
    line(ctx, label, c.x + k * 130, base + 30, 24, a * bars);
  }
  // Then a long ring spreads: the blue whale's call carries farther.
  const ring = ease((t - T.farther) / 1.2);
  if (ring > 0) {
    for (let k = 0; k < 3; k++) {
      ctx.save();
      ctx.globalAlpha = a * (1 - ring) * 0.9 + a * 0.2;
      ctx.strokeStyle = '#2f6fa0';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(c.x + 110, base - 60, 30 + 260 * ring * (1 - k * 0.25), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    line(ctx, 'CARRIES FARTHER', c.x, c.y + 520, 44, a * fadeAt(t, T.farther));
  }
  line(ctx, 'QUIETER AT THE SOURCE…', c.x, c.y + 470, 30, a * fadeAt(t, T.quieter), 500);
}
