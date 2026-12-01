import { makeDraw } from '../../../src/art/kit';
import { INK, RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { toScreen, type View } from './camera';
import { paintBody } from './geckoArt';
import { frameOf, G, type Map } from './geckoFrame';
import { drawLeg, drawPop, toeTips } from './geckoLimbs';
import { type GeckoPose, snoutAt } from './geckoPose';
import { BRANCH_DIR, BRANCH_UP } from './path';
import { LEG, type LegName } from './shape';
import { drag, POPS } from './story';
import { alarmAt } from './words';

/** Draws the tokay on screen in its own frame (geckoFrame.ts): the far legs, the body, the near legs, the pops, its "!". */

const SEED = 17000;

/** Sets the gecko's frame: art units along it from its snout, y down off the branch. */
function enter(ctx: CanvasRenderingContext2D, g: GeckoPose, view: View): void {
  const o = toScreen(view, snoutAt(g));
  const k = view.zoom * G;
  ctx.transform(k * BRANCH_DIR.x, k * BRANCH_DIR.y, -k * BRANCH_UP.x, -k * BRANCH_UP.y, o.x, o.y);
}

const mapOf = (g: GeckoPose): Map => frameOf({ head: g.head, tail: g.tail });

/** Its soft shadow on the bark under the belly and the tail. */
export function drawGeckoShadow(ctx: CanvasRenderingContext2D, g: GeckoPose, view: View): void {
  ctx.save();
  enter(ctx, g, view);
  ctx.fillStyle = INK;
  for (const [a, w, alpha] of [[300, 220, 0.32], [540, 150, 0.22], [120, 100, 0.22]] as const) {
    ctx.save();
    ctx.translate(a / G, 70 / G);
    ctx.scale(1, 0.16);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, w / G);
    gr.addColorStop(0, `rgba(20,14,8,${alpha})`);
    gr.addColorStop(1, 'rgba(20,14,8,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(-w / G, -w / G, (2 * w) / G, (2 * w) / G);
    ctx.restore();
  }
  ctx.restore();
}

/** The far legs and the body: what the jaws close round. */
export function drawGeckoBack(ctx: CanvasRenderingContext2D, g: GeckoPose, boil: number, view: View): void {
  ctx.save();
  enter(ctx, g, view);
  const m = mapOf(g);
  const d = makeDraw(ctx, SEED + boil * 7, boil, 0);
  for (const n of ['foreFar', 'hindFar'] as const) drawLeg(d, m, n, g.feet[n]);
  paintBody(d, m, g.alarm);
  ctx.restore();
}

/** The near legs, in front of the snake's lower jaw until they fold back into its mouth. */
export function drawGeckoNear(ctx: CanvasRenderingContext2D, g: GeckoPose, boil: number, view: View, t: number): void {
  ctx.save();
  enter(ctx, g, view);
  const m = mapOf(g);
  if (Number.isFinite(g.legClip)) {
    ctx.beginPath();
    ctx.rect(g.legClip / G, -400, 800, 800);
    ctx.clip();
  }
  const d = makeDraw(ctx, SEED + 500 + boil * 7, boil, 0);
  for (const n of ['hindNear', 'foreNear'] as const) drawLeg(d, m, n, g.feet[n]);
  drawPops(d, m, g, t);
  ctx.restore();
}

/** Each toe's pop where it left the bark: the stuck foot slides back along the gecko by its drag. */
function drawPops(d: ReturnType<typeof makeDraw>, m: Map, g: GeckoPose, t: number): void {
  for (const n of Object.keys(POPS) as LegName[]) {
    const times = POPS[n];
    if (t < times[0]! - 0.01 || t > times[times.length - 1]! + 0.25) continue;
    const stuck = { ...g.feet[n], at: { a: LEG[n].foot.a + drag(t), h: LEG[n].foot.h } };
    const tips = toeTips(m, n, stuck);
    times.forEach((p, i) => drawPop(d, tips[i]!, t - p, i + n.length));
  }
}

export function drawAlarm(ctx: CanvasRenderingContext2D, t: number, g: GeckoPose | null, view: View): void {
  const a = alarmAt(t);
  if (a <= 0 || !g) return;
  const s = snoutAt(g);
  const q = toScreen(view, { x: s.x + BRANCH_DIR.x * 330 + BRANCH_UP.x * 210, y: s.y + BRANCH_DIR.y * 330 + BRANCH_UP.y * 210 });
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(-0.14);
  ctx.scale(a, a);
  drawTextLine(ctx, '!', 0, 0, 190 * view.zoom, 700, 1, { fill: RED, halo: '#fffaf0' });
  ctx.restore();
}
