import { createGameCard } from '../../bitecomp/gameCard';
import { drawOrca, featureAt, FEATURES, finHeight, type OrcaId, type Pose } from '../art/sprites';
import { CARDS, drawRankCard } from '../cards';
import { mapShot, PLACES, surfaceView, TRAVEL, underwater, veil } from '../stage';
import { sectionStart, T } from '../timeline';
import { along, big, BOY, ease, fact, GIRL, lerp, note, PAPER, pop, ruler, sparkle, win, YELLOW, you } from '../ui';
import type { Scene } from './scene';

/**
 * Levels 3 and 4 (blocks 6–9): the fork (the frame cracks into a blue BOY
 * half and an orange GIRL half; the teen's fin grows in steps beside YOU; a
 * sprout on the "sprouter"), the mother (YOU for scale, the calf timeline,
 * the fathers J1 and Mega, dads going home to their own moms), Tahlequah
 * (her calf is never drawn: she is alone, then the water is empty), and
 * hope: Phoenix, two living sons, the game, the sons growing into bulls.
 */

const W = 1920;
const H = 1080;

// ---------------------------------------------------------------- block 6: the fork

const FORK_LINE = 600;
const FT6 = 44;

/** The boy half's fin, growing in steps: juvenile → teen → teen bigger → bull. */
function growingFin(ctx: CanvasRenderingContext2D, t: number, cx: number): void {
  surfaceView(ctx, FORK_LINE, t);
  const steps: readonly { readonly at: number; readonly id: OrcaId; readonly ft: number }[] = [
    { at: -1e9, id: 'juvenile', ft: 12 }, { at: T.grow6 + 0.6, id: 'sprouter', ft: 15 }, { at: T.thirteen, id: 'sprouter', ft: 18 },
    { at: T.keeps6, id: 'sprouter', ft: 21 }, { at: T.keeps6 + 2.2, id: 'bull', ft: 21 },
  ];
  const k = steps.reduce((i, s, n) => (t >= s.at ? n : i), 0);
  const cur = steps[k]!;
  const prev = steps[Math.max(0, k - 1)]!;
  const u = k === 0 ? 1 : ease((t - cur.at) / 0.5);
  const youX = cx - 330;
  you(ctx, youX, FORK_LINE + 5.75 * FT6 - 60, 5.75 * FT6, t, 1, true);
  const draw = (s: typeof cur, a: number): number => {
    const len = s.ft * FT6;
    const base = featureAt(s.id, { x: 0, y: 0, len, t, swim: 0.5 }, [FEATURES[s.id].fin[0], FEATURES[s.id].finBase]);
    const pose: Pose = { x: cx + 120, y: FORK_LINE + 18 - base.y, len, t, swim: 0.5, seed: 1, alpha: a };
    drawOrca(ctx, s.id, pose);
    return FORK_LINE + 18 - finHeight(s.id, len);
  };
  if (u < 1) draw(prev, 1 - u);
  const tipY = draw(cur, u);
  veil(ctx, FORK_LINE, t, 'salish', 0.78);
  const tipX = cx + 120 + (FEATURES[cur.id].fin[0] - 0.5) * cur.ft * FT6;
  ruler(ctx, tipX + 90, tipY, FORK_LINE + 18, ease((t - T.grow6) / 0.4), BOY);
  if (k > 0 && t - cur.at < 0.9) big(ctx, '+', tipX + 150, tipY + 10, 90, YELLOW, 1 - (t - cur.at) / 0.9, 0, 200, pop(t, cur.at));
  const sprout = win(t, T.sprouter, T.official + 1.8, 0.2);
  if (sprout > 0) seedling(ctx, tipX, tipY + 6, 70 * ease((t - T.sprouter) / 0.5), sprout, t);
}

