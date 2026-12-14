import { PAPER } from '../../../src/art/pen';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { creditAt, PAPER_ON_DARK } from '../credit';
import { drawResearcher } from '../monkseal/art/researcher';
import { ANA } from '../monkseal/scenes';
import { dab } from '../seal/art/paint';
import { VIDEO, type Short } from '../short';
import { drawPainting, loadPaintings, paintingPoint, type Paintings } from './art/paintings';
import {
  drawBright, drawBubbles, drawDashedArrow, drawDeck, drawDeep, drawDepthBar, drawGlint, drawPlanks, drawPuff, drawSection, drawSeabed, drawSpray,
  drawSwellFront, drawUnderSurface, drawWinterSea,
} from './art/scenery';
import { renderGoosefishAudio } from './audio';
import { createGoosefishKit } from './kit';
import { captionAt, CREDIT, TEXT } from './script';
import {
  AT, boatAt, BURP_AT, burpBird, burpFish, COUNT, countPop, countTags, CUTS, deckCam, deckFigures, dovekieTagAt, flashAt, glintAt, gooseTagAt, grabGulp,
  hookGulp, ideaAt, LOOP_S, LUNGE_SURFACE, lungeBang, lungeBird, lungeFish, monkTagAt, moodAt, placeAt, puffAt, puzzleMarks, SEA_HORIZON, SECTION,
  sectionBird, sectionFish, shotAt, SLOTS, WATCH, watchBirds, watchDarkAt, watchFish, wrap,
} from './story';

/** Draws "this fish eats birds hundreds of feet down" (story.ts has the choreography). */

const CAPTION_INK: TextInk = { fill: PAPER, halo: '#141a20' };
const SPOKEN: TextInk = { fill: '#ff6a3a', halo: '#141a20' };
const LABEL: TextInk = { fill: PAPER, halo: '#16202a' };
const DARK_LABEL: TextInk = { fill: '#1b1a1f', halo: '#f4eddc' };
const CAPTION_MAX_W = 980;
const W = VIDEO.width;
const H = VIDEO.height;

/** The spoken phrase, the word being said in orange-red. */
function drawCaption(ctx: CanvasRenderingContext2D, t: number): void {
  const now = captionAt(t);
  if (!now) return;
  const size = TEXT.caption.size;
  const words = now.line.words.map((w) => w.text);
  ctx.save();
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const space = ctx.measureText(' ').width;
  const natural = words.map((w) => ctx.measureText(w).width);
  ctx.restore();
  const total = natural.reduce((s, w) => s + w, 0) + space * (words.length - 1);
  const k = Math.min(1, CAPTION_MAX_W / total);
  let x = W / 2 - (total * k) / 2;
  words.forEach((w, i) => {
    drawTextLine(ctx, w, x + (natural[i]! * k) / 2, TEXT.caption.y, size * k, 700, 1, i === now.word ? SPOKEN : CAPTION_INK);
    x += (natural[i]! + space) * k;
  });
}

/** The game's credit, small, under the captions on a soft dark cloud, from 40% through until just before the loop point. */
function drawCredit(ctx: CanvasRenderingContext2D, t: number): void {
  const alpha = creditAt(wrap(t), LOOP_S);
  if (alpha <= 0) return;
  dab(ctx, W / 2, CREDIT.y - 14, 300, '5,9,26', 0.35 * alpha);
  drawTextLine(ctx, CREDIT.text, W / 2, CREDIT.y, CREDIT.size, 700, alpha, PAPER_ON_DARK);
}

/** A big "!" or "?" over something, kept inside the clear area. */
function drawMark(ctx: CanvasRenderingContext2D, mark: string, x: number, y: number, size: number, alpha: number, ink: TextInk = SPOKEN): void {
  drawTextLine(ctx, mark, Math.max(90, Math.min(990, x)), Math.max(270 + size * 0.72, Math.min(1150, y)), size, 700, alpha, ink);
}

// ---------------------------------------------------------------- shots

function drawHook(ctx: CanvasRenderingContext2D, art: Paintings, t: number): void {
  drawDeep(ctx, t);
  const g = hookGulp(t);
  drawPainting(ctx, art, g);
  // A few bubbles rising past the jaws' corners (the bird's struggle), drifting up the frame.
  const u = wrap(t);
  const trail = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const side = i % 2 ? paintingPoint(g, { x: 1480, y: 640 }) : paintingPoint(g, { x: 230, y: 640 });
    return { x: side.x + (i % 2 ? 30 : -30), y: side.y - (((u * 260 + i * 120) % 700)) };
  });
  drawBubbles(ctx, t, trail, 0.6);
}

