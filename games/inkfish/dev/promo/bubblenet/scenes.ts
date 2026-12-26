import { INK, Pen } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { drawTextLine } from '../captions';
import { clamp01, lerp, ramp } from '../short';
import { drawBubble, drawCurtain, drawFoamWall, drawScales, drawSpiral } from './bubbles';
import { drawGape } from './gape';
import { drawBall, drawBentHerring, drawHerring } from './herring';
import { drawBib, drawCross, drawMitten, drawHappyEye, drawLandingNet, drawSoundRings, GOLD } from './props';
import { GOLD_INK, TAG, TEXT } from './script';
import { AT, DINERS, dinerUp, diverAt, gapeScale, gulpFoam, ORBIT, packAt, tagAt } from './story';
import { drawOpenSea, drawShadowWhales, drawShafts, drawVignette, drawWhale, finTip, inWhale, onWhale, SUNSET, wash, type WhaleAt } from './world';

/** The scenes after the hook. `t` is the loop time, `since` the seconds into the scene. */

type Ctx = CanvasRenderingContext2D;
const UP = -Math.PI / 2;
const MIDDLE = { x: -80, y: 0 } as const;

// ---------------------------------------------------------------- one humpback dives and blows the ring

function drawDiver(ctx: Ctx, t: number): void {
  const d = diverAt(t);
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale(d.squeeze, 1);
  drawWhale(ctx, { local: MIDDLE, at: { x: 0, y: 0 }, length: d.length, angle: d.angle }, t, { tail: t * 9, throat: 0.12, fin: 0.1 + 0.25 * Math.sin(t * 5), farFin: -0.35 });
  ctx.restore();
}

export function drawDive(ctx: Ctx, t: number, since: number, boil: number): void {
  wash(ctx, 'rgba(128,214,226,0.9)', 'rgba(10,58,108,0.95)');
  drawShafts(ctx, 620, t, 1);
  const d = diverAt(t);
  const zoom = 1.06 - 0.06 * ramp(since, 0, 1.6);
  ctx.save();
  ctx.translate(540, 700);
  ctx.scale(zoom, zoom);
  ctx.translate(-540, -700);
  // The rest of the team, dark shapes nose up in the deep.
  drawShadowWhales(ctx, 'rgba(6,34,74,0.88)', (c) => {
    for (const [i, w] of [[960, 1510, 1500], [120, 1470, 1600], [700, 1600, 1500], [400, 1560, 1700]].entries()) {
      drawWhale(c, { local: { x: 1200, y: 0 }, at: { x: w[0]!, y: w[1]! + 18 * Math.sin(t * 1.9 + i * 2) }, length: w[2]!, angle: UP + 0.06 * Math.sin(t * 1.4 + i), flip: i % 2 === 0 }, t,
        { tail: t * 3 + i, fin: 0.1 });
    }
  });
  const ball = { x: ORBIT.x + 20, y: 715, r: 440, tall: 0.7, fish: 168, count: 170, turn: t * 1.5 };
  drawSpiral(ctx, t, 'far');
  if (!d.front) drawDiver(ctx, t);
  drawBall(ctx, ball, boil, 'far');
  drawBall(ctx, ball, boil, 'near');
  drawScales(ctx, t);
  if (d.front) drawDiver(ctx, t);
  drawSpiral(ctx, t, 'near');
  ctx.restore();
  const tag = tagAt(t);
  if (tag > 0) {
    // A measure right across the ring.
    const pen = new Pen(ctx, 2301 + boil * 977, 1.5);
    const y = TEXT.tag.y + 36;
    const half = 465 * tag;
    for (const [w, c] of [[20, INK], [10, GOLD]] as const) {
      pen.stroke([{ x: 540 - half, y }, { x: 540, y }, { x: 540 + half, y }], w, c, 1, false);
      for (const s of [-1, 1]) pen.stroke([{ x: 540 + s * half, y: y - 34 }, { x: 540 + s * half, y: y + 34 }], w, c, 1, false);
    }
    drawTextLine(ctx, TAG, 540, TEXT.tag.y, TEXT.tag.size, 700, tag, GOLD_INK);
  }
  drawVignette(ctx, 0.4);
}

