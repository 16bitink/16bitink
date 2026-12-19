import { bottomAt, topAt, xAt } from '../../../src/art/fish/kit';
import { ANATOMY } from '../../../src/art/fish/registry';
import { INK, PAPER } from '../../../src/art/pen';
import { BOIL_FPS } from '../../../src/art/textures';
import type { Pose } from '../chain';
import { drawTextLine, type TextInk } from '../captions';
import { drawCredit } from '../gameplay/hud';
import { drawInkCloud } from '../inkcloud/cloud';
import { drawChomp, drawExclaim, drawSuction } from '../gape/effects';
import { clipToGape, drawSwimmer, lipsOf, pointOn, type SwimLook } from '../gape/swimmer';
import { lerp, VIDEO, type Short } from '../short';
import { makeSprite, type Sprite } from '../sprites';
import { renderGulpOctopusAudio } from './audio';
import { drawOctopus, drawPokedArm, drawPourTube } from './octo';
import { makeReef } from './reef';
import {
  alarmAt, bulgeAt, FREE_AT, grouperAt, grouperBelly, grouperJaw, GROUPER_LEN, GULP_AT, CAM_Y, PIVOT_Y, ZOOM, inkSince, LOOP_S, octoAt, poke2At, pokeAt, puzzleAt, shake, suction, wrap,
} from './story';
import { captionAlpha, CAPTIONS } from './words';

/** Draws "fits or not?": a giant grouper swallows an octopus, which pours out of its gill slit (story.ts has the choreography). */

interface Pt { readonly x: number; readonly y: number }

const PAPER_ON_INK: TextInk = { fill: PAPER, halo: '#05091a' };
const CAPTION_LINE = 1.02;
const A = ANATOMY.grouper;
/** The gill slit, as shares of the head: where the cover's edge stands, how far up and down the slit runs. */
const GILL_AT = 0.3;
const GILL_TOP = 0.2;
const GILL_BOTTOM = 0.8;
/** Where on the slit the arm comes out (0 top .. 1 bottom). */
const GILL_EXIT = 0.62;

