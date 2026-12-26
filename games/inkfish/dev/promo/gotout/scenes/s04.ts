import type { Pt } from '../../../../src/art/pen';
import { cubic, fillShape, seeded, within } from '../../pelican/art/ink';
import { dab, softLine } from '../../seal/art/paint';
import { clamp01, lerp, ramp, smooth } from '../../short';
import { drawFront, TOAD_FRONT } from '../art/frontFace';
import { clock, CREAM, flask, impact, popIn, puffs, rays, shout } from '../art/gags';
import { drawInside, floorY, signpost } from '../art/inside';
import { forest, lookAt, mixPan, through } from '../art/places';
import { bugPoint, drawBug, NOZZLE, type BugPose } from '../art/sideBeetle';
import { drawToad, toadPoint } from '../art/toad';
import { boilOf, oval, pinned, washed } from '../art/wash';
import { H, W, type DrawScene, type SceneClock, type SceneSound } from '../contract';

/**
 * Level 3, the stomach: a Japanese toad swallows a bombardier beetle, sits
 * there, makes THE FACE, and up it comes, alive (Sugiura & Sato 2018).
 */

const GROUND = 790;

const beats = (c: SceneClock) => ({
  gills: c.at('No gills') - 0.1,
  toad: c.at('because') - 0.1,
  lunch: c.at('And the lunch') - 0.1,
  mix: c.at('This beetle') - 0.1,
  fire: c.at('fires'),
  hot: c.at('boiling'),
  eat: c.at('The toad') - 0.12,
  gulp: c.at('swallows'),
  fine: c.at("Everything's") - 0.12,
  minute: c.at('A minute'),
  ten: c.at('Ten'),
  face: c.at('and then the toad') - 0.05,
  know: c.at('You know'),
  up: c.at('Up comes') - 0.1,
  alive: c.at('ALIVE'),
  jury: c.at('Forty-three') - 0.12,
  slow: c.at('The slowest') - 0.12,
  hour: c.at('an hour'),
  mind: c.at('change its mind'),
  live: c.at('And one of those') - 0.12,
  year: c.at('another year'),
});
type Beats = ReturnType<typeof beats>;

const shake = (t: number, amt: number): Pt => ({ x: amt * Math.sin(t * 71), y: amt * Math.cos(t * 83) });

// ---------------------------------------------------------------- the shots

function bottom(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const u = smooth(t / b.toad);
  drawInside(ctx, { camX: lerp(700, 1330, u), camY: lerp(260, 590, smooth(t / 2.2)), z: lerp(0.82, 1.22, u), t, boil: boilOf(t), light: 1, signs: false }, () => {
    signpost(ctx, 1040, floorY(1040), 'STOMACH', boilOf(t), false, 1.5);
    // Already sitting there, arms folded, foot tapping: somebody read the signs.
    const no = ramp(t, b.gills + 0.35, b.gills + 0.5);
    const x = 1345;
    drawBug(ctx, 'bombardier', { x, y: floorY(x) - 2, k: 3.7, a: -0.35 + 0.05 * Math.sin(t * 10) * no * (1 - ramp(t, b.gills + 1, b.gills + 1.2)), sulk: 1, step: Math.PI / 2 + 1.2 * Math.sin(t * 14), stride: 0.35, mood: 0.35 + 0.4 * no, blink: 0.28, t, boil: boilOf(t) });
    const k = popIn(t, b.gills + 0.2);
    if (k > 0) signpost(ctx, 1690, floorY(1690), 'GILLS: NONE', boilOf(t), false, 1.65 * k);
  });
}

function hunter(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.toad;
  const d = b.lunch - b.toad;
  const boil = boilOf(t);
  const cam = mixPan(lookAt(1010, 560, 1.05), lookAt(1330, 470, 1.75), smooth(s / d));
  forest(ctx, cam);
  through(ctx, cam, () => drawToad(ctx, { x: 1000, y: GROUND + 40, k: 3.5, face: 1, look: 0.5, blink: ramp(s, 0.8, 0.88) * (1 - ramp(s, 0.95, 1.05)), breath: Math.sin(t * 7), boil }));
  shout(ctx, 'A TOAD', 720, 170, 150, t, b.lunch - 0.72);
}