function drawBoat(ctx: CanvasRenderingContext2D, art: Paintings, t: number): void {
  drawWinterSea(ctx, t, SEA_HORIZON);
  const { boat, crew } = boatAt(t);
  // The crew first: the hull and the deck gear cover their legs, their heads and shoulders stand above the rail.
  drawPainting(ctx, art, crew);
  drawPainting(ctx, art, boat);
  drawSwellFront(ctx, t, boat.y - 14);
  const a = placeAt(t);
  drawTextLine(ctx, 'south of Cape Cod', W / 2, TEXT.place.y, TEXT.place.size, 700, a, DARK_LABEL);
  drawTextLine(ctx, 'Massachusetts', W / 2, TEXT.placeSub.y, TEXT.placeSub.size, 700, a * 0.9, DARK_LABEL);
}

function drawHaul(ctx: CanvasRenderingContext2D, art: Paintings, t: number): void {
  const cam = deckCam(t);
  drawDeck(ctx, t, cam, 1240);
  const f = deckFigures(t);
  drawPainting(ctx, art, { ...f.haulers, x: f.haulers.x - cam });
  const holder = { ...f.holder, x: f.holder.x - cam };
  drawPainting(ctx, art, holder);
  const x = paintingPoint(holder, { x: 330, y: 0 }).x;
  drawTextLine(ctx, 'goosefish', x, TEXT.gooseTag.y, TEXT.gooseTag.size, 700, gooseTagAt(t), DARK_LABEL);
  drawTextLine(ctx, 'a.k.a. monkfish', x, TEXT.monkTag.y, TEXT.monkTag.size, 700, monkTagAt(t), DARK_LABEL);
}

function drawBurp(ctx: CanvasRenderingContext2D, art: Paintings, t: number): void {
  drawPlanks(ctx);
  const fish = burpFish(t);
  dab(ctx, fish.x, fish.y + 230, 420, '60,40,20', 0.3);
  drawPainting(ctx, art, fish);
  const mouth = paintingPoint(fish, { x: 590, y: 370 });
  drawPuff(ctx, mouth.x, mouth.y, puffAt(t));
  const bird = burpBird(t);
  if (bird) {
    drawPainting(ctx, art, bird);
    const u = wrap(t);
    const head = paintingPoint(bird, { x: 160, y: 120 });
    const bang = Math.min(1, (u - BURP_AT) / 0.1);
    drawMark(ctx, '!', head.x - 70, head.y - 10, TEXT.bang.size * 0.8, bang * (1 - Math.max(0, (u - AT.dovekies - 0.2) / 0.2)));
    drawTextLine(ctx, 'burp!', 860, 900, TEXT.burp.size, 700, Math.max(0, 1 - Math.abs(u - BURP_AT - 0.25) / 0.45), DARK_LABEL);
  }
  drawTextLine(ctx, 'dovekie', 850, TEXT.dovekieTag.y, TEXT.dovekieTag.size, 700, dovekieTagAt(t), DARK_LABEL);
}

function drawCount(ctx: CanvasRenderingContext2D, art: Paintings, t: number): void {
  drawBright(ctx, t);
  for (let i = 0; i < COUNT; i++) {
    const s = SLOTS[i]!;
    const p = countPop(t, i);
    const bob = 6 * Math.sin(wrap(t) * 3 + i);
    // The bird alone first; its goosefish pops up round it and the bird is in the gape (the gulp painting's own bird).
    const bird = p.bird * (1 - Math.min(1, p.fish * 2.5));
    if (bird > 0) drawPainting(ctx, art, { key: 'dkFloat', x: s.x, y: s.y + 30 + bob, k: 0.15 * bird, flip: i % 2 === 1 });
    if (p.fish > 0) drawPainting(ctx, art, { key: 'gulp', x: s.x, y: s.y + bob, k: 0.09 * p.fish, rot: 0.04 * Math.sin(wrap(t) * 2 + i) });
  }
  const c = countTags(t);
  const text = c.fish > 0 ? '14 birds in 14 fish' : '14 birds';
  drawTextLine(ctx, text, W / 2, TEXT.countTag.y, TEXT.countTag.size, 700, c.birds, DARK_LABEL);
}

function drawPuzzle(ctx: CanvasRenderingContext2D, art: Paintings, t: number): void {
  drawSection(ctx, t, SECTION.surface, SECTION.seabed);
  const bird = sectionBird(t);
  const fish = sectionFish(t);
  drawPainting(ctx, art, bird);
  drawPainting(ctx, art, fish);
  const m = puzzleMarks(t);
  const bob = 10 * Math.sin(wrap(t) * 5);
  drawMark(ctx, '?', fish.x + 20, fish.y - 200 + bob, TEXT.question.size, m.fishQ, LABEL);
  drawMark(ctx, '?', bird.x - 200, bird.y - 20 - bob, TEXT.question.size * 0.6, m.birdQ, DARK_LABEL);
  drawDepthBar(ctx, 990, SECTION.surface + 30, SECTION.seabed - 10, m.depth);
  drawTextLine(ctx, '276–491 ft', 780, TEXT.depth.y, TEXT.depth.size, 700, m.depth, LABEL);
  drawTextLine(ctx, '(85–151 m)', 780, TEXT.depthSub.y, TEXT.depthSub.size, 700, m.depth, LABEL);
}

