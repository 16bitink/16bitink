import { PAPER } from '../../../src/art/pen';
import { BOIL_FPS } from '../../../src/art/textures';
import { drawTextLine, type TextInk } from '../captions';
import { drawCredit } from '../gameplay/hud';
import { drawExclaim } from '../gape/effects';
import { drawPuffin } from '../puffin/art/puffin';
import { VIDEO, type Short } from '../short';
import { renderGulpPuffinAudio } from './audio';
import { drawGoosefish, drawLowerTeeth, drawMouthInside } from './goosefish';
import { drawBubbles, drawSea, drawSky, drawSplash, drawSurface, drawVeil } from './scene';
import {
  alarmAt, BITE_AT, birdAt, bobAt, captionAlpha, fishAt, fishToScreen, GULP_AT, K_BIRD, K_FISH, kickAt, LOOP_S, LUNGE_AT, shake, SINK_AT, SURFACE_AT, WATER_Y,
  type BirdPose, type FishPose,
} from './story';
import { CAPTIONS } from './words';

/** Draws "how did that fit a whole puffin" (story.ts has the choreography). */

const PAPER_ON_INK: TextInk = { fill: PAPER, halo: '#0a1a24' };
const CAPTION_LINE = 1.02;
/** The camera: the scene is zoomed about the waterline, which sits at SEA_Y on screen. */
export const ZOOM = 1.28;
export const SEA_Y = 800;

function fishFrame(ctx: CanvasRenderingContext2D, f: FishPose): void {
  ctx.translate(f.x, f.y);
  ctx.rotate(f.tilt);
  ctx.scale(K_FISH, K_FISH);
}

function paintBird(ctx: CanvasRenderingContext2D, b: BirdPose, boil: number, t: number): void {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.a + 0.12 * kickAt(t));
  drawPuffin(ctx, {
    x: 0, y: 0, k: K_BIRD, turn: 0, head: { dx: 0, dy: 0, a: -Math.PI / 2 + 0.8 * b.dip }, look: { gape: b.gape, lid: 0 },
    breath: 0.5 + 0.5 * Math.sin((2 * Math.PI * 8 * t) / LOOP_S), mode: 'stand', flap: 0,
  }, boil);
  ctx.restore();
}

/** Pale curved streaks drawn into the open mouth as it sucks the puffin in. */
function drawRush(ctx: CanvasRenderingContext2D, to: { readonly x: number; readonly y: number }, strength: number, t: number): void {
  if (strength <= 0) return;
  ctx.save();
  ctx.strokeStyle = PAPER;
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    const a = -0.9 + i * 0.5;
    const phase = (t * 2.2 + i / 7) % 1;
    const r0 = 330 - 250 * phase;
    const r1 = r0 + 70;
    ctx.globalAlpha = strength * Math.sin(Math.PI * phase) * 0.8;
    ctx.beginPath();
    ctx.moveTo(to.x + Math.cos(a) * r0, to.y + Math.sin(a) * r0);
    ctx.lineTo(to.x + Math.cos(a + 0.1) * r1, to.y + Math.sin(a + 0.1) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

export function createGulpPuffin(ctx: CanvasRenderingContext2D): Short {
  const draw = (seconds: number): void => {
    const t = ((seconds % LOOP_S) + LOOP_S) % LOOP_S;
    const boil = Math.floor(t * BOIL_FPS + 1e-6);
    const jolt = shake(t);
    ctx.save();
    ctx.translate(jolt.x, jolt.y);
    ctx.save();
    ctx.translate(VIDEO.width / 2, SEA_Y);
    ctx.scale(ZOOM, ZOOM);
    ctx.translate(-VIDEO.width / 2, -WATER_Y);
    drawSky(ctx, t);
    drawSea(ctx, t);

    const f = fishAt(t);
    const bird = birdAt(t);
    const look = { jaw: f.jaw, sway: f.sway, bulge: f.bulge, lure: f.lure, look: f.look };
    ctx.save();
    fishFrame(ctx, f);
    drawMouthInside(ctx, f.jaw);
    ctx.restore();
    if (bird) paintBird(ctx, bird, boil, t);
    ctx.save();
    fishFrame(ctx, f);
    drawGoosefish(ctx, look, boil, 'back');
    drawGoosefish(ctx, look, boil, 'front');
    drawLowerTeeth(ctx, f.jaw, boil);
    ctx.restore();

    const mouth = fishToScreen(f, { x: 0, y: 30 });
    drawRush(ctx, mouth, (t > LUNGE_AT && t < BITE_AT + 0.2 ? 1 : 0) * Math.min(1, (t - LUNGE_AT) * 3), t);
    drawVeil(ctx, t);
    drawSurface(ctx, t);
    drawSplash(ctx, mouth.x - 30, t - SURFACE_AT, 330);
    drawSplash(ctx, mouth.x - 30, t - GULP_AT - 0.05, 220);
    drawBubbles(ctx, mouth.x - 120, WATER_Y + 190, t - GULP_AT, 220);
    drawBubbles(ctx, f.x - 200, f.y + 40, t - SINK_AT, 300);

    const pop = alarmAt(t);
    if (bird && pop > 0) drawExclaim(ctx, bird.x + 70, Math.max(300, bird.y - 330), 150 * pop, 0.1);
    void bobAt;
    ctx.restore();
    ctx.restore();

    for (const cap of CAPTIONS) {
      const alpha = captionAlpha(cap, t);
      cap.text.split('\n').forEach((row, i) => drawTextLine(ctx, row, VIDEO.width / 2, cap.y + i * cap.size * CAPTION_LINE, cap.size, 700, alpha, PAPER_ON_INK));
    }
    drawCredit(ctx, PAPER_ON_INK);
  };

  return { loopSeconds: LOOP_S, draw, audio: renderGulpPuffinAudio };
}
