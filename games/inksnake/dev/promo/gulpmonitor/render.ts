import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { drawTextLine } from '../captions';
import { renderGulpMonitorAudio } from './audio';
import { bakeMonitor, drawMonitor, type MonitorCast } from './monitorDraw';
import { drawBank, paintBank, type Bank } from './ground';
import { bakePython, drawPython, type PythonCast } from './python';
import { LOOP_S, shake, wrap } from './story';
import { CAPTIONS, captionAlpha, CREDIT_TEXT, creditAlpha } from './words';

/** Draws the reticulated python and water monitor short (story.ts has the beats). */

interface Cast {
  readonly bank: Bank;
  readonly python: PythonCast;
  readonly monitor: MonitorCast;
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const s = shake(t);
  ctx.save();
  ctx.translate(s.x, s.y);
  drawBank(ctx, cast.bank, boilAt(t));
  drawPython(ctx, cast.python, t);
  drawMonitor(ctx, cast.monitor, cast.python, t);
  ctx.restore();
  for (const c of CAPTIONS) drawTextLine(ctx, c.text, VIDEO.width / 2, c.y, c.size, 700, captionAlpha(c, t));
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, creditAlpha(t));
}

export async function createGulpMonitor(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast: Cast = { bank: paintBank(), python: bakePython(), monitor: bakeMonitor() };
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpMonitorAudio };
}
