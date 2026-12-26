import type { Pt } from '../../../../src/art/pen';
import { dab } from '../../seal/art/paint';
import type { DrawScene, SceneClock, SceneSound } from '../contract';
import { bigText, boilAt, burst, camera, clamp01, hump, mixN, ramp, spring } from '../art/brushes';
import { berry, bush, drawEvening, leafBench, rulerLeaf } from '../art/branch';
import { drawFlag, drawIslandFlight, islandMap, japanMap, STOP_OFF, STOP_ON } from '../art/japan';
import { drawSnail } from '../art/snail';
import { drawTicket, drawTunnel, floorAt } from '../art/tunnel';
import { drawWhiteEye } from '../art/whiteEye';

/**
 * Level 6, the passenger: a snail a tenth of an inch long shuts its door,
 * rides through a Japanese white-eye and gets off somewhere else, with a family.
 */

/** The shots' cut points, seconds into the scene. */
export function cuts(c: SceneClock) {
  return {
    snail: c.at('and this') - 0.12, shut: c.at('shut'), japan: c.at('in japan') - 0.12, fed: c.at('scientists') - 0.05, eat: c.at('to little') - 0.05, ate: c.at('white-eyes') + 0.12,
    tunnel: c.at('about one') - 0.12, seven: c.at('seven'), alive: c.at('alive') - 0.16, birth: c.at('gave'), fly: c.at('which') - 0.12, map: c.at('in one place') - 0.06,
    off: c.at('off'), family: c.at('with a') - 0.1,
  };
}

function shotBird(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  bush(ctx, 'a');
  camera(ctx, { x: 1000 - 10 * t, y: 560 }, 1.02 + 0.03 * t, () => {
    leafBench(ctx, t, boil);
    const hop = hump(t, 2.35, 0.3);
    drawWhiteEye(ctx, { x: 1050, y: 596 - 46 * hop, k: 3.1, face: 1, nod: 0.12 * Math.sin(t * 1.7) + 0.1 * hump(t, 1.2, 0.5), blink: hump(t, 1.6, 0.2) + hump(t, 3.1, 0.18), gape: hump(t, 2.5, 0.35) }, boil);
  });
}

function shotSnail(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const { t } = c;
  const k = cuts(c);
  const zoom = ramp(t, c.at("it's") - 0.35, c.at("it's") + 0.75);
  const near = ramp(t, k.shut - 0.75, k.shut - 0.2);
  bush(ctx, 'b');
  const z = mixN(mixN(0.62, 1.2, zoom), 1.55, near);
  camera(ctx, { x: mixN(980, 1010, near), y: mixN(560, 520, Math.max(zoom, near)) }, z, () => {
    rulerLeaf(ctx, boil, ramp(t, c.at('tenth') - 0.1, c.at('tenth') + 0.4) * (1 - near));
    const shutting = ramp(t, k.shut + 0.02, k.shut + 0.26);
    const out = 1 - ramp(t, k.shut - 0.62, k.shut - 0.15);
    const small = mixN(0.55, 2.7, zoom);
    const run = c.at("can't");
    drawSnail(ctx, {
      x: 985 + 16 * (t - k.snail), y: 716, k: small, out, t: t * (t < run + 0.9 ? 2.4 : 1), look: 0.4 * Math.sin(t * 2),
      door: out < 0.34 ? shutting : undefined, sign: t > k.shut + 0.5, rot: 0.04 * hump(t, k.shut + 0.24, 0.3),
    }, boil);
    burst(ctx, { x: 1100, y: 620 }, 190, clamp01((t - k.shut - 0.24) / 0.4), '#fff3b8');
  });
  bigText(ctx, '0.1 in', 1540, 210, 150, '#ffe14d', spring(t, c.at('tenth')) * (1 - near), -0.05);
  bigText(ctx, '2.5 mm', 1540, 350, 104, '#ffffff', spring(t, c.at('two')) * (1 - near), -0.05);
  bigText(ctx, 'CLICK!', 1560, 300, 150, '#ffe14d', spring(t, k.shut + 0.26), 0.08);
}