function seedling(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, a: number, t: number): void {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#2f8a3a';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 6 * Math.sin(t * 3), y - h * 0.5, x, y - h);
  ctx.stroke();
  ctx.fillStyle = '#5fd66b';
  ctx.strokeStyle = '#1d4d22';
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * h * 0.28, y - h * 0.95, h * 0.3, h * 0.13, side * -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function girlHalf(ctx: CanvasRenderingContext2D, t: number, cx: number): void {
  const line = FORK_LINE;
  surfaceView(ctx, line, t);
  const rise = ease((t - T.girlsFins) / 1.2);
  if (rise > 0) {
    const len = 21 * FT6;
    const base = featureAt('mother', { x: 0, y: 0, len, t, swim: 0.5 }, [FEATURES.mother.fin[0], FEATURES.mother.finBase]);
    const pose: Pose = { x: cx, y: line + 18 - base.y + (1 - rise) * 200, len, t, swim: 0.5, seed: 3 };
    drawOrca(ctx, 'mother', pose);
    veil(ctx, line, t, 'salish', 0.78);
    const tip = featureAt('mother', pose, FEATURES.mother.fin);
    ruler(ctx, tip.x + 80, tip.y, line + 18, rise, GIRL);
    fact(ctx, 'FEMALE FIN: UP TO ~3 FT (0.9 M), CURVED', cx, 330, rise, t, T.girlsFins + 0.8, 'MEASURED', { size: 32, maxWidth: 900 });
  } else veil(ctx, line, t, 'salish', 0.78);
}

function forkPart(ctx: CanvasRenderingContext2D, t: number): void {
  const crack = ease((t - T.splits) / 0.5);
  const off = ease((t - T.ladies - 0.2) / 0.8);
  const split = lerp(960, -10, off);
  // Boy half (left).
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, split, H);
  ctx.clip();
  ctx.translate(-off * 960, 0);
  growingFin(ctx, t, 520);
  ctx.fillStyle = 'rgba(61,139,255,0.18)';
  ctx.fillRect(0, 0, 960, H);
  big(ctx, 'BOY', 480, 190, 90, BOY, 1, -0.04);
  fact(ctx, 'GROWTH SPURT AT ~13 (9–18)', 480, 300, ease((t - T.thirteen) / 0.4) * (1 - ease((t - T.nickname) / 0.3)), t, T.thirteen, 'MEASURED', { size: 34, maxWidth: 900 });
  fact(ctx, '81% START BETWEEN 11 AND 15', 480, 380, ease((t - T.nine18) / 0.4) * (1 - ease((t - T.nickname) / 0.3)), t, T.nine18, 'MEASURED', { size: 34, maxWidth: 900 });
  fact(ctx, '≈ 5.5 YEARS OF GROWING (3–7)', 480, 460, ease((t - T.keeps6) / 0.4) * (1 - ease((t - T.nickname) / 0.3)), t, T.keeps6, 'MEASURED', { size: 34, maxWidth: 900 });
  big(ctx, '"SPROUTER"', 480, 330, 80, '#7fe38c', win(t, T.sprouter, T.girlsFins, 0.2), -0.05, 900, pop(t, T.sprouter));
  fact(ctx, "A WHALE WATCHERS' NICKNAME", 480, 430, win(t, T.official - 0.3, T.girlsFins, 0.2), t, T.official - 0.3, 'UNVERIFIED', { size: 34, maxWidth: 900 });
  ctx.restore();
  // Girl half (right).
  ctx.save();
  ctx.beginPath();
  ctx.rect(split, 0, W - split, H);
  ctx.clip();
  girlHalf(ctx, t, lerp(1440, 960, off));
  ctx.restore();
  const dim = (1 - ease((t - T.girlsFins + 0.3) / 0.5)) * 0.45;
  ctx.save();
  ctx.fillStyle = `rgba(4,14,28,${dim})`;
  ctx.fillRect(split, 0, W - split, H);
  ctx.fillStyle = `rgba(255,140,26,${0.14})`;
  ctx.fillRect(split, 0, W - split, H);
  ctx.restore();
  big(ctx, 'GIRL', lerp(1440, 960, off), 190, 90, GIRL, 1, 0.04);
  drawRankCard(ctx, CARDS[2]!, win(t, T.boy6, T.girlsFins - 0.2, 0.45), t, T.boy6, 1080, 250, 760);
  big(ctx, 'MUCH TALLER', 960, 120, 64, YELLOW, win(t, T.taller6, T.ladies + 0.3, 0.25) * (1 - off));
  // The crack.
  if (crack > 0 && off < 1) {
    ctx.save();
    ctx.strokeStyle = '#0b0b10';
    ctx.lineWidth = 16;
    ctx.beginPath();
    for (let y = 0; y <= H * crack; y += 60) ctx.lineTo(split + (y / 60) % 2 * 24 - 12, y);
    ctx.stroke();
    ctx.strokeStyle = '#fdf6e3';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  }
}

