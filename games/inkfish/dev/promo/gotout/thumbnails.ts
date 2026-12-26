import { makeCanvas, type Pt } from '../../../src/art/pen';
import { drawFrog, EYE, FROG_REST, POND_FROG } from '../beetle/art/frog';
import { smoothCurve } from '../eelescape/geom';
import { fillShape, inkLine, within } from '../pelican/art/ink';
import { dab } from '../seal/art/paint';
import { arrow, caption, sticker, YELLOW } from '../thumbnailKit';
import { hatch, vertical } from './art/brushes';
import { drawFront, TOAD_FRONT } from './art/frontFace';
import { bugPoint, drawBug } from './art/sideBeetle';
import { drawXrayFish } from './art/thumbXray';
import { goldenEye } from './art/toad';
import { oval } from './art/wash';

/**
 * The thumbnails for the fourteenth long-form video, "Swallowed Whole… And
 * They Got Back Out" (Test & Compare takes all three). Luckiest Guy captions,
 * three words at most, nothing important in the bottom-right corner (the
 * length badge).
 * - xray (the lead): an annoyed X-ray fish, an eel's tail out of its gill; "WRONG WAY!";
 * - exit: a shocked frog looking back at the proud beetle outside, and an X-ray window on the way it walked; "IT GOT OUT";
 * - face: a giant toad, cheeks full, a feeler and a leg sticking out of its shut mouth; "UH OH".
 */
export const GOTOUT_THUMBNAILS = ['exit', 'xray', 'face'] as const;
export type GotoutThumbnail = (typeof GOTOUT_THUMBNAILS)[number];

const W = 1280;
const H = 720;

/** A bright wash with rays from `at`. */
function sunburst(ctx: CanvasRenderingContext2D, at: Pt, inner: string, outer: string, ray: string): void {
  const g = ctx.createRadialGradient(at.x, at.y, 40, at.x, at.y, 1000);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = ray;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.1;
    ctx.beginPath();
    ctx.moveTo(at.x, at.y);
    ctx.lineTo(at.x + Math.cos(a) * 1600, at.y + Math.sin(a) * 1600);
    ctx.lineTo(at.x + Math.cos(a + 0.17) * 1600, at.y + Math.sin(a + 0.17) * 1600);
    ctx.fill();
  }
}

/** A sticker of the painted animal without its soft ground shadow. */
function cutOut(ctx: CanvasRenderingContext2D, outline: number, paint: (c: CanvasRenderingContext2D) => void): void {
  const { canvas, ctx: c } = makeCanvas(W, H);
  paint(c);
  const img = c.getImageData(0, 0, W, H);
  const solid = new ImageData(img.data.map((v, i) => (i % 4 === 3 && v < 225 ? 0 : v)), W, H);
  c.putImageData(solid, 0, 0);
  sticker(ctx, (k) => k.drawImage(canvas, 0, 0), { outline });
}

// ---------------------------------------------------------------- A · out the other end
/** The way through, as the window shows it (frog's own units), walked right to left. */
const WINDOW = { x: -34, y: -78, rx: 74, ry: 39 } as const;
const WAY = smoothCurve([{ x: 34, y: -92 }, { x: 14, y: -72 }, { x: -8, y: -64 }, { x: -26, y: -84 }, { x: -50, y: -98 }, { x: -70, y: -84 }, { x: -92, y: -66 }], 12);

function drawWindow(ctx: CanvasRenderingContext2D, on: (p: Pt) => Pt, k: number): void {
  const c = on(WINDOW);
  const pane = (grow: number): Pt[] => oval(c.x, c.y, WINDOW.rx * k + grow, WINDOW.ry * k + grow, 0, 60);
  fillShape(ctx, pane(17), '#111014');
  fillShape(ctx, pane(11), '#c9f6ff');
  within(ctx, pane(0), () => {
    ctx.fillStyle = '#0b1f4d';
    ctx.fillRect(c.x - 300, c.y - 200, 600, 400);
    dab(ctx, c.x, c.y, 190, '50,130,230', 0.5);
    ctx.save();
    ctx.shadowColor = '#ffd21f';
    ctx.shadowBlur = 22;
    for (let i = 0; i < WAY.length; i += 6) {
      const q = on(WAY[i]!);
      fillShape(ctx, oval(q.x, q.y, 9, 9, 0, 16), YELLOW);
    }
    ctx.restore();
    // One small beetle on it, all silhouette.
    const { canvas, ctx: b } = makeCanvas(W, H);
    const at = on({ x: -37, y: -73 });
    drawBug(b, 'water', { x: at.x, y: at.y, k: 1.3, face: -1, step: 0.9, stride: 1, t: 0, boil: 0 });
    b.globalCompositeOperation = 'source-in';
    b.fillStyle = '#ffffff';
    b.fillRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = '#ffd21f';
    ctx.shadowBlur = 18;
    ctx.drawImage(canvas, 0, 0);
    ctx.restore();
  });
}