// ---------------------------------------------------------------- a herring recoils

export function drawHate(ctx: Ctx, t: number, since: number, boil: number): void {
  wash(ctx, 'rgba(236,120,96,0.86)', 'rgba(110,20,54,0.94)');
  const shock = ramp(t, AT.hate - 0.05, AT.hate + 0.1);
  const pen = new Pen(ctx, 2501 + boil * 977, 3);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.283 + 0.1;
    pen.stroke([{ x: 400 + 520 * Math.cos(a), y: 720 + 600 * Math.sin(a) }, { x: 400 + 1500 * Math.cos(a), y: 720 + 1500 * Math.sin(a) }], 16, '#ffd9b0', 0.32, false);
  }
  const flee = ramp(t, AT.flee + 0.14, AT.flee + 0.36);
  const wag = 0.4 * flee * Math.sin(t * 26);
  // In fast, brakes hard on HATE, body curling away from the bubbles, skids back, then turns tail.
  const dash = ramp(since, 0, 0.42);
  const recoil = shock * (1 + 0.16 * Math.sin((t - AT.hate) * 22) * Math.exp(-5 * Math.max(0, t - AT.hate)));
  const turn = 1 - 2 * flee;
  const squeeze = Math.sign(turn || 1) * Math.max(0.3, Math.abs(turn));
  const tremble = 5 * shock * (1 - flee);
  const friend = (x: number, y: number, bend: number, lag: number): void => {
    const s = ramp(t, AT.hate + lag, AT.hate + lag + 0.16);
    drawBentHerring(ctx, { x: lerp(x - 260, x, dash) - 50 * s - 10 * flee, y, length: 520, worried: s > 0.4, bend: bend * s * (1 - flee) + wag, squeeze }, boil + 1);
  };
  friend(330, 470, 0.8, 0.06);
  friend(330, 1290, -0.8, 0.1);
  // Skid marks where it brakes.
  if (shock > 0 && flee < 0.5) {
    for (const [k, y] of [[0, 1010], [1, 1060], [2, 1105]] as const) {
      pen.stroke([{ x: 780 - k * 60, y }, { x: 640 - k * 60, y: y + 6 }, { x: 640 - k * 60 - 190 * shock, y: y + 2 }], 13, '#fff2dc', 0.8 * (1 - 2 * flee), false);
    }
  }
  drawBentHerring(ctx, {
    x: lerp(150, 600, dash) - 110 * recoil - 20 * flee + tremble * Math.sin(t * 70), y: 850 + 50 * recoil + tremble * Math.cos(t * 57),
    length: 900, worried: shock > 0.4, bend: 1.75 * recoil * (1 - flee) + wag, angle: -0.2 * recoil * (1 - flee), squeeze,
  }, boil);
  // The wall of bubbles, pressing in from the right.
  const rng = createRng(818);
  for (let i = 0; i < 150; i++) {
    const ph = (rng() + t * (0.35 + 0.3 * rng())) % 1;
    const x = 1150 - 170 * rng() ** 1.5 - 60 * ramp(since, 0, 1.4) + 18 * Math.sin(t * 6 + i);
    drawBubble(ctx, x, 2000 - ph * 2100, 22 + 66 * rng() * rng(), 'foam', i);
  }
  // Sweat drops flying off.
  for (let i = 0; i < 4 * shock * (flee < 0.3 ? 1 : 0); i++) {
    const s = (since * 1.6 + i * 0.25) % 1;
    const x = 760 - 62 * i - 50 * s;
    const y = 640 - 130 * s + 10 * i;
    const drop = [{ x, y: y - 30 }, { x: x + 17, y: y + 6 }, { x, y: y + 22 }, { x: x - 17, y: y + 6 }];
    pen.fill(drop, '#bfe9f6', 1 - s * 0.5);
    pen.stroke([...drop, drop[0]!], 5, INK, 1 - s * 0.5, false);
  }
}