function teenWhole(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  drawOrca(ctx, 'sprouter', { x: lerp(500, 1100, along(t, T.lvl3 - 0.3, T.splits + 1)), y: 520, len: 900, t, swim: 1 });
  big(ctx, 'THE GAME SPLITS!', 960, 820, 80, YELLOW, win(t, T.splits - 0.4, T.splits + 1, 0.2), -0.04);
}

export const FORK: Scene = {
  from: sectionStart(5) - 0.3,
  to: sectionStart(6) - 0.3,
  draw: (ctx, t) => {
    if (t < T.splits) teenWhole(ctx, t);
    else forkPart(ctx, t);
  },
};

// ---------------------------------------------------------------- block 7: mother

/** Small calf icons along an age line (15, 20, 25, 30, 35; the last faint). */
function calfTimeline(ctx: CanvasRenderingContext2D, t: number, x0: number, x1: number, y: number, a: number, end = 0): void {
  if (a <= 0) return;
  const ax = (age: number): number => x0 + ((age - 10) / 40) * (x1 - x0);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.stroke();
  ctx.restore();
  for (const age of [10, 20, 30, 40, 50]) big(ctx, String(age), ax(age), y + 40, 28, PAPER, a);
  [15, 20, 25, 30, 35].forEach((age, i) => {
    const p = pop(t, T.every5 + 0.3 + i * 0.4);
    drawOrca(ctx, 'newborn', { x: ax(age), y: y - 34, len: 90 * Math.min(1.1, p), t, seed: i, alpha: a * Math.min(1, p) * (i === 4 ? 0.5 : 1) });
  });
  if (end > 0) {
    big(ctx, 'END', ax(42), y - 40, 46, '#ff6a5c', end * a, -0.1, 200, pop(t, T.stop13 + 0.5));
    ctx.save();
    ctx.globalAlpha = end * a;
    ctx.fillStyle = 'rgba(4,14,28,0.55)';
    ctx.fillRect(ax(42) + 40, y - 70, x1 - ax(42) - 40, 90);
    ctx.restore();
  }
}
export { calfTimeline };

function motherPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const mom: Pose = { x: 580, y: 430, len: 860, t, swim: 0.8 };
  drawOrca(ctx, 'mother', mom);
  const youH = (5.75 / 21) * mom.len;
  you(ctx, 120, 720, youH, t, ease((t - T.twentyOne) / 0.4), true);
  for (let i = 0; i < 4; i++) {
    const a = ease((t - T.twentyOne - 0.6 - i * 0.2) / 0.3) * (1 - ease((t - T.firstCalf) / 0.4));
    if (a > 0) you(ctx, mom.x - mom.len / 2 + youH * 0.55 + i * (mom.len / 3.7), 720, youH, t, a * 0.85, false);
  }
  big(ctx, '= 3.7 YOU', 580, 800, 64, YELLOW, win(t, T.twentyOne + 1.2, T.firstCalf + 0.5, 0.3));
  drawRankCard(ctx, CARDS[3]!, win(t, T.lvl4 + 2.8, T.dad - 0.2, 0.45), t, T.lvl4 + 2.8);
  calfTimeline(ctx, t, 160, 1060, 880, win(t, T.every5 - 0.3, T.dad + 0.2, 0.3));
  fact(ctx, '≈ 4.7 CALVES IN A LIFETIME (MODEL)', 610, 790, ease((t - T.five7) / 0.4) * (1 - ease((t - T.dad) / 0.3)), t, T.five7, 'ESTIMATED', { size: 38 });
}

