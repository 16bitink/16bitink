import type { Pt } from '../../../src/art/pen';
import { BOIL_FRAMES } from '../../../src/art/textures';
import { blob } from '../alvin/art/draw';
import { drawResearcher } from '../monkseal/art/researcher';
import { smoothPath } from '../monkseal/paths';
import { VIDEO, lerp } from '../short';
import { drawElectricEel } from './art/eel';
import { bolt, crackle, rings, splash, waterline } from './art/fx';
import { drawSilhouette, type Silhouette } from './art/horseHerd';
import { columnX, drawPaintedHorse, FORELEGS, type HorseArt, type PaintedHorse } from './art/paintedHorse';
import { drawPlains, nearBank } from './art/land';
import { drawExplorer, drawFisherman } from './art/people';
import { camera, oldBook, strawHat, tankBack, tankFront, target } from './art/props';
import {
  attackAt, boilAt, CHIN, cycle, DROWNED_AT, EEL_W, explorerAt, HOOK_ART, HOOK_WATER, hookAt, hookEel, labAt, LEAPING_AT, PLATE, SHOCKS, taleAt, TANK, TWO_AT, wrap,
} from './story';

/** The short's scenes, each drawn whole at time t (story.ts has the choreography). */

const boilOf = (t: number): number => boilAt(t) % BOIL_FRAMES;

/** Clips everything after it to above a water line (the pool is opaque mud). */
function above(ctx: CanvasRenderingContext2D, y: number): void {
  ctx.beginPath();
  ctx.rect(-2000, -2000, 5000, y + 2000);
  ctx.clip();
}

/** The herd on the far shore: horses and mules, small, in silhouette. */
const HERD: readonly Omit<Silhouette, 'y' | 'colour' | 'rim'>[] = [
  { x: 60, scale: 0.36, face: 1, low: 0.2 }, { x: 150, scale: 0.3, face: -1, mule: true }, { x: 250, scale: 0.4, face: 1, low: 0.8 }, { x: 360, scale: 0.33, face: 1, mule: true, low: 0.3 },
  { x: 470, scale: 0.38, face: -1 }, { x: 590, scale: 0.3, face: 1, low: 1 }, { x: 700, scale: 0.36, face: 1, mule: true }, { x: 820, scale: 0.32, face: -1, low: 0.6 },
  { x: 930, scale: 0.38, face: 1 }, { x: 1030, scale: 0.34, face: -1, mule: true, low: 0.2 },
];

function herd(ctx: CanvasRenderingContext2D, y: number, colour: string, rim: string | undefined, low = 0, t = 0): void {
  HERD.forEach((h, i) => drawSilhouette(ctx, { ...h, y: y + (i % 3) * 8, colour, rim, low: Math.max(h.low ?? 0, low), walk: t * 0.6 + i }));
}

/** A rearing eel's spine, frame 1's shape moved to a chin at `chin` and scaled; `rise` 0 lays it low, head just over the water. */
function eelAt(chin: Pt, s: number, water: number, rise: number, sway: number): Pt[] {
  return hookEel(sway).map((p) => {
    const up = { x: chin.x + (p.x - CHIN.x) * s, y: chin.y + (p.y - CHIN.y) * s };
    const low = { x: up.x - (1 - rise) * 40 * s, y: water - 26 * s + (p.y - CHIN.y) * s * 0.3 };
    return { x: lerp(low.x, up.x, rise), y: lerp(low.y, up.y, rise) };
  });
}

/** The arcs round a chin on a leg: a burst, bolts up the leg and down into the water. */
function shock(ctx: CanvasRenderingContext2D, chin: Pt, s: number, water: number, power: number, seed: number): void {
  if (power <= 0.02) return;
  crackle(ctx, chin, 120 * s, seed, power);
  bolt(ctx, chin, { x: chin.x + 26 * s, y: chin.y - 130 * s }, seed + 1, power, s);
  bolt(ctx, chin, { x: chin.x + 50 * s, y: water - 4 }, seed + 2, power * 0.8, s);
  bolt(ctx, { x: chin.x - 140 * s, y: chin.y - 30 * s }, { x: chin.x - 260 * s, y: water - 6 }, seed + 3, power * 0.6, s * 0.8);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  blob(ctx, chin.x, chin.y, 260 * s, 200 * s, 0, '255,200,90', 0.22 * power);
  ctx.restore();
}

/** A small eel head and neck breaking the surface, rising at a target, for the extra eels at "EELS". */
function smallEel(ctx: CanvasRenderingContext2D, chin: Pt, s: number, water: number, up: number, power: number, seed: number, t: number): void {
  if (up <= 0.01) return;
  const spine = eelAt(chin, s, water, up, cycle(t, 9));
  ctx.save();
  above(ctx, water);
  drawElectricEel(ctx, spine, { width: EEL_W * s, belly: -1, ink: 2, cut: true });
  ctx.restore();
  waterline(ctx, spine[spine.length - 1]!.x, water, 150 * s, '#f4c690', 0.9);
  shock(ctx, chin, s, water, power, seed);
}