function shotJapan(ctx: CanvasRenderingContext2D, c: SceneClock): void {
  const t = c.t - cuts(c).japan;
  camera(ctx, { x: 1030, y: 560 }, 1.08 + 0.12 * t, () => ctx.drawImage(japanMap(), 0, 0));
  bigText(ctx, 'JAPAN', 720, 470, 210, '#ffffff', spring(c.t, c.at('japan')), -0.05);
}

/** 119 shells in rows; they pop in as the number is said. */
function shotFed(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const { t } = c;
  const from = cuts(c).fed;
  bush(ctx, 'b');
  ctx.fillStyle = 'rgba(250,240,206,0.9)';
  ctx.fillRect(330, 60, 1540, 960);
  ctx.strokeStyle = '#1b1a1f';
  ctx.lineWidth = 5;
  ctx.strokeRect(330, 60, 1540, 960);
  const shown = Math.round(mixN(9, 119, clamp01((t - from) / (c.at('nineteen') - from + 0.25))));
  for (let i = 0; i < shown; i++) {
    const [col, row] = [i % 17, Math.floor(i / 17)];
    const age = clamp01((shown - i) / 8);
    drawSnail(ctx, { x: 396 + col * 87, y: 340 + row * 103, k: 0.52 * (0.6 + 0.4 * age), out: (i * 7) % 5 === 0 ? 0.33 : 0, door: (i * 7) % 5 === 0 ? 0 : 1 }, boil);
  }
  bigText(ctx, `${shown} SNAILS`, 900, 165, 132, '#ffe14d', 1);
}

function shotEat(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const { t } = c;
  const k = cuts(c);
  bush(ctx, 'a');
  const peck = ramp(t, k.ate - 0.42, k.ate - 0.08);
  const back = ramp(t, k.ate + 0.02, k.ate + 0.3);
  camera(ctx, { x: 1010 + 20 * (t - k.eat), y: 520 }, 1.06, () => {
    leafBench(ctx, t, boil);
    const [reach, taken] = [peck * (1 - back), t > k.ate];
    const bird = { x: 880 + 95 * reach, y: 596, k: 2.9 };
    const food = (cx: CanvasRenderingContext2D): void => {
      berry(cx, 0, 0, 27, boil);
      drawSnail(cx, { x: -3, y: -22, k: 0.2, out: 0, door: 1 }, boil);
    };
    const at: Pt = { x: 1370, y: 478 };
    if (!taken) {
      ctx.save();
      ctx.translate(at.x, at.y);
      ctx.scale(2.9, 2.9);
      food(ctx);
      ctx.restore();
    }
    const swallowed = t > k.ate + 0.3;
    drawWhiteEye(ctx, {
      ...bird, face: 1, rot: 0.1 * reach, nod: 0.1 * reach - 0.35 * hump(t, k.ate + 0.12, 0.5), gape: Math.max(hump(t, k.ate - 0.4, 0.5), taken && !swallowed ? 0.7 : 0), gulp: clamp01((t - k.ate - 0.3) / 0.5),
      blink: hump(t, k.eat + 0.5, 0.2), holding: taken && !swallowed ? food : undefined,
    }, boil);
  });
  bigText(ctx, 'WHITE-EYE', 1050, 930, 128, '#ffffff', spring(t, c.at('white-eyes') - 0.1), -0.03);
}

