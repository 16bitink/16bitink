import { drawOrca, featureAt, FEATURES, finHeight, type Pose } from '../art/sprites';
import { CARDS, drawRankCard } from '../cards';
import { surfaceView, underwater, veil } from '../stage';
import { sectionStart, T } from '../timeline';
import { along, big, BOY, crown, ease, fact, GIRL, lerp, note, PAPER, pop, ruler, sparkle, vbar, win, YELLOW, you } from '../ui';
import type { Scene } from './scene';

/**
 * Level 5 (blocks 10–12): the bull (YOU ×4 under him, the dashed 32 ft
 * ghost that isn't a resident, the 5 ft fin rising beside YOU and a female
 * fin beside it, the photo-ID frame, a crown that floats away), the mama's
 * boy (Weiss's bars, room service), and the bull without his mother
 * (Foster's ×14, the sex-ratio stair-step, the crown drifting back).
 */

const H = 1080;

function bullPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const bull: Pose = { x: 600, y: 420, len: 960, t, swim: 0.9 };
  const ghostA = win(t, T.record10, T.notHere + 1.6, 0.4);
  if (ghostA > 0) {
    const grow = ease((t - T.record10) / 0.8);
    const away = ease((t - T.notHere) / 1.4);
    drawOrca(ctx, 'bull', { x: lerp(620, 1900, away) + 120, y: 400, len: lerp(960, (32 / 24) * 960, grow), t, flat: '#c8d3dc', alpha: ghostA * 0.45, seed: 4 });
  }
  drawOrca(ctx, 'bull', bull);
  const youH = (5.75 / 24) * bull.len;
  const left = bull.x - bull.len / 2;
  const yous = win(t, T.biggest10, T.record10 + 0.4, 0.3);
  for (let i = 0; i < 4; i++) you(ctx, left + youH * 0.4 + i * (bull.len / 4.2), 860, youH, t, yous * ease((t - T.four10 + 0.8 - i * 0.2) / 0.3), i === 0);
  big(ctx, '= 4.2 YOU', 600, 930, 64, YELLOW, win(t, T.four10, T.record10 + 0.4, 0.3), 0, 600, pop(t, T.four10));
  drawRankCard(ctx, CARDS[4]!, win(t, T.lvl5 + 2.8, T.four10 - 0.4, 0.45), t, T.lvl5 + 2.8);
  fact(ctx, 'ALL ORCAS, BIGGEST ON RECORD: UP TO 32 FT (9.8 M) · 11 TONS (NOAA)', 960, 170, win(t, T.thirtyTwo, T.flex + 0.2, 0.3), t, T.thirtyTwo, 'REPORTED', { size: 34 });
  big(ctx, 'NOT A RESIDENT SIZE', 1400, 860, 56, '#c8d3dc', win(t, T.notHere, T.flex + 0.2, 0.3), -0.04);
}

const LINE = 600;
const FT = 66;

function finPart(ctx: CanvasRenderingContext2D, t: number): void {
  surfaceView(ctx, LINE, t);
  const youX = 520;
  const youFeet = LINE + 5.75 * FT - 60;
  you(ctx, youX, youFeet, 5.75 * FT, t, 1, false);
  const rise = ease((t - T.flex) / 1.4);
  const bullLen = (5 * FT) / (finHeight('bull', 1000) / 1000);
  const bb = featureAt('bull', { x: 0, y: 0, len: bullLen, t }, [FEATURES.bull.fin[0], FEATURES.bull.finBase]);
  const bull: Pose = { x: 900, y: LINE + 16 - bb.y + (1 - rise) * 420, len: bullLen, t, swim: 0.5 };
  drawOrca(ctx, 'bull', bull);
  const fem = ease((t - T.girls10) / 1);
  const momLen = (3 * FT) / (finHeight('mother', 1000) / 1000);
  const mb = featureAt('mother', { x: 0, y: 0, len: momLen, t }, [FEATURES.mother.fin[0], FEATURES.mother.finBase]);
  const mom: Pose = { x: 1560, y: LINE + 16 - mb.y + (1 - fem) * 300, len: momLen, t, swim: 0.5, seed: 2 };
  if (fem > 0) drawOrca(ctx, 'mother', mom);
  veil(ctx, LINE, t, 'salish', 0.8);
  you(ctx, youX, youFeet, 5.75 * FT, t, 1, true);
  const tip = featureAt('bull', bull, FEATURES.bull.fin);
  const r = ease((t - T.yours10) / 0.5);
  ruler(ctx, tip.x + 110, tip.y, LINE + 16, r, BOY);
  ruler(ctx, youX + 100, youFeet - 5.75 * FT, youFeet, r);
  fact(ctx, 'FIN ~5 FT (1.5 M), TALL AND STRAIGHT', 960, 170, r, t, T.yours10, 'MEASURED', { size: 40 });
  fact(ctx, 'YOU: 5 FT 9 IN (1.75 M)', youX, 890, r, t, T.yours10, undefined, { size: 34 });
  if (fem > 0) {
    const mt = featureAt('mother', mom, FEATURES.mother.fin);
    ruler(ctx, mt.x + 90, mt.y, LINE + 16, fem, GIRL);
    fact(ctx, 'FEMALE MAX ~3 FT (0.9 M)', 1560, 300, fem, t, T.girls10 + 0.5, 'MEASURED', { size: 36 });
  }
}