// ---------------------------------------------------------------- tighter, tighter

export function drawTighter(ctx: Ctx, t: number, _since: number, boil: number): void {
  wash(ctx, 'rgba(56,130,176,0.92)', 'rgba(6,24,60,0.97)');
  drawShafts(ctx, 540, t, 0.8);
  const pack = packAt(t);
  const zoom = 1.1 + 0.45 * pack;
  ctx.save();
  ctx.translate(540, 880);
  ctx.scale(zoom, zoom);
  ctx.translate(-540, -880);
  const net = { x: 540, rx: lerp(500, 335, pack), ry: lerp(230, 170, pack), top: 100, bottom: 1480, size: 36, columns: 34 };
  drawCurtain(ctx, net, t, 'far', 0.8);
  const ball = { x: 540, y: 880, r: lerp(440, 300, pack), tall: 1.2, fish: lerp(122, 128, pack), count: 330, turn: t * 1.9 + pack * 3 };
  const glow = ctx.createRadialGradient(540, 880, 40, 540, 880, ball.r * 1.5);
  glow.addColorStop(0, `rgba(225,245,255,${(0.35 + 0.35 * pack).toFixed(2)})`);
  glow.addColorStop(1, 'rgba(225,245,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-200, -100, 1500, 1700);
  drawBall(ctx, ball, boil, 'far');
  drawBall(ctx, ball, boil, 'near');
  drawCurtain(ctx, net, t, 'near', 0.9);
  ctx.restore();
  drawScales(ctx, t);
  drawVignette(ctx, 0.35 + 0.5 * pack, lerp(620, 400, pack));
}

// ---------------------------------------------------------------- the call

export function drawCall(ctx: Ctx, t: number, since: number, boil: number): void {
  wash(ctx, 'rgba(84,70,150,0.92)', 'rgba(78,72,168,0.95)');
  drawShafts(ctx, 760, t, 0.6);
  // The team waits below, dark shapes nose up.
  drawShadowWhales(ctx, 'rgba(20,14,58,0.86)', (c) => {
    for (const [i, w] of [[1010, 1420, 1500], [130, 1500, 1500], [760, 1500, 1800], [420, 1440, 1900]].entries()) {
      drawWhale(c, { local: { x: 1200, y: 0 }, at: { x: w[0]!, y: w[1]! + 16 * Math.sin(t * 2.2 + i * 2) - 60 * ramp(since, 1.5, 2.4) }, length: w[2]!, angle: UP + 0.05 * Math.sin(t * 1.6 + i), flip: i % 2 === 0 }, t,
        { tail: t * 4 + i, fin: 0.1 });
    }
  });
  const calling = Math.max(0, t - AT.loud);
  const power = ramp(calling, 0, 0.12) * (1 - ramp(calling, 0.95, 1.25));
  const jolt = 9 * power;
  ctx.save();
  ctx.translate(jolt * Math.sin(t * 71), jolt * Math.cos(t * 63));
  const whale: WhaleAt = {
    local: { x: 706, y: 62 }, at: { x: lerp(120, 330, ramp(since, 0, 0.75)) + 20 * power, y: 850 - 30 * power }, length: 2750, angle: -0.2 - 0.06 * power,
  };
  if (calling > 0) {
    const mouth = onWhale(whale, { x: 1150, y: 90 });
    drawSoundRings(ctx, mouth.x, mouth.y, calling, boil);
  }
  drawWhale(ctx, whale, t, { gape: 0.16 * power, throat: 0.1 + 0.4 * power + 0.05 * Math.sin(t * 44) * power, tail: 1, fin: 0.05 + 0.1 * Math.sin(t * 2) });
  ctx.restore();
  if (calling > 0) {
    const pop = 1 - (1 - clamp01(calling / 0.16)) ** 3;
    ctx.save();
    ctx.translate(640 + 6 * Math.sin(t * 60) * power, TEXT.call.y);
    ctx.rotate(-0.1);
    drawTextLine(ctx, 'WHOOOP!', 0, 0, TEXT.call.size * (0.5 + 0.5 * pop + 0.06 * Math.sin(t * 30) * power), 700, 1, GOLD_INK);
    ctx.restore();
  }
  drawVignette(ctx, 0.3);
}

// ---------------------------------------------------------------- the team shoots up

const TEAM = [
  { x: 330, length: 1150, lag: 0.22, lean: 0.12, flip: true }, { x: 770, length: 1150, lag: 0.28, lean: -0.12, flip: false },
  { x: 120, length: 1500, lag: 0.08, lean: 0.2, flip: true }, { x: 960, length: 1500, lag: 0.12, lean: -0.2, flip: false }, { x: 540, length: 1850, lag: 0, lean: 0.02, flip: false },
] as const;

export function drawRush(ctx: Ctx, t: number, since: number, boil: number): void {
  wash(ctx, 'rgba(170,236,240,0.92)', 'rgba(6,66,120,0.96)');
  drawShafts(ctx, 540, t, 1.5);
  const net = { x: 540, rx: 440, ry: 80, top: -80, bottom: 900, size: 34, columns: 26 };
  drawCurtain(ctx, net, t, 'far');
  const ball = { x: 540, y: 330, r: 250, tall: 0.8, fish: 130, count: 150, turn: t * 3 };
  drawBall(ctx, ball, boil, 'far');
  drawBall(ctx, ball, boil, 'near');
  const pen = new Pen(ctx, 2701 + boil * 977, 2);
  const rng = createRng(919 + Math.floor(since * 15));
  for (let i = 0; i < 30; i++) {
    const x = rng() * 1080;
    const y = 300 + rng() * 1500;
    pen.stroke([{ x, y }, { x: x + (540 - x) * 0.04, y: y - 200 }], 8, '#f4fdff', 0.55, false);
  }
  for (const w of TEAM) {
    const s = Math.max(0, since + 0.1 - w.lag);
    const nose = 1720 - 480 * s - 330 * s * s;
    const gape = 0.9 * ramp(since, 1.0, 1.5);
    drawWhale(ctx, { local: { x: 1200, y: 0 }, at: { x: w.x + w.lean * (1720 - nose) * 0.4, y: nose }, length: w.length, angle: UP + w.lean, flip: w.flip }, t,
      { gape, throat: 0.3 * gape, tail: t * 13 + w.x, fin: 0.25, farFin: 0.75 });
    for (let i = 0; i < 16; i++) {
      const back = rng() * 700;
      drawBubble(ctx, w.x + (rng() - 0.5) * 260, nose + 120 + back, 8 + 20 * rng(), 'clear', i);
    }
  }
  drawCurtain(ctx, net, t, 'near', 0.7);
  drawVignette(ctx, 0.35);
}

// ---------------------------------------------------------------- mouths wide open, straight at us

export function drawMouth(ctx: Ctx, t: number, since: number, boil: number): void {
  wash(ctx, 'rgba(24,112,150,0.94)', 'rgba(4,34,74,0.97)');
  const k = gapeScale(t);
  const pen = new Pen(ctx, 2901 + boil * 977, 3);
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * 6.283 + 0.05 * Math.sin(i * 9);
    const from = 620 * k + 120 + ((i * 53) % 160);
    pen.stroke([{ x: 540 + from * Math.cos(a), y: 760 + from * Math.sin(a) }, { x: 540 + 1500 * Math.cos(a), y: 760 + 1500 * Math.sin(a) }], 13, '#c9f1f6', 0.4, false);
  }
  const shake = 7 * ramp(t, AT.wide, AT.open);
  // Herring pour in: each from round the frame to the throat.
  const rng = createRng(1234);
  const fish = Array.from({ length: 130 }, (_, i) => {
    const start = -0.5 + 1.6 * rng();
    const a = rng() * 6.283;
    const s = clamp01((since - start) / 0.62);
    return { i, a, s, reach: 620 + 260 * rng(), on: since >= start && s < 1 };
  }).filter((f) => f.on);
  const drawFish = (f: (typeof fish)[number]): void => {
    const d = f.reach * (1 - f.s * f.s);
    const a = f.a + 1.3 * f.s;
    const x = d * Math.cos(a);
    const y = 70 + d * Math.sin(a);
    drawHerring(ctx, { x, y, length: lerp(235, 60, f.s), squeeze: x > 0 ? -1 : 1, angle: Math.atan2(70 - y, Math.abs(x)) }, boil + f.i);
  };
  const cx = 540 + shake * Math.sin(t * 67);
  const cy = 730 + shake * Math.cos(t * 59);
  drawGape(ctx, cx, cy, k, boil, Math.sin(t * 8), () => fish.filter((f) => f.s > 0.35).forEach(drawFish));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(k, k);
  fish.filter((f) => f.s <= 0.35).forEach(drawFish);
  ctx.restore();
  for (let i = 0; i < 90; i++) {
    const a = rng() * 6.283;
    const ph = (rng() + since * 1.1) % 1;
    const d = (560 + 640 * ph) * Math.max(0.6, k);
    drawBubble(ctx, 540 + d * 0.8 * Math.cos(a), 760 + d * Math.sin(a), (10 + 34 * rng() * rng()) * (0.6 + ph), 'clear', i);
  }
  drawVignette(ctx, 0.4, 640);
  drawFoamWall(ctx, gulpFoam(t));
}