function shotTunnel(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const { t } = c;
  const k = cuts(c);
  const age = t - k.tunnel;
  const scroll = 520 * age;
  const exit = 2600 - 520 * age + mixN(0, 60, age);
  drawTunnel(ctx, scroll, t, exit, boil);
  const lit = ramp(t, k.seven - 0.05, k.seven + 0.3);
  // Seven passengers; the fifth is the lucky one.
  for (let i = 0; i < 7; i++) {
    const x = 430 + i * 222 + 14 * Math.sin(t * 3 + i);
    const bounce = Math.abs(Math.sin(t * 8.5 + i * 1.3)) * 34;
    const lucky = i === 4;
    const y = floorAt(x + scroll) - bounce;
    if (lucky) dab(ctx, x, y - 90, 260, '255,246,150', 0.95 * lit);
    ctx.save();
    ctx.globalAlpha = lucky ? 1 : 1 - 0.55 * lit;
    drawSnail(ctx, { x, y, k: lucky ? 1.6 + 0.4 * lit : 1.5, out: 0, door: 1, sign: lucky, rot: 0.16 * Math.sin(t * 8.5 + i * 1.3) }, boil);
    drawTicket(ctx, x - 30, y - 300 * (lucky ? 1 + 0.24 * lit : 0.95), 0.9, 0.12 * Math.sin(t * 6 + i), boil);
    ctx.restore();
  }
  bigText(ctx, '1 IN 7', 1090, 165, 190, '#ffe14d', spring(t, k.seven - 0.25), -0.03);
}

function shotOut(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const { t } = c;
  const k = cuts(c);
  const age = t - k.alive;
  const near = ramp(t, k.birth - 0.55, k.birth + 0.05);
  bush(ctx, 'a');
  const land = clamp01(age / 0.26);
  const spot: Pt = { x: 1180, y: 800 };
  camera(ctx, { x: mixN(1000, 1185, near), y: mixN(560, 690, near) }, mixN(1, 1.7, near), () => {
    leafBench(ctx, t, boil, true);
    drawWhiteEye(ctx, { x: 850, y: 392, k: 2, face: 1, nod: 0.32 * ramp(age, 0.3, 0.7), blink: hump(age, 0.1, 0.25), gape: hump(age, 0.4, 0.5) }, boil);
    const bounce = 46 * Math.abs(Math.sin(clamp01((age - 0.26) / 0.4) * Math.PI));
    const y = mixN(640, spot.y, land * land) - bounce;
    const opened = ramp(age, 0.6, 0.85);
    const baby = spring(t, k.birth + 0.1, 0.6);
    drawSnail(ctx, { x: mixN(1010, spot.x, land), y, k: 1.75, out: 0.34 * ramp(age, 0.72, 1), door: 1 - opened, sign: true, rot: (1 - land) * -1.2 + 0.05 * Math.sin(t * 5) * near, look: 0.3 }, boil);
    if (baby > 0) drawSnail(ctx, { x: mixN(1290, 1385, clamp01(baby)), y: spot.y + 6, k: 0.62 * clamp01(baby), out: 1, t: t * 2, look: -0.7 }, boil);
    burst(ctx, { x: 1160, y: 660 }, 250, clamp01(age / 0.5), '#fff6cf', 18);
    burst(ctx, { x: 1390, y: 770 }, 120, clamp01((t - k.birth - 0.12) / 0.5), '#ffe14d');
  });
  bigText(ctx, 'POP!', 1520, 270, 230, '#ffe14d', spring(age, 0.02) * (1 - near), 0.08);
  bigText(ctx, 'IT’S A SNAIL!', 1080, 150, 150, '#ffffff', spring(t, k.birth + 0.35), -0.03);
}

function shotFly(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const t = c.t - cuts(c).fly;
  drawIslandFlight(ctx, 300 + 620 * t, c.t);
  drawWhiteEye(ctx, { x: 1000 + 40 * t, y: 480 + 26 * Math.sin(t * 5), k: 2.55, face: 1, rot: -0.06, beat: Math.sin(t * 24) }, boil);
}

const HOP: Pt = { x: 1040, y: 120 };
const RISE: Pt = { x: STOP_ON.x + 240, y: STOP_ON.y - 130 };
const LANDING: Pt = { x: STOP_OFF.x - 130, y: STOP_OFF.y - 90 };
const route = (u: number): Pt => {
  const v = 1 - u;
  return { x: v * v * RISE.x + 2 * u * v * HOP.x + u * u * LANDING.x, y: v * v * RISE.y + 2 * u * v * HOP.y + u * u * LANDING.y };
};

