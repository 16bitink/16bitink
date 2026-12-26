import { Pen, type Pt } from '../../../../src/art/pen';
import { drawEel, EEL_LOOK } from '../../eelescape/eelArt';
import { big, pop, sparkle } from '../../orcapod/ui';
import { clamp01, curveAt, type Key, lerp, ramp, window01 } from '../../short';
import { lab } from '../art/places';
import { CALM, drawRiverWater, drawRiverWide, drawSilt, type FishPose, type Look, mixLook, onScreen, tankPicture } from '../art/riverWide';
import { hatch, oval, washed } from '../art/wash';
import { drawScan, drawXrayWide, pathPoint, X_EEL_LEN, X_GILL_S, X_GULLET_S, X_THROAT_S } from '../art/xrayWide';
import { H, W, type DrawScene, type SceneClock, type SceneSound } from '../contract';

/**
 * Level 2, the gills: the eel goes down a dark sleeper; an X-ray camera
 * watches it back up, tail first, and find the gap under the gill cover; out
 * it slides; 9 of 32 made it; the fish sits there without its lunch.
 */

const YELLOW = '#ffe55a';

function beats(c: SceneClock) {
  return {
    goes: c.at('this one'), young: c.at('a young'), eel: c.at('eel meets'), sleeper: c.at('dark sleeper'), basically: c.at('basically'), mouth: c.at('mouth with'), fins: c.at('fins.'), gulp: c.at('gulp.'), gone: c.at('gone.'),
    but: c.at('but in'), year: c.at('2024'), put: c.at('put the'), xray: c.at('x-ray'), next: c.at('next.'), was: c.at('the eel was'), stomach: c.at('stomach…'), backing: c.at('backing'), tail: c.at('tail first'),
    throat: c.at('throat, feeling'), feeling: c.at('feeling'), gap: c.at('gap.'), found: c.at('found'), gills: c.at('gills!'), out: c.at('out slides'), body: c.at('body'), popAt: c.at('pop,'),
    thirtyTwo: c.at('thirty-two'), nine: c.at('nine got'), way: c.at('way out'), sat: c.at('the fish just'), looking: c.at('looking'), stolen: c.at('stolen'), because: c.at('because'), had: c.at('had.'), it: c.at('it was the'), lunch: c.at('lunch.', 1),
  } as const;
}
type Beats = ReturnType<typeof beats>;

export const draw: DrawScene = (ctx, c) => {
  const b = beats(c);
  const { t } = c;
  if (t < b.young - 0.1) lurking(ctx, t, b);
  else if (t < b.sleeper - 0.15) eelAlone(ctx, t, b);
  else if (t < b.but - 0.1) swallowed(ctx, t, b);
  else if (t < b.xray + 0.55) {
    inTheLab(ctx, t, b);
    // The scan comes down and leaves the X-ray behind it.
    const y = (H + 60) * ramp(t, b.xray - 0.25, b.xray + 0.55);
    if (y > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, y);
      ctx.clip();
      xray(ctx, t, b);
      ctx.restore();
      drawScan(ctx, y);
    }
  } else if (t < b.out - 0.15) xray(ctx, t, b);
  else if (t < b.thirtyTwo - 0.2) slidesOut(ctx, t, b);
  else if (t < b.sat - 0.15) counted(ctx, t, b);
  else lunchless(ctx, t, b);
};

/** The fish, eyeing something; then its mouth opens on the way down. */
function lurking(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const yawn = ramp(t, b.goes - 0.2, b.goes + 0.7);
  const v = mixLook(mixLook({ x: 640, y: 800, zoom: 1.02 }, { x: 600, y: 810, zoom: 1.12 }, ramp(t, 0, b.goes)), { x: 470, y: 900, zoom: 1.75 }, yawn);
  drawRiverWide(ctx, v, { ...CALM, open: yawn * (0.92 + 0.05 * Math.sin(t * 4)), look: lerp(-1, 0.4, ramp(t, 0.5, 1) * (1 - ramp(t, 1.7, 2.1))), lid: 0.3 * (1 - yawn) }, t);
  const go = ramp(t, b.goes + 0.5, b.goes + 1.6);
  if (go > 0) wayDown(ctx, v, go, t);
}

