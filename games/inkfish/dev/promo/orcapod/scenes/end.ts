import { createGameCard } from '../../bitecomp/gameCard';
import { drawYouFigure } from '../../sharksize/art/you';
import { drawOrca, featureAt, FEATURES, type OrcaId, type Pose } from '../art/sprites';
import { CARDS, drawRankCard } from '../cards';
import { drawLineup, layout, type Layout } from '../lineup';
import { seabed, surfaceView, underwater, veil } from '../stage';
import { sectionStart, T } from '../timeline';
import { along, big, BOY, crown, dotted, ease, fact, GIRL, GOLD, lerp, note, PAPER, pop, stamp, vbar, win, YELLOW } from '../ui';
import { calfTimeline } from './middle';
import type { Scene } from './scene';

/**
 * Level 6 and the close (blocks 13–16): the matriarch at the head of the
 * family (the calf timeline ends, the menopause species row, retirement),
 * the lead (the salmon gauge, Nattrass's bars, the safety net, the census),
 * Granny (DISPUTED age, out ahead alone, the network, the fin fading), the
 * twist (the "?" lights up, the crown lands on the smaller orca), the final
 * line-up with the two paths, the question, and the game.
 */

const W = 1920;

/** The family in a line with the matriarch out front; `lead` pushes her further ahead. */
function family(ctx: CanvasRenderingContext2D, t: number, lead: number, sonBehind = 0, alpha = 1): Pose[] {
  const g: Pose = { x: 1350 + lead * 260, y: 420, len: 560, t, seed: 0.3, alpha };
  const rest: readonly (readonly [OrcaId, number, number, number])[] = [
    ['mother', 820, 560, 540], ['juvenile', 540, 760, 360], ['sprouter', 430, 380, 470], ['mother', 220, 620, 520],
  ];
  const poses: Pose[] = [g];
  rest.forEach(([id, x, y, len], i) => {
    const p: Pose = { x: x + 20 * Math.sin(t * 0.3 + i), y, len, t, seed: i + 1, alpha };
    drawOrca(ctx, id, p);
    poses.push(p);
  });
  if (sonBehind > 0) {
    const s: Pose = { x: lerp(-400, g.x - 640, sonBehind), y: lerp(800, 470, sonBehind), len: 640, t, seed: 9, swim: 1.2, alpha };
    drawOrca(ctx, 'bull', s);
    poses.push(s);
  }
  drawOrca(ctx, 'grandma', g);
  return poses;
}

// ---------------------------------------------------------------- block 13


function matriarchPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  ctx.save();
  ctx.translate(-260, 0);
  family(ctx, t, 0);
  ctx.restore();
  drawRankCard(ctx, CARDS[5]!, win(t, T.lvl6 + 2.8, T.five13 - 0.2, 0.45), t, T.lvl6 + 2.8);
  calfTimeline(ctx, t, 120, 1060, 900, win(t, T.stop13 - 0.3, T.five13, 0.3), ease((t - T.stop13 - 0.5) / 0.3));
  fact(ctx, '~50% STOPPED BY 38 · NONE AFTER 46 (NRKW)', 600, 160, win(t, T.half13, T.menopause, 0.3), t, T.half13, 'MEASURED', { size: 36 });
  fact(ctx, 'LONGEST LIFE AFTER MENOPAUSE OF ALMOST ANY ANIMAL EXCEPT HUMANS (YORK 2012)', 600, 160, win(t, T.menopause + 0.3, T.five13, 0.3), t, T.menopause + 0.3, 'REPORTED', { size: 30, maxWidth: 1100 });
}

function speciesPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const whales: readonly (readonly [OrcaId, string])[] = [
    ['grandma', 'ORCA'], ['pilot', 'PILOT WHALE'], ['falsekiller', 'FALSE KILLER WHALE'], ['narwhal', 'NARWHAL'], ['beluga', 'BELUGA'],
  ];
  // the five painted toothed whales in a row, each popping in on its "ding", then the humans
  whales.forEach(([id, name], i) => {
    const a = ease((t - T.five13 - 0.3 - i * 0.6) / 0.35);
    const x = 190 + i * 308;
    if (a > 0) drawOrca(ctx, id, { x, y: 540, len: id === 'narwhal' ? 300 : 270, t, alpha: a, seed: i * 1.7, swim: 0.6 });
    big(ctx, name, x, 690, 30, PAPER, a, 0, 290);
  });
  const ha = ease((t - T.humans) / 0.3);
  if (t > T.humans - 0.2) drawYouFigure(ctx, 1730, 630, 170, t, ha);
  big(ctx, 'HUMANS', 1730, 690, 30, YELLOW, ha, 0, 290);
  fact(ctx, 'MENOPAUSE: 5 TOOTHED WHALE SPECIES + HUMANS (ELLIS ET AL. 2024)', 960, 220, ease((t - T.five13 + 0.2) / 0.4), t, T.five13, 'REPORTED', { size: 36 });
  big(ctx, 'SO WHY STOP?', 960, 860, 80, YELLOW, ease((t - T.why13) / 0.3), -0.04);
}

function deckchair(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, a: number): void {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#7d7466';
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.15, s * 0.9, s * 0.25, 0, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#5a3b1c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.4, y);
  ctx.lineTo(x + s * 0.2, y - s * 0.7);
  ctx.moveTo(x + s * 0.4, y);
  ctx.lineTo(x - s * 0.2, y - s * 0.5);
  ctx.stroke();
  ctx.fillStyle = '#e8322b';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.35, y - s * 0.15);
  ctx.lineTo(x + s * 0.18, y - s * 0.75);
  ctx.lineTo(x + s * 0.32, y - s * 0.62);
  ctx.lineTo(x - s * 0.18, y - s * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function crowdedPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const g: Pose = { x: 560, y: 470, len: 640, t };
  const d: Pose = { x: 1330, y: 470, len: 660, t, seed: 2 };
  drawOrca(ctx, 'grandma', g);
  drawOrca(ctx, 'newborn', { x: 600, y: 720, len: 200, t, seed: 4 });
  drawOrca(ctx, 'pair', d);
  big(ctx, 'GRANDMOTHER', 560, 220, 46, GOLD, ease((t - T.another13) / 0.3));
  big(ctx, 'HER DAUGHTER', 1330, 220, 46, GIRL, ease((t - T.another13) / 0.3));
  big(ctx, 'CALVES AT THE SAME TIME', 960, 130, 54, '#ffffff', win(t, T.another13 + 0.4, T.seventy13, 0.3));
  fact(ctx, "THE OLDER MOTHER'S CALF: ~1.7X THE DEATH RISK (CROFT ET AL. 2017)", 960, 870, ease((t - T.seventy13) / 0.4), t, T.seventy13, 'MEASURED', { size: 34 });
  const r = win(t, T.retire, T.unlock13, 0.25);
  if (r > 0) {
    big(ctx, 'RETIREMENT, ORCA STYLE', 960, 130, 64, YELLOW, r, -0.03);
    deckchair(ctx, 1700, 190, 110, r * pop(t, T.retire));
  }
  drawRankCard(ctx, CARDS[5]!, win(t, T.unlock13 - 0.3, sectionStart(13) + 2, 0.45), t, T.unlock13 - 0.3);
}

export const MATRIARCH: Scene = {
  from: sectionStart(12) - 0.3,
  to: sectionStart(13) - 0.3,
  draw: (ctx, t) => {
    if (t < T.five13 - 0.2) matriarchPart(ctx, t);
    else if (t < T.another13 - 0.2) speciesPart(ctx, t);
    else crowdedPart(ctx, t);
  },
};

// ---------------------------------------------------------------- block 14