function shotMap(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const { t } = c;
  const k = cuts(c);
  const go = ramp(t, k.map + 0.35, k.off + 0.1);
  camera(ctx, { x: mixN(980, 1120, go), y: 545 }, mixN(1.12, 1.2, go), () => {
    ctx.drawImage(islandMap(), 0, 0);
    for (let i = 0; i < 34 * go; i++) {
      const p = route(i / 34);
      ctx.fillStyle = '#1b1a1f';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFlag(ctx, STOP_ON, 'ON', '#2f8f4e', spring(t, k.map + 0.02), boil);
    drawFlag(ctx, STOP_OFF, 'OFF', '#d8402f', spring(t, k.off - 0.05), boil);
    const p = route(go);
    drawWhiteEye(ctx, { x: p.x, y: p.y - 10, k: 0.85, face: 1, rot: mixN(-0.4, 0.4, go), beat: Math.sin(t * 24) }, boil);
  });
}

function shotFamily(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const t = c.t - cuts(c).family;
  drawEvening(ctx);
  drawWhiteEye(ctx, { x: 1290 + 150 * t, y: 330 - 60 * t, k: Math.max(0.4, 0.95 - 0.13 * t), face: 1, rot: -0.2, beat: Math.sin(t * 24) }, boil);
  camera(ctx, { x: 960, y: 540 }, 1 + 0.03 * t, () => {
    leafBench(ctx, c.t, boil, true, true);
    drawSnail(ctx, { x: 900, y: 806, k: 3.1, out: 1, t: c.t, look: -0.5 }, boil);
    [0, 1, 2].forEach((i) => drawSnail(ctx, { x: 1330 + i * 150, y: 806 + i * 3, k: (0.82 - 0.12 * i) * spring(t, 0.12 + 0.16 * i, 0.5), out: 1, t: c.t * 1.6 + i, look: -0.7 }, boil));
  });
}

export const draw: DrawScene = (ctx, c) => {
  const { t } = c;
  const k = cuts(c);
  const boil = boilAt(t);
  if (t < k.snail) shotBird(ctx, t, boil);
  else if (t < k.japan) shotSnail(ctx, c, boil);
  else if (t < k.fed) shotJapan(ctx, c);
  else if (t < k.eat) shotFed(ctx, c, boil);
  else if (t < k.tunnel) shotEat(ctx, c, boil);
  else if (t < k.alive) shotTunnel(ctx, c, boil);
  else if (t < k.fly) shotOut(ctx, c, boil);
  else if (t < k.map) shotFly(ctx, c, boil);
  else if (t < k.family) shotMap(ctx, c, boil);
  else shotFamily(ctx, c, boil);
};

export function sounds(c: SceneClock): readonly SceneSound[] {
  const k = cuts(c);
  return [
    { sfx: 'rustle', at: 0.1, gain: 0.14 }, { sfx: 'grow', at: c.at("it's") - 0.2, gain: 0.11 }, { sfx: 'drop', at: c.at('tenth'), gain: 0.14 },
    { sfx: 'clang', at: k.shut + 0.24, gain: 0.14 }, { sfx: 'click', at: k.shut + 0.5, gain: 0.22 }, { sfx: 'drop', at: c.at('japan'), gain: 0.14 },
    ...[0, 0.3, 0.6, 0.9, 1.2].map((d) => ({ sfx: 'click' as const, at: k.fed + 0.2 + d, gain: 0.14 })),
    { sfx: 'eat', at: k.ate, gain: 0.22 }, { sfx: 'suck', at: k.tunnel, gain: 0.098 }, { sfx: 'powerup', at: k.seven, gain: 0.14 },
    { sfx: 'free', at: k.alive + 0.02, gain: 0.25 }, { sfx: 'drop', at: k.alive + 0.28, gain: 0.17 }, { sfx: 'powerup', at: k.birth + 0.15, gain: 0.14 },
    { sfx: 'dash', at: k.fly, gain: 0.11 }, { sfx: 'drop', at: k.map + 0.05, gain: 0.14 }, { sfx: 'drop', at: k.off, gain: 0.17 }, { sfx: 'win', at: k.family, gain: 0.084 },
  ];
}