function lunch(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.lunch;
  const boil = boilOf(t);
  const cam = mixPan(lookAt(1180, 580, 1.15), lookAt(1230, 610, 1.35), smooth(s / 2.6));
  forest(ctx, cam);
  through(ctx, cam, () => {
    drawToad(ctx, { x: 640, y: GROUND + 10, k: 3.1, face: 1, look: 0.9, breath: Math.sin(t * 7), boil });
    const x = 1960 - 480 * smooth(s / 1.9);
    drawBug(ctx, 'bombardier', { x, y: GROUND + 60, k: 4.4, face: -1, step: x / 34, stride: 1 - ramp(s, 1.7, 1.95), t, boil });
  });
  shout(ctx, 'BOMBARDIER BEETLE', 1420, 130, 100, t, b.lunch + 1.15);
}

/** The jet: a cone of steam and hot drops from `n`, blowing right. */
function jet(ctx: CanvasRenderingContext2D, n: Pt, t: number, on: number): void {
  if (on <= 0) return;
  const rng = seeded(4);
  for (const [w, c, a] of [[330, '255,226,170', 0.85], [230, '255,160,60', 0.85], [110, '255,255,236', 1]] as const) {
    ctx.save();
    ctx.globalAlpha = a * on;
    const g = ctx.createLinearGradient(n.x, 0, n.x + 900, 0);
    g.addColorStop(0, `rgba(${c},1)`);
    g.addColorStop(1, `rgba(${c},0.2)`);
    const wob = Math.sin(t * 46) * 14;
    fillShape(ctx, [n, ...cubic(n, { x: n.x + 180, y: n.y - w * 0.3 }, { x: n.x + 500, y: n.y - w + wob }, { x: n.x + 900 * on, y: n.y - w * 1.15 }), ...cubic({ x: n.x + 900 * on, y: n.y + w * 0.9 }, { x: n.x + 500, y: n.y + w * 0.8 + wob }, { x: n.x + 180, y: n.y + w * 0.3 }, n)], g, a * on);
    ctx.restore();
  }
  for (let i = 0; i < 46; i++) {
    const u = (rng() + t * (1.8 + rng())) % 1;
    const y = n.y + (rng() - 0.5) * 400 * u;
    const r = 6 + rng() * 24 * u;
    const p = oval(n.x + u * 860, y, r * 1.3, r, 0, 14);
    washed(ctx, p, [[0, CREAM], [1, i % 3 ? '#ffd38a' : '#f59a3c']], 2.2, 0);
  }
}

function chemistry(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const boil = boilOf(t);
  const on = ramp(t, b.fire, b.fire + 0.12);
  const build = ramp(t, b.mix + 0.5, b.fire) * (1 - on);
  const j = shake(t, 3 * build + 11 * on);
  const cam = lookAt(1110 + 160 * on, 560, lerp(1.25, 1.55, ramp(t, b.mix, b.fire)) - 0.45 * on);
  forest(ctx, cam, 0.15);
  dab(ctx, 1100, 560, 900, '255,170,70', 0.25 + 0.35 * on);
  const bug: BugPose = { x: 860 - 130 * on + j.x, y: 850 + j.y, k: 9.2 - 0.9 * on, face: -1, a: 0.05 * on, mood: 0.35 + 0.65 * on, t, boil };
  jet(ctx, bugPoint(bug, NOZZLE), t, on);
  drawBug(ctx, 'bombardier', bug);
  // The cutaway: two flasks in its belly, tipping into one.
  const w = popIn(t, b.mix + 0.45) * (1 - on);
  if (w > 0) {
    const m = bugPoint(bug, { x: -20, y: -30 });
    ctx.save();
    ctx.translate(m.x + 40, m.y - 120);
    ctx.scale(w * 1.15, w * 1.15);
    washed(ctx, oval(0, 0, 262, 196, 0, 44), [[0, '#ffe6b0'], [1, '#f0a050']], 6, boil);
    const lean = ramp(t, b.mix + 1.2, b.mix + 1.7) * 0.55;
    flask(ctx, -118, 24, 78, '#e8483c', 'A', t, boil, lean);
    flask(ctx, 118, 24, 78, '#3c9ae8', 'B', t + 0.4, boil, -lean);
    const mixed = ramp(t, b.mix + 1.5, b.mix + 2);
    for (let i = 0; i < 9; i++) {
      const u = (t * 1.6 + i / 9) % 1;
      fillShape(ctx, oval(Math.sin(i * 3) * 34, 60 - u * 170, 15 * (1 - u) + 4, 15 * (1 - u) + 4, 0, 12), i % 2 ? '#c04ad0' : '#ffd23c', mixed * (1 - u));
    }
    ctx.restore();
  }
  impact(ctx, 1500, 640, 220, (t - b.fire) / 0.35);
  shout(ctx, 'BOILING HOT!', 1070, 160, 170, t, b.hot, 1e9, '#ff6a3c');
  shout(ctx, '212°F · 100°C', 1070, 300, 84, t, b.hot + 0.45, 1e9, CREAM, -0.03);
}

