import { createGameCard } from '../../bitecomp/gameCard';
import { drawText } from '../../swallowyou/text';
import { drawHuntCard } from '../hud';
import { STEPS } from '../ladder';
import { drawSurface } from '../sea';
import { burst, charge, pups, scenery, umbrella } from '../scenes/beach';
import { BLUE } from '../scenes/blue';
import { CAROUSEL } from '../scenes/carousel';
import { ICE } from '../scenes/ice';
import { along, caption, noteCard, sea, W, type Scene } from '../scenes/kit';
import { makeLine } from '../scenes/lineup';
import { calm, icons, lunge, references, slam } from '../scenes/open';
import { SILENT } from '../scenes/silent';
import { bay, fins, sign, STARBOARD } from '../scenes/starboard';
import { boat, giver, lineupOver, SURF, twistOver } from '../scenes/twist';
import { said as said12, T } from '../timeline';
import { chip, ease, win, YELLOW, YELLOW_ON_INK } from '../ui';
import { C, cutAt, full, KEPT_STEPS, LAST_WORD_S } from './timeline';
import { SECTIONS } from './words';

/**
 * The cut's cut-ins, timed on the cut's clock (t, seconds). Each draws #12's
 * scene at #12's moment for the same words (full(t)); where the cut skips a
 * line that one of #12's scenes shows a card for, the scene is put together
 * here from #12's pieces without that card (the open, Gansbaai, the beach,
 * the gift), and the twist and the close stand on the cut's six-step line-up.
 */

/** The first moment of the cut that draws #12's moment t12 (it must be one the cut says). */
export function cutOf(t12: number): number {
  const at = cutAt(t12)[0];
  if (at === undefined) throw new Error(`the cut never shows #12 at ${t12.toFixed(2)}s`);
  return at;
}

const end = (i: number): number => SECTIONS[i]!.end;
const KEPT = KEPT_STEPS.map((i) => STEPS[i]!);
const LINE = makeLine(KEPT.map((s) => s.id));
const game = createGameCard();
/** #12's "THIRTY-FOUR times" in the twist (its T.thirtyFour is the first "thirty-four" of the video, in the porpoise's block). */
const THIRTY_FOUR = said12('thirty-four', T.lookAgain);
const twist = twistOver(LINE);
const lineup = lineupOver(LINE);

type Draw = (ctx: CanvasRenderingContext2D, t: number, f: number) => void;

/**
 * A scene over [from, to) of the cut, drawn with the cut's time t and #12's
 * f; while it fades out past `to`, #12's clock runs straight on from there
 * (never across a jump into lines the cut skips).
 */
const scene = (from: number, to: number, draw: Draw): Scene => ({ from, to, draw: (ctx, t) => draw(ctx, t, t <= to ? full(t) : full(to) + (t - to)) });

/** A #12 scene shown whole over [from, to) of the cut. */
const reuse = (s: Scene, from: number, to: number): Scene => scene(from, to, (ctx, _t, f) => s.draw(ctx, f));

/** Block 1: the lunge and the six hunts, you and the orca to scale, the calm herring ball, the slam down. */
const OPEN: Scene = scene(0, cutOf(T.smallest0 + 0.5), (ctx, t, f) => {
    if (t < C.every0) {
      lunge(ctx, f);
      icons(ctx, f, KEPT);
    } else if (t < C.andOrcas0) references(ctx, f);
    else if (f < T.smallest0) calm(ctx, f);
    else slam(ctx, f);
    drawHuntCard(ctx, f, ease((f - T.twelve0 - 1.2) / 0.3), `HUNT 0/${KEPT.length}`);
});

/** Block 4's end: Gansbaai empties of great whites, then the sign (no bronze whalers, no paper title: the cut doesn't say them). */
const GANSBAAI: Scene = scene(C.afterOrcas - 0.35, end(3) + 0.3, (ctx, t, f) => {
    bay(ctx, f);
    fins(ctx, f);
    chip(ctx, 'GANSBAAI · SOUTH AFRICA', 60, 380, ease((f - T.gansbaai) / 0.3), f > T.vanished);
    const gone = cutOf(T.vanished);
    caption(ctx, 'WHITE SHARKS GONE FOR 2.5 YEARS · TOWNER ET AL. 2022', W / 2 - 100, 1010, win(t, gone, end(3) + 1, 0.3), t, gone, 'MEASURED', 38);
    sign(ctx, f);
});