/** The salmon gauge: 0 = SCARCE, 1 = PLENTY. */
function gauge(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, v: number, a: number, t: number): void {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(6,18,34,0.85)';
  ctx.beginPath();
  ctx.roundRect(x - r - 30, y - r - 40, 2 * r + 60, r + 130, 24);
  ctx.fill();
  ctx.lineWidth = 26;
  for (const [from, to, c] of [[Math.PI, Math.PI * 1.5, '#ff6a5c'], [Math.PI * 1.5, Math.PI * 2, '#7fe38c']] as const) {
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, from, to);
    ctx.stroke();
  }
  const ang = Math.PI + Math.PI * v;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(ang) * r * 0.9, y + Math.sin(ang) * r * 0.9);
  ctx.stroke();
  ctx.restore();
  drawOrca(ctx, 'salmon', { x, y: y - r * 0.45, len: r * 0.8, t, swim: 0.4, alpha: a });
  big(ctx, 'SCARCE', x - r, y + 50, 28, '#ff6a5c', a);
  big(ctx, 'PLENTY', x + r, y + 50, 28, '#7fe38c', a);
  big(ctx, 'SALMON', x, y + 50, 30, PAPER, a);
}

function leadPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const scarce = along(t, T.scarce, T.scarce + 2);
  ctx.save();
  ctx.translate(-300, 60);
  const poses = family(ctx, t, scarce);
  ctx.restore();
  const g = poses[0]!;
  const tip = featureAt('grandma', g, FEATURES.grandma.fin);
  const ga = ease((t - T.older14) / 0.4);
  if (ga > 0) big(ctx, 'LEADING →', tip.x - 300, tip.y - 40, 52, GOLD, ga);
  drawRankCard(ctx, CARDS[5]!, win(t, sectionStart(13) - 2, T.older14 + 3.2, 0.45), t, T.unlock13 - 0.3);
  fact(ctx, 'FEMALES PAST CALVES LEAD MORE · MOST IN LOW-SALMON YEARS (BRENT 2015)', 960, 170, ease((t - T.older14 - 3.2) / 0.4), t, T.older14 + 3.2, 'REPORTED', { size: 32 });
  gauge(ctx, 1640, 420 + 300, 150, 1 - scarce, ease((t - T.scarce + 0.6) / 0.4), t);
  fact(ctx, 'SOUTHERN RESIDENTS EAT MAINLY CHINOOK', 960, 250, ease((t - T.chinook14) / 0.4), t, T.chinook14, 'REPORTED', { size: 34 });
}

function nattrassPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'quiet');
  note(ctx, 760, 110, 1000, ease((t - T.study14) / 0.4), ['NATTRASS ET AL. 2019 · PNAS', '378 ORCAS · 1973–2016'], t, 'MEASURED', T.study14, 40);
  const lean = along(t, T.lean - 0.5, T.lean + 1);
  const good = along(t, T.good14, T.good14 + 1.4);
  const salmon = lerp(lerp(0.5, 0.1, lean), 0.95, good);
  gauge(ctx, 1640, 300, 140, salmon, ease((t - T.study14) / 0.4), t);
  const base = 830;
  const gap = lerp(1, 0.12, good) * (1 + 0.35 * ease((t - T.past14) / 0.6));
  big(ctx, 'GRANDCALVES DYING IN THE NEXT 2 YEARS', 760, 400, 40, PAPER, ease((t - T.died14) / 0.3), 0, 1100);
  vbar(ctx, 520, base, 240, 90, along(t, T.died14, T.died14 + 0.6), '#7fe38c', 'GRANDMOTHER ALIVE');
  vbar(ctx, 1000, base, 240, 90 + 260 * gap, along(t, T.died14 + 0.4, T.died14 + 1.1), '#ff6a5c', 'GRANDMOTHER GONE');
  fact(ctx, 'ONLY IN LOW-TO-MODERATE CHINOOK YEARS', 760, 930 - 20, win(t, T.lean, T.who14, 0.3), t, T.lean, undefined, { size: 30 });
  fact(ctx, '~4.5X MORTALITY HAZARD AT AVERAGE SALMON (6.7X IF SHE WAS PAST CALVES) · METHODS', 960, 470, ease((t - T.past14) / 0.4) * (1 - ease((t - T.good14) / 0.3)), t, T.past14, 'MEASURED', { size: 26, maxWidth: 1400 });
  big(ctx, 'GOOD SALMON YEARS: THE GAP MOSTLY CLOSES', 760, 470, 44, '#7fe38c', ease((t - T.good14 + 0.2) / 0.3), 0, 1100);
}

function netPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const son = ease((t - T.sons14) / 1.2);
  ctx.save();
  ctx.translate(-300, 60);
  const poses = family(ctx, t, 1, son);
  const net = ease((t - T.net) / 1.2);
  const g = poses[0]!;
  const gp = featureAt('grandma', g, FEATURES.grandma.saddle);
  poses.slice(1).forEach((p, i) => dotted(ctx, [gp, { x: p.x, y: p.y }], net * ease((net * 5 - i) / 1), GOLD, 6, 14));
  ctx.restore();
  big(ctx, 'WHO DOES SHE LEAD MOST?', 960, 170, 60, '#ffffff', win(t, T.who14, T.sons14 + 0.2, 0.25));
  big(ctx, 'HER SONS. OF COURSE.', 960, 170, 70, BOY, win(t, T.sons14, T.net, 0.25), -0.03, 1600, pop(t, T.sons14));
  fact(ctx, 'LEADS SONS MORE THAN DAUGHTERS (BRENT 2015)', 960, 260, win(t, T.sons14 + 0.6, T.net, 0.3), t, T.sons14 + 0.6, 'REPORTED', { size: 34 });
  big(ctx, "THE FAMILY'S SAFETY NET", 960, 170, 64, GOLD, win(t, T.net, T.need14 + 0.4, 0.25));
  note(ctx, 960, 650, 1100, ease((t - T.seventySix + 0.3) / 0.4), ['SOUTHERN RESIDENTS, 1 JULY 2026: 76', 'J 27 · K 15 · L 34 · UP 2 (CWR CENSUS)'], t, 'MEASURED', T.seventySix, 46);
  big(ctx, 'JUST 76', 960, 560, 110, YELLOW, ease((t - T.seventySix) / 0.3), -0.04, 1000, pop(t, T.seventySix));
}

export const LEAD: Scene = {
  from: sectionStart(13) - 0.3,
  to: sectionStart(14) - 0.4,
  draw: (ctx, t) => {
    if (t < T.study14 - 0.2) leadPart(ctx, t);
    else if (t < T.who14 - 0.2) nattrassPart(ctx, t);
    else netPart(ctx, t);
  },
};

// ---------------------------------------------------------------- block 15

function grannyPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  drawOrca(ctx, 'grandma', { x: 640, y: 520, len: 1000, t, swim: 0.7 });
  note(ctx, 1520, 160, 560, ease((t - T.granny) / 0.4), ['GRANNY · J2', 'J POD'], t, undefined, -1e9, 60);
  const spin = along(t, T.hundred - 0.2, T.hundred + 0.6);
  if (t > T.hundred - 0.2) {
    const n = spin < 1 ? Math.round(lerp(40, 105, spin)) : 105;
    big(ctx, `${n}?`, 1320, 520, 130, '#ffffff', ease((t - T.hundred + 0.2) / 0.3), -0.05);
    big(ctx, '74?', 1720, 520, 130, '#ffffff', ease((t - T.seventyFour) / 0.3), 0.05, 400, pop(t, T.seventyFour));
    stamp(ctx, 'DISPUTED', 1520, 650, t, T.seventyFour + 0.5, 1, 44, -0.08);
  }
  fact(ctx, '1951 MALE (J1) ASSUMED HER SON → DNA SUGGESTS NOT (CWR)', 960, 880, ease((t - T.estimate15) / 0.4), t, T.estimate15, 'REPORTED', { size: 34 });
}