/** Yellow dashes running in over the lip and down the throat. */
function wayDown(ctx: CanvasRenderingContext2D, v: Look, u: number, t: number): void {
  const pts: Pt[] = Array.from({ length: 30 }, (_, i) => {
    const f = i / 29;
    return onScreen(v, { x: lerp(60, 640, f), y: 950 - 80 * Math.sin(f * 1.7) + 12 * f });
  }).slice(0, Math.max(2, Math.round(30 * u)));
  ctx.save();
  ctx.lineCap = 'round';
  for (const [w, colour] of [[30, '#0b0b10'], [18, YELLOW]] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = w;
    ctx.setLineDash([34, 44]);
    ctx.lineDashOffset = -t * 120;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  }
  ctx.restore();
}

/** An eel swimming across the screen, head at (x, y) heading right (dir 1) or left (-1). */
function swimmingEel(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, half: number, dir: 1 | -1, t: number, gold = 0, grey = 0): void {
  const spine = Array.from({ length: 60 }, (_, i) => {
    const f = i / 59;
    return { x: x - dir * f * len, y: y + (0.02 + 0.09 * f) * len * Math.sin(f * 8.5 - t * 9) };
  });
  drawEel(ctx, spine, half, 6100 + (Math.floor(t * 8) % 3) * 131, { ...EEL_LOOK, gold, fill: 1 - 0.75 * grey, lineAlpha: 1 - 0.45 * grey });
}

function eelAlone(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const u = (t - b.young) / (b.sleeper - b.young);
  drawRiverWide(ctx, { x: 200 + 160 * u, y: 960, zoom: 1.1 }, null, t);
  swimmingEel(ctx, lerp(1400, 1800, u), 520, 1330, 58, 1, t);
  big(ctx, 'JAPANESE EEL', 1110, 880, 130, YELLOW, 1, -0.02, 1300, pop(t, b.young + 0.45));
}

/** Meet the mouth with fins. Gulp. Gone. */
function swallowed(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const wideOpen = ramp(t, b.basically, b.mouth + 0.15);
  const shut = ramp(t, b.gulp + 0.12, b.gulp + 0.42);
  const eelIn = curveAt([{ t: b.sleeper, at: -420, rate: 60 }, { t: b.fins, at: 40, rate: 260 }, { t: b.gulp - 0.1, at: 260, rate: 500 }, { t: b.gulp + 0.4, at: 860, rate: 300 }], t).at;
  const jolt = t > b.gulp + 0.4 && t < b.gulp + 0.8 ? 24 * (1 - (t - b.gulp - 0.4) / 0.4) ** 2 : 0;
  const v0 = mixLook({ x: 620, y: 830, zoom: 0.94 }, { x: 520, y: 880, zoom: 1.2 }, ramp(t, b.basically, b.gulp));
  const v = mixLook(v0, { x: 470, y: 800, zoom: 1.62 }, ramp(t, b.gone - 0.25, b.gone + 0.3));
  const pose: FishPose = {
    ...CALM, open: Math.max(0.12 * ramp(t, b.sleeper, b.sleeper + 0.3), wideOpen) * (1 - shut), eelIn: t < b.gulp + 0.45 ? eelIn : null,
    pupil: lerp(0.75, 1, wideOpen), look: lerp(-1, 0.1, ramp(t, b.gone, b.gone + 0.25)), lid: 0.62 * ramp(t, b.gone, b.gone + 0.3),
  };
  ctx.save();
  ctx.translate(jolt * Math.sin(t * 110), jolt * Math.cos(t * 140));
  drawRiverWide(ctx, v, pose, t);
  ctx.restore();
  big(ctx, 'DARK SLEEPER', 1130, 940, 130, '#ffffff', 1 - ramp(t, b.basically - 0.2, b.basically), -0.02, 1300, pop(t, b.sleeper));
  big(ctx, 'A MOUTH…', 900, 180, 130, YELLOW, 1 - ramp(t, b.gulp - 0.3, b.gulp - 0.1), -0.03, 1300, pop(t, b.mouth));
  big(ctx, '…WITH FINS', 1440, 330, 110, '#ffffff', 1 - ramp(t, b.gulp - 0.3, b.gulp - 0.1), 0.03, 1300, pop(t, b.fins));
  big(ctx, 'GULP!', 720, 230, 210, '#ff5b4d', 1 - ramp(t, b.gone - 0.2, b.gone), -0.06, 1300, pop(t, b.gulp + 0.2));
  big(ctx, 'gone.', 660, 900, 110, '#ffffff', 1, 0, 1300, pop(t, b.gone + 0.05));
}