/** Where the crown floats in blocks 10 and 12 (over the bull, away, then back above the top edge). */
function idPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const bull: Pose = { x: 880, y: 560, len: 1300, t, swim: 0.7 };
  drawOrca(ctx, 'bull', bull);
  const fa = ease((t - T.tell10) / 0.4) * (1 - ease((t - T.boss10) / 0.3));
  if (fa > 0) {
    const tip = featureAt('bull', bull, FEATURES.bull.fin);
    const sad = featureAt('bull', bull, FEATURES.bull.saddle);
    const x0 = Math.min(tip.x, sad.x) - 220;
    const x1 = tip.x + 200;
    const y0 = tip.y - 30;
    const y1 = sad.y + 90;
    ctx.save();
    ctx.globalAlpha = fa;
    ctx.strokeStyle = YELLOW;
    ctx.lineWidth = 10;
    const c = 60;
    for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]] as const) {
      ctx.beginPath();
      ctx.moveTo(x + dx * c, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * c);
      ctx.stroke();
    }
    ctx.restore();
    fact(ctx, 'PHOTO-ID: FIN + SADDLE PATCH (CWR, NOAA)', 960, 160, fa, t, T.tell10, 'REPORTED', { size: 40 });
    if (t > T.easiest) big(ctx, 'EASIEST TO SPOT', 1500, 860, 60, YELLOW, fa, -0.04);
  }
  const hov = ease((t - T.boss10) / 0.5);
  if (hov > 0) {
    const head = featureAt('bull', bull, FEATURES.bull.head);
    const fly = ease((t - T.notClose - 0.3) / 1.4);
    crown(ctx, lerp(head.x, 2100, fly), lerp(head.y - 120 + 10 * Math.sin(t * 3), -200, fly), 160, hov, -0.1 + fly * 0.8, 0.6);
    big(ctx, 'THE BOSS?', 960, 160, 90, YELLOW, win(t, T.boss10, T.notClose, 0.2), -0.04);
    big(ctx, 'NOT EVEN CLOSE', 960, 160, 90, '#ff6a5c', ease((t - T.notClose) / 0.2), 0.04, 1600, pop(t, T.notClose));
  }
}

export const BULL: Scene = {
  from: sectionStart(9) - 0.3,
  to: sectionStart(10) - 0.3,
  draw: (ctx, t) => {
    if (t < T.flex - 0.2) bullPart(ctx, t);
    else if (t < T.tell10 - 0.2) finPart(ctx, t);
    else idPart(ctx, t);
  },
};

// ---------------------------------------------------------------- block 11: the mama's boy

