import { drawFrog, FROG_REST, POND_FROG } from '../../beetle/art/frog';
import { drawEyesInDark } from '../../kayak/people';
import { big, pop } from '../../orcapod/ui';
import { clamp01, lerp, ramp, smooth, window01 } from '../../short';
import { impact, popIn, shout } from '../art/gags';
import { drawInside, floorY, signpost } from '../art/inside';
import { lookAt, mixPan, pond, through } from '../art/places';
import { drawCase } from '../art/suitcase';
import { EXIT_HALF, exitDoor } from '../art/exitDoor';
import { drawSix, SIX } from '../art/six';
import { drawBug } from '../art/sideBeetle';
import { drawTract } from '../art/tract';
import { boilOf, hatch, pinned, rod, shadow, washed } from '../art/wash';
import { H, W, type DrawScene, type SceneClock, type SceneSound } from '../contract';
import { makeSprite, type Sprite } from '../../sprites';
import { drawSwimmer } from '../../swimmer';

/**
 * The hook: a frog's mouth snaps shut on a beetle, full frame; the beetle
 * walks out of a little door at the other end with its suitcase; most stay in
 * there; these six didn't, in a line; and the gauge that ranks them.
 */

const YELLOW = '#ffe55a';
const BANK = 800;
const SNAP = 0.24;

const beats = (c: SceneClock) => ({
  swallowed: c.at('swallowed'), frog: c.at('frog.'), about: c.at("and it's"), walk: c.at('walk'), out: c.at('out the'), end: c.at('end!'), most: c.at('most'), stay: c.at('stay'),
  these: c.at('these'), not: c.at('did not'), here: c.at('so here'), ranked: c.at('ranked'), how: c.at('how far'), down: c.at('down they'), before: c.at('before'), gotOut: c.at('got out'),
});
type Beats = ReturnType<typeof beats>;

export const draw: DrawScene = (ctx, c) => {
  const b = beats(c);
  const { t } = c;
  if (t < b.about - 0.05) snapped(ctx, t, b);
  else if (t < b.most - 0.1) otherEnd(ctx, t, b);
  else if (t < b.these - 0.12) stays(ctx, t, b);
  else lineUp(ctx, t, b, c.dur);
};

/** Frame one: the beetle on the tongue, in the open mouth. Snap. Gulp. */
function snapped(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const boil = boilOf(t);
  const shut = ramp(t, SNAP, SNAP + 0.12);
  const wide = ramp(t, SNAP + 0.1, b.frog + 0.3);
  const cam = mixPan({ x: 0, y: 0, z: 1 }, { x: -60, y: 60, z: 0.86 }, wide);
  const jolt = t > SNAP + 0.08 ? 22 * Math.max(0, 1 - (t - SNAP - 0.08) / 0.35) ** 2 : 0;
  ctx.save();
  ctx.translate(jolt * Math.sin(t * 120), jolt * Math.cos(t * 95));
  pond(ctx, { x: 160, y: -60, z: 1.5 });
  const f = { x: 170, y: 1270, k: 6.6, face: 1 as const };
  through(ctx, cam, () => {
    const u = ramp(t, SNAP - 0.06, SNAP + 0.1);
    const tip = { x: lerp(176, 118, u) + 1.4 * Math.sin(t * 40) * (1 - u), y: lerp(-84, -100, u) };
    const bug = (): void => {
      if (shut >= 1) return;
      drawBug(ctx, 'water', { x: f.x + tip.x * f.k, y: f.y + (tip.y + 6) * f.k, k: 3.3 * (1 - 0.4 * u), face: -1, a: 0.16 * Math.sin(t * 17), flail: 1, mood: -0.9, t, boil });
    };
    const press = window01(t, b.swallowed, b.swallowed + 0.55, 0.14);
    drawFrog(ctx, POND_FROG, { ...FROG_REST, ...f, gape: 1 - shut, tongue: shut < 1 ? tip : null, press, look: 0.7, gulp: clamp01((t - b.swallowed + 0.1) / 0.75) % 1, blink: window01(t, b.frog, b.frog + 0.16, 0.05) }, boil, pinned(ctx, bug));
    impact(ctx, f.x + 176 * f.k, f.y - 92 * f.k, 190, (t - SNAP - 0.06) / 0.32);
  });
  ctx.restore();
  shout(ctx, 'SNAP!', 1520, 230, 210, t, SNAP + 0.06, b.swallowed - 0.05, '#ffffff', 0.08);
  shout(ctx, 'SWALLOWED', 1180, 950, 200, t, b.swallowed, 1e9, YELLOW, -0.03);
}

