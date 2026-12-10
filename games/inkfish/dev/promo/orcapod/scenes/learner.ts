import { drawOrca, featureAt, FEATURES, type OrcaId, type Pose } from '../art/sprites';
import { CARDS, drawRankCard } from '../cards';
import { mapCard, PLACES, surfaceView, underwater, veil } from '../stage';
import { sectionStart, T } from '../timeline';
import { along, badge, big, dotted, ease, fact, GOLD, ink, lerp, paper, PAPER, pop, stamp, win, YELLOW } from '../ui';
import type { Scene } from './scene';

/**
 * Level 2 (blocks 4 and 5): the family dialect (call glyphs from the mother,
 * copied by the learner a beat later, a top hat for the accent), the J, K, L
 * badges, the calls drifting between two families, the clan diagram; then
 * the nobody-leaves rule (a padlock round the family), sharing salmon, the
 * Northern Residents tally, the 1987 salmon hats and Blackberry in 2024.
 */

const GLYPH_COLOURS = ['#ffcf33', '#ff6a9a', '#6fe0ff', '#9dff7a', '#c38bff', '#ff9a4a'] as const;

/** A call glyph: a coloured shape (never a letter). */
function glyph(ctx: CanvasRenderingContext2D, kind: number, x: number, y: number, r: number, colour: string, alpha: number, wobble = 0): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(wobble);
  ctx.fillStyle = colour;
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = 5;
  ctx.beginPath();
  const k = ((kind % 5) + 5) % 5;
  if (k === 0) ctx.arc(0, 0, r, 0, Math.PI * 2);
  else if (k === 1) {
    ctx.moveTo(0, -r);
    ctx.lineTo(r, r * 0.8);
    ctx.lineTo(-r, r * 0.8);
    ctx.closePath();
  } else if (k === 2) ctx.roundRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7, r * 0.3);
  else if (k === 3) {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(rr * Math.cos(a), rr * Math.sin(a));
    }
    ctx.closePath();
  } else {
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(-r * 0.5, -r * 1.2, 0, 0);
    ctx.quadraticCurveTo(r * 0.5, r * 1.2, r, 0);
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#0b0b10';
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = colour;
  }
  if (k !== 4) ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Expanding sound rings from (x, y). */
function rings(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, a: number): void {
  if (a <= 0) return;
  ctx.save();
  for (let k = 0; k < 3; k++) {
    const ph = ((t * 0.9 + k / 3) % 1 + 1) % 1;
    ctx.globalAlpha = a * (1 - ph) * 0.8;
    ctx.strokeStyle = '#eafcff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, 30 + ph * 160, -0.9, 0.9);
    ctx.stroke();
  }
  ctx.restore();
}

/** A small top hat (the accent gag). */
function topHat(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, a: number): void {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#16161c';
  ctx.strokeStyle = '#fdf6e3';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x - s * 0.55, y - s * 0.12, s * 1.1, s * 0.16, 6);
  ctx.roundRect(x - s * 0.33, y - s * 0.85, s * 0.66, s * 0.75, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8322b';
  ctx.fillRect(x - s * 0.33, y - s * 0.3, s * 0.66, s * 0.1);
  ctx.restore();
}

const S3 = sectionStart(3);

function callsPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const mom: Pose = { x: 430, y: 420, len: 760, t, swim: 0.8 };
  const kid: Pose = { x: 520, y: 760, len: 430, t, swim: 1.1, seed: 2 };
  drawOrca(ctx, 'mother', mom);
  drawOrca(ctx, 'juvenile', kid);
  const mh = featureAt('mother', mom, [0.98, 0.55]);
  const kh = featureAt('juvenile', kid, [0.98, 0.55]);
  const callsA = win(t, T.dialect, T.jkl + 0.2);
  rings(ctx, mh.x, mh.y, t, callsA);
  rings(ctx, kh.x, kh.y, t + 0.5, callsA * ease((t - T.copying + 1) / 0.5));
  for (let i = 0; i < 4; i++) {
    const u = ((t * 0.35 + i / 4) % 1 + 1) % 1;
    glyph(ctx, i, mh.x + 60 + u * 520, mh.y - 30 + 20 * Math.sin(u * 6), 26, GLYPH_COLOURS[i]!, callsA * Math.sin(u * Math.PI));
    const lag = ease((t - T.notBorn) / 3);
    const wob = (1 - lag) * 0.6 * Math.sin(t * 9 + i);
    glyph(ctx, i, kh.x + 60 + u * 520, kh.y - 30 + 20 * Math.sin(u * 6) + (1 - lag) * 30 * Math.sin(t * 5 + i), 22 * (0.6 + 0.4 * lag), GLYPH_COLOURS[i]!, callsA * Math.sin(u * Math.PI) * ease((t - T.copying + 1.5) / 0.5), wob);
  }
  if (t > T.copying) big(ctx, 'COPYING…', kh.x + 330, kh.y + 120, 54, YELLOW, win(t, T.copying, T.jkl, 0.25));
  drawRankCard(ctx, CARDS[1]!, win(t, T.lvl2b + 2.6, T.seven17 - 0.2, 0.45), t, T.lvl2b + 2.6);
  fact(ctx, '7–17 CALL TYPES PER POD (FORD 1991)', 1450, 260, win(t, T.seven17, T.jkl), t, T.seven17, 'REPORTED', { size: 38 });
  fact(ctx, 'LEARNED, NOT INSTINCT', 1450, 350, win(t, T.notBorn, T.jkl), t, T.notBorn, 'REPORTED', { size: 38 });
  const acc = win(t, T.accents, T.jkl + 0.2, 0.2);
  if (acc > 0) {
    const top = featureAt('juvenile', kid, FEATURES.juvenile.head);
    paper(ctx, top.x + 30, top.y - 230, 260, 170, acc);
    topHat(ctx, top.x + 160, top.y - 110, 120 * pop(t, T.accents), acc);
    big(ctx, 'ORCAS HAVE ACCENTS', 1450, 470, 56, '#ffffff', acc, -0.03);
  }
}

const PODS = [['J', '#22b8ff'], ['K', '#ff4f9a'], ['L', '#2fd36b']] as const;

function podsPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  PODS.forEach(([name, colour], i) => {
    const x = 400 + i * 560;
    const a = pop(t, T.jkl + 0.2 + i * 0.35);
    badge(ctx, name, x, 330, 90, colour, Math.min(1, a), a);
    big(ctx, `${name} POD`, x, 460, 44, PAPER, Math.min(1, a));
    for (let g = 0; g < 5; g++) {
      const unique = g === 4;
      const ga = ease((t - T.jkl - 0.8 - g * 0.15) / 0.3) * (unique ? ease((t - T.different4) / 0.4) : 1);
      glyph(ctx, unique ? 3 + i : g, x - 200 + g * 100, 580 + 8 * Math.sin(t * 2 + g + i), 32, unique ? colour : GLYPH_COLOURS[g]!, ga);
    }
  });
  fact(ctx, 'SHARED CALLS · EACH POD ITS OWN ACCENT', 960, 760, ease((t - T.different4) / 0.4), t, T.different4, 'REPORTED', { size: 42 });
  big(ctx, 'MOSTLY THE SAME CALLS…', 960, 180, 60, '#ffffff', win(t, T.jkl + 1.5, T.different4 + 0.2, 0.3));
  big(ctx, '…WITH A LITTLE ACCENT', 960, 180, 60, YELLOW, win(t, T.different4 + 0.2, T.drift + 0.4, 0.3));
}

function driftPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const u = along(t, T.study4, T.suggests + 2);
  drawOrca(ctx, 'mother', { x: 230, y: 330, len: 330, t, swim: 0.7 });
  drawOrca(ctx, 'mother', { x: 230, y: 640, len: 330, t, swim: 0.7, seed: 2 });
  big(ctx, 'FAMILY A', 230, 220, 36, PAPER);
  big(ctx, 'FAMILY B', 230, 530, 36, PAPER);
  for (let g = 0; g < 5; g++) {
    const x = 520 + g * 230;
    glyph(ctx, g, x, 330, 34 + 6 * u * Math.sin(g), GLYPH_COLOURS[g]!, 1, u * 0.5 * Math.sin(g * 2));
    const kind = u > 0.5 + g * 0.08 ? g : (g + 2) % 5;
    glyph(ctx, kind, x, 640, 34, GLYPH_COLOURS[kind]!, 1, u * 0.5 * Math.sin(g * 2));
  }
  dotted(ctx, [{ x: 980, y: 380 }, { x: 980, y: 590 }], ease((t - T.suggests) / 0.6), YELLOW, 8);
  big(ctx, '12–13 YEARS →', 960, 800, 60, YELLOW, ease((t - T.study4) / 0.4));
  ctx.save();
  ctx.globalAlpha = ease((t - T.study4) / 0.4);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(420, 855, 1100 * u, 10);
  ctx.restore();
  big(ctx, 'THE CALLS DRIFT', 960, 180, 72, '#ffffff', win(t, T.drift, T.study4 + 1.2, 0.25));
  fact(ctx, 'COPYING BETWEEN GROUPS, NOT JUST FROM MOM (DEECKE 2000)', 960, 180, win(t, T.suggests, T.clan, 0.3), t, T.suggests, 'REPORTED', { size: 36 });
}

function clanPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const box = (x: number, y: number, w: number, h: number, colour: string, label: string, a: number): void => {
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(6,18,34,0.45)';
    ctx.strokeStyle = colour;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 40);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    big(ctx, label, x + w / 2, y + 48, 48, colour, a);
  };
  box(260, 150, 1400, 700, GOLD, 'CLAN', ease((t - T.clan) / 0.4));
  box(420, 250, 1080, 520, '#22b8ff', 'POD', ease((t - T.clan + 0.6) / 0.4));
  box(620, 350, 680, 340, '#7fe38c', 'MATRILINE: MOM\'S FAMILY', ease((t - T.clan + 1.2) / 0.4));
  drawOrca(ctx, 'mother', { x: 870, y: 560, len: 300, t });
  drawOrca(ctx, 'juvenile', { x: 1070, y: 600, len: 180, t, seed: 1 });
  fact(ctx, 'SOUTHERN RESIDENTS: ONE CLAN (J CLAN)', 960, 920, ease((t - T.every4) / 0.4), t, T.every4, 'REPORTED', { size: 40 });
  const tr = ease((t - T.trends) / 0.3);
  if (tr > 0) big(ctx, 'TRENDING ↗', 1500, 220, 64, '#ff6a9a', tr, -0.08, 600, pop(t, T.trends));
}

export const DIALECT: Scene = {
  from: S3 - 0.3,
  to: sectionStart(4) - 0.3,
  draw: (ctx, t) => {
    if (t < T.jkl - 0.1) callsPart(ctx, t);
    else if (t < T.drift - 0.1) podsPart(ctx, t);
    else if (t < T.clan - 0.3) driftPart(ctx, t);
    else clanPart(ctx, t);
  },
};

// ---------------------------------------------------------------- block 5

/** The family in a loose line, swimming right (grandma leading). */
const FAMILY: readonly { readonly id: OrcaId; readonly x: number; readonly y: number; readonly len: number; readonly label: string }[] = [
  { id: 'grandma', x: 1380, y: 430, len: 560, label: 'GRANDMA' },
  { id: 'mother', x: 900, y: 520, len: 560, label: 'MOM' },
  { id: 'sprouter', x: 500, y: 380, len: 460, label: 'BROTHER' },
  { id: 'juvenile', x: 1050, y: 760, len: 330, label: 'YOU' },
  { id: 'juvenile', x: 420, y: 720, len: 360, label: 'SISTER' },
];

function familyPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const drift = 20 * Math.sin(t * 0.3);
  const poses = FAMILY.map((m, i) => ({ ...m, pose: { x: m.x + drift, y: m.y, len: m.len, t, seed: i * 1.7, swim: 0.9 } as Pose }));
  poses.forEach((m) => drawOrca(ctx, m.id, m.pose));
  const lock = ease((t - T.never5) / 0.3);
  if (lock > 0) {
    ctx.save();
    ctx.globalAlpha = lock;
    ctx.setLineDash([24, 16]);
    ctx.strokeStyle = YELLOW;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(150, 200, 1560, 720, 120);
    ctx.stroke();
    ctx.restore();
    padlock(ctx, 1710, 560, 80, lock, pop(t, T.never5));
  }
  fact(ctx, 'NOBODY LEAVES · BOYS OR GIRLS', 960, 160, win(t, T.never5 + 0.2, T.dinner), t, T.never5 + 0.2, 'REPORTED', { size: 44 });
  big(ctx, 'NEITHER BOYS NOR GIRLS EVER LEAVE', 960, 160, 56, '#ffffff', win(t, T.rule + 1.5, T.never5 + 0.2, 0.3));
  const labels = win(t, T.matriline, T.canada + 0.3, 0.3);
  poses.forEach((m, i) => {
    const head = featureAt(m.id, m.pose, FEATURES[m.id].fin);
    big(ctx, m.label, head.x, head.y - 40, 40, m.label === 'YOU' ? YELLOW : PAPER, labels * ease((t - T.matriline - i * 0.15) / 0.3));
  });
  if (t > T.matriline) big(ctx, 'YOUR MATRILINE', 960, 960 - 60, 54, '#7fe38c', win(t, T.matriline, T.dinner, 0.3));
  const fish = along(t, T.dinner, T.dinner + 2.2);
  if (fish > 0) {
    const mom = poses[1]!.pose;
    const kid = poses[3]!.pose;
    const mouth = featureAt('mother', mom, [1.02, 0.62]);
    const kidMouth = featureAt('juvenile', kid, [1.02, 0.6]);
    const x = fish < 0.4 ? lerp(1900, mouth.x, fish / 0.4) : lerp(mouth.x, kidMouth.x, (fish - 0.4) / 0.6);
    const y = fish < 0.4 ? lerp(300, mouth.y, fish / 0.4) : lerp(mouth.y, kidMouth.y, (fish - 0.4) / 0.6);
    drawOrca(ctx, 'salmon', { x, y, len: 150, t, face: fish < 0.4 ? -1 : 1, swim: fish < 0.4 ? 1.2 : 0.1, alpha: 1 - ease((fish - 0.9) / 0.1) });
    big(ctx, 'EVERYBODY SHARES', 960, 960 - 60, 54, YELLOW, win(t, T.dinner + 0.2, T.canada + 0.3, 0.3));
  }
}

function padlock(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, a: number, scale: number): void {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = s * 0.28;
  ctx.beginPath();
  ctx.arc(0, -s * 0.35, s * 0.42, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = '#c9ccd2';
  ctx.lineWidth = s * 0.16;
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-s * 0.65, -s * 0.38, s * 1.3, s * 1.05, s * 0.18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0b0b10';
  ctx.beginPath();
  ctx.arc(0, s * 0.05, s * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-s * 0.05, s * 0.05, s * 0.1, s * 0.3);
  ctx.restore();
}

function tallyPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const a = ease((t - T.canada + 0.2) / 0.5);
  mapCard(ctx, 90, 170, 760, 560, a, [{ at: PLACES.north, text: 'NORTHERN RESIDENTS', a: ease((t - T.canada) / 0.4) }]);
  big(ctx, 'NORTHERN RESIDENTS · 2002–2014', 1400, 230, 46, '#ffffff', a, 0, 900);
  fact(ctx, 'HUNDREDS OF SALMON CAUGHT', 1400, 380, ease((t - T.canada + 0.1) / 0.4), t, T.canada + 0.6, undefined, { size: 44 });
  big(ctx, 'MOST OF THEM SHARED!', 1400, 500, 64, YELLOW, ease((t - T.most5) / 0.3), -0.04, 900, pop(t, T.most5));
  fact(ctx, "MOSTLY WITH MOM'S SIDE (WRIGHT ET AL. 2016)", 1400, 640, ease((t - T.family5) / 0.4), t, T.family5, 'REPORTED', { size: 38 });
  for (let i = 0; i < 6; i++) {
    const fa = ease((t - T.canada - 0.4 - i * 0.2) / 0.3);
    drawOrca(ctx, 'salmon', { x: 1060 + i * 120, y: 800 + 10 * Math.sin(t * 2 + i), len: 110, t, seed: i, alpha: fa });
  }
}