function eat(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const boil = boilOf(t);
  const hit = b.gulp - 0.28;
  const out = ramp(t, hit - 0.14, hit);
  const back = ramp(t, hit + 0.02, hit + 0.18);
  const gape = ramp(t, hit - 0.2, hit - 0.08) * (1 - ramp(t, hit + 0.14, hit + 0.26));
  const cam = mixPan(lookAt(1090, 600, 1.2), lookAt(1160, 560, 1.55), smooth((t - b.eat) / 1.4));
  forest(ctx, cam);
  through(ctx, cam, () => {
    const toad = { x: 760, y: GROUND + 20, k: 3.3, face: 1 as const };
    const reach = out * (1 - back);
    const tip = { x: lerp(124, 262, reach), y: lerp(-76, -36, reach) };
    const bug = back > 0 ? toadPoint(toad, { x: tip.x - 8, y: tip.y + 14 }) : { x: toad.x + 262 * toad.k, y: GROUND + 40 };
    const held = (): void => {
      if (back < 1) drawBug(ctx, 'bombardier', { ...bug, k: 3.6 * (1 - 0.35 * back) / 1, face: -1, flail: out, t, boil });
    };
    drawToad(ctx, {
      ...toad, gape, tongue: gape > 0.05 ? tip : undefined, press: Math.sin(Math.PI * clamp01((t - hit - 0.26) / 0.5)), gulp: clamp01((t - hit - 0.24) / 0.55), look: 0.6, boil,
    }, back > 0 ? undefined : pinned(ctx, held));
    if (back > 0 && back < 1) held();
  });
  shout(ctx, 'GULP!', 1500, 230, 190, t, hit + 0.26);
}

function fine(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const boil = boilOf(t);
  const ten = ramp(t, b.ten, b.ten + 0.35);
  const cam = mixPan(lookAt(1010, 560, 1), lookAt(1010, 540, 1.14), smooth((t - b.fine) / 3.4));
  forest(ctx, cam, 0.35 * ten);
  const rumble = ramp(t, b.ten + 0.45, b.ten + 0.7);
  through(ctx, cam, () => {
    const j = shake(t, 3 * rumble);
    drawFront(ctx, TOAD_FRONT, { x: 860 + j.x, y: 500 + j.y, k: 1.65, smile: 0.95 - 1.1 * rumble, blink: t < b.ten ? 0.42 : 0.42 * (1 - ten), look: 0.5 * rumble, lookY: 0.8 * rumble, t, boil });
    clock(ctx, 1500, 420, 170, t < b.minute ? 0 : lerp(1, 10, ten), t < b.minute ? '' : ten > 0.5 ? '10 MIN' : '1 MIN', boil, popIn(t, b.minute - 0.35));
  });
  shout(ctx, 'EVERYTHING’S FINE', 1110, 130, 100, t, b.fine + 0.1, b.minute, CREAM);
}