// ---------------------------------------------------------------- dinner for ten

export function drawDinner(ctx: Ctx, t: number, since: number, boil: number): void {
  drawOpenSea(ctx, 400, SUNSET, t, boil);
  // Two staggered rows of five, the back row first.
  for (const row of [1, 0]) {
    const y = row ? 1130 : 1440;
    const length = row ? 1860 : 2180;
    for (let i = 0; i < DINERS / 2; i++) {
      const k = i * 2 + row;
      const up = dinerUp(since, k);
      const chew = Math.sin(t * 11 + k * 1.7);
      const x = row ? 175 + i * 212 : 70 + i * 212;
      const s = length / 2600;
      const w: WhaleAt = { local: { x: 1200 - 1010 * up, y: 20 }, at: { x, y }, length, angle: UP + 0.05 * Math.sin(t * 4 + k), flip: false };
      ctx.save();
      ctx.beginPath();
      ctx.rect(-300, -200, 1700, y + 200 + 14 * s);
      ctx.clip();
      drawWhale(ctx, w, t, { gape: 0.02, throat: 0.12 + 0.07 * chew, tail: 0.4, fin: 0.5 });
      inWhale(ctx, w, () => {
        const pen = new Pen(ctx, 3101 + boil * 977 + k * 13, 3);
        drawBib(pen);
        drawHappyEye(ctx, boil);
      });
      ctx.restore();
      const rng = createRng(50 + k);
      for (let b = 0; b < 16; b++) drawBubble(ctx, x + (b / 15 - 0.5) * 520 * s, y + 8 + 18 * rng(), (18 + 18 * rng()) * s * Math.min(1, up * 2), 'foam', b);
    }
  }
  drawFoamWall(ctx, 0.9 - since * 3.4);
  drawVignette(ctx, 0.3, 700);
}