function dadsPart(ctx: CanvasRenderingContext2D, t: number): void {
  const LINE = 520;
  surfaceView(ctx, LINE, t);
  drawOrca(ctx, 'pair', { x: lerp(700, 1300, along(t, T.dad - 0.4, T.j1)), y: 780, len: 760, t, seed: 3, alpha: 1 - ease((t - T.j1) / 0.5) });
  const fins: readonly { readonly x: number; readonly name: string; readonly n: number }[] = [{ x: 560, name: 'J1', n: 16 }, { x: 1360, name: "L41 'MEGA'", n: 20 }];
  fins.forEach((f, i) => {
    const a = ease((t - T.j1 - i * 0.6) / 0.6);
    if (a <= 0) return;
    const len = 1000;
    const base = featureAt('bull', { x: 0, y: 0, len, t }, [FEATURES.bull.fin[0], FEATURES.bull.finBase]);
    drawOrca(ctx, 'bull', { x: f.x, y: LINE + 18 - base.y + (1 - a) * 300, len, t, swim: 0.5, seed: i });
  });
  veil(ctx, LINE, t, 'salish', 0.82);
  fins.forEach((f, i) => {
    const a = ease((t - T.j1 - i * 0.6) / 0.6);
    if (a <= 0) return;
    big(ctx, f.name, f.x, 610, 56, PAPER, a);
    for (let c = 0; c < f.n; c++) {
      const ca = ease((t - T.j1 - i * 0.6 - 0.3 - c * 0.06) / 0.2);
      drawOrca(ctx, 'newborn', { x: f.x - 180 + (c % 5) * 90, y: 690 + Math.floor(c / 5) * 55, len: 76, t, seed: c, swim: 0.4, alpha: ca });
    }
    big(ctx, `${f.n} CALVES`, f.x, 940, 46, YELLOW, a);
  });
  const half = ease((t - T.half7) / 0.4);
  if (half > 0) {
    ctx.save();
    ctx.globalAlpha = half;
    ctx.strokeStyle = YELLOW;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(340, 140);
    ctx.lineTo(340, 110);
    ctx.lineTo(1580, 110);
    ctx.lineTo(1580, 140);
    ctx.stroke();
    ctx.restore();
    fact(ctx, '≈ HALF OF CALVES SAMPLED SINCE 1990', 960, 170, half, t, T.half7, 'REPORTED', { size: 40 });
  }
  const q = win(t, T.dad, T.j1, 0.3);
  if (q > 0) {
    big(ctx, 'AND THE DAD?', 960, 260, 100, '#ffffff', q, -0.04, 1600, pop(t, T.dad));
    fact(ctx, 'DNA: NO FATHER FROM OUTSIDE THE SOUTHERN RESIDENTS', 960, 400, ease((t - T.dna) / 0.4), t, T.dna, 'REPORTED', { size: 38 });
    fact(ctx, "OFTEN THE MOTHER'S OWN POD, ANOTHER FAMILY (FORD ET AL. 2011, 2018)", 960, 480, ease((t - T.often7) / 0.4), t, T.often7, 'REPORTED', { size: 34 });
  }
  big(ctx, 'WHY? NOBODY IS SURE', 960, 300, 64, '#ffffff', win(t, T.why7, T.dating, 0.25));
}

function homePart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const turn = ease((t - T.home7) / 0.6);
  const go = along(t, T.home7 + 0.3, T.home7 + 3);
  const bulls = [[1150, 360], [1350, 700]] as const;
  const moms = [[250, 330], [380, 690]] as const;
  moms.forEach(([x, y], i) => drawOrca(ctx, 'grandma', { x: x + 30 * Math.sin(t * 0.4 + i), y, len: 520, t, face: 1, seed: i + 4, alpha: ease((t - T.home7) / 0.6) }));
  bulls.forEach(([x, y], i) => {
    const tx = moms[i]![0] - 360;
    drawOrca(ctx, 'bull', { x: lerp(x, tx, go), y: lerp(y, moms[i]![1] + 40, go), len: 620, t, face: turn > 0.5 ? -1 : 1, seed: i, swim: 1.2 });
  });
  big(ctx, "IT'S COMPLICATED", 960, 200, 80, '#ff6a9a', win(t, T.dating, T.dads7 + 0.3, 0.2), -0.04, 1200, pop(t, T.dating));
  fact(ctx, "DADS DON'T HELP RAISE CALVES (AS FAR AS ANYONE HAS SEEN)", 960, 200, win(t, T.dads7, T.home7 + 0.2, 0.25), t, T.dads7, 'REPORTED', { size: 36 });
  big(ctx, 'BACK TO THEIR OWN MOMS', 960, 200, 70, YELLOW, ease((t - T.home7 + 0.1) / 0.3));
}