/** A silver cloche with a whole salmon under it (room service). */
function cloche(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, a: number, t: number): void {
  if (a <= 0) return;
  const lift = ease((a - 0.4) / 0.6);
  drawOrca(ctx, 'salmon', { x, y: y - s * 0.12, len: s * 0.9, t, swim: 0.05, alpha: Math.min(1, a * 2) });
  ctx.save();
  ctx.globalAlpha = Math.min(1, a * 2);
  ctx.fillStyle = '#e8ecf0';
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.62, s * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.translate(x + lift * s * 0.3, y - lift * s * 0.5);
  ctx.rotate(lift * 0.5);
  ctx.beginPath();
  ctx.moveTo(-s * 0.55, 0);
  ctx.quadraticCurveTo(-s * 0.55, -s * 0.6, 0, -s * 0.6);
  ctx.quadraticCurveTo(s * 0.55, -s * 0.6, s * 0.55, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(-s * 0.5, -s * 0.6, s * 0.5, 0);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#9aa5b1');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c9ccd2';
  ctx.beginPath();
  ctx.arc(0, -s * 0.62, s * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function mamaPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const mom: Pose = { x: 1150, y: 360, len: 620, t, swim: 0.8, seed: 1 };
  const son: Pose = { x: 760, y: 640, len: 900, t, swim: 1, seed: 2.5 };
  drawOrca(ctx, 'grandma', mom);
  drawOrca(ctx, 'bull', son);
  big(ctx, 'MOM', mom.x + 120, mom.y - 200, 48, GIRL, ease((t - T.mama + 0.3) / 0.3));
  big(ctx, 'YOU, THE BULL', son.x, son.y + 300, 48, BOY, ease((t - T.mama + 0.3) / 0.3));
  big(ctx, "A MAMA'S BOY", 960, 170, 86, YELLOW, win(t, T.mama, T.shares11, 0.2), -0.04, 1600, pop(t, T.mama));
  const fish = along(t, T.shares11 + 0.2, T.shares11 + 2.4);
  if (fish > 0 && fish < 1) {
    const a = featureAt('grandma', mom, [1.02, 0.62]);
    const b = featureAt('bull', son, [1.02, 0.62]);
    drawOrca(ctx, 'salmon', { x: lerp(a.x, b.x, fish), y: lerp(a.y, b.y, fish), len: 160, t, swim: 0.1 });
  }
  if (t > T.shares11) big(ctx, 'SHE STILL SHARES HER SALMON', 960, 170, 64, '#ffffff', ease((t - T.shares11) / 0.3));
}

function weissPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'quiet');
  note(ctx, 960, 110, 1100, ease((t - T.forty11) / 0.4), ['WEISS ET AL. 2023', '40 SOUTHERN RESIDENT MOTHERS · 1982–2021'], t, 'MEASURED', T.forty11, 40);
  big(ctx, 'CHANCE OF A NEW CALF IN A YEAR', 960, 380, 44, PAPER, ease((t - T.every11) / 0.3));
  const base = 850;
  const full = 380;
  vbar(ctx, 480, base, 200, full, along(t, T.every11, T.every11 + 0.7), '#7fe38c', 'NO SURVIVING SON');
  vbar(ctx, 820, base, 200, full * 0.46, along(t, T.half11, T.half11 + 0.7), BOY, '+1 SON');
  vbar(ctx, 1160, base, 200, full * 0.22, along(t, T.half11 + 0.8, T.half11 + 1.5), BOY, '+2 SONS');
  vbar(ctx, 1500, base, 200, full * 0.97, along(t, T.daughters, T.daughters + 0.7), GIRL, '+1 DAUGHTER');
  fact(ctx, 'ABOUT HALF · "MORE THAN 50%" IS PRESS WORDING', 820, 410 + 30, win(t, T.half11 + 0.4, T.shrink, 0.3), t, T.half11 + 0.4, 'MEASURED', { size: 30 });
  const age = Math.round(10 + 20 * along(t, T.shrink, T.shrink + 1.6));
  if (t > T.shrink) {
    big(ctx, `SON AGED ${age}`, 820, 500, 44, BOY, win(t, T.shrink, T.daughters, 0.3));
    fact(ctx, 'NO WEAKENING WITH AGE', 820, 440, win(t, T.shrink + 0.6, T.daughters, 0.3), t, T.shrink + 0.6, 'MEASURED', { size: 30 });
  }
  fact(ctx, 'DAUGHTERS: NO CLEAR EFFECT', 1500, 440, ease((t - T.noCost) / 0.3), t, T.noCost, 'MEASURED', { size: 30 });
}

function roomPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const dim = ease((t - T.harder) / 0.8);
  const turn = ease((t - T.less11) / 0.5);
  const mom: Pose = { x: 960, y: 340, len: 600, t, swim: 0.7, face: turn > 0.5 ? -1 : 1 };
  drawOrca(ctx, 'grandma', mom);
  drawOrca(ctx, 'mother', { x: 1580, y: 360, len: 580, t, seed: 3, face: -1, swim: 0.6 });
  big(ctx, 'GROWN DAUGHTER', 1580, 170, 40, GIRL, ease((t - T.less11) / 0.3) * (1 - dim));
  const son: Pose = { x: 560, y: 700, len: 900, t, swim: 0.8, seed: 2 };
  drawOrca(ctx, 'bull', son);
  fact(ctx, 'SHARES LESS AFTER DAUGHTERS MATURE (WRIGHT 2016)', 960, 940 - 40, win(t, T.less11 + 0.3, T.idea11, 0.3), t, T.less11 + 0.3, 'REPORTED', { size: 34 });
  const head = featureAt('bull', son, [1.12, 0.6]);
  cloche(ctx, head.x + 110, head.y + 40, 220, along(t, T.room, T.room + 1.2), t);
  big(ctx, 'ROOM SERVICE', head.x + 110, head.y - 140, 56, YELLOW, win(t, T.room, T.idea11, 0.2), -0.05, 800, pop(t, T.room));
  big(ctx, 'THANKS, SON.', 960, 160, 70, '#ffffff', win(t, T.thanks, T.idea11 + 0.2, 0.2));
  note(ctx, 960, 790, 1100, win(t, T.idea11, sectionStart(11) + 0.4, 0.3), ['ONE IDEA (WEISS): FOOD', 'mothers may give away fish they need themselves'], t, 'REPORTED', T.idea11, 40);
  if (dim > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(2,10,24,${dim * 0.5})`;
    ctx.fillRect(0, 0, 1920, H);
    ctx.restore();
  }
}

export const MAMA: Scene = {
  from: sectionStart(10) - 0.3,
  to: sectionStart(11) - 0.3,
  draw: (ctx, t) => {
    if (t < T.forty11 - 0.2) mamaPart(ctx, t);
    else if (t < T.less11 - 0.2) weissPart(ctx, t);
    else roomPart(ctx, t);
  },
};

// ---------------------------------------------------------------- block 12: without mom

function alonePart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'quiet');
  const back = along(t, T.lost12 - 0.4, T.lost12 + 2.6);
  drawOrca(ctx, 'bull', { x: lerp(820, 960, back), y: lerp(560, 600, back), len: lerp(1000, 320, back), t, swim: 0.6 });
  note(ctx, 960, 110, 1000, win(t, T.scary + 0.6, T.lost12, 0.3), ['FOSTER ET AL. 2012 · SCIENCE', '589 ORCAS · SINCE 1974'], t, 'MEASURED', T.six100, 40);
  const n = Math.round(14 * along(t, T.fourteen - 0.2, T.fourteen + 0.6));
  if (t > T.fourteen - 0.2) {
    big(ctx, `UP TO ~${Math.max(1, n)}X`, 1460, 360, 150, '#ff6a5c', win(t, T.fourteen - 0.2, T.lifespans, 0.2), -0.05);
    fact(ctx, 'SONS OVER 30, AFTER MOM DIES: MORE LIKELY TO DIE WITHIN A YEAR', 960, 830, win(t, T.fourteen, T.lifespans, 0.3), t, T.fourteen, 'REPORTED', { size: 32 });
    fact(ctx, "PRESS: 'ALMOST 14' · ONE OUTLET: 8X IF HER AGE IS IGNORED", 960, 900, win(t, T.fourteen + 0.8, T.lifespans, 0.3), t, T.fourteen + 0.8, undefined, { size: 28 });
  }
  big(ctx, 'LOST WITHOUT HIS MOM', 960, 200, 70, '#ffffff', win(t, T.lost12, T.lifespans + 0.3, 0.3));
}

function ratioPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  big(ctx, 'LIFESPANS', 960, 170, 80, '#ffffff', win(t, T.lifespans - 0.2, T.northern12, 0.3));
  const rows: readonly (readonly [number, string, number])[] = [[T.northern12 + 0.4, 'AGE 15', 1], [T.thirtyFour, 'AGE 34', 2], [T.fortyOne, 'AGE 41', 3]];
  rows.forEach(([at, label, f], i) => {
    const a = ease((t - at) / 0.4);
    if (a <= 0) return;
    const y = 250 + i * 170;
    big(ctx, label, 240, y, 52, PAPER, a);
    for (let k = 0; k < f; k++) drawOrca(ctx, 'mother', { x: 520 + k * 230, y, len: 200, t, seed: k + i, flat: GIRL, alpha: a });
    drawOrca(ctx, 'bull', { x: 520 + f * 230 + 60, y: y - 10, len: 200, t, seed: 7 + i, flat: BOY, alpha: a });
    big(ctx, `${f} : 1`, 1660, y, 80, f === 1 ? PAPER : '#ff6a5c', a, 0, 400, pop(t, at));
  });
  fact(ctx, 'FEMALES : MALES · NORTHERN RESIDENTS (OLESIUK 2005)', 960, 760, ease((t - T.northern12 - 0.4) / 0.4), t, T.northern12 + 0.4, 'MEASURED', { size: 34 });
}

function crownBack(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const back = ease((t - T.giant) / 1.6);
  crown(ctx, lerp(2100, 1150, back), lerp(-200, 40 - 80 * ease((t - T.whoIs - 0.6) / 1.2), back), 200, 1, 0.6 - back * 0.7, 0.8);
  sparkle(ctx, 1150, 30, 60 * back, back);
  big(ctx, "IF THE GIANT ISN'T RUNNING THIS FAMILY…", 960, 420, 58, '#ffffff', win(t, T.giant, T.back12, 0.3));
  big(ctx, 'WHO IS?', 960, 560, 130, YELLOW, win(t, T.whoIs, T.back12, 0.2), -0.03, 1600, pop(t, T.whoIs));
  big(ctx, "GIRLS… YOU'RE BACK", 960, 500, 100, GIRL, ease((t - T.back12) / 0.3), 0.03, 1600, pop(t, T.back12));
}

export const ALONE: Scene = {
  from: sectionStart(11) - 0.3,
  to: sectionStart(12) - 0.3,
  draw: (ctx, t) => {
    if (t < T.lifespans - 0.2) alonePart(ctx, t);
    else if (t < T.giant - 0.2) ratioPart(ctx, t);
    else crownBack(ctx, t);
  },
};