// ---------------------------------------------------------------- no hands, no net, just air

const FIN = -1.72;
const FAR_FIN = -3.05;

/** Comic rays behind a gag. */
function drawBurstRays(ctx: Ctx, colour: string, boil: number): void {
  const pen = new Pen(ctx, 3501 + boil * 977, 2);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.283;
    const far = (w: number): { x: number; y: number } => ({ x: 540 + 1700 * Math.cos(a + w), y: 700 + 1700 * Math.sin(a + w) });
    pen.fill([{ x: 540, y: 700 }, far(-0.075), far(0.075)], colour, 0.38);
  }
}

function gagWhale(ctx: Ctx, t: number, look: { readonly sway: number; readonly happy: boolean; readonly throat: number }, boil: number): WhaleAt {
  const w: WhaleAt = { local: { x: 706, y: 0 }, at: { x: 500, y: 830 }, length: 2050, angle: UP + look.sway, flip: false };
  drawWhale(ctx, w, t, { gape: 0.03, throat: look.throat, tail: 0.3, fin: FIN, farFin: FAR_FIN });
  if (look.happy) inWhale(ctx, w, () => drawHappyEye(ctx, boil));
  return w;
}

export function drawHands(ctx: Ctx, t: number, since: number, boil: number): void {
  wash(ctx, 'rgba(255,214,110,0.9)', 'rgba(226,120,60,0.92)');
  drawBurstRays(ctx, '#fff0b8', boil);
  const w = gagWhale(ctx, t, { sway: 0.07 * Math.sin(since * 9), happy: false, throat: 0.15 }, boil);
  const off = Math.max(0, t - (AT.hands + 0.16));
  for (const side of [1, -1]) {
    const phase = side > 0 ? 0.3 : 1.3;
    const tip = onWhale(w, finTip(side > 0 ? FIN : FAR_FIN, phase));
    drawMitten(ctx, Math.max(190, Math.min(890, tip.x)) + side * 110 * off, tip.y - 30 - 620 * off + 2300 * off * off, 330, side * (0.2 + 7 * off), side < 0, boil);
    drawCross(ctx, Math.max(190, Math.min(890, tip.x)) + side * 110 * off, tip.y - 40 - 620 * off + 2300 * off * off, 88, clamp01(off / 0.09), boil);
  }
}