/** A tank on a bench, the fish in it, and an X-ray camera leaning in. */
function inTheLab(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const boil = Math.floor(t * 8) % 3;
  const lean = ramp(t, b.put, b.xray - 0.1);
  const z = lerp(1, 1.12, ramp(t, b.but, b.xray));
  lab(ctx, { x: 60, y: 0, z: 1 });
  ctx.save();
  ctx.translate(1110, 560);
  ctx.scale(z, z);
  ctx.translate(-1110, -560);
  const tank = { x: 380, y: 300, w: 1120, h: 600 };
  ctx.fillStyle = 'rgba(30,18,8,0.45)';
  ctx.fillRect(tank.x - 30, tank.y + tank.h, tank.w + 80, 34);
  ctx.drawImage(tankPicture({ x: 520, y: 860, zoom: 1.02 }, { ...CALM, look: lerp(-1, 1, lean), pupil: lerp(0.7, 0.45, lean), lid: 0.2 * (1 - lean) }, t), 380, 140, 1540, 866 * (600 / 632), tank.x, tank.y, tank.w, tank.h);
  const pen = new Pen(ctx, 88 + boil * 977, 1.4);
  const glass = [{ x: tank.x, y: tank.y }, { x: tank.x + tank.w, y: tank.y }, { x: tank.x + tank.w, y: tank.y + tank.h }, { x: tank.x, y: tank.y + tank.h }];
  pen.stroke([...glass, glass[0]!], 22, '#17222a', 1, false);
  pen.stroke([...glass, glass[0]!], 13, '#a9ccd4', 1, false);
  for (const x of [470, 540]) pen.stroke([{ x, y: tank.y + 40 }, { x: x - 60, y: tank.y + 300 }], 12, '#ffffff', 0.28, false);
  drawCamera(ctx, lerp(2150, 1370, lean), 560, t, boil);
  ctx.restore();
  big(ctx, '2024', 700, 190, 190, YELLOW, 1, -0.04, 700, pop(t, b.year));
}

