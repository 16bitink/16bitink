import type { Pt } from '../../../../src/art/pen';
import { BEETLE_REST, drawBeetle } from '../../beetle/art/beetle';
import { drawFrog, FROG_REST, POND_FROG, type FrogPose } from '../../beetle/art/frog';
import { big } from '../../orcapod/ui';
import { cubic, fillShape, inkLine } from '../../pelican/art/ink';
import { dab, softLine } from '../../seal/art/paint';
import { clamp01, lerp, ramp, smooth } from '../../short';
import { clock, CREAM, gloveHand, impact, popIn, puffs, rays, shout } from '../art/gags';
import { ceilY, DOOR_X, drawInside, floorY, signpost, slopeAt } from '../art/inside';
import { EXIT_HALF, exitDoor } from '../art/exitDoor';
import { leafTop, rice } from '../art/leaf';
import { lookAt, mixPan, pond, through } from '../art/places';
import { bugLeg, bugPoint, drawBug, type BugPose } from '../art/sideBeetle';
import { boilOf, oval, pinned, rod, shadow, washed } from '../art/wash';
import { H, W, type DrawScene, type SceneClock, type SceneSound } from '../contract';

/**
 * Level 5, all the way through: a pond frog snaps up a water beetle, and the
 * beetle WALKS, stomach to daylight, in one continuous journey (Sugiura 2020).
 */

const BANK = 800;
/** Where the beetle lands in the stomach. */
const LAND_X = 1270;

const beats = (c: SceneClock) => ({
  down: c.at('Down') - 0.08,
  meet: c.at('Meet') - 0.12,
  rice: c.at('the size'),
  frog: c.at('A pond frog') - 0.12,
  snap: c.at('snaps'),
  chew: c.at('and frogs') - 0.08,
  noChew: c.at("don't chew"),
  lands: c.at('So it lands') - 0.12,
  stomach: c.at('stomach'),
  alive: c.at('alive'),
  dark: c.at('in the dark'),
  acid: c.at('in the acid'),
  starts: c.at('starts'),
  fastest: c.at('The fastest') - 0.05,
  six: c.at('six minutes'),
  nine: c.at('Nine') - 0.12,
  ten: c.at('ten'),
  how: c.at('So how') - 0.12,
  walks: c.at('it walks'),
  carried: c.at("isn't") - 0.05,
  wax: c.at('The scientist') - 0.12,
  sticky: c.at('sticky'),
  none: c.at('Not one') - 0.12,
  legs: c.at('The legs') - 0.12,
  are: c.at('ARE'),
  plan: c.at('escape plan'),
});
type Beats = ReturnType<typeof beats>;

/** The beetle drops in, reads each sign as it comes up, gulps, and runs where the last one points. */
function newcomer(ctx: CanvasRenderingContext2D, t: number, b: Beats, boil: number): void {
  const fall = clamp01((t + 0.12) / 0.62) ** 1.6;
  const landed = t - 0.5;
  const run = ramp(t, b.down + 0.22, b.down + 1);
  const x = lerp(1395, 2620, run);
  const toGills = t > 2.05;
  const gulp = Math.sin(Math.PI * clamp01((t - (b.down - 0.75)) / 0.42));
  const squash = 1 - 0.2 * Math.sin(Math.PI * clamp01(landed / 0.2)) - 0.1 * gulp;
  const turn = Math.abs(Math.cos(Math.PI * clamp01((t - 1.95) / 0.2)));
  const y = lerp(ceilY(1395) + 40, floorY(x) + 5, fall) - 34 * Math.sin(Math.PI * clamp01((t - b.down) / 0.22));
  const reading = (t > 1 && !toGills) || (toGills && t < b.down - 0.8) ? -0.2 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.max(0.25, turn) / squash, squash);
  drawBug(ctx, 'water', {
    x: 0, y: 0, k: 4, face: toGills ? 1 : -1, a: fall < 1 ? (1 - fall) * 2.6 : run > 0 ? slopeAt(x) * 0.8 : reading, flail: fall < 1 ? 1 : 0, step: x / 40, stride: run > 0 && run < 1 ? 1 : 0,
    mood: run > 0 ? 0.6 : t > b.down - 0.85 ? -0.8 : 0.1, blink: Math.max(gulp, ramp(t, 1.45, 1.52) * (1 - ramp(t, 1.58, 1.66))), t, boil,
  });
  ctx.restore();
  puffs(ctx, 1395, floorY(1395), 120, landed / 0.5);
}