// ---------------------------------------------------------------- frame 1

export function drawHook(ctx: CanvasRenderingContext2D, t: number, horses: HorseArt): void {
  const h = hookAt(t);
  ctx.save();
  ctx.translate(CHIN.x, CHIN.y);
  ctx.scale(h.zoom, h.zoom);
  ctx.translate(-CHIN.x, -CHIN.y);
  drawPlains(ctx, { shore: 760, light: 1, t: wrap(t), sunX: 250 });
  herd(ctx, 784, '#3a2638', '#f6b080');
  // Two more of the herd nearer, standing in the water.
  for (const [x, y, s, mule] of [[120, 880, 0.46, true], [300, 860, 0.4, false]] as const) {
    ctx.save();
    above(ctx, y - 26 * s);
    drawSilhouette(ctx, { x, y, scale: s, face: 1, mule, colour: '#3a2430', rim: '#f6b080' });
    ctx.restore();
    waterline(ctx, x + 30 * s, y - 26 * s, 280 * s, '#f4c690', 0.7);
  }
  // More eels at "EELS": heads up at the near horses' legs.
  smallEel(ctx, { x: 178, y: 846 }, 0.32, 857, h.more, h.more * h.zap, h.seed + 40, t);
  smallEel(ctx, { x: 150, y: 1060 }, 0.5, 1120, h.more, h.more * h.zap, h.seed + 60, t);
  // The horse, knee-deep in the pool, head flung up, shaking with the current and tipping back off its forelegs.
  const horse: PaintedHorse = {
    coat: 'bay', leg: HOOK_ART.leg, water: HOOK_WATER, scale: HOOK_ART.scale, shock: true, dusk: 0.6,
    tip: 0.012 * h.startle, dx: 2.5 * h.zap * cycle(t, 157), dy: 2 * h.zap * cycle(t, 131, 1),
  };
  ctx.save();
  above(ctx, HOOK_WATER);
  drawPaintedHorse(ctx, horses, horse);
  ctx.restore();
  // Its forelegs' wet rings and dark reflections.
  for (const x of FORELEGS.bay.map((c) => columnX(horse, c))) {
    blob(ctx, x, HOOK_WATER + 70, 70, 90, 0, '30,14,6', 0.5);
    waterline(ctx, x, HOOK_WATER, 130, '#f4c690', 0.9);
  }
  // The eel: rearing up out of the mud, its chin on the near foreleg.
  ctx.save();
  above(ctx, HOOK_WATER + 4);
  drawElectricEel(ctx, h.eel, { width: EEL_W, belly: -1, ink: 3, cut: true, charge: h.zap * 0.6 });
  ctx.restore();
  blob(ctx, 244, HOOK_WATER + 80, 110, 90, 0, '30,14,6', 0.5);
  waterline(ctx, 244, HOOK_WATER, 250, '#f4c690', 1);
  rings(ctx, 244, HOOK_WATER + 10, 300, wrap(t), '#f0c08a', 0.5);
  // Its tail's coils breaking the surface nearer us.
  ctx.save();
  above(ctx, 1272);
  drawElectricEel(ctx, smoothPath([{ x: 160, y: 1320 }, { x: 110, y: 1252 }, { x: 30, y: 1246 }, { x: -40, y: 1310 }], 8), { width: EEL_W * 0.85, belly: -1, ink: 3, cut: true, headless: true });
  ctx.restore();
  waterline(ctx, 60, 1272, 260, '#f4c690', 0.8);
  shock(ctx, CHIN, 1, HOOK_WATER, h.zap, h.seed);
  ctx.restore();
}

// ---------------------------------------------------------------- 1800