function theFace(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.face;
  const full = ramp(s, 0.2, 1.35);
  const j = shake(t, 2 + 9 * full);
  rays(ctx, 1110, 520, t * 6, '#b9d65a', '#dff0a0');
  const pulse = 1 + 0.02 * Math.sin(t * 24) * full;
  drawFront(ctx, TOAD_FRONT, {
    x: 1110 + j.x, y: lerp(560, 600, full) + j.y, k: lerp(2.3, 2.95, smooth(s / 1.5)) * pulse, headOnly: true, cross: ramp(s, 0.35, 1.2), cheeks: full, squirm: ramp(s, 0.15, 0.6), smile: 0,
    look: 0.3, green: full, sweat: ramp(s, 0.5, 1), t, boil: boilOf(t * 1.6),
  });
}

function launch(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.up;
  const go = 0.3;
  const land = b.alive - b.up + 0.05;
  const u = clamp01((s - go) / (land - go));
  const cam = lookAt(1120, 560, 1.08);
  const boil = boilOf(t);
  forest(ctx, cam);
  through(ctx, cam, () => {
    const toad = { x: 720, y: GROUND + 20, k: 3.1, face: 1 as const };
    drawToad(ctx, { ...toad, gape: ramp(s, 0.05, go) * (1 - ramp(s, land, land + 0.25)), press: 0.8 * (1 - ramp(s, 0.6, 0.9)), look: 0.9, boil });
    const m = toadPoint(toad, { x: 140, y: -74 });
    const p = { x: lerp(m.x, 1590, u), y: lerp(m.y, GROUND + 50, u) - 420 * 4 * u * (1 - u) * 0.62 };
    if (s > go) {
      for (let i = 1; i < 5; i++) {
        const v = Math.max(0, u - i * 0.06);
        if (u < 1) dab(ctx, lerp(m.x, 1590, v), lerp(m.y, GROUND + 50, v) - 420 * 4 * v * (1 - v) * 0.62 - 60, 60, '255,246,214', 0.4);
      }
      const squash = 1 - 0.25 * Math.sin(Math.PI * clamp01((s - land) / 0.2));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(1 / squash, squash);
      drawBug(ctx, 'bombardier', { x: 0, y: 0, k: 4.2, a: u < 1 ? -u * Math.PI * 2 : 0, flail: u < 1 ? 1 : 0, mood: u < 1 ? -0.5 : 0.6, t, boil });
      ctx.restore();
      puffs(ctx, 1590, GROUND + 50, 150, (s - land) / 0.6);
    }
    impact(ctx, m.x + 40, m.y, 130, (s - go) / 0.35);
  });
  shout(ctx, 'ALIVE!', 1330, 190, 210, t, b.alive, 1e9, '#8df06a');
}

const SEATS: readonly (Pt & { readonly held: boolean })[] = [
  { x: 930, y: 390, held: false }, { x: 1310, y: 370, held: true }, { x: 1690, y: 390, held: false },
  { x: 520, y: 700, held: true }, { x: 900, y: 715, held: false }, { x: 1280, y: 715, held: true }, { x: 1660, y: 700, held: false },
];

function jury(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.jury;
  const boil = boilOf(t);
  const cam = mixPan(lookAt(1110, 540, 1), lookAt(1110, 560, 1.06), smooth(s / 2.6));
  forest(ctx, cam, 0.12);
  let n = 0;
  through(ctx, cam, () => {
    for (const [i, seat] of SEATS.entries()) {
      const up = popIn(s, 0.03 * i, 0.3);
      const turn = seat.held ? n++ : 0;
      const got = seat.held ? popIn(t, b.jury + 1.25 + turn * 0.22) : 0;
      drawFront(ctx, TOAD_FRONT, {
        x: seat.x, y: seat.y + (1 - up) * 300, k: 0.9, smile: seat.held ? -0.7 * got : 0.4, hold: got, cheeks: seat.held ? 0.5 * Math.sin(Math.PI * clamp01((t - b.jury - 0.95 - turn * 0.22) / 0.4)) : 0, blink: seat.held ? 0 : 0.35,
        lookY: 0.9 * got, cross: 0.3 * got, t, boil,
      }, got > 0 ? () => drawBug(ctx, 'bombardier', { x: -6, y: 186, k: 1.7 * got, mood: 0.5, t: t + i, boil }) : undefined);
    }
  });
  shout(ctx, '43%', 540, 250, 180, t, b.jury + 0.05);
}