/** Block 5: the beach charge at Punta Norte, then the ~50% bar (the cut skips "only some" and "they share"). */
const BEACH_CUT: Scene = scene(C.theOrcas - 0.3, end(4) + 0.3, (ctx, t, f) => {
    scenery(ctx, f);
    pups(ctx, f, along(f, T.charge, T.snatch));
    charge(ctx, f);
    burst(ctx, f);
    umbrella(ctx, f);
    const half = cutOf(T.halfTime);
    const strand = cutOf(T.charge + 0.3);
    caption(ctx, 'INTENTIONAL STRANDING · PUNTA NORTE · HOELZEL 1991', W / 2 - 80, 1010, win(t, strand, half - 0.8, 0.3), t, strand, 'REPORTED', 36, 1300);
    halfBar(ctx, t, win(t, half - 0.6, C.beachDay - 0.2, 0.3), half);
});

function halfBar(ctx: CanvasRenderingContext2D, t: number, b: number, at: number): void {
  if (b <= 0) return;
  ctx.save();
  ctx.globalAlpha = b;
  ctx.fillStyle = 'rgba(6,16,28,0.7)';
  ctx.fillRect(100, 470, 800, 60);
  ctx.fillStyle = YELLOW;
  ctx.fillRect(100, 470, 400 * ease((t - at + 0.4) / 0.6), 60);
  ctx.restore();
  caption(ctx, 'EXPERIENCED HUNTERS: ~50% OF CHARGES CATCH A PUP', 500, 580, b, t, at, 'REPORTED', 32, 760);
  caption(ctx, "RESEARCHERS' ESTIMATE · DISCOVER WILDLIFE", 500, 625, b, t, 0, undefined, 24);
}

/** Block 9's second half: the orca offering a ray at the boat; the counted cases (the cut skips the places and the waiting). */
const GIFT: Scene = scene(C.butScientists - 0.1, end(8) + 0.4, (ctx, t, f) => {
    sea(ctx, 'blue', f);
    drawSurface(ctx, SURF, f);
    boat(ctx);
    giver(ctx, f);
    const n = cutOf(THIRTY_FOUR);
    caption(ctx, '34 TIMES · ABOUT 20 YEARS', 1180, 78, ease((t - n) / 0.3), t, n, 'REPORTED', 58, 900);
    caption(ctx, '21 ON BOATS · 11 IN THE WATER · 2 ON SHORE', 1180, 142, ease((t - n - 1.4) / 0.3), t, 0, undefined, 48, 1100);
    caption(ctx, 'TOWERS ET AL. 2025', 1180, 194, ease((t - n - 1.4) / 0.3), t, 0, undefined, 34, 600);
    noteCard(ctx, { x: 1180, y: 236, w: 700, h: 210 }, win(t, cutOf(T.fish15), C.whenNo - 0.2, 0.3), ['GIFTS', 'FISH · BIRDS · RAYS', 'ONE PIECE OF SEAWEED'], 48);
    const caution = cutOf(T.caution);
    caption(ctx, 'X7 RE-OFFERED', 1400, 330, win(t, C.offeredAgain, caution - 0.2, 0.3), t, 0, undefined, 52, 600);
    noteCard(ctx, { x: 50, y: 800, w: 1160, h: 200 }, win(t, caution, Infinity, 0.3), ['AUTHORS: PLAY, CULTURE, RELATIONSHIPS…', 'OR NOT KINDNESS AT ALL · THEY URGE CAUTION'], 48);
});

/** Block 10's end: the game card, then the end card (render.ts). */
export const GAME: Scene = {
  from: C.start - 0.3,
  to: LAST_WORD_S + 0.4,
  draw: (ctx, t) => {
    game.draw(ctx, t, C.start - 0.3, C.start + 1.2, C.site - 0.6, 1);
    drawText(ctx, 'FREE · CHAPTER 1', { x: W / 2, y: 1080 - 200, size: 48, maxWidth: 700 }, 700, ease((t - C.site + 0.6) / 0.3), YELLOW_ON_INK);
  },
};

/** In time order: when two overlap, the later one fades in over the earlier. */
export const SCENES: readonly Scene[] = [
  OPEN,
  reuse(CAROUSEL, cutOf(CAROUSEL.from), end(1) + 0.3),
  reuse(SILENT, cutOf(SILENT.from), C.hereOn - 0.1),
  reuse(STARBOARD, cutOf(STARBOARD.from), C.afterOrcas - 0.35),
  GANSBAAI,
  BEACH_CUT,
  reuse(ICE, C.bonus - 0.3, end(5) + 0.3),
  reuse(BLUE, cutOf(T.twelveTo) - 0.3, C.dolphins - 0.3),
  scene(cutOf(T.lookAgain - 0.2), C.butScientists - 0.1, (ctx, _t, f) => twist(ctx, f)),
  GIFT,
  scene(C.close - 0.3, C.start - 0.3, (ctx, _t, f) => lineup(ctx, f)),
  GAME,
];