function aheadPart(ctx: CanvasRenderingContext2D, t: number): void {
  const LINE = 600;
  surfaceView(ctx, LINE, t);
  const fins: readonly (readonly [OrcaId, number, number])[] = [['grandma', 1560, 0], ['mother', 760, 1], ['bull', 520, 2], ['mother', 290, 3], ['sprouter', 60, 4]];
  for (const [id, x, i] of fins) {
    const len = id === 'bull' ? 520 : 600;
    const b = featureAt(id, { x: 0, y: 0, len, t }, [FEATURES[id].fin[0], FEATURES[id].finBase]);
    drawOrca(ctx, id, { x: x + t * 8 % 40, y: LINE + 14 - b.y + 6 * Math.sin(t + i), len, t, seed: i, swim: 0.6 });
  }
  veil(ctx, LINE, t, 'salish', 0.82);
  big(ctx, 'GRANNY', 1560, 280, 60, GOLD, 1);
  fact(ctx, 'OFTEN TRAVELLED ALONE, AHEAD OF J POD (CWR)', 960, 160, ease((t - T.either + 0.6) / 0.4), t, T.either + 0.6, 'REPORTED', { size: 38 });
}

function networkPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'quiet');
  const cx = 960;
  const cy = 520;
  const pts = Array.from({ length: 22 }, (_, i) => {
    const a = i * 2.39996;
    const r = 120 + ((i * 97) % 260);
    return { x: cx + Math.cos(a) * r * 1.5, y: cy + Math.sin(a) * r * 0.9 };
  });
  const grow = along(t, T.map1996, T.map1996 + 2);
  ctx.save();
  ctx.strokeStyle = 'rgba(234,252,255,0.45)';
  ctx.lineWidth = 3;
  pts.forEach((p, i) => {
    if (i / pts.length > grow) return;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(p.x, p.y);
    const q = pts[(i * 7 + 3) % pts.length]!;
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  });
  ctx.restore();
  pts.forEach((p, i) => {
    if (i / pts.length > grow) return;
    ctx.fillStyle = '#9fd8ff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  big(ctx, 'GRANNY', cx, cy - 66, 44, GOLD, 1);
  fact(ctx, '1996 MAP OF WHO SWIMS WITH WHOM: NEAR THE CENTRE (CWR)', 960, 160, ease((t - T.map1996) / 0.4), t, T.map1996, 'REPORTED', { size: 36 });
}

function thinPart(ctx: CanvasRenderingContext2D, t: number): void {
  const LINE = 600;
  surfaceView(ctx, LINE, t);
  const fade = ease((t - T.thin - 0.6) / 2.6);
  const len = 700;
  const b = featureAt('grandma', { x: 0, y: 0, len, t }, [FEATURES.grandma.fin[0], FEATURES.grandma.finBase]);
  drawOrca(ctx, 'grandma', { x: 980, y: LINE + 14 - b.y + fade * 60, len, t, swim: 0.4, alpha: 1 - fade });
  veil(ctx, LINE, t, 'salish', 0.82);
  ctx.save();
  ctx.fillStyle = `rgba(150,160,170,${0.25 * fade})`;
  ctx.fillRect(0, 0, W, 1080);
  ctx.restore();
  note(ctx, 960, 700, 1000, ease((t - T.thin + 0.2) / 0.4), ['MEASURED THIN, SEPT 2016', 'PRESUMED GONE, JAN 2017'], t, 'REPORTED', T.thin, 46);
}

/** The line-up layout used in the payoff and the close. */
const L = (): Layout => layout(70, 1850, 820);

function twistPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const lay = L();
  seabed(ctx, lay.ground, t);
  const reveal = [0, 1, 2, 3, 4, 5].map((i) => ease((t - T.answer + 0.2 - i * 0.12) / 0.35));
  const unlock = 1 - ease((t - T.notBiggest15) / 0.8);
  const land = along(t, T.grandma15, T.grandma15 + 0.7);
  drawLineup(ctx, t, lay, { reveal, locked: unlock, crown: land, glint: 0.4 + 0.4 * Math.sin(t * 5), youA: 1, labelsA: 1 });
  const m = lay.slots[5]!;
  const b = lay.slots[4]!;
  big(ctx, 'THE BOSS', m.x - 60, 240, 110, GOLD, ease((t - T.grandma15 - 0.6) / 0.3), -0.05, 900, pop(t, T.grandma15 + 0.6));
  big(ctx, 'SMALLER THAN THE BULL', (m.x + b.x) / 2, 340, 46, '#ffffff', ease((t - T.notBiggest15) / 0.3));
}