/** Round the back: a door opens, and out it strolls, luggage and all. */
function otherEnd(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const boil = boilOf(t);
  const s = t - b.about;
  const cam = mixPan(lookAt(1080, 620, 1.18), lookAt(920, 640, 1.3), smooth(s / 1.9));
  pond(ctx, cam);
  through(ctx, cam, () => {
    const f = { x: 1560, y: BANK + 30, k: 3.1, face: 1 as const };
    shadow(ctx, f.x - 40, f.y + 6, 560, 50, 0.7);
    drawFrog(ctx, POND_FROG, { ...FROG_REST, ...f, look: -1, blink: window01(t, b.out, b.out + 0.15, 0.05) }, boil);
    const door = { x: 985, y: BANK + 62, k: 1.62 };
    exitDoor(ctx, door.x, door.y, door.k, smooth((t - b.about) / 0.3), t, boil);
    const x = lerp(door.x + 90, 440, ramp(t, b.about + 0.2, b.most + 0.1));
    // Hidden by the frame until it is over the doorstep.
    ctx.save();
    ctx.beginPath();
    ctx.rect(-600, -400, 600 + door.x + EXIT_HALF * door.k, 2000);
    ctx.clip();
    drawCase(ctx, x + 262, BANK + 92 + 5 * Math.abs(Math.sin(x / 13)), 122, { x: x + 114, y: BANK - 12 }, t);
    drawBug(ctx, 'water', { x, y: BANK + 88, k: 3.5, face: -1, a: 0.07 * Math.sin(x / 26), step: x / 26, stride: 1, mood: 0.6, blink: window01(t, b.end, b.end + 0.18, 0.05), t, boil });
    ctx.restore();
  });
  shout(ctx, 'THE OTHER END!', 960, 100, 140, t, b.out, 1e9, YELLOW);
}

const GUESTS = [
  { shape: 'sardine', x: 330, y: 560, len: 470, face: 1 }, { shape: 'chromis', x: 800, y: 660, len: 300, face: -1 }, { shape: 'minnow', x: 640, y: 420, len: 330, face: 1 },
] as const;
let guests: readonly Sprite[] | undefined;

/** Most stay: three fish in somebody's stomach, a sign, and the lights going out. */
function stays(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  guests ??= GUESTS.map((g) => makeSprite(g.shape, 3));
  const boil = boilOf(t);
  const dark = ramp(t, b.stay + 0.1, b.stay + 0.4);
  const s = t - b.most;
  const z = 1.12 + 0.05 * s;
  const cam = { camX: 780, camY: 540 };
  drawInside(ctx, { ...cam, z, t, boil, light: 1 - 0.94 * dark, signs: false }, () => {
    GUESTS.forEach((g, i) => {
      const bob = 16 * Math.sin(t * 2.2 + i * 2);
      drawSwimmer(ctx, guests![i]!, { j: 0, shape: g.shape, age: 0, x: g.x, y: g.y + bob, length: g.len, facing: g.face, tilt: 0.08 * Math.sin(t * 2 + i), beat: t * 7 + i, effort: 0.35 }, Math.floor(t * 8) % 3);
    });
    signpost(ctx, 1200, floorY(1200), 'NO EXIT', boil, false, 2.1 * popIn(t, b.most + 0.35));
  });
  if (dark > 0.6) GUESTS.forEach((g, i) => {
    const at = { x: W / 2 + (g.x + g.face * g.len * 0.33 - cam.camX) * z, y: H / 2 + (g.y + 16 * Math.sin(t * 2.2 + i * 2) - cam.camY) * z - 10 };
    drawEyesInDark(ctx, at, 30 - i * 3, Math.sin(t * 2 + i) * 0.8, (t + i * 0.31) % 1.1 < 0.12, boil);
  });
  shout(ctx, 'STAY SWALLOWED', 960, 160, 170, t, b.stay + 0.05, 1e9, '#ffffff', 0);
}

