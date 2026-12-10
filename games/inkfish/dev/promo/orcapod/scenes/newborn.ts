import { drawArrow } from '../../swallowyou/text';
import { aspect, drawOrca, featureAt, FEATURES, type Pose } from '../art/sprites';
import { CARDS, drawRankCard } from '../cards';
import { mapShot, PLACES, underwater } from '../stage';
import { sectionStart, T } from '../timeline';
import { along, big, blow, bubbles, ease, fact, hbar, lerp, pop, sparkle, win, YELLOW, you } from '../ui';
import type { Scene } from './scene';

/**
 * Level 1 (blocks 2 and 3): the map, the 17-month calendar, the birth beside
 * the mother (YOU for scale, the rank card), the first breath at the surface,
 * the ORANGE close-up and the morph to black and white; then the fetal folds,
 * the HARDEST level's two plain bars, the calf tucked at its mother's side,
 * and the sleep study (MEASURED, then DISPUTED).
 */

const S1 = sectionStart(1);

function mapPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  mapShot(ctx, t, ease((t - S1 + 0.2) / 0.5), [{ at: PLACES.southern, text: 'SOUTHERN RESIDENTS · FISH-EATING · J, K, L PODS', a: ease((t - T.resident) / 0.4), side: 'l' }]);
}

/** The calendar strip: one flip through the months, landing on 17. */
function calendar(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  if (a <= 0) return;
  const n = Math.max(1, Math.min(17, Math.round(1 + 16 * along(t, T.months, T.months + 1.1))));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#fdf6e3';
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(1240, 170, 420, 300, 24);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8322b';
  ctx.beginPath();
  ctx.roundRect(1240, 170, 420, 80, [24, 24, 0, 0]);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  big(ctx, 'MONTHS INSIDE MOM', 1450, 212, 36, '#ffffff', a, 0, 380);
  big(ctx, String(n), 1450, 362, 130, '#e8322b', a, 0, 380, n === 17 ? pop(t, T.months + 1.1) : 1);
}

const MOM: Pose = { x: 560, y: 470, len: 820, t: 0, swim: 0.8, seed: 0.4 };

function birthPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const born = ease((t - T.born) / 0.7);
  const mom = { ...MOM, x: lerp(-300, MOM.x, along(t, T.months - 0.4, T.months + 2.5)), t };
  drawOrca(ctx, 'mother', mom);
  calendar(ctx, t, win(t, T.months - 0.2, T.born + 0.2));
  fact(ctx, 'PREGNANCY: ~17 MONTHS (15–18), CAPTIVE', 1450, 540, win(t, T.months + 0.6, T.born + 0.2), t, T.months + 0.6, 'MEASURED', { size: 34 });
  if (t > T.yearHalf) big(ctx, '≈ 1.4 YEARS!', 1450, 640, 70, YELLOW, win(t, T.yearHalf, T.born + 0.2));
  if (t < T.born) return;
  const calfLen = (7 / 21) * MOM.len;
  const rise = along(t, T.job + 0.4, T.breathe + 0.3);
  const sink = along(t, T.tutorial + 0.8, T.milk);
  const cy = lerp(760, 120, rise * (1 - sink));
  const calf: Pose = { x: 900 + 30 * Math.sin(t * 2.4) * rise * (1 - sink), y: cy, len: calfLen * lerp(0.6, 1, born), t, swim: 1.3, seed: 2, tilt: 0.35 * rise * (1 - sink) * (1 - along(t, T.breathe, T.breathe + 0.8)), alpha: born };
  bubbles(ctx, 900, 820, t, win(t, T.born - 0.2, T.born + 2.2, 0.3), 260, 26);
  drawOrca(ctx, 'newborn', calf);
  const blowAt = featureAt('newborn', calf, [0.7, 0.05]);
  blow(ctx, blowAt.x, Math.min(blowAt.y, 60), 120, t, T.breathe + 0.35);
  const youA = win(t, T.seven2 - 0.2, T.job + 0.3);
  const youH = (5.75 / 21) * MOM.len;
  you(ctx, 900 - calfLen / 2 + youH * 0.2, 960, youH, t, youA, true);
  if (youA > 0) {
    big(ctx, 'LONGER THAN YOU', 900, 610, 52, YELLOW, win(t, T.longer2, T.job + 0.3));
    fact(ctx, '~7 FT (2.1 M) · SOURCES DISAGREE', 620, 905, win(t, T.seven2, T.job + 0.3), t, T.seven2, 'REPORTED', { size: 32 });
  }
  big(ctx, 'TUTORIAL: NONE', 560, 260, 64, '#ff6a5c', win(t, T.tutorial - 0.1, T.milk, 0.2), -0.06, 900, pop(t, T.tutorial - 0.1));
  big(ctx, "UNLOCKED: MOM'S MILK", 560, 820, 54, '#7fe38c', win(t, T.milk + 0.2, T.look2 + 0.3, 0.25), 0, 900, pop(t, T.milk + 0.2));
  drawRankCard(ctx, CARDS[0]!, win(t, T.born + 0.4, T.look2 + 0.2, 0.5), t, T.born + 0.4);
}