function drawExitThumb(ctx: CanvasRenderingContext2D): void {
  sunburst(ctx, { x: 250, y: 470 }, '#fff3a0', '#ffb21e', 'rgba(255,255,255,0.28)');
  const ground = [{ x: 0, y: 640 }, { x: 420, y: 618 }, { x: 900, y: 632 }, { x: W, y: 622 }, { x: W, y: H }, { x: 0, y: H }];
  fillShape(ctx, ground, vertical(ctx, 618, H, [[0, '#7ccf4e'], [1, '#2d7a35']]));
  hatch(ctx, ground, 1.2, 16, 2, 0.35, '#1c4a22', 4);
  inkLine(ctx, ground.slice(0, 4), 5, 0.9, 0);
  const frog = { x: 812, y: 676, k: 2.36 };
  const on = (p: Pt): Pt => ({ x: frog.x + p.x * frog.k, y: frog.y + p.y * frog.k });
  const e = on({ x: EYE.x - 2, y: EYE.y - 3 });
  cutOut(ctx, 9, (c) => {
    drawFrog(c, POND_FROG, { ...FROG_REST, ...frog, face: 1, look: -1, gape: 0.3 }, 0);
    fillShape(c, oval(e.x, e.y, 66, 66, 0, 40), POND_FROG.back);
    inkLine(c, oval(e.x, e.y, 66, 66, 0, 40), 4, 1, 0, true);
  });
  // The eye popped wide open, all of it on the beetle.
  fillShape(ctx, oval(e.x, e.y, 56, 56, 0, 40), '#ffffff');
  inkLine(ctx, oval(e.x, e.y, 56, 56, 0, 40), 5, 1, 0, true);
  goldenEye(ctx, { x: e.x - 15, y: e.y + 7 }, 36, { look: -0.7, lookY: 0.3, iris: POND_FROG.iris, line: 4, boil: 0 });
  drawWindow(ctx, on, frog.k);
  const bug = { x: 252, y: 664, k: 3.7, face: -1, step: 0.9, stride: 1, lamp: 0, t: 0, boil: 0 } as const;
  cutOut(ctx, 9, (c) => drawBug(c, 'water', bug));
  // The headlamp, switched on: a hard bright lens that holds at any size.
  const lens = bugPoint(bug, { x: 41, y: -34 });
  fillShape(ctx, oval(lens.x, lens.y, 27, 27, 0, 28), '#111014');
  fillShape(ctx, oval(lens.x, lens.y, 20, 20, 0, 28), YELLOW);
  fillShape(ctx, oval(lens.x - 4, lens.y - 4, 7, 7, 0, 16), '#ffffff');
  caption(ctx, 'IT GOT OUT', 500, 118, 190, 900, '#ffffff', 'cartoon');
}

// ---------------------------------------------------------------- B · the X-ray
function drawXrayThumb(ctx: CanvasRenderingContext2D): void {
  sunburst(ctx, { x: 560, y: 400 }, '#37d6ff', '#0a5fd0', 'rgba(255,255,255,0.13)');
  drawXrayFish(ctx);
  arrow(ctx, 850, 652, 130, 0.1);
  caption(ctx, 'WRONG WAY!', 640, 110, 164, 1180, '#ffffff', 'cartoon');
}

// ---------------------------------------------------------------- C · THE FACE
/** A jointed line with an ink edge: the feeler, the leg. */
function limb(ctx: CanvasRenderingContext2D, pts: readonly Pt[], width: number, colour: string): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [w, c] of [[width + 13, '#111014'], [width, colour]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  }
}

function drawFaceThumb(ctx: CanvasRenderingContext2D): void {
  sunburst(ctx, { x: 640, y: 440 }, '#ffd0ea', '#ff4fa0', 'rgba(255,255,255,0.3)');
  const toad = { x: 640, y: 500, k: 1.98 };
  cutOut(ctx, 10, (c) => drawFront(c, TOAD_FRONT, { ...toad, cross: 0.85, cheeks: 1, smile: -0.9, squirm: 0.12, sweat: 1, t: 0.32, boil: 0, headOnly: true }));
  // The bombardier's feeler and leg, out of the shut mouth.
  const lipAt = (x: number): number => toad.y + (32.6 + 18 * ((x - toad.x) / (158 * 0.95 * toad.k)) ** 2) * toad.k;
  const lip = lipAt(640) + 4;
  limb(ctx, smoothCurve([{ x: 716, y: lip }, { x: 760, y: lip - 62 }, { x: 830, y: lip - 104 }, { x: 912, y: lip - 92 }, { x: 950, y: lip - 44 }], 10), 25, '#ffae2b');
  limb(ctx, [{ x: 560, y: lip }, { x: 500, y: lip + 62 }], 44, '#ffae2b');
  limb(ctx, [{ x: 500, y: lip + 62 }, { x: 548, y: lip + 112 }], 32, '#ffae2b');
  limb(ctx, [{ x: 548, y: lip + 112 }, { x: 600, y: lip + 113 }], 20, '#ffae2b');
  fillShape(ctx, oval(500, lip + 62, 21, 20, 0, 18), '#3a2410');
  // The lips shut over both.
  for (const x of [560, 716]) inkLine(ctx, [-56, -28, 0, 28, 56].map((d) => ({ x: x + d, y: lipAt(x + d) })), 9, 1, 0);
  caption(ctx, 'UH OH', 640, 108, 172, 900, '#ffffff', 'cartoon');
}

const DRAW: Readonly<Record<GotoutThumbnail, (ctx: CanvasRenderingContext2D) => void>> = { exit: drawExitThumb, xray: drawXrayThumb, face: drawFaceThumb };

export function drawGotoutThumbnail(ctx: CanvasRenderingContext2D, id: GotoutThumbnail): void {
  ctx.clearRect(0, 0, W, H);
  DRAW[id](ctx);
}