export const MOTHER: Scene = {
  from: sectionStart(6) - 0.3,
  to: sectionStart(7) - 0.4,
  draw: (ctx, t) => {
    if (t < T.dad - 0.2) motherPart(ctx, t);
    else if (t < T.dating - 0.2) dadsPart(ctx, t);
    else homePart(ctx, t);
  },
};

// ---------------------------------------------------------------- block 8: Tahlequah

function tMapPart(ctx: CanvasRenderingContext2D, t: number, path: number): void {
  underwater(ctx, t, 'quiet');
  mapShot(ctx, t, ease((t - sectionStart(7) + 0.2) / 0.6), [{ at: PLACES.victoria, text: 'VICTORIA, CANADA · JULY 2018', a: ease((t - T.july) / 0.4), side: 'l' }], { pts: TRAVEL, a: path });
}

function nameCard(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  note(ctx, 1690, 520, 380, a, ['TAHLEQUAH', 'J35 · A SOUTHERN RESIDENT'], t, undefined, -1e9, 54);
}

function alonePart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'quiet');
  ray(ctx, t, 1);
  const leave = along(t, T.finally + 0.4, T.finally + 4);
  drawOrca(ctx, 'mother', { x: lerp(820, 2400, leave), y: 230, len: 760, t, swim: 0.4, seed: 2 });
  fact(ctx, 'HER CALF DIED SOON AFTER BIRTH', 960, 820, win(t, T.lived, T.days17, 0.4), t, T.lived, 'REPORTED', { size: 36 });
  big(ctx, "SHE DIDN'T LET GO", 960, 680, 64, '#ffffff', win(t, T.letGo, T.days17, 0.4));
}

function ray(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  ctx.save();
  ctx.globalAlpha = a * (0.22 + 0.06 * Math.sin(t * 0.7));
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(880, 0);
  ctx.lineTo(1080, 0);
  ctx.lineTo(1260, H);
  ctx.lineTo(760, H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function daysPart(ctx: CanvasRenderingContext2D, t: number): void {
  tMapPart(ctx, t, along(t, T.days17 + 0.2, T.thousand + 2));
  const n = Math.max(1, Math.min(17, Math.round(1 + 16 * along(t, T.days17 + 0.2, T.days17 + 1.4))));
  big(ctx, `DAY ${n}`, 220, 300, 80, '#ffffff', ease((t - T.days17) / 0.3), -0.04);
  fact(ctx, '~1,000 MILES (1,600 KM) · 17 DAYS (CWR, PRESS)', 960, 900, ease((t - T.thousand) / 0.4), t, T.thousand, 'REPORTED', { size: 40 });
}

function emptyPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'quiet', Math.sin(t * 0.5) * 60);
  ray(ctx, t, 1);
  const leave = along(t, T.finally + 0.4, T.finally + 4);
  if (leave < 1) drawOrca(ctx, 'mother', { x: lerp(820, 2400, leave), y: 230, len: 760, t, swim: 0.6, seed: 2 });
  fact(ctx, '11 AUG 2018', 960, 860, win(t, T.finally + 0.6, T.chinook8, 0.4), t, T.finally + 0.6, 'REPORTED', { size: 40 });
  const fish = along(t, T.chinook8 - 0.4, T.chinook8 + 2.2);
  if (fish > 0) drawOrca(ctx, 'salmon', { x: lerp(-200, 960, fish), y: 520, len: 260, t, swim: 1 });
  note(ctx, 960, 640, 900, win(t, T.chinook8 + 0.5, sectionStart(8) + 0.4, 0.4), ['MAIN SUSPECT: TOO LITTLE CHINOOK SALMON', 'many calf losses here (CWR, 2026)'], t, 'REPORTED', T.chinook8 + 0.5, 40);
}

export const TAHLEQUAH: Scene = {
  from: sectionStart(7) - 0.4,
  to: sectionStart(8) - 0.4,
  draw: (ctx, t) => {
    if (t < T.lived - 0.2) {
      tMapPart(ctx, t, 0);
      nameCard(ctx, t, ease((t - T.tahlequah) / 0.4));
    } else if (t < T.days17 - 0.1) alonePart(ctx, t);
    else if (t < T.finally - 0.2) daysPart(ctx, t);
    else emptyPart(ctx, t);
  },
};