function slowest(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.slow;
  const boil = boilOf(t);
  const spin = ramp(t, b.slow + 0.5, b.mind - 0.35);
  const mins = 107 * spin;
  const mind = ramp(t, b.mind, b.mind + 0.3);
  const cam = mixPan(lookAt(1100, 560, 1), lookAt(1100, 540, 1.12), smooth(s / 3.6));
  forest(ctx, cam, 0.75 * ramp(spin, 0.25, 0.9));
  through(ctx, cam, () => {
    drawFront(ctx, TOAD_FRONT, {
      x: 830, y: 500, k: 1.7, smile: -0.15 - 0.4 * mind, look: 0.9 * Math.sin(s * 2.2) * (1 - mind), lookY: -0.8 * (1 - mind), blink: 0.25 + 0.2 * Math.sin(s * 3), cheeks: 0.85 * mind, cross: 0.7 * mind, squirm: 0.7 * mind, green: 0.6 * mind, t, boil,
    });
    clock(ctx, 1500, 440, 190, mins, mins < 60 ? `${Math.floor(mins)} MIN` : `1 H ${String(Math.floor(mins - 60)).padStart(2, '0')} MIN`, boil, popIn(t, b.slow + 0.1));
  });
}

// ---------------------------------------------------------------- the seasons

const SEASONS = [
  { tint: '#ffd0dc', bits: ['#ffb4c8', '#ffe2ea'], size: 13 }, { tint: '#fff2a0', bits: ['#fff6c0', '#ffe27a'], size: 6 },
  { tint: '#ff9a4a', bits: ['#d8582a', '#f0a03a'], size: 19 }, { tint: '#b4d4ff', bits: ['#ffffff', '#eef6ff'], size: 10 },
] as const;

