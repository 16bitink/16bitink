import { BOIL } from '../../../src/art/palette';
import { makeCanvas } from '../../../src/art/pen';
import { drawSpokenLine } from '../captions';
import { VIDEO, type Short } from '../short';
import { renderHermitLineAudio } from './audio';
import { type Cast, drawCrabIn, drawNaked, drawPuffAt, drawShell, makeCast } from './cast';
import { drawLane } from '../chain/props';
import { SLOT_X, SLOT_Y, ROWS, lanePath } from './layout';
import { drawMarks } from './marks';
import { crabsAt, PUFF_S, PUFFS, shellsAt, WAVE_LEFT, waveAt } from './queue';
import { drawBeach, drawWave, makeBeach } from './scene';
import { boilAt, captionAt, dimAt, leanAt, LOOP_S, rulerAt, walkFrameAt } from './story';

/**
 * Draws the "hermit crabs line up for a new shell" short (story.ts and
 * queue.ts have the choreography, layout.ts the line): the beach, the size
 * ruler along the line's lane, the rows back to front, the crabs out of their
 * shells on top, the marks, a late-afternoon tint while they wait, then the
 * captions. The camera leans in on the shell near the end and eases back.
 */
const LANE = lanePath();
const LEAN = 0.1;
const AFTERNOON = '#e8963c';

function drawLine(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const crabs = crabsAt(t);
  const shells = shellsAt(t);
  const walk = walkFrameAt(t);
  const frameOf = (c: (typeof crabs)[number]): number => (c.mode === 'in' && c.walking ? walk : boil);
  ROWS.forEach((row, r) => {
    for (const slot of row.slots) {
      const here = crabs.filter((c) => c.mode === 'in' && c.slot === slot);
      for (const c of here) drawCrabIn(ctx, cast, c, frameOf(c), 'back');
      for (const s of shells.filter((x) => x.slot === slot)) drawShell(ctx, cast, s, boil);
      for (const c of here) drawCrabIn(ctx, cast, c, frameOf(c), 'front');
    }
    if (r === 0) {
      const wave = waveAt(t);
      drawWave(ctx, WAVE_LEFT, wave.reach, wave.alpha, boil);
    }
  });
  for (const c of crabs) drawNaked(ctx, cast, c, walk);
  for (const [at, slot] of PUFFS) drawPuffAt(ctx, cast, slot, (t - at + 0.08) / PUFF_S, boil);
}

export function createHermitLine(ctx: CanvasRenderingContext2D): Short {
  const beach = makeBeach();
  const cast = makeCast();
  const scratch = makeCanvas(VIDEO.width, VIDEO.height).ctx;

  const draw = (seconds: number): void => {
    const t = ((seconds % LOOP_S) + LOOP_S) % LOOP_S;
    const boil = boilAt(t) % BOIL;
    ctx.save();
    // Lean in on the new shell, about its middle.
    const zoom = 1 + LEAN * leanAt(t);
    ctx.translate(SLOT_X[0]!, SLOT_Y[0]! - 120);
    ctx.scale(zoom, zoom);
    ctx.translate(-SLOT_X[0]!, -(SLOT_Y[0]! - 120));
    drawBeach(ctx, beach, t);
    drawLane(ctx, scratch, LANE, rulerAt(t));
    drawLine(ctx, cast, t, boil);
    const dim = dimAt(t);
    if (dim > 0) {
      ctx.fillStyle = AFTERNOON;
      ctx.globalAlpha = 0.22 * dim;
      ctx.fillRect(-100, -100, VIDEO.width + 200, VIDEO.height + 200);
      ctx.globalAlpha = 1;
    }
    drawMarks(ctx, t, boil);
    ctx.restore();
    const now = captionAt(t);
    if (now) drawSpokenLine(ctx, now.line.words.map((w) => w.text), now.word);
  };

  return { loopSeconds: LOOP_S, draw, audio: renderHermitLineAudio };
}