export const GRANNY: Scene = {
  from: sectionStart(14) - 0.4,
  to: sectionStart(15) - 0.3,
  draw: (ctx, t) => {
    if (t < T.either - 0.2) grannyPart(ctx, t);
    else if (t < T.map1996 + 0.4) aheadPart(ctx, t);
    else if (t < T.thin - 0.2) networkPart(ctx, t);
    else if (t < T.answer - 0.2) thinPart(ctx, t);
    else twistPart(ctx, t);
  },
};

// ---------------------------------------------------------------- block 16

interface Shot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const WIDE: Shot = { x: W / 2, y: 540, z: 1 };
const PUSH_S = 0.55;

/** A push-in framing one slot of the line-up (its number above, its name below), kept inside the frame. */
function shotOn(lay: Layout, i: number): Shot {
  const sl = lay.slots[i]!;
  const top = sl.top - 110;
  const bottom = lay.ground + 70;
  const z = Math.max(1, Math.min(2.2, 640 / (bottom - top)));
  const hw = W / (2 * z);
  const hh = 540 / z;
  return { x: Math.max(hw, Math.min(W - hw, sl.x)), y: Math.max(hh, Math.min(1080 - hh, (top + bottom) / 2)), z };
}

/** The roll-call camera: wide, then a push onto each rank as it is named, then wide again for the bracket. */
function rollCall(lay: Layout, t: number, named: readonly number[]): Shot {
  const shots = [...named.map((at, i) => ({ at: at - 0.2, c: shotOn(lay, i) })), { at: T.smaller16 - 0.5, c: WIDE }];
  let cur = WIDE;
  for (let k = 0; k < shots.length; k++) {
    const sh = shots[k]!;
    if (t < sh.at) break;
    const end = Math.min(t, shots[k + 1]?.at ?? Infinity);
    const u = ease((end - sh.at) / PUSH_S);
    cur = { x: lerp(cur.x, sh.c.x, u), y: lerp(cur.y, sh.c.y, u), z: lerp(cur.z, sh.c.z, u) };
  }
  return cur;
}

function finalPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const lay = L();
  const named = [T.newborn16, T.learner16, T.teen16, T.mother16, T.bull16, T.top16];
  const cam = rollCall(lay, t, named);
  ctx.save();
  ctx.translate(W / 2, 540);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.x, -cam.y);
  seabed(ctx, lay.ground, t);
  const reveal = named.map((at) => (t < at ? 0.85 : Math.min(1.15, pop(t, at))));
  drawLineup(ctx, t, lay, { reveal, locked: 0, crown: 1, glint: 0.5 + 0.5 * Math.sin(t * 4), youA: 1, labelsA: 1 });
  ctx.restore();
  const s = lay.slots;
  const br = ease((t - T.smaller16) / 0.4);
  if (br > 0) {
    ctx.save();
    ctx.globalAlpha = br;
    ctx.strokeStyle = YELLOW;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(s[4]!.x, s[4]!.top - 120);
    ctx.lineTo(s[4]!.x, s[4]!.top - 150);
    ctx.lineTo(s[5]!.x, s[4]!.top - 150);
    ctx.lineTo(s[5]!.x, s[5]!.top - 120);
    ctx.stroke();
    ctx.restore();
    big(ctx, 'SMALLER', (s[4]!.x + s[5]!.x) / 2, s[4]!.top - 190, 48, YELLOW, br);
  }
  const paths = ease((t - T.twoPaths) / 1.6);
  if (paths > 0) {
    const y0 = lay.ground + 116;
    const at = (i: number, y: number): { x: number; y: number } => ({ x: s[i]!.x, y });
    dotted(ctx, [at(0, y0), at(1, y0), at(2, y0), at(4, y0 - 10)], paths, BOY, 10, 18);
    dotted(ctx, [at(0, y0 + 26), at(1, y0 + 26), at(2, y0 + 26), at(3, y0 + 26), at(5, y0 + 26)], paths, GIRL, 10, 18);
    big(ctx, 'TWO PATHS', 960, 220, 80, '#ffffff', win(t, T.twoPaths, T.boys16, 0.25));
  }
  big(ctx, 'BOYS: GROW HUGE, STAY WITH MOM', 960, 220, 56, BOY, win(t, T.boys16, T.girls16, 0.25));
  big(ctx, 'GIRLS: RAISE THE NEXT GENERATION… AND RUN THE FAMILY', 960, 220, 50, GIRL, win(t, T.girls16, T.from16, 0.25), 0, 1800);
  const sweep = along(t, T.from16, T.grandma16 + 1);
  if (sweep > 0 && sweep < 1) {
    const x = lerp(s[0]!.x, s[5]!.x, sweep);
    ctx.save();
    ctx.globalAlpha = 0.25 * Math.sin(sweep * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 120, 120, 240, lay.ground - 120);
    ctx.restore();
  }
  big(ctx, '7 FT ORANGE NEWBORN → GRANDMOTHER UP TO 90', 960, 220, 50, YELLOW, win(t, T.from16, T.pick, 0.25), 0, 1800);
}

function pickPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  ctx.save();
  ctx.fillStyle = 'rgba(61,139,255,0.25)';
  ctx.fillRect(0, 0, W / 2, 1080);
  ctx.fillStyle = 'rgba(255,140,26,0.22)';
  ctx.fillRect(W / 2, 0, W / 2, 1080);
  ctx.fillStyle = '#0b0b10';
  ctx.fillRect(W / 2 - 9, 0, 18, 1080);
  ctx.fillStyle = '#e8322b';
  ctx.fillRect(W / 2 - 5, 0, 10, 1080);
  ctx.restore();
  const a = ease((t - T.pick + 0.3) / 0.4);
  drawOrca(ctx, 'bull', { x: 480, y: 540, len: 760, t, alpha: a });
  const g: Pose = { x: 1440, y: 560, len: 700, t, alpha: a, seed: 2 };
  drawOrca(ctx, 'grandma', g);
  const head = featureAt('grandma', g, FEATURES.grandma.head);
  crown(ctx, head.x - 30, head.y + 6, 120, a, -0.18, 0.6);
  big(ctx, 'BULL', 480, 820, 80, BOY, a);
  big(ctx, 'MATRIARCH', 1440, 820, 80, GOLD, a);
  big(ctx, 'WHICH LIFE?', 960, 200, 110, '#ffffff', a, -0.03, 1600, pop(t, T.pick));
  big(ctx, 'TELL ME IN THE COMMENTS', 960, 330, 54, YELLOW, ease((t - T.comments) / 0.3));
}

const game = createGameCard();

export const CLOSE: Scene = {
  from: sectionStart(15) - 0.3,
  to: T.rather - 0.3,
  draw: (ctx, t) => {
    if (t < T.pick - 0.3) finalPart(ctx, t);
    else pickPart(ctx, t);
  },
};

export const GAME_END: Scene = {
  from: T.rather - 0.3,
  to: 1e9,
  draw: (ctx, t) => {
    game.draw(ctx, t, T.rather - 0.3, T.rather + 1.2, T.site16 - 0.6, 1);
    big(ctx, 'FIRST CHAPTER FREE · NO ADS', 960, 330, 64, YELLOW, ease((t - T.free16) / 0.3), -0.03);
  },
};