function seasons(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.live;
  const boil = boilOf(t);
  const u = clamp01(s / (b.year + 1.1 - b.live));
  const walk = 900 * u;
  const cam = { ...lookAt(1000 + walk * 0.42, 610, 1.28) };
  forest(ctx, cam);
  // A year and a half: spring, summer, autumn, winter, spring, summer.
  const at = Math.min(5.999, u * 6);
  const season = SEASONS[Math.floor(at) % 4]!;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = season.tint;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  if (Math.floor(at) % 4 === 3) {
    const snow = ctx.createLinearGradient(0, 760, 0, H);
    snow.addColorStop(0, 'rgba(255,255,255,0)');
    snow.addColorStop(0.2, 'rgba(250,253,255,0.95)');
    snow.addColorStop(1, 'rgba(206,224,246,0.95)');
    ctx.fillStyle = snow;
    ctx.fillRect(0, 760, W, H - 760);
  }
  const rng = seeded(8);
  for (let i = 0; i < 80; i++) {
    const [x0, sp, y0] = [rng() * W, 0.12 + rng() * 0.2, rng()];
    const v = (y0 + t * sp) % 1;
    const r = season.size * (0.6 + rng());
    fillShape(ctx, oval(x0 + Math.sin(v * 9 + i) * 40 - walk * 0.2, v * H, r, r * 0.6, t * 2 + i, 12), season.bits[i % 2]!, 0.9);
  }
  const old = ramp(u, 0.6, 0.9);
  const bug: BugPose = { x: 1010 + 150 * u, y: 890, k: 7.4, step: walk / 26, stride: 1 - 0.4 * old, blink: 0.3 * old, mood: 0.2, t, boil };
  drawBug(ctx, 'bombardier', bug);
  if (old > 0) {
    // A long white beard and a birthday hat.
    const chin = bugPoint(bug, { x: 43, y: -16 });
    const beard = [{ x: chin.x - 44, y: chin.y - 12 }, { x: chin.x + 46, y: chin.y - 16 }, { x: chin.x + 40, y: chin.y + 50 }, { x: chin.x + 12 + 8 * Math.sin(t * 6), y: chin.y + 118 * old }, { x: chin.x - 24, y: chin.y + 52 }];
    washed(ctx, beard, [[0, '#ffffff'], [1, '#d4dce4']], 4, boil, () => within(ctx, beard, () => {
      for (let i = -2; i < 3; i++) softLine(ctx, [{ x: chin.x + i * 17, y: chin.y - 10 }, { x: chin.x + 8 + i * 8, y: chin.y + 100 }], 4, '#a8b4c0', 0.7, 1);
    }));
    const top = bugPoint(bug, { x: 33, y: -36 });
    const k = popIn(u, 0.62, 0.08);
    ctx.save();
    ctx.translate(top.x, top.y + 6);
    ctx.rotate(-0.14);
    ctx.scale(k, k);
    washed(ctx, [{ x: -46, y: 0 }, { x: 46, y: 0 }, { x: 2, y: -132 }], [[0, '#ff6a8a'], [1, '#e23a5a']], 4, boil, () => {
      for (let i = 0; i < 5; i++) softLine(ctx, [{ x: -60, y: -4 - i * 32 }, { x: 60, y: -34 - i * 32 }], 11, '#ffe27a', 1, 1);
    });
    washed(ctx, oval(2, -134, 15, 15), [[0, '#ffffff'], [1, '#ffd23c']], 3, boil);
    ctx.restore();
  }
  const days = Math.round(562 * u);
  shout(ctx, u >= 1 ? '562+ DAYS' : `DAY ${days}`, 1110, 190, 190, t, b.live + 0.1);
}

export const draw: DrawScene = (ctx, c) => {
  const b = beats(c);
  const t = c.t;
  if (t < b.toad) bottom(ctx, t, b);
  else if (t < b.lunch) hunter(ctx, t, b);
  else if (t < b.mix) lunch(ctx, t, b);
  else if (t < b.eat) chemistry(ctx, t, b);
  else if (t < b.fine) eat(ctx, t, b);
  else if (t < b.face) fine(ctx, t, b);
  else if (t < b.up) theFace(ctx, t, b);
  else if (t < b.jury) launch(ctx, t, b);
  else if (t < b.slow) jury(ctx, t, b);
  else if (t < b.live) slowest(ctx, t, b);
  else seasons(ctx, t, b);
};

export function sounds(c: SceneClock): SceneSound[] {
  const b = beats(c);
  return [
    { sfx: 'drop', at: b.gills + 0.2 }, { sfx: 'spotted', at: b.lunch - 0.7 }, { sfx: 'rustle', at: b.lunch + 0.1 }, { sfx: 'suck', at: b.mix + 1.2, gain: 0.1 },
    { sfx: 'boom', at: b.fire, gain: 0.2 }, { sfx: 'zap', at: b.fire + 0.12 }, { sfx: 'lunge', at: b.gulp - 0.42 }, { sfx: 'eatBig', at: b.gulp - 0.02, gain: 0.2 },
    { sfx: 'click', at: b.minute - 0.3 }, { sfx: 'click', at: b.ten }, { sfx: 'yuck', at: b.know - 0.3, gain: 0.16 }, { sfx: 'burp', at: b.up + 0.28, gain: 0.22 }, { sfx: 'powerup', at: b.alive + 0.05 },
    ...[0, 1, 2].map((i): SceneSound => ({ sfx: 'drop', at: b.jury + 1.25 + i * 0.22 })),
    ...[0, 1, 2, 3, 4].map((i): SceneSound => ({ sfx: 'click', at: b.slow + 0.6 + i * 0.45, gain: 0.1 })),
    { sfx: 'grow', at: b.year }, { sfx: 'win', at: c.dur - 0.6, gain: 0.1 },
  ];
}
