import { drawOrca, featureAt, FEATURES, finHeight } from '../art/sprites';
import { drawLineup, layout } from '../lineup';
import { seabed, spray, surfaceView, underwater, veil } from '../stage';
import { sectionStart, T } from '../timeline';
import { along, big, ease, fact, lerp, RED, ruler, stamp, win, you, type Verdict } from '../ui';
import type { Scene } from './scene';

/**
 * Block 1, the cold open: the bull's fin slicing up beside YOU (a ruler
 * between them), the whole bull gliding past underwater, the HUD dropping in,
 * the line-up building in a quick stair-step with a locked "?" sixth, the
 * stamps, NOT THE BOSS on the bull, a glint over the "?", and the dive to
 * level one.
 */

const LINE = 560;
const YOU_H = 400;
const FT = YOU_H / 5.75;
const bullFinLen = (): number => (5 * FT) / (finHeight('bull', 1000) / 1000);

function finShot(ctx: CanvasRenderingContext2D, t: number): void {
  const zoom = lerp(2.4, 1, along(t, 0.35, 1.3));
  ctx.save();
  ctx.translate(1040, 160);
  ctx.scale(zoom, zoom);
  ctx.translate(-1040, -160);
  surfaceView(ctx, LINE, t);
  const rise = ease(t / 0.55);
  const len = bullFinLen();
  const pose = { x: 1080 + t * 14, y: 0, len, t, swim: 0.6 };
  const base = featureAt('bull', { ...pose, y: 0 }, [FEATURES.bull.fin[0], FEATURES.bull.finBase]);
  const y = LINE + 22 - base.y + (1 - rise) * 520;
  const p = { ...pose, y };
  const youX = 640;
  you(ctx, youX, LINE + YOU_H - 70, YOU_H, t, 1, false);
  drawOrca(ctx, 'bull', p);
  veil(ctx, LINE, t, 'salish', 0.82);
  const tip = featureAt('bull', p, FEATURES.bull.fin);
  spray(ctx, tip.x + 20, LINE, 160, t, win(t, 0.1, 2.6, 0.3));
  ctx.restore();
  const r = ease((t - T.tall0 - 0.2) / 0.5);
  const youTop = LINE + YOU_H - 70 - YOU_H;
  you(ctx, youX, LINE + YOU_H - 70, YOU_H, t, r, true);
  ruler(ctx, tip.x - 130, tip.y, LINE + 22, r);
  ruler(ctx, youX + 90, youTop, LINE + YOU_H - 70, r);
  fact(ctx, 'FIN ~5 FT (1.5 M)', tip.x + 30, 230, r, t, T.tall0 + 0.4, 'MEASURED', { align: 'l', size: 40 });
  fact(ctx, 'YOU: 5 FT 9 IN (1.75 M)', youX - 40, LINE + 380, r, t, T.tall0 + 0.6, undefined, { align: 'r', size: 40 });
}

function glideShot(ctx: CanvasRenderingContext2D, t: number): void {
  underwater(ctx, t, 'salish');
  const u = (t - T.bull0 + 0.6) / (T.six0 - T.bull0 + 1);
  const len = 1500;
  const x = lerp(-450, 2150, u);
  drawOrca(ctx, 'bull', { x, y: 470, len, t, swim: 1.2 });
  fact(ctx, 'BULL · ~24 FT (7.3 M)', 960, 860, win(t, T.bull0, T.six0 + 0.3), t, T.bull0, 'REPORTED', { size: 46 });
  if (t > T.today0) big(ctx, 'A WHOLE ORCA LIFE', 960, 220, 80, '#ffffff', win(t, T.today0, T.game0 + 0.2, 0.25));
}

const L = (): ReturnType<typeof layout> => layout(70, 1850, 820);
const STAMPS: readonly Verdict[] = ['MEASURED', 'ESTIMATED', 'REPORTED', 'DISPUTED'];

function lineupShot(ctx: CanvasRenderingContext2D, t: number): void {
  const dive = along(t, T.levelOne0 - 0.1, T.levelOne0 + 1.2);
  const lay = L();
  const one = lay.slots[0]!;
  ctx.save();
  const z = lerp(1, 5, dive);
  ctx.translate(one.x, one.y);
  ctx.scale(z, z);
  ctx.translate(-one.x, -one.y);
  underwater(ctx, t, 'salish');
  seabed(ctx, lay.ground, t);
  const step = (T.runs0 - T.six0) / 5.2;
  const reveal = [0, 1, 2, 3, 4, 5].map((i) => ease((t - T.six0 - i * step) / 0.35));
  drawLineup(ctx, t, lay, { reveal, locked: 1, crown: 0, glint: win(t, T.notBiggest0 + 0.3, T.first0, 0.2) * (0.6 + 0.4 * Math.sin(t * 9)), youA: ease((t - T.six0) / 0.4) * (1 - dive * 3), labelsA: 1 - Math.min(1, dive * 3) });
  big(ctx, 'SIX LEVELS', 960, 250, 110, '#ffffff', win(t, T.six0 + 0.2, T.source0, 0.3), -0.03);
  if (t > T.newborn0) big(ctx, 'NEWBORN → ???', 960, 370, 60, '#ffd84a', win(t, T.newborn0, T.source0, 0.3));
  const bull = lay.slots[4]!;
  if (t > T.notBiggest0 + 0.2) {
    const a = 1 - ease((t - T.levelOne0) / 0.3);
    big(ctx, 'NOT THE BOSS', bull.x, bull.top - 150, 54, RED, a * Math.min(1, (t - T.notBiggest0 - 0.2) * 5), -0.12, 500, Math.max(1, 1.8 - (t - T.notBiggest0 - 0.2) * 4));
  }
  STAMPS.forEach((v, i) => stamp(ctx, v, 520 + i * 300, 210, t, T.source0 + 0.15 + i * 0.22, win(t, T.source0, T.strange0 + 0.6, 0.2), 40, -0.08 + i * 0.04));
  if (t > T.source0) big(ctx, 'EVERY NUMBER HAS A SOURCE', 960, 300, 44, '#ffffff', win(t, T.source0 + 0.1, T.strange0 + 0.6, 0.2));
  ctx.restore();
  if (dive > 0) {
    ctx.save();
    ctx.globalAlpha = ease((dive - 0.5) * 2);
    ctx.fillStyle = '#0c5f9c';
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.restore();
  }
}

export const OPEN: Scene = {
  from: 0,
  to: sectionStart(1) - 0.3,
  draw: (ctx, t) => {
    if (t < T.bull0 - 0.2) finShot(ctx, t);
    else if (t < T.six0 - 0.3) glideShot(ctx, t);
    else lineupShot(ctx, t);
  },
};