function drawIdea(ctx: CanvasRenderingContext2D, art: Paintings, t: number): void {
  drawSection(ctx, t, SECTION.surface, SECTION.seabed);
  const bird = sectionBird(t);
  const fish = sectionFish(t);
  drawPainting(ctx, art, bird);
  drawPainting(ctx, art, fish);
  const s = ideaAt(t);
  const from = paintingPoint(fish, { x: 900, y: 120 });
  drawDashedArrow(ctx, { x: from.x, y: from.y - 30 }, { x: bird.x - 40, y: bird.y + 90 }, s.arrow, '#ffd24a');
  const u = wrap(t);
  drawResearcher(ctx, {
    ...ANA, x: 860, y: 1250 - 470 * s.sci, scale: 1.15, turn: -0.55, down: -0.15, tilt: -0.05,
    mood: u > AT.goose2 ? 'oh' : 'smile',
  });
}

function drawLunge(ctx: CanvasRenderingContext2D, art: Paintings, t: number): void {
  drawUnderSurface(ctx, t, LUNGE_SURFACE);
  const fish = lungeFish(t);
  const tail = paintingPoint(fish, { x: 60, y: 720 });
  const trail = Array.from({ length: 12 }, (_, i) => ({ x: tail.x + 40 * Math.sin(i * 1.9), y: tail.y + 60 + i * 95 }));
  drawBubbles(ctx, t, trail, 0.9);
  drawPainting(ctx, art, fish);
  const bird = lungeBird(t);
  drawPainting(ctx, art, bird);
  const head = paintingPoint(bird, { x: 700, y: 120 });
  drawMark(ctx, '!', head.x + 40, head.y - 90, TEXT.bang.size, lungeBang(t));
}

function drawGrab(ctx: CanvasRenderingContext2D, art: Paintings, t: number): void {
  drawUnderSurface(ctx, t, 300);
  const gulp = grabGulp(t);
  drawPainting(ctx, art, gulp);
  const age = wrap(t) - CUTS.grab;
  drawSpray(ctx, 540, 300, age, 1);
  const trail = Array.from({ length: 10 }, (_, i) => ({ x: 200 + i * 75, y: 1300 - ((age * 400 + i * 130) % 900) }));
  drawBubbles(ctx, t, trail, 0.7);
}

function drawWatch(ctx: CanvasRenderingContext2D, art: Paintings, t: number): void {
  const dark = watchDarkAt(t);
  drawUnderSurface(ctx, t, WATCH.surface, dark);
  for (const b of watchBirds(t)) drawPainting(ctx, art, { ...b, alpha: 1 - dark });
  ctx.save();
  ctx.globalAlpha = 1 - dark;
  drawSeabed(ctx, WATCH.seabed);
  ctx.restore();
  const fish = watchFish(t);
  drawPainting(ctx, art, fish);
  const lens = paintingPoint(fish, { x: 495, y: 110 });
  drawGlint(ctx, lens.x, lens.y, 60, glintAt(t));
}

function drawMood(ctx: CanvasRenderingContext2D, t: number): void {
  const m = moodAt(t);
  ctx.save();
  if (m.warm > 0.005) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = m.warm;
    ctx.fillStyle = '#ffc070';
    ctx.fillRect(0, 0, W, H);
  }
  if (m.cool > 0.005) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = m.cool * 0.35;
    ctx.fillStyle = '#a8bcd8';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalCompositeOperation = 'source-over';
  const v = ctx.createRadialGradient(W / 2, H * 0.42, H * 0.28, W / 2, H * 0.42, H * 0.72);
  v.addColorStop(0, 'rgba(6,12,20,0)');
  v.addColorStop(1, `rgba(6,12,20,${0.15 + 0.6 * m.vignette})`);
  ctx.globalAlpha = 1;
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  const flash = flashAt(t);
  if (flash > 0.005) {
    ctx.globalAlpha = flash;
    ctx.fillStyle = '#fffbea';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

export async function createGoosefish(ctx: CanvasRenderingContext2D): Promise<Short> {
  const art = await loadPaintings();
  if (new URLSearchParams(location.search).has('kit')) return createGoosefishKit(ctx, art);
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // A clean slate: no backdrop may let the last frame show through a gap.
    ctx.fillStyle = '#03080d';
    ctx.fillRect(0, 0, W, H);
    switch (shotAt(t)) {
      case 'boat': drawBoat(ctx, art, t); break;
      case 'haul': drawHaul(ctx, art, t); break;
      case 'burp': drawBurp(ctx, art, t); break;
      case 'count': drawCount(ctx, art, t); break;
      case 'puzzle': drawPuzzle(ctx, art, t); break;
      case 'idea': drawIdea(ctx, art, t); break;
      case 'lunge': drawLunge(ctx, art, t); break;
      case 'grab': drawGrab(ctx, art, t); break;
      case 'watch':
      case 'back': drawWatch(ctx, art, t); break;
      default: drawHook(ctx, art, t);
    }
    drawMood(ctx, t);
    drawCaption(ctx, t);
    drawCredit(ctx, t);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderGoosefishAudio };
}