const BIG_CALF: Pose = { x: 760, y: 560, len: 1180, t: 0, swim: 0.8, seed: 1 };

function orangePart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'bright');
  const mom: Pose = { x: 1500, y: 300, len: 760, t, swim: 0.7, seed: 3, alpha: 0.9 };
  drawOrca(ctx, 'mother', mom);
  const calf = { ...BIG_CALF, t };
  const morph = along(t, T.bw + 0.2, T.bw + 1.6);
  drawOrca(ctx, 'newborn', { ...calf, alpha: 1 - morph });
  if (morph > 0) drawOrca(ctx, 'juvenile', { ...calf, len: calf.len * 0.97, alpha: morph });
  const arrowsA = win(t, T.orange + 0.1, T.bw, 0.25);
  const f = FEATURES.newborn;
  ([[f.eyePatch, 'EYE PATCH', [1180, 340]], [f.saddle, 'SADDLE', [420, 300]], [f.belly, 'BELLY', [640, 900]]] as const).forEach(([pt, label, [lx, ly]], i) => {
    const a = arrowsA * ease((t - T.orange - 0.1 - i * 0.25) / 0.3);
    if (a <= 0) return;
    const p = featureAt('newborn', calf, pt);
    drawArrow(ctx, lx, ly + 20 * (ly > p.y ? -1 : 1), p.x, p.y, a, '#ffb070', 8);
    big(ctx, label, lx, ly, 44, '#ffb070', a);
  });
  const momPatch = featureAt('mother', mom, FEATURES.mother.eyePatch);
  sparkle(ctx, momPatch.x, momPatch.y, 34, win(t, T.orange + 1, T.peachy + 1.5), '#ffffff');
  big(ctx, 'ORANGE!', 760, 190, 110, '#ff9a4a', win(t, T.orange, T.explain2, 0.2), -0.05, 900, pop(t, T.orange));
  if (t > T.peachy) big(ctx, 'PEACHY, EVEN', 760, 300, 54, '#ffd0a8', win(t, T.peachy, T.explain2 + 0.5, 0.2), 0.04);
  fact(ctx, 'WHY? THIN BLUBBER, BLOOD NEAR THE SKIN (PRESS, NOT A PAPER)', 960, 180, win(t, T.explain2, T.bw, 0.3), t, T.explain2, 'REPORTED', { size: 36 });
  fact(ctx, 'BLACK AND WHITE WITHIN THE FIRST YEAR', 960, 180, win(t, T.bw, sectionStart(2) + 0.6, 0.3), t, T.bw, 'REPORTED', { size: 40 });
}

export const NEWBORN: Scene = {
  from: S1 - 0.3,
  to: sectionStart(2) - 0.2,
  draw: (ctx, t) => {
    if (t < T.months - 0.3) mapPart(ctx, t);
    else if (t < T.look2 - 0.1) birthPart(ctx, t);
    else orangePart(ctx, t);
  },
};

// ---------------------------------------------------------------- block 3

function foldsPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'bright');
  const calf: Pose = { ...BIG_CALF, x: 860, y: 600, t, swim: 0.5 };
  drawOrca(ctx, 'newborn', calf);
  const h = calf.len * aspect('newborn');
  for (let k = 0; k < 5; k++) {
    const a = win(t, T.creases + 0.3 + k * 0.18, T.hardest, 0.2);
    if (a <= 0) continue;
    const top = featureAt('newborn', calf, [0.36 + k * 0.07, 0.3 + k * 0.01]);
    ctx.save();
    ctx.globalAlpha = a * (0.7 + 0.3 * Math.sin(t * 6 + k));
    ctx.strokeStyle = YELLOW;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.quadraticCurveTo(top.x - 14, top.y + h * 0.18, top.x - 4, top.y + h * 0.34);
    ctx.stroke();
    ctx.restore();
  }
  fact(ctx, 'FETAL FOLDS', 860, 230, win(t, T.creases + 0.6, T.hardest), t, T.creases + 0.6, 'REPORTED', { size: 46 });
  const box = win(t, T.packaging, T.spot + 0.2, 0.15);
  if (box > 0) {
    ctx.save();
    ctx.globalAlpha = box;
    ctx.setLineDash([22, 14]);
    ctx.strokeStyle = '#d9a35c';
    ctx.lineWidth = 10;
    ctx.strokeRect(calf.x - calf.len / 2 - 40, calf.y - h / 2 - 40, calf.len + 80, h + 80);
    ctx.restore();
    big(ctx, '↑ THIS SIDE UP ↑', 860, calf.y + h / 2 + 90, 54, '#d9a35c', box, 0.02);
    big(ctx, 'FACTORY PACKAGING', 860, 330, 62, '#ffffff', box, -0.04);
  }
  fact(ctx, 'HOW RESEARCHERS DATE A DAYS-OLD CALF (OLESIUK 2005)', 960, 330, win(t, T.spot + 0.3, T.hardest), t, T.spot + 0.3, 'REPORTED', { size: 36 });
}

function oddsPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'quiet');
  big(ctx, 'THE HARDEST LEVEL', 960, 230, 90, '#ff6a5c', ease((t - T.hardest) / 0.3), -0.03);
  hbar(ctx, 300, 430, 1200, 64, 1 / 3, along(t, T.third, T.third + 0.8), '#ffb347', 'PREGNANCIES THAT END WITH A CALF THAT SURVIVES (NOAA)', '~1 IN 3', t);
  hbar(ctx, 300, 640, 1200, 64, 1 / 2, along(t, T.half3, T.half3 + 0.8), '#7fd3ff', 'CALVES THAT REACH ADULTHOOD (NOAA)', '~1 IN 2', t);
  fact(ctx, 'BOTH NOAA ESTIMATES', 960, 830, ease((t - T.half3 - 0.6) / 0.3), t, T.half3 + 0.6, 'ESTIMATED', { size: 38 });
}

function closePart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const pair: Pose = { x: lerp(500, 860, along(t, T.close3 - 0.3, T.sleep)), y: 560, len: 1150, t, swim: 0.9, seed: 1.5 };
  drawOrca(ctx, 'pair', pair);
  fact(ctx, 'STAYS CLOSE 2+ YEARS (NOAA)', 960, 230, win(t, T.close3 + 0.4, T.sleep), t, T.close3 + 0.4, 'REPORTED', { size: 44 });
  const z = win(t, T.sleep, sectionEnd2(), 0.3);
  if (z > 0) {
    const head = featureAt('pair', pair, FEATURES.pair.head);
    big(ctx, 'Zzz?', head.x + 60, head.y - 140 + 8 * Math.sin(t * 2), 80, '#ffffff', z, 0.1);
  }
  fact(ctx, '2 CAPTIVE MOTHER-CALF PAIRS: LITTLE NORMAL REST IN THE FIRST MONTH (LYAMIN 2005)', 960, 180, win(t, T.study3, sectionEnd2(), 0.3), t, T.study3, 'MEASURED', { size: 32 });
  fact(ctx, 'OR THEY REST IN A WAY THAT IS HARD TO SPOT (SEKIGUCHI 2006)', 960, 260, win(t, T.other3, sectionEnd2(), 0.3), t, T.other3, 'DISPUTED', { size: 32 });
}

const sectionEnd2 = (): number => sectionStart(3);

export const SURVIVE: Scene = {
  from: sectionStart(2) - 0.2,
  to: sectionStart(3) - 0.3,
  draw: (ctx, t) => {
    if (t < T.hardest - 0.1) foldsPart(ctx, t);
    else if (t < T.close3 - 0.2) oddsPart(ctx, t);
    else closePart(ctx, t);
  },
};