export function drawNet(ctx: Ctx, t: number, since: number, boil: number): void {
  wash(ctx, 'rgba(150,226,170,0.9)', 'rgba(24,110,104,0.94)');
  drawBurstRays(ctx, '#e3ffe0', boil);
  gagWhale(ctx, t, { sway: -0.05 + 0.03 * Math.sin(since * 12), happy: false, throat: 0.15 }, boil);
  const drop = 1 - (1 - clamp01((since + 0.06) / 0.2)) ** 2;
  const hit = t - (AT.net + 0.12);
  const fall = Math.max(0, hit - 0.12);
  drawLandingNet(ctx, 440 + 200 * fall, lerp(-200, 480, drop) + 2600 * fall * fall, 345, -0.18 + 1.6 * fall, 26 * Math.sin(since * 14), boil);
  drawCross(ctx, 440 + 200 * fall, 650 + 2600 * fall * fall, 125, clamp01(hit / 0.09), boil);
}

export function drawAir(ctx: Ctx, t: number, since: number, boil: number): void {
  wash(ctx, 'rgba(150,226,244,0.9)', 'rgba(30,110,176,0.94)');
  drawShafts(ctx, 540, t, 1);
  const puff = Math.max(0, t - AT.air);
  const w = gagWhale(ctx, t, { sway: 0.03 * Math.sin(since * 5), happy: puff > 0, throat: 0.75 * ramp(since, 0, 0.3) * (1 - ramp(puff, 0, 0.35)) + 0.1 }, boil);
  if (puff <= 0) return;
  // A ring of bubbles puffed out of the blowhole, growing over the frame.
  const hole = onWhale(w, { x: 815, y: -112 });
  const grow = 1 - (1 - clamp01(puff / 0.62)) ** 2;
  const rng = createRng(6767);
  const cx = lerp(hole.x, 540, grow);
  const cy = lerp(hole.y, 700, grow);
  for (let i = 0; i < 150; i++) {
    const a = rng() * 6.283 + puff * 1.2;
    const wide = 1 + (rng() - 0.5) * 0.34;
    drawBubble(ctx, cx + 440 * grow * wide * Math.cos(a), cy + 400 * grow * wide * Math.sin(a), (16 + 52 * rng() * rng()) * (0.35 + 0.65 * grow), 'foam', i);
  }
}