/** Along the line of six, then back to see them all as the gauge comes down. */
function lineUp(ctx: CanvasRenderingContext2D, t: number, b: Beats, dur: number): void {
  const pan = smooth((t - b.these) / (b.ranked - b.these));
  const back = ramp(t, b.ranked + 0.1, b.how);
  const GAP = 470;
  const z = lerp(1.22, 0.535, back);
  const left = lerp(lerp(330, -1700, pan), 590, back);
  pond(ctx, { x: lerp(-150, 150, pan), y: lerp(20, -10, back), z: 1.05 });
  const ground = lerp(900, 905, back);
  bench(ctx, lerp(1000, 620, back) + (back <= 0 ? 400 : 0), t);
  SIX.forEach((id, i) => {
    // At the end of the zoom out they stand in two rows, so each stays big.
    const row = i % 2;
    const col = Math.floor(i / 2);
    const k = lerp(z * 1.05, 1.14, back);
    const x = lerp(left + i * GAP * z, 700 + col * 465 + row * 10, back);
    const y = lerp(ground, row ? 1000 : 622, back);
    const at = b.these - 0.05 + i * 0.05;
    const hop = 60 * Math.max(0, Math.sin(Math.PI * clamp01((t - b.not - i * 0.07) / 0.36))) + 26 * Math.max(0, Math.sin(Math.PI * clamp01((t - b.gotOut - i * 0.04) / 0.3)));
    drawSix(ctx, id, { x, y: y - hop, k: k * pop(t, at, 0.2), t: t + i, face: 1, walk: 0.15, arms: t > b.gotOut ? 'thumb' : 'paddle' });
  });
  shout(ctx, 'THESE 6 GOT OUT', 960, 170, 190, t, b.not - 0.35, b.ranked + 0.1, YELLOW);
  gauge(ctx, t, b, dur);
}

/** A plank on two logs for the back row to stand on, rising into place. */
function bench(ctx: CanvasRenderingContext2D, y: number, t: number): void {
  if (y > 1200) return;
  const boil = boilOf(t);
  for (const x of [520, 1790]) rod(ctx, [{ x, y: y + 20 }, { x, y: 850 + (y - 620) }], 54, '#7a5230', 3);
  const plank = [{ x: 455, y: y - 4 }, { x: 1880, y: y - 8 }, { x: 1884, y: y + 44 }, { x: 452, y: y + 48 }];
  washed(ctx, plank, [[0, '#e0ac6a'], [0.4, '#b87a3e'], [1, '#6e431e']], 5, boil, () => hatch(ctx, plank, 0.02, 12, 0.35, 9, '#4a2810'));
}

function gauge(ctx: CanvasRenderingContext2D, t: number, b: Beats, dur: number): void {
  const land = popIn(t, b.ranked + 0.25, 0.5);
  if (land <= 0) return;
  ctx.save();
  ctx.translate(110, lerp(-1100, 30, land));
  ctx.scale(1.13, 1.13);
  const depth = 0.985 * ramp(t, b.how, b.before + 0.2);
  const card = [{ x: -40, y: 12 }, { x: 292, y: 6 }, { x: 298, y: 914 }, { x: -36, y: 920 }];
  ctx.shadowColor = 'rgba(20,12,4,0.55)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetX = 10;
  ctx.fillStyle = '#f0e4c6';
  ctx.beginPath();
  card.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#1b1a1f';
  ctx.stroke();
  drawTract(ctx, { dot: t < dur ? depth : 1, t, lit: depth > 0.95 ? 'EXIT' : undefined });
  ctx.restore();
  big(ctx, 'HOW FAR DOWN?', 1200, 150, 170, YELLOW, 1, -0.02, 1300, pop(t, b.how));
}

export const sounds = (c: SceneClock): readonly SceneSound[] => {
  const b = beats(c);
  return [
    { sfx: 'eatBig', at: SNAP, gain: 0.26 }, { sfx: 'suck', at: b.swallowed, gain: 0.14 }, { sfx: 'click', at: b.about + 0.12, gain: 0.2 }, { sfx: 'rustle', at: b.walk, gain: 0.12 }, { sfx: 'free', at: b.end, gain: 0.2 },
    { sfx: 'drop', at: b.most + 0.35, gain: 0.14 }, { sfx: 'lose', at: b.stay + 0.1, gain: 0.14 }, ...SIX.map((_, i): SceneSound => ({ sfx: 'eat', at: b.these - 0.05 + i * 0.05, gain: 0.08 })),
    { sfx: 'frenzy', at: b.not, gain: 0.14 }, { sfx: 'dash', at: b.ranked + 0.25, gain: 0.18 }, { sfx: 'suck', at: b.how, gain: 0.12 }, { sfx: 'free', at: b.gotOut, gain: 0.2 },
  ];
};