// ---------------------------------------------------------------- block 9: hope, the game

function hopePart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'bright');
  const withCalf = win(t, T.phoenix - 0.2, T.late2024 + 0.6, 0.6);
  const mom: Pose = { x: 760, y: 470, len: 900, t, swim: 0.8 };
  if (withCalf < 1) drawOrca(ctx, 'mother', { ...mom, alpha: 1 - withCalf });
  if (withCalf > 0) drawOrca(ctx, 'pair', { ...mom, len: mom.len * 1.02, alpha: withCalf });
  const sons = ease((t - T.sons2) / 0.8);
  if (sons > 0) {
    drawOrca(ctx, 'sprouter', { x: lerp(2300, 1500, sons), y: 330, len: 560, t, seed: 2, swim: 1.2 });
    drawOrca(ctx, 'juvenile', { x: lerp(2400, 1460, sons), y: 740, len: 420, t, seed: 3, swim: 1.2 });
  }
  big(ctx, 'HE MADE IT!', 960, 180, 90, '#7fe38c', win(t, T.phoenix + 1, T.late2024, 0.2), -0.04, 1200, pop(t, T.phoenix + 1));
  fact(ctx, "J57 'PHOENIX' · BORN SEPT 2020", 960, 880, win(t, T.phoenix, T.late2024, 0.3), t, T.phoenix, 'REPORTED', { size: 40 });
  fact(ctx, 'ANOTHER CALF LOST · DEC 2024–JAN 2025 (NOAA)', 960, 880, win(t, T.late2024 + 0.6, T.sons2 - 0.2, 0.3), t, T.late2024 + 0.6, 'REPORTED', { size: 40 });
  fact(ctx, "J47 'NOTCH' (2010) · J57 'PHOENIX' (2020) · BOTH ALIVE, JAN 2025 (NOAA)", 960, 900, ease((t - T.sons2) / 0.4), t, T.sons2, 'REPORTED', { size: 34 });
  big(ctx, 'TWO LIVING SONS', 960, 180, 80, YELLOW, ease((t - T.sons2 - 0.4) / 0.3));
}

const game = createGameCard();

function gamePart(ctx: CanvasRenderingContext2D, t: number): void {
  const shove = ease((t - T.remember9) / 0.8);
  ctx.save();
  ctx.translate(-shove * 1100, 0);
  game.draw(ctx, t, T.games - 0.3, T.eat9, T.site9, 1);
  big(ctx, 'NO ADS', 960, 330, 72, YELLOW, ease((t - T.site9) / 0.3), -0.05);
  ctx.restore();
  if (shove > 0) drawOrca(ctx, 'bull', { x: lerp(2400, 1300, shove), y: 560, len: 1200, t, face: -1, swim: 1.4 });
}

function sonsPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const grow = [ease((t - T.remember9 - 1.2) / 0.6), ease((t - T.remember9 - 1.9) / 0.6)];
  ([[700, 330], [1250, 680]] as const).forEach(([x, y], i) => {
    const g = grow[i]!;
    const len = lerp(560, 900, g);
    drawOrca(ctx, 'sprouter', { x, y, len, t, seed: i, alpha: 1 - g });
    if (g > 0) drawOrca(ctx, 'bull', { x, y, len, t, seed: i, alpha: g });
    if (g > 0 && g < 1) sparkle(ctx, x + len * 0.1, y - len * 0.3, 60, 1 - g);
  });
  big(ctx, 'BOYS, WELCOME BACK', 960, 170, 84, BOY, ease((t - T.welcome) / 0.3), -0.04, 1600, pop(t, T.welcome));
  big(ctx, 'SONS = A BIG PROBLEM?', 960, 900, 64, '#ff6a5c', ease((t - T.problem) / 0.3));
}

export const HOPE: Scene = {
  from: sectionStart(8) - 0.4,
  to: sectionStart(9) - 0.3,
  draw: (ctx, t) => {
    if (t < T.games - 0.3) hopePart(ctx, t);
    else if (t < T.remember9 + 0.9) gamePart(ctx, t);
    else sonsPart(ctx, t);
  },
};