function onlyWay(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const boil = boilOf(t);
  const dive = smooth((t - b.down) / 0.95);
  drawInside(ctx, { camX: lerp(1240, 2700, dive) + 110 * smooth(t / b.down), camY: lerp(560, 600, dive), z: lerp(1.05, 1.5, dive), t, boil, light: 1, signs: false }, () => {
    signpost(ctx, 1080, floorY(1080), 'UP: CLOSED', boil, false, 1.9 * popIn(t, 0.8));
    signpost(ctx, 1700, floorY(1700), 'GILLS: NONE', boil, false, 1.9 * popIn(t, 1.9));
    const k = popIn(t, b.down);
    if (k > 0) signpost(ctx, 2380, floorY(2380), 'DOWN', boil, true, 1.6 * k);
    newcomer(ctx, t, b, boil);
  });
}

function measure(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.meet;
  const boil = boilOf(t);
  const z = 1 + 0.05 * smooth(s / 3);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);
  ctx.drawImage(leafTop(), -100 - 20 * smooth(s / 3), -60);
  const walk = ramp(s, 0, 0.75);
  const x = lerp(1390, 1040, walk);
  dab(ctx, x + 12, 520, 240, '20,40,10', 0.45);
  drawBeetle(ctx, { ...BEETLE_REST, x, y: 480, k: 14, a: Math.PI + 0.03 * Math.sin(t * 3), step: x / 40, wiggle: 0.02 * Math.sin(t * 9), t }, boil);
  const k = popIn(t, b.rice + 0.15);
  if (k > 0) {
    rice(ctx, 1040, 780, 434 * k, 0, boil);
    const r = ramp(t, b.rice + 0.4, b.rice + 0.75);
    const half = 217 * r;
    rod(ctx, [{ x: 1040 - half, y: 905 }, { x: 1040 + half, y: 905 }], 9, CREAM, 3);
    for (const d of [-1, 1]) rod(ctx, [{ x: 1040 + d * half, y: 880 }, { x: 1040 + d * half, y: 930 }], 9, CREAM, 3);
    big(ctx, '0.2 IN · 5 MM', 1040, 985, 92, CREAM, r);
    big(ctx, 'RICE', 1480, 770, 90, '#ffcf33', k, -0.04, 400, k);
  }
  ctx.restore();
  shout(ctx, 'WATER BEETLE', 1450, 120, 110, t, b.meet + 0.65);
}

const FROG = { ...POND_FROG, farFinger: '#5c7a30' };
type PondPose = Partial<FrogPose> & Pick<FrogPose, 'x' | 'y' | 'k' | 'face'>;
function pondFrog(ctx: CanvasRenderingContext2D, p: PondPose, boil: number, held?: () => void): void {
  shadow(ctx, p.x - 20 * p.face * p.k, p.y + 2 * p.k, 175 * p.k, 18 * p.k, 0.7);
  drawFrog(ctx, FROG, { ...FROG_REST, ...p }, boil, held && pinned(ctx, held));
}