export async function createGulpOctopus(ctx: CanvasRenderingContext2D): Promise<Short> {
  const reef = makeReef();
  const grouper = makeSprite('grouper', 6, 'light');
  const layerCanvas = document.createElement('canvas');
  layerCanvas.width = VIDEO.width;
  layerCanvas.height = VIDEO.height;
  const layer = layerCanvas.getContext('2d')!;

  const slitPoint = (pose: Pose, look: SwimLook, k: number): Pt => {
    const top = topAt(A, GILL_AT);
    const bottom = bottomAt(A, GILL_AT);
    const bow = Math.sin(Math.PI * k) * 0.035 * (bottom - top);
    return pointOn(grouper, pose, look, { x: xAt(A, GILL_AT) - bow * 1.5, y: top + (bottom - top) * lerp(GILL_TOP, GILL_BOTTOM, k) });
  };

  /** The gill cover's inked edge: always there, a curve down the side of the head. */
  const drawGill = (pose: Pose, look: SwimLook, open: number): void => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const pts = Array.from({ length: 13 }, (_, i) => slitPoint(pose, look, i / 12));
    const trace = (): void => {
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    };
    if (open > 0.02) {
      // A dark gap along the lower slit, where the arm slips out.
      const mid = slitPoint(pose, look, GILL_EXIT);
      ctx.fillStyle = '#2a120c';
      ctx.beginPath();
      ctx.ellipse(mid.x - pose.length * 0.004, mid.y, pose.length * 0.014 * open, pose.length * 0.05 * open, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    trace();
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = Math.max(3, pose.length * 0.0055);
    ctx.stroke();
    ctx.restore();
  };

  /** The octopus inside, felt through the skin: the belly swelling does the pushing (look.belly); this adds a soft shade on its lower edge and a faint arm shape pressing out, in the fish's own colours. */
  const drawBulge = (pose: Pose, look: SwimLook, k: number, t: number): void => {
    if (k <= 0.01) return;
    const b = look.belly;
    if (!b) return;
    const top = topAt(A, b.at);
    const bottom = bottomAt(A, b.at);
    const h = bottom - top;
    const c = pointOn(grouper, pose, look, { x: xAt(A, b.at), y: top + h * 0.62 });
    const r = pose.length * 0.1;
    ctx.save();
    ctx.globalAlpha = k;
    const shade = ctx.createRadialGradient(c.x - r * 0.25, c.y - r * 0.35, r * 0.2, c.x, c.y, r * 1.1);
    shade.addColorStop(0, 'rgba(255,250,235,0.14)');
    shade.addColorStop(0.65, 'rgba(255,250,235,0)');
    shade.addColorStop(0.9, 'rgba(50,38,28,0.2)');
    shade.addColorStop(1, 'rgba(50,38,28,0)');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r * 1.1, 0, Math.PI * 2);
    ctx.fill();
    // A faint arm pressing up under the skin.
    const pts = Array.from({ length: 16 }, (_, i) => {
      const s = i / 15;
      const wig = Math.sin(s * 6 - t * 8) * 0.04 * h;
      return pointOn(grouper, pose, look, { x: xAt(A, b.at + 0.05 - 0.09 * s), y: top + h * (0.78 - 0.4 * s) + wig });
    });
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < pts.length; i++) {
      ctx.lineWidth = pose.length * 0.03 * (1 - 0.6 * (i / pts.length));
      ctx.strokeStyle = 'rgba(70,55,42,0.2)';
      ctx.beginPath();
      ctx.moveTo(pts[i - 1]!.x, pts[i - 1]!.y);
      ctx.lineTo(pts[i]!.x, pts[i]!.y);
      ctx.stroke();
    }
    ctx.restore();
  };

  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const boil = Math.floor(t * BOIL_FPS + 1e-6);
    ctx.drawImage(reef, 0, 0);
    const jolt = shake(t);
    ctx.save();
    ctx.translate(jolt.x, jolt.y);
    ctx.translate(VIDEO.width / 2, CAM_Y);
    ctx.scale(ZOOM, ZOOM);
    ctx.translate(-VIDEO.width / 2, -PIVOT_Y);

    const g = grouperAt(t);
    const pose: Pose = { j: 0, shape: 'grouper', age: 0, x: g.x, y: g.y, length: GROUPER_LEN, facing: 1, tilt: g.tilt, beat: g.beat, effort: g.effort };
    const look: SwimLook = { jaw: grouperJaw(t), belly: grouperBelly(t) };
    const slit = slitPoint(pose, look, GILL_EXIT);
    const octo = octoAt(t, slit);

    const inMouth = octo.mode === 'suck';
    if (inMouth) {
      drawSwimmer(ctx, grouper, pose, boil, { ...look, part: 'mouth' });
      ctx.save();
      clipToGape(ctx, grouper, pose, look);
      drawOctopus(ctx, octo, t, boil);
      ctx.restore();
      drawSwimmer(ctx, grouper, pose, boil, { ...look, part: 'body' });
    } else {
      drawSwimmer(ctx, grouper, pose, boil, look);
      if (octo.mode === 'float' || octo.mode === 'back') drawOctopus(ctx, octo, t, boil);
    }
    drawGill(pose, look, Math.max(pokeAt(t), octo.pour > 0 ? 1 : 0));
    drawBulge(pose, look, bulgeAt(t), t);

    // Arms and the pour come out of the slit, over the grouper.
    const out1 = pokeAt(t);
    if (octo.mode === 'pour') {
      const back = { x: octo.x, y: octo.y };
      const mid = { x: lerp(slit.x, back.x, 0.5) - 30, y: lerp(slit.y, back.y, 0.5) - 10 };
      const path = Array.from({ length: 24 }, (_, i) => {
        const u = i / 23;
        return { x: (1 - u) ** 2 * back.x + 2 * u * (1 - u) * mid.x + u * u * slit.x, y: (1 - u) ** 2 * back.y + 2 * u * (1 - u) * mid.y + u * u * slit.y };
      });
      drawPourTube(ctx, path, 78 * (1 - 0.45 * octo.pour) * (0.5 + 0.5 * octo.pour), boil);
      drawOctopus(ctx, octo, t, boil);
    } else if (octo.mode === 'free' || octo.mode === 'jet') {
      drawOctopus(ctx, octo, t, boil);
    }
    if (out1 > 0.01 && octo.mode !== 'pour' && octo.mode !== 'free') {
      const arm = (len: number, heading: number, seed: number, wob: number): Pt[] => {
        let p = { x: slit.x, y: slit.y };
        const out: Pt[] = [p];
        for (let i = 1; i <= 24; i++) {
          const a = heading + 0.8 * (i / 24) ** 2 + wob * Math.sin(t * 7 + i * 0.5) * (i / 24);
          p = { x: p.x + (Math.cos(a) * len) / 24, y: p.y + (Math.sin(a) * len) / 24 };
          out.push(p);
        }
        return out.length > 2 ? out : [];
      };
      const w = pose.length * 0.042;
      drawPokedArm(ctx, arm(30 + 210 * out1, 2.15, 1, 0.25), w, boil, 8801);
      const out2 = poke2At(t);
      if (out2 > 0.01) drawPokedArm(ctx, arm(30 + 170 * out2, 1.75, 2, 0.35), w * 0.9, boil, 8851);
    }
    if (out1 > 0.01 || octo.mode === 'pour') {
      // The slit's lip over the arm's root.
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(3, pose.length * 0.006);
      ctx.beginPath();
      [0.35, 0.5, 0.65, 0.8].forEach((k, i) => {
        const p = slitPoint(pose, look, k);
        if (i) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    const since = inkSince(t);
    drawInkCloud(ctx, layer, FREE_AT.x, FREE_AT.y, 0.9, since, boil % 3);

    const lipsAt = lipsOf('grouper', look.jaw ?? 0).mid;
    const lips = pointOn(grouper, pose, look, { x: lipsAt.x + 4, y: lipsAt.y });
    drawSuction(ctx, lips, 1, pose.length, suction(t), t / 3);
    drawChomp(ctx, pose, (t - GULP_AT) / 0.14);
    const alarm = alarmAt(t);
    if (alarm > 0 && (octo.mode === 'float' || octo.mode === 'back')) drawExclaim(ctx, octo.x + 10, octo.y - 330 * octo.scale - 60, 130 * alarm, -0.12);
    const wonder = puzzleAt(t);
    if (wonder > 0) {
      ctx.save();
      ctx.translate(pose.x + pose.length * 0.28, pose.y - pose.length * 0.27);
      ctx.rotate(0.12 * Math.sin(2 * Math.PI * 1.5 * t));
      drawTextLine(ctx, '?', 0, 0, 190 * wonder, 700, Math.min(1, wonder), PAPER_ON_INK);
      ctx.restore();
    }
    ctx.restore();

    for (const c of CAPTIONS) {
      const alpha = captionAlpha(c, t);
      c.text.split('\n').forEach((row, i) => drawTextLine(ctx, row, VIDEO.width / 2, c.y + i * c.size * CAPTION_LINE, c.size, 700, alpha, PAPER_ON_INK));
    }
    drawCredit(ctx, PAPER_ON_INK);
  };

  return { loopSeconds: LOOP_S, draw, audio: renderGulpOctopusAudio };
}