export function drawExplorerScene(ctx: CanvasRenderingContext2D, t: number): void {
  const e = explorerAt(t);
  const u = wrap(t);
  const boil = boilOf(t);
  drawPlains(ctx, { shore: 800, light: 0.72, t: u, sunX: 860, pan: -u * 6 });
  herd(ctx, 822, '#33243a', undefined, 0.4, u);
  // Fishermen at the pool's far edge, waving reeds over the water.
  if (e.fishermen > 0) {
    // They stand up from behind the bank's edge.
    ctx.save();
    above(ctx, 852);
    for (const [x, s, f, ph] of [[560, 0.62, 1, 0], [720, 0.7, 1, 1.7], [890, 0.6, -1, 3.1]] as const) {
      drawFisherman(ctx, x, 850 + (1 - e.fishermen) * 130 * s, s, e.wave + 0.3 * Math.sin(u * 6 + ph), f, '#2a1c26', boil);
    }
    ctx.restore();
  }
  // The horses driven in from the right, wading deeper as they come.
  for (const [k, y0, s] of [[0, 980, 0.62], [1, 1030, 0.72], [2, 960, 0.5], [3, 1090, 0.8]] as const) {
    const go = Math.max(0, Math.min(1, e.drive * 1.3 - k * 0.1));
    const x = lerp(1180 + k * 70, 640 + k * 90, go);
    const y = y0 + go * 20;
    const sink = 30 + go * 60;
    ctx.save();
    above(ctx, y - sink * s);
    drawSilhouette(ctx, { x, y, scale: s, face: 1, mule: k === 2, walk: u * 7 + k, colour: '#3c2630', rim: '#f2a878' });
    ctx.restore();
    if (go > 0.05) waterline(ctx, x + 20 * s, y - sink * s, 300 * s, '#e8b884', 0.8);
  }
  // The eels' backs breaking the muddy surface.
  if (e.backs > 0) {
    for (const [x, y, s] of [[430, 1150, 0.5], [760, 1180, 0.45]] as const) {
      ctx.save();
      ctx.globalAlpha = e.backs;
      above(ctx, y);
      const r = 140 * s * (0.5 + 0.5 * e.backs);
      drawElectricEel(ctx, smoothPath([{ x: x + r, y: y + 30 }, { x: x + r * 0.4, y: y - 40 * s }, { x: x - r * 0.4, y: y - 40 * s }, { x: x - r, y: y + 30 }], 8), { width: EEL_W * s, belly: -1, ink: 2, cut: true, headless: true });
      ctx.restore();
      waterline(ctx, x, y, 320 * s, '#e8b884', e.backs);
    }
  }
  // The explorer on the near bank, writing as he watches.
  drawExplorer(ctx, { x: lerp(-260, 250, e.explorer), y: 760, scale: 1.55, turn: 0.65, mood: e.drive > 0.2 ? 'oh' : 'smile', blink: e.blink, write: e.write, boil });
  nearBank(ctx, 560, 1240, '#2c2a1c', '#5a5030');
  // 1800: the whole picture warmed to an old print's sepia, the corners darkened.
  ctx.save();
  ctx.globalCompositeOperation = 'color';
  ctx.fillStyle = 'rgba(150,100,50,0.42)';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.restore();
  const v = ctx.createRadialGradient(540, 860, 300, 540, 860, 1150);
  v.addColorStop(0, 'rgba(30,16,8,0)');
  v.addColorStop(1, 'rgba(30,16,8,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}

// ---------------------------------------------------------------- the attack

export function drawAttack(ctx: CanvasRenderingContext2D, t: number, horses: HorseArt): void {
  const a = attackAt(t);
  const u = wrap(t);
  drawPlains(ctx, { shore: 690, light: 0.85, t: u, sunX: 520 });
  herd(ctx, 712, '#3a2638', '#f6b080');
  const sway = cycle(t, 9);
  // The far horse (a chestnut) faces the near one, mirrored, its hindquarters off the left edge.
  // Still and staring while the eels' heads wait; startled, heads flung up, from "ATTACKED", jolting at each shock.
  const shocked = a.rise > 0.5;
  const pair = [
    { chin: { x: 374, y: 931 }, scale: 1.05, eel: 0.627, coat: 'chestnut' as const, water: 1018, flip: true },
    { chin: { x: 862, y: 1058 }, scale: 1.45, eel: 0.874, coat: 'bay' as const, water: 1182, flip: false },
  ];
  pair.forEach((hh, i) => {
    ctx.save();
    if (hh.flip) {
      ctx.translate(2 * hh.chin.x, 0);
      ctx.scale(-1, 1);
    }
    const chin = hh.chin;
    const s = hh.eel;
    const jolt = a.zap * a.rise;
    const horse: PaintedHorse = {
      coat: hh.coat, leg: chin.x, water: hh.water, scale: hh.scale, shock: shocked, dusk: 0.5,
      tip: 0.04 * jolt, dx: 4 * jolt * Math.sin(u * 90 + i * 2), dy: 3 * jolt * Math.sin(u * 77 + i),
    };
    ctx.save();
    above(ctx, hh.water);
    drawPaintedHorse(ctx, horses, horse);
    ctx.restore();
    for (const x of FORELEGS[hh.coat].map((c) => columnX(horse, c))) waterline(ctx, x, hh.water, 80 * hh.scale, '#f4c690', 0.9);
    const spine = eelAt(chin, s, hh.water, a.rise, sway + i);
    ctx.save();
    above(ctx, hh.water + 4);
    drawElectricEel(ctx, spine, { width: EEL_W * s, belly: -1, ink: 2.6, cut: true, charge: a.zap * 0.6 });
    ctx.restore();
    const out = spine.find((p) => p.y > hh.water) ?? spine[spine.length - 1]!;
    waterline(ctx, out.x, hh.water, 190 * s, '#f4c690', 1);
    splash(ctx, out.x, hh.water, 160 * s, u - SHOCKS[i]!, 7 + i, '#f2d2a0');
    shock(ctx, chin, s, hh.water, a.zap * a.rise, a.seed + i * 11);
    ctx.restore();
  });
  // The flash of each shock over everything.
  if (a.zap > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255,236,170,${0.16 * a.zap * a.rise})`;
    ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- two horses drowned

export function drawDrowned(ctx: CanvasRenderingContext2D, t: number): void {
  const u = wrap(t);
  drawPlains(ctx, { shore: 760, light: 0, t: u, sunX: 540 });
  herd(ctx, 784, '#14141e', undefined, 1);
  // The rest of the herd on the far bank, heads low.
  for (const [x, sc, f] of [[250, 0.62, 1], [820, 0.7, -1], [930, 0.56, -1]] as const) drawSilhouette(ctx, { x, y: 840, scale: sc, face: f, low: 0.85, colour: '#101018', rim: '#5a6080' });
  rings(ctx, 470, 1060, 380, u - TWO_AT + 0.4, '#a6aac0', 0.7);
  rings(ctx, 760, 1150, 300, u - TWO_AT + 1.1, '#a6aac0', 0.55);
  strawHat(ctx, 560, 1070 + Math.sin(u * 2.4) * 6, 1.1, 0.12 + Math.sin(u * 1.7) * 0.05, 0.45);
  // The light draining out as it is said.
  const dark = 0.25 + 0.2 * Math.min(1, Math.max(0, (u - DROWNED_AT) / 0.6));
  const g = ctx.createRadialGradient(540, 1000, 200, 540, 1000, 1100);
  g.addColorStop(0, 'rgba(8,8,20,0)');
  g.addColorStop(1, `rgba(8,8,20,${dark + 0.3})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}

// ---------------------------------------------------------------- the tall tale

export function drawTale(ctx: CanvasRenderingContext2D, t: number): void {
  const k = taleAt(t);
  const g = ctx.createLinearGradient(0, 0, 0, VIDEO.height);
  g.addColorStop(0, '#2a1a12');
  g.addColorStop(0.5, '#4a2c1a');
  g.addColorStop(1, '#22140c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = `rgba(20,10,4,${0.25 + 0.1 * (i % 2)})`;
    ctx.fillRect(0, 520 + i * 160, VIDEO.width, 4);
  }
  blob(ctx, 540, 820, 700, 560, 0, '255,200,120', 0.35);
  oldBook(ctx, 540, 880, 1.05, k.riffle, k.stamp, boilOf(t));
}

// ---------------------------------------------------------------- the lab

export function drawLab(ctx: CanvasRenderingContext2D, t: number): void {
  const l = labAt(t);
  const u = wrap(t);
  const g = ctx.createLinearGradient(0, 0, 0, VIDEO.height);
  g.addColorStop(0, '#9fb2ba');
  g.addColorStop(0.6, '#c9d6da');
  g.addColorStop(1, '#5a6a70');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  for (let x = 0; x < VIDEO.width; x += 120) {
    ctx.fillStyle = 'rgba(60,80,90,0.12)';
    ctx.fillRect(x, 0, 3, VIDEO.height);
  }
  drawResearcher(ctx, { x: 190, y: 600, scale: 0.72, skin: '#d8a07c', hair: '#3a2a20', shirt: '#e8eef0', cap: '#2f5f7a', style: 'beard', turn: 0.7, mood: l.leap > 0.5 ? 'oh' : 'smile', blink: 0 });
  camera(ctx, 940, 600, 0.8, l.rec, u);
  tankBack(ctx, TANK);
  const face = target(ctx, PLATE.x, PLATE.y, 1);
  drawElectricEel(ctx, l.eel, { width: 88, belly: -1, ink: 2.4, charge: l.zap * 0.5 });
  // The tank's water over the part of the eel still in it.
  ctx.fillStyle = 'rgba(110,170,186,0.3)';
  ctx.fillRect(TANK.cx - TANK.w / 2, TANK.water, TANK.w, TANK.floor - TANK.water);
  splash(ctx, 556, TANK.water, 140, u - LEAPING_AT, 3, '#e6f6fa');
  tankFront(ctx, TANK, u);
  if (l.leap > 0.6) {
    shock(ctx, l.eel[0]!, 0.7, TANK.water, l.zap, l.seed);
    bolt(ctx, face, { x: PLATE.x + 32, y: PLATE.y - 420 }, l.seed + 5, l.zap * 0.8, 0.8);
  }
}