function snapUp(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const boil = boilOf(t);
  const hit = b.snap + 0.12;
  const out = ramp(t, hit - 0.13, hit);
  const back = ramp(t, hit + 0.05, hit + 0.2);
  const gape = ramp(t, hit - 0.2, hit - 0.1) * (1 - ramp(t, hit + 0.16, hit + 0.26));
  const cam = mixPan(lookAt(1130, 590, 1.12), lookAt(1180, 590, 1.32), smooth((t - b.frog) / 1.5));
  pond(ctx, cam);
  through(ctx, cam, () => {
    const f = { x: 800, y: BANK + 40, k: 3.2, face: 1 as const };
    const reach = out * (1 - back);
    const tip = { x: lerp(150, 262, reach), y: lerp(-84, -14, reach) };
    const at = { x: f.x + tip.x * f.k, y: f.y + (tip.y + 8) * f.k };
    const bug = (): void => {
      if (back >= 1) return;
      const x = lerp(1800, 1640, ramp(t, b.frog, hit - 0.15));
      drawBug(ctx, 'water', { x: back > 0 ? at.x : x, y: back > 0 ? at.y : BANK + 55, k: 1.5, face: -1, step: x / 6, stride: 1 - out, flail: back > 0 ? 1 : 0, mood: -0.6 * out, t, boil });
    };
    bug();
    pondFrog(ctx, { ...f, gape, tongue: gape > 0.05 ? tip : null, look: 1, press: Math.sin(Math.PI * clamp01((t - hit - 0.24) / 0.35)) }, boil, back > 0 ? bug : undefined);
    impact(ctx, 1640, BANK - 10, 110, (t - hit) / 0.3);
  });
}

function noChewing(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.chew;
  const boil = boilOf(t);
  const cam = mixPan(lookAt(1230, 500, 1.75), lookAt(1230, 480, 1.95), smooth(s / 1.7));
  pond(ctx, cam);
  through(ctx, cam, () => pondFrog(ctx, { x: 900, y: BANK + 60, k: 3.5, face: 1, look: 0.2, press: Math.sin(Math.PI * clamp01((s - 0.45) / 0.5)), gulp: clamp01((s - 0.3) / 0.8) }, boil));
  shout(ctx, 'CHEWS: 0', 1010, 900, 190, t, b.noChew + 0.2);
}

/** The beetle's place along the inside at a moment of the journey. */
function journeyX(t: number, b: Beats): number {
  return lerp(LAND_X, DOOR_X - 20, clamp01((t - b.starts - 0.1) / (b.fastest + 0.42 - b.starts - 0.1)) ** 1.12);
}