/** The X-ray camera: a cream steel box on an arm, its round eye turned on the fish. */
function drawCamera(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, boil: number): void {
  const steel = [[0, '#f7efd8'], [0.5, '#d9cba6'], [1, '#94835c']] as const;
  const box = (x0: number, y0: number, x1: number, y1: number): Pt[] => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  washed(ctx, box(x + 90, y - 640, x + 190, y - 150), [[0, '#8d99a0'], [1, '#4c5860']], 5, boil);
  washed(ctx, box(x - 60, y - 230, x + 420, y + 230), steel, 6, boil);
  hatch(ctx, box(x + 180, y - 230, x + 420, y + 230), 0.8, 15, 0.3, 12);
  washed(ctx, box(x - 130, y - 130, x - 50, y + 130), [[0, '#77858d'], [1, '#39444c']], 5, boil);
  const lens = oval(x - 132, y, 34, 104, 0, 34);
  washed(ctx, lens, [[0, '#bff4ff'], [0.5, '#4ac0e6'], [1, '#14607e']], 5, boil);
  // Its beam over the tank.
  const g = ctx.createLinearGradient(x - 130, 0, x - 900, 0);
  g.addColorStop(0, `rgba(150,240,255,${0.42 + 0.1 * Math.sin(t * 9)})`);
  g.addColorStop(1, 'rgba(150,240,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 140, y - 90);
  ctx.lineTo(x - 900, y - 270);
  ctx.lineTo(x - 900, y + 280);
  ctx.lineTo(x - 140, y + 90);
  ctx.closePath();
  ctx.fill();
  big(ctx, 'X-RAY', x + 150, y - 110, 92, '#ff5b4d', 1, 0, 320);
  for (let i = 0; i < 3; i++) washed(ctx, oval(x + 30 + i * 100, y + 60, 30, 30, 0, 24), [[0, i === Math.floor(t * 4) % 3 ? '#fff08a' : '#c98a3a'], [1, '#7a4a18']], 4, boil);
}

/** The eel's tail along its way, tail first: in the stomach; up the gullet; feeling about; found it. */
const tailClock = (b: Beats): readonly Key[] => [
  { t: b.stomach + 0.3, at: X_EEL_LEN, rate: 0 },
  { t: b.tail, at: X_GULLET_S + 6, rate: 34 },
  { t: b.throat + 0.35, at: X_THROAT_S - 12, rate: 20 },
  { t: b.feeling + 0.3, at: X_THROAT_S + 12, rate: 0 },
  { t: b.feeling + 0.62, at: X_THROAT_S - 16, rate: 0 },
  { t: b.gap, at: X_THROAT_S + 18, rate: 0 },
  { t: b.gap + 0.4, at: X_THROAT_S - 8, rate: 0 },
  { t: b.found + 0.15, at: X_GILL_S - 14, rate: 40 },
  { t: b.gills + 0.1, at: X_GILL_S + 18, rate: 60 },
  { t: b.out, at: X_GILL_S + 95, rate: 40 },
];

function xray(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const WHOLE: Look = { x: 565, y: 770, zoom: 1.5 };
  const BELLY: Look = { x: 470, y: 800, zoom: 2.7 };
  const HEAD: Look = { x: 385, y: 800, zoom: 3.3 };
  const GAP: Look = { x: 360, y: 835, zoom: 3.7 };
  const v = mixLook(mixLook(mixLook(mixLook(WHOLE, { ...WHOLE, zoom: 1.62 }, ramp(t, b.xray, b.next)), BELLY, ramp(t, b.was - 0.15, b.stomach)), HEAD, ramp(t, b.backing, b.throat + 0.4)), GAP, ramp(t, b.found, b.gills + 0.2));
  const drama = ramp(t, b.backing - 0.1, b.backing + 0.4);
  const tail = t < b.stomach + 0.3 ? X_EEL_LEN : curveAt(tailClock(b), t).at;
  drawXrayWide(ctx, v, { tail, eel: ramp(t, b.was - 0.1, b.was + 0.5), drama, gap: window01(t, b.found - 0.1, b.out + 1, 0.2), wriggle: drama }, t);
  const word = (text: string, x: number, y: number, size: number, at: number, until: number, colour = '#ffffff', rot = -0.02): void => big(ctx, text, x, y, size, colour, 1 - ramp(t, until - 0.18, until), rot, 1400, pop(t, at));
  word('IN THE STOMACH', 1110, 930, 116, b.stomach - 0.35, b.backing - 0.05);
  word('BACKING UP!', 1110, 940, 150, b.backing, b.tail - 0.02, YELLOW);
  word('TAIL FIRST', 1110, 940, 130, b.tail, b.feeling - 0.1);
  for (const [k, at] of [b.feeling, b.feeling + 0.45, b.gap].entries()) {
    const p = onScreen(v, pathPoint(X_THROAT_S));
    big(ctx, '?', p.x - 210 + k * 130, p.y - 170 - (k % 2) * 60, 150, YELLOW, 1 - ramp(t, b.found - 0.15, b.found), (k - 1) * 0.15, 400, pop(t, at));
  }
  word('THE GILLS!', 1110, 930, 190, b.gills - 0.03, b.out + 0.2, YELLOW, -0.04);
}

/** Back in colour: tail, body… pop, the head. */
function slidesOut(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const LEN = 700;
  const eelOut = curveAt([{ t: b.out - 0.15, at: 60, rate: 120 }, { t: b.body, at: 330, rate: 150 }, { t: b.popAt - 0.1, at: LEN - 60, rate: 60 }, { t: b.popAt + 0.12, at: LEN + 120, rate: 700 }, { t: b.thirtyTwo, at: LEN + 700, rate: 500 }], t).at;
  const v = mixLook({ x: 760, y: 900, zoom: 1.34 }, { x: 740, y: 930, zoom: 1.06 }, ramp(t, b.out, b.popAt + 0.2));
  const shocked = ramp(t, b.popAt - 0.1, b.popAt + 0.1);
  drawRiverWide(ctx, v, { ...CALM, eelOut, pupil: lerp(0.6, 0.3, shocked), look: 1, open: 0.1 * shocked }, t);
  const flash = window01(t, b.popAt - 0.03, b.popAt + 0.35, 0.05);
  const gill = onScreen(v, { x: 803, y: 915 });
  if (flash > 0) {
    const g = ctx.createRadialGradient(gill.x, gill.y, 0, gill.x, gill.y, 420);
    g.addColorStop(0, `rgba(255,248,200,${0.9 * flash})`);
    g.addColorStop(1, 'rgba(255,248,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(gill.x - 420, gill.y - 420, 840, 840);
  }
  const part = (text: string, x: number, at: number, until: number): void => big(ctx, text, x, 940, 160, '#ffffff', 1 - ramp(t, until - 0.15, until), -0.02, 900, pop(t, at));
  part('TAIL…', 700, b.out + 0.5, b.body - 0.05);
  part('BODY…', 760, b.body, b.popAt - 0.05);
  big(ctx, 'POP!', 1260, 210, 230, YELLOW, 1, 0.05, 900, pop(t, b.popAt));
}

/** Thirty-two went in: a shoal of eels. Nine swim off, gold. */
function counted(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  drawRiverWater(ctx, t);
  ctx.fillStyle = 'rgba(8,24,44,0.55)';
  ctx.fillRect(0, 0, W, H);
  drawSilt(ctx, t);
  const lucky = ramp(t, b.nine, b.nine + 0.3);
  const go = clamp01((t - b.way) / 0.9) ** 2;
  let n = 0;
  for (let i = 0; i < 32; i++) {
    const col = i % 8;
    const row = Math.floor(i / 8);
    const wins = [3, 5, 8, 14, 17, 20, 26, 28, 31].includes(i);
    const shown = pop(t, b.thirtyTwo - 0.32 + i * 0.014, 0.18);
    if (shown <= 0) continue;
    const at = wins ? lucky * (t > b.nine + n * 0.03 ? 1 : 0) : 0;
    if (wins) n++;
    const x = 500 + col * 182 + (row % 2) * 40 + (wins ? go * 1700 : 0);
    ctx.save();
    ctx.globalAlpha = Math.min(1, shown);
    swimmingEel(ctx, x + 30, 335 + row * 135 + 6 * Math.sin(t * 2 + i), 172 * shown * (1 + 0.1 * at), 16 * (1 + 0.3 * at), 1, t + i * 0.7, at, wins ? 0 : lucky);
    ctx.restore();
    if (at > 0) sparkle(ctx, x + 40, 300 + row * 135, 22 * lucky, 1 - go);
  }
  big(ctx, '32 SWALLOWED', 1110, 160, 150, '#ffffff', 1, -0.01, 1300, pop(t, b.thirtyTwo + 0.1));
  big(ctx, '9 GOT OUT', 1110, 930, 190, YELLOW, 1, -0.02, 1300, pop(t, b.nine));
}

/** The fish just sits there. An empty plate. There goes lunch. */
function lunchless(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const close = ramp(t, b.sat, b.looking);
  const back = ramp(t, b.because - 0.2, b.because + 0.4);
  const v = mixLook(mixLook({ x: 560, y: 800, zoom: 1.1 }, { x: 500, y: 740, zoom: 1.55 }, close), { x: 560, y: 830, zoom: 1.02 }, back);
  const blink = [b.sat + 0.9, b.looking + 0.5, b.stolen + 0.3, b.had + 0.2].some((at) => t > at && t < at + 0.13);
  const track = ramp(t, b.because, b.lunch + 0.4);
  drawRiverWide(ctx, v, { ...CALM, pupil: 0.42, look: lerp(-0.1, -1, back) + 1.5 * back * track * 0.6, lid: blink ? 1.4 : 0.28 + 0.12 * Math.sin(t) }, t);
  const plate = pop(t, b.looking + 0.1, 0.35) * (1 - ramp(t, b.because - 0.2, b.because + 0.1));
  if (plate > 0) drawThought(ctx, 1510, 385, plate * 0.85, ramp(t, b.stolen, b.stolen + 0.35), t);
  if (t > b.because - 0.1) {
    const u = (t - b.because) / 3.2;
    swimmingEel(ctx, lerp(2050, 700, u), 860 - 40 * Math.sin(u * 5), 820, 36, -1, t);
    big(ctx, 'LUNCH', lerp(2050, 700, u) + 330, 720 - 40 * Math.sin(u * 5), 110, YELLOW, 1, 0.03, 700, pop(t, b.it));
  }
}

/** What it's thinking: a plate with an eel on it, and then without. */
function drawThought(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, stolen: number, t: number): void {
  const boil = Math.floor(t * 8) % 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  for (const [dx, dy, r] of [[-430, 210, 20], [-370, 150, 34]] as const) washed(ctx, oval(dx, dy, r, r * 0.9), [[0, '#ffffff'], [1, '#dfe6e2']], 4.5, boil);
  const puffs = [[0, 0, 330, 185], [-220, 40, 130, 110], [220, 50, 140, 115], [-110, -110, 170, 110], [120, -105, 180, 110]] as const;
  for (const [dx, dy, rx, ry] of puffs) washed(ctx, oval(dx, dy, rx + 5, ry + 5, 0, 40), [[0, '#ffffff'], [1, '#d5dfdc']], 6, boil);
  for (const [dx, dy, rx, ry] of puffs) {
    ctx.fillStyle = '#fbfcf8';
    ctx.beginPath();
    ctx.ellipse(dx, dy, rx - 4, ry - 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  washed(ctx, oval(0, 36, 230, 78, 0, 44), [[0, '#ffffff'], [0.6, '#cfe0ea'], [1, '#8fa9ba']], 5, boil);
  washed(ctx, oval(0, 30, 160, 48, 0, 44), [[0, '#bcd2df'], [1, '#f2f8fa']], 3.5, boil);
  if (stolen < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - stolen;
    swimmingEel(ctx, 120 + 400 * stolen, 4 - 160 * stolen, 250, 20, 1, 2);
    ctx.restore();
  } else big(ctx, '?', 0, 14, 130, '#ff5b4d', 1, 0, 300, 1 + 0.06 * Math.sin(t * 6));
  ctx.restore();
}

export const sounds = (c: SceneClock): readonly SceneSound[] => {
  const b = beats(c);
  return [
    { sfx: 'lunge', at: b.goes - 0.1, gain: 0.12 }, { sfx: 'rustle', at: b.young, gain: 0.1 }, { sfx: 'spotted', at: b.sleeper, gain: 0.12 }, { sfx: 'suck', at: b.gulp - 0.2, gain: 0.2 }, { sfx: 'eatBig', at: b.gulp + 0.35, gain: 0.26 },
    { sfx: 'burp', at: b.gone + 0.35, gain: 0.12 }, { sfx: 'click', at: b.year, gain: 0.14 }, { sfx: 'zap', at: b.xray - 0.2, gain: 0.16 }, { sfx: 'dash', at: b.backing, gain: 0.14 }, { sfx: 'click', at: b.feeling + 0.1, gain: 0.12 },
    { sfx: 'click', at: b.feeling + 0.5, gain: 0.12 }, { sfx: 'click', at: b.gap, gain: 0.12 }, { sfx: 'powerup', at: b.gills, gain: 0.18 }, { sfx: 'rustle', at: b.out + 0.2, gain: 0.12 }, { sfx: 'free', at: b.popAt, gain: 0.24 },
    { sfx: 'frenzy', at: b.nine, gain: 0.12 }, { sfx: 'dash', at: b.way, gain: 0.14 }, { sfx: 'drop', at: b.looking + 0.1, gain: 0.12 }, { sfx: 'lose', at: b.stolen + 0.2, gain: 0.1 }, { sfx: 'splash', at: b.because, gain: 0.1 },
  ];
};