/** A head-up orca at the surface with (or without) a whole salmon draped across its head. */
function hatOrca(ctx: CanvasRenderingContext2D, id: OrcaId, x: number, line: number, len: number, t: number, up: number, hat: number, seed: number): void {
  const pose: Pose = { x, y: line + len * 0.06 + (1 - up) * len * 0.6, len, t, tilt: 0.62, swim: 0.3, seed };
  drawOrca(ctx, id, pose);
  if (hat <= 0) return;
  const head = featureAt(id, pose, [0.86, 0.3]);
  drawOrca(ctx, 'salmon', { x: head.x - 0.01 * len, y: head.y - len * 0.05 * Math.cos(0), len: len * 0.32, t, tilt: 0.25, swim: 0.05, alpha: hat, seed });
}

function hatPart(ctx: CanvasRenderingContext2D, t: number): void {
  const LINE = 600;
  surfaceView(ctx, LINE, t);
  const fade = 1 - ease((t - T.faded) / 0.6);
  const k = ease((t - T.hat1987 - 0.4) / 0.8);
  hatOrca(ctx, 'mother', 960, LINE, 760, t, k, k * fade, 0);
  const j = ease((t - T.months5 - 0.3) / 0.6);
  const l = ease((t - T.months5 - 1.1) / 0.6);
  hatOrca(ctx, 'mother', 420, LINE, 560, t, j, j * fade, 2);
  hatOrca(ctx, 'grandma', 1520, LINE, 560, t, l, l * fade, 4);
  veil(ctx, LINE, t, 'salish', 0.55);
  paper(ctx, 760, 120, 400, 110, ease((t - T.hat1987) / 0.4));
  ink(ctx, '1987 · K POD', 960, 176, 54, ease((t - T.hat1987) / 0.4), 380);
  big(ctx, 'A SALMON HAT!', 960, 320, 80, YELLOW, win(t, T.hat, T.months5 + 0.4, 0.2), -0.04, 900, pop(t, T.hat));
  big(ctx, 'J POD ✓', 420, 320, 58, '#22b8ff', win(t, T.months5 + 0.4, T.faded + 0.6, 0.2) * j);
  big(ctx, 'L POD ✓', 1520, 320, 58, '#2fd36b', win(t, T.months5 + 1.2, T.faded + 0.6, 0.2) * l);
  fact(ctx, 'THEN THE TREND FADED ALL AT ONCE', 960, 320, ease((t - T.faded - 0.3) / 0.4), t, T.faded + 0.3, 'REPORTED', { size: 44 });
}

function blackberryPart(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const a = ease((t - T.blackberry + 0.3) / 0.5);
  const x = 560;
  const y = 170;
  const w = 800;
  const h = 560;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(-0.04);
  ctx.translate(-(x + w / 2), -(y + h / 2));
  ctx.fillStyle = '#fbf8ef';
  ctx.fillRect(x - 24, y - 24, w + 48, h + 150);
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.translate(x, y);
  ctx.scale(w / 1920, h / 1080);
  surfaceView(ctx, 560, t);
  hatOrca(ctx, 'bull', 960, 560, 1100, t, 1, 1, 1);
  veil(ctx, 560, t, 'salish', 0.55);
  ctx.restore();
  ink(ctx, "J27 'BLACKBERRY' · 25 OCT 2024", 960, y + h + 50, 44, a, 760);
  ink(ctx, 'SALMON ON HEAD · REASON UNKNOWN', 960, y + h + 100, 34, a, 760, 500);
  stamp(ctx, 'REPORTED', 1300, y + h + 60, t, T.blackberry + 0.6, a, 28, -0.1);
  big(ctx, 'AGAIN! 2024', 960, 100, 60, YELLOW, win(t, T.blackberry - 0.2, T.lvl3pre, 0.3));
}

export const RULE: Scene = {
  from: sectionStart(4) - 0.3,
  to: sectionStart(5) - 0.3,
  draw: (ctx, t) => {
    if (t < T.canada - 0.2) familyPart(ctx, t);
    else if (t < T.weird + 1) tallyPart(ctx, t);
    else if (t < T.blackberry - 0.4) hatPart(ctx, t);
    else blackberryPart(ctx, t);
  },
};