function journey(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const boil = boilOf(t);
  const fall = ramp(t, b.lands + 0.1, b.stomach + 0.05) ** 1.7;
  const landed = t - b.stomach - 0.05;
  const x = journeyX(t, b);
  const going = ramp(t, b.starts, b.starts + 0.25);
  const lampOn = t > b.starts - 0.32 ? (t < b.starts - 0.22 && t > b.starts - 0.27 ? 0.2 : 1) : 0;
  const lamplit = t > b.acid - 0.35;
  const light = lerp(1, 0, ramp(t, b.dark, b.dark + 0.35)) + 0.72 * ramp(t, b.starts + 0.5, b.starts + 1.4);
  const k = lerp(4.6, 3.9, going);
  const y = lerp(ceilY(LAND_X) + 40, floorY(x) + 6, fall);
  const pose: BugPose = {
    x, y, k, a: fall < 1 ? (1 - fall) * 3.4 : slopeAt(x) * 0.85, step: x / 52, stride: going, flail: fall < 1 ? 1 : 0, mood: going > 0 ? 0.6 : t > b.dark ? -0.6 : 0.1,
    blink: Math.max(ramp(landed, 0.3, 0.38) * (1 - ramp(landed, 0.5, 0.58)), ramp(t, b.alive + 0.2, b.alive + 0.26) * (1 - ramp(t, b.alive + 0.32, b.alive + 0.4))), lamp: lamplit ? lampOn : undefined, t, boil,
  };
  const lampAt = bugPoint(pose, { x: 43, y: -35 });
  const zoom = lerp(lerp(1.05, 1.55, ramp(t, b.lands + 0.4, b.alive)), 1.12, going);
  const camX = lerp(x - 110, x + 170, going);
  const camY = lerp(lerp(500, floorY(x) - 170, ramp(t, b.lands + 0.4, b.alive)), floorY(x + 120) - 230, going);
  drawInside(ctx, { camX, camY, z: zoom, t, boil, light: Math.min(1, light), lamp: { x: lampAt.x, y: lampAt.y, a: slopeAt(x) + 0.05 * Math.sin(t * 9), on: lampOn }, door: ramp(x, 2900, 4300) }, () => {
    if (t > b.lands + 0.1) drawBug(ctx, 'water', pose);
    puffs(ctx, x, floorY(x), 130, landed / 0.55);
    if (going > 0.5) for (let i = 1; i < 4; i++) puffs(ctx, x - 150 - i * 50, floorY(x - 150) - 6, 42, (t * 3 + i / 3) % 1, '#ffe0b8', 3, i);
  });
  // Only its eyes, blinking in the dark.
  const eyes = ramp(t, b.dark + 0.2, b.dark + 0.4) * (1 - ramp(t, b.starts - 0.34, b.starts - 0.3));
  if (eyes > 0) {
    const e = bugPoint(pose, { x: 35.5, y: -22.5 });
    const p = { x: W / 2 + (e.x - camX) * zoom, y: H / 2 + (e.y - camY) * zoom };
    const open = Math.max(0.1, 1 - Math.exp(-(((t - b.acid + 0.3) / 0.07) ** 2)));
    fillShape(ctx, oval(p.x, p.y, 40, 40 * open, 0, 26), '#fff6d8', eyes);
    fillShape(ctx, oval(p.x + 12 * Math.sin(t * 5), p.y, 20, 22 * open, 0, 20), '#120a06', eyes);
    fillShape(ctx, oval(p.x + 12 * Math.sin(t * 5) + 7, p.y - 8 * open, 7, 7 * open, 0, 12), '#ffffff', eyes);
  }
  if (t > b.starts) {
    const m = 6 * clamp01((x - LAND_X) / (DOOR_X - LAND_X));
    clock(ctx, 1700, 190, 105, m, '', boil, popIn(t, b.starts + 0.2));
    big(ctx, `${Math.floor(m)} MIN`, 1700, 365, 70, '#ffcf33', popIn(t, b.starts + 0.2) > 0 ? 1 : 0);
  }
  // Daylight swallows the picture at the door.
  const white = ramp(t, b.fastest + 0.3, b.fastest + 0.42);
  if (white > 0) {
    ctx.fillStyle = `rgba(255,252,232,${white})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function outside(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const from = b.fastest + 0.42;
  const s = t - from;
  const boil = boilOf(t);
  const cam = mixPan(lookAt(1060, 600, 1.3), lookAt(1110, 580, 1.08), smooth(s / 1.3));
  pond(ctx, cam);
  through(ctx, cam, () => {
    const f = { x: 1490, y: BANK + 30, k: 2.5, face: 1 as const };
    pondFrog(ctx, { ...f, look: -1, blink: ramp(s, 0.25, 0.32) * (1 - ramp(s, 0.4, 0.5)) }, boil);
    const door = { x: 960, y: BANK + 62 };
    exitDoor(ctx, door.x, door.y, 1.3, smooth(s / 0.22), t, boil);
    const x = lerp(door.x + 130, 560, 0.3 * clamp01(s / 0.35) + 0.7 * ramp(s, 0.25, 1.35));
    // Hidden by the frame until it is over the doorstep.
    ctx.save();
    ctx.beginPath();
    ctx.rect(-400, -400, door.x + EXIT_HALF * 1.3 + 400, 2000);
    ctx.clip();
    drawBug(ctx, 'water', { x, y: BANK + 84, k: 3, face: -1, step: x / 22, stride: 1 - ramp(s, 1.2, 1.4), mood: 0.5, lamp: 1 - ramp(s, 0.5, 0.6), t, boil });
    ctx.restore();
    puffs(ctx, door.x - 70, door.y, 90, s / 0.5);
  });
  shout(ctx, 'POP!', 800, 330, 150, t, from + 0.04, b.six - 0.12, CREAM, -0.1);
  clock(ctx, 480, 260, 135, 6, '', boil);
  shout(ctx, 'ABOUT 6 MINUTES!', 1250, 150, 130, t, b.six, 1e9, undefined, -0.03, 1100);
  // The last of the flash: a quarter of a second in all.
  const glare = 1 - ramp(s, 0, 0.11);
  if (glare > 0) {
    ctx.fillStyle = `rgba(255,252,232,${glare})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function nineOfTen(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.nine;
  const boil = boilOf(t);
  const cam = mixPan(lookAt(1110, 580, 1.02), lookAt(1110, 590, 1.1), smooth(s / 1.9));
  pond(ctx, cam);
  through(ctx, cam, () => {
    for (let i = 0; i < 10; i++) {
      const p = { x: 500 + (i % 5) * 290 + (i > 4 ? 0 : 20), y: i > 4 ? BANK + 210 : BANK + 25 };
      const k = popIn(t, b.nine + 0.08 + i * 0.09);
      if (k <= 0) continue;
      if (i < 9) drawBug(ctx, 'water', { x: p.x, y: p.y - 60 * Math.abs(Math.sin(Math.PI * clamp01((s - 1.05 - i * 0.05) / 0.32))), k: 2.55 * k, step: i, stride: 0.2, mood: 0.35, t: t + i, boil });
      else {
        ctx.save();
        ctx.setLineDash([16, 13]);
        const ring = [...oval(p.x - 30, p.y - 64, 130 * k, 72 * k, 0, 40)];
        fillShape(ctx, ring, '#fff6dc', 0.25);
        inkLine(ctx, ring, 6, 0.95, boil, true, '#fff6dc');
        ctx.restore();
        big(ctx, '?', p.x - 30, p.y - 62, 100, CREAM, 1, 0, 200, k);
      }
    }
  });
  shout(ctx, '9 OUT OF 10', 960, 190, 180, t, b.ten - 0.45, 1e9, '#8df06a');
}

/** Lying back on a rubber ring, legs up, not a care. */
function lounger(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, boil: number): void {
  const bob = 9 * Math.sin(t * 3);
  washed(ctx, oval(x, y + bob, 235, 62, 0, 40), [[0, '#ff8a9a'], [0.5, '#f04a5a'], [1, '#a81e34']], 5, boil, () => {
    for (let i = 0; i < 6; i++) softLine(ctx, [{ x: x - 210 + i * 84, y: y - 70 + bob }, { x: x - 190 + i * 84, y: y + 70 + bob }], 32, '#fff4e4', 1, 1);
  });
  drawBug(ctx, 'water', { x, y: y - 34 + bob, k: 3.7, a: Math.PI * 0.94, flail: 0.12, blink: 0.45, t: t * 0.3, boil });
}

function walkedOrCarried(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const boil = boilOf(t);
  const split = ramp(t, b.carried, b.carried + 0.3);
  const at = 2650 + (t - b.how) * 330;
  drawInside(ctx, { camX: at + 60, camY: floorY(at) - 170, z: 1.45, t, boil, light: 1, signs: false }, () => drawBug(ctx, 'water', { x: at - 90 * (1 - split) - 60 * split, y: floorY(at - 90) + 5, k: 4.7 - 0.8 * split, a: slopeAt(at) * 0.8, step: at / 58, stride: 1, mood: 0.6, lamp: 1, t, boil }));
  if (split > 0) {
    const edge = lerp(W + 160, 1110, split);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(edge + 70, -10);
    ctx.lineTo(W + 200, -10);
    ctx.lineTo(W + 200, H + 10);
    ctx.lineTo(edge - 70, H + 10);
    ctx.clip();
    drawInside(ctx, { camX: 2900 + (t - b.carried) * 190, camY: 560, z: 1.15, t, boil, light: 1, signs: false });
    const y = 730;
    const wave = Array.from({ length: 30 }, (_, i) => ({ x: 980 + i * 36, y: y + 34 + 14 * Math.sin(i * 0.8 - t * 6) }));
    lounger(ctx, 1560, y, t, boil);
    washed(ctx, [...wave, { x: W + 120, y: H + 10 }, { x: 960, y: H + 10 }], [[0, '#8ed8f0'], [0.3, '#4aa8d4'], [1, '#1f5f92']], 4, boil, () => {
      for (let j = 1; j < 5; j++) softLine(ctx, wave.map((q) => ({ x: q.x - j * 20, y: q.y + j * 56 })), 8, '#d8f6ff', 0.6, 2);
    });
    ctx.restore();
    rod(ctx, [{ x: edge + 70, y: -10 }, { x: edge - 70, y: H + 10 }], 14, CREAM, 4);
    // The lettering sits over each half.
    shout(ctx, 'CARRIED?', 1560, 250, 130, t, b.carried + 0.15, 1e9, '#8fdcff', 0.03, 640);
  }
  const x = lerp(1110, 690, split);
  shout(ctx, 'WALKING?', x, 170, 130, t, b.walks, 1e9, undefined, -0.03, 640);
}

function waxing(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.wax;
  const boil = boilOf(t);
  rays(ctx, 1080, 600, t * 0.5, '#f7dfa6', '#efcb80');
  shadow(ctx, 1080, 930, 760, 60, 0.4);
  const on = popIn(t, b.sticky - 0.1, 0.3);
  const at = Math.max(0, Math.floor((t - b.sticky + 0.3) / 0.42));
  const pose: BugPose = { x: 1080, y: 930, k: 9.6, blink: 0.12, mood: -0.5 * on, boots: on > 0 ? on : undefined, booted: at + 1, step: 0, stride: 0, t, boil };
  drawBug(ctx, 'water', pose);
  // A brush, dabbing each foot in turn.
  const i = Math.min(2, at);
  const foot = bugPoint(pose, bugLeg(i, false, pose)[2]);
  const come = ramp(s, 0, 0.55) * (1 - ramp(t, b.none - 0.5, b.none - 0.1));
  const h: Pt = { x: lerp(-200, foot.x - 60, come), y: lerp(400, foot.y - 70, come) + 14 * Math.sin(t * 17) };
  softLine(ctx, [{ x: h.x + 46, y: h.y + 50 }, { x: h.x + 14, y: h.y + 12 }], 46, '#f0bd4c', 1, 2);
  inkLine(ctx, cubic({ x: h.x + 62, y: h.y + 66 }, { x: h.x + 60, y: h.y + 20 }, { x: h.x + 36, y: h.y - 2 }, { x: h.x + 14, y: h.y - 8 }), 4, 0.9, boil);
  rod(ctx, [{ x: h.x + 14, y: h.y + 10 }, { x: h.x - 130, y: h.y - 150 }], 20, '#a8683a', 3);
  gloveHand(ctx, h.x - 60, h.y - 70, 1.25, boil, 0, -1);
  shout(ctx, 'STICKY WAX', 1060, 190, 160, t, b.sticky, 1e9, undefined, -0.03, 860);
}

function stuck(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.none;
  const boil = boilOf(t);
  const spots = [2830, 3130, 3430] as const;
  const outAt = (i: number): number => 0.5 + i * 0.36;
  const lit = spots.reduce((n, _, i) => n + (1 - ramp(s, outAt(i), outAt(i) + 0.1)), 0) / 3;
  drawInside(ctx, { camX: 3080, camY: floorY(3130) - 190, z: 1.28 + 0.05 * s, t, boil, light: 0.18 + 0.62 * lit, signs: false }, () => {
    spots.forEach((x, i) => {
      const tug = Math.max(0, 1 - s / outAt(i));
      drawBug(ctx, 'water', { x: x + 5 * Math.sin(t * 34) * tug, y: floorY(x) + 6, k: 2.65, a: slopeAt(x) * 0.7, boots: 1.1, blink: ramp(s, outAt(i), outAt(i) + 0.15), mood: -0.9, lamp: 1 - ramp(s, outAt(i), outAt(i) + 0.08), t, boil });
    });
  });
  shout(ctx, 'OUT ALIVE: 0', 1110, 190, 170, t, b.none + 0.75, 1e9, '#c8d4e4', 0);
}

function hero(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.legs;
  const boil = boilOf(t);
  rays(ctx, 1110, 620, t * 1.6, '#ffc93c', '#ff9d2e');
  const k = lerp(8.6, 9.6, smooth(s / 2.2)) * (0.75 + 0.25 * popIn(s, 0.02));
  const rock = [{ x: 600, y: 940 }, { x: 760, y: 880 }, { x: 1420, y: 872 }, { x: 1620, y: 930 }, { x: 1760, y: H + 20 }, { x: 460, y: H + 20 }];
  washed(ctx, rock, [[0, '#d8c8a8'], [1, '#7a6448']], 5, boil, () => {
    for (let i = 0; i < 6; i++) inkLine(ctx, [{ x: 620 + i * 190, y: 900 + (i % 2) * 40 }, { x: 680 + i * 190, y: 990 }, { x: 650 + i * 190, y: H }], 3, 0.4, 0);
    dab(ctx, 1100, 890, 420, '255,250,220', 0.6);
  });
  const flex = popIn(t, b.are - 0.05, 0.3);
  drawBug(ctx, 'water', { x: 990, y: 900, k, cape: Math.min(1, s / 0.4), flex: Math.min(1, flex), a: -0.2 * Math.min(1, flex), mood: 0.9, t, boil });
  impact(ctx, 1400, 420, 150, (t - b.are) / 0.4);
  shout(ctx, 'THE LEGS', 720, 130, 170, t, b.legs + 0.15, 1e9, CREAM);
  shout(ctx, 'ARE THE ESCAPE PLAN!', 1110, 1000, 130, t, b.are);
}

export const draw: DrawScene = (ctx, c) => {
  const b = beats(c);
  const t = c.t;
  if (t < b.meet) onlyWay(ctx, t, b);
  else if (t < b.frog) measure(ctx, t, b);
  else if (t < b.chew) snapUp(ctx, t, b);
  else if (t < b.lands) noChewing(ctx, t, b);
  else if (t < b.fastest + 0.42) journey(ctx, t, b);
  else if (t < b.nine) outside(ctx, t, b);
  else if (t < b.how) nineOfTen(ctx, t, b);
  else if (t < b.wax) walkedOrCarried(ctx, t, b);
  else if (t < b.none) waxing(ctx, t, b);
  else if (t < b.legs) stuck(ctx, t, b);
  else hero(ctx, t, b);
};

export function sounds(c: SceneClock): SceneSound[] {
  const b = beats(c);
  const steps = Math.floor((b.fastest - b.starts) / 0.16);
  return [
    { sfx: 'drop', at: 0.8 }, { sfx: 'drop', at: 1.9 }, { sfx: 'drop', at: 0.5, gain: 0.16 }, { sfx: 'eat', at: b.down - 0.6 }, { sfx: 'dash', at: b.down + 0.2, gain: 0.12 }, { sfx: 'click', at: b.rice + 0.2 }, { sfx: 'lunge', at: b.snap - 0.05 }, { sfx: 'eat', at: b.snap + 0.3, gain: 0.2 },
    { sfx: 'eatBig', at: b.chew + 0.5 }, { sfx: 'drop', at: b.stomach + 0.05, gain: 0.2 }, { sfx: 'hurt', at: b.dark, gain: 0.07 }, { sfx: 'click', at: b.starts - 0.3, gain: 0.24 },
    ...Array.from({ length: steps }, (_, i): SceneSound => ({ sfx: 'click', at: b.starts + 0.15 + i * 0.16, gain: 0.05 })),
    { sfx: 'free', at: b.fastest + 0.42, gain: 0.2 }, { sfx: 'win', at: b.six, gain: 0.12 }, ...Array.from({ length: 9 }, (_, i): SceneSound => ({ sfx: 'eat', at: b.nine + 0.1 + i * 0.09, gain: 0.07 })),
    { sfx: 'rustle', at: b.carried, gain: 0.1 }, { sfx: 'yuck', at: b.sticky, gain: 0.1 }, { sfx: 'lose', at: b.none + 0.35, gain: 0.16 }, { sfx: 'powerup', at: b.are, gain: 0.18 }, { sfx: 'boom', at: b.plan, gain: 0.1 },
  ];
}
