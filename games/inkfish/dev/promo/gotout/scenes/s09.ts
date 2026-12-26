import type { Pt } from '../../../../src/art/pen';
import { dab, softLine } from '../../seal/art/paint';
import { seeded } from '../../pelican/art/ink';
import { drawCarp, drawEgg, drawLarva, drawWeed } from '../art/carp';
import { bake, bigText, boilAt, burst, camera, clamp01, fillFrame, hump, mixN, ramp, spring, vertical } from '../art/brushes';
import { cloud, dawn, dawnWater, reeds, ripples } from '../art/land';
import { drawMallard, HEAD_UP, mallardShadow } from '../art/mallard';
import { drawDish, drawSign, drawTall, hillPond, labBench, surface, TALL_SUN, TALL_SURFACE, underPond } from '../art/pond';
import { stamp } from '../art/stamp';
import type { DrawScene, SceneClock, SceneSound } from '../contract';

/**
 * The twist: maybe being swallowed IS the trip. Mallards fed carp eggs; almost
 * all were digested, a few came out whole, three hatched. Whether ducks really
 * stock ponds is open: only ever a dotted "?" route here.
 */

export function cuts(c: SceneClock) {
  return {
    sign: c.at('what if') - 0.1, flip: c.at('is the trip') - 0.05, fed: c.at('scientists') - 0.1, eggs: c.at('thousands') - 0.1, almost: c.at('almost') - 0.1, few: c.at('but a'),
    dish: c.at('came out') - 0.05, three: c.at('three') - 0.05, hatch: c.at('hatched'), nobody: c.at('nobody') - 0.1, route: c.at('starting') - 0.1, notYet: c.at('not yet'),
    wide: c.at('but the') - 0.1, fish: c.at('fish in') - 0.15, river: c.at('no river') - 0.1, back: c.at('maybe') - 0.6, look: c.at('maybe') - 0.2, up: c.at('up'),
  };
}

const WATER_Y = 560;

function afloat(ctx: CanvasRenderingContext2D, sex: 'drake' | 'hen', x: number, y: number, k: number, t: number, boil: number, extra: { face?: 1 | -1; headRot?: number; blink?: number; head?: Pt } = {}): void {
  const bob = Math.sin(t * 1.6 + x) * 3;
  const face = extra.face ?? 1;
  // The mirror, broken by ripples.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 400 * k, y, 800 * k, 400 * k);
  ctx.clip();
  ctx.globalAlpha = 0.34;
  ctx.translate(0, 2 * y + 4);
  ctx.scale(1, -1);
  drawMallard(ctx, { x, y: y - bob, k, face, sex, ...extra }, boil);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 500 * k, y - 500 * k, 1000 * k, 500 * k + 5);
  ctx.clip();
  drawMallard(ctx, { x, y: y + bob, k, sex, ...extra, face }, boil);
  ctx.restore();
  for (let i = 0; i < 4; i++) {
    const w = (150 + 46 * i + ((t * 40) % 46)) * k;
    softLine(ctx, [{ x: x - w, y: y + (5 + i * 13) * k }, { x: x - face * 10, y: y + (11 + i * 15) * k }, { x: x + w * 0.92, y: y + (5 + i * 13) * k }], 4, '#fff6dc', 0.75 - 0.16 * i, 2);
  }
}

function pondShot(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.drawImage(dawn(), 0, 0);
  dawnWater(ctx, WATER_Y, t);
  const drift = t * 22;
  cloud(ctx, 420 + drift, WATER_Y + 60, 1200, '255,248,236', 0.1, 8);
  cloud(ctx, 1500 - drift, WATER_Y + 30, 1300, '255,248,236', 0.1, 9);
}

function shotDawn(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  camera(ctx, { x: 960 + 12 * t, y: 545 }, 1.06 + 0.02 * t, () => {
    pondShot(ctx, t);
    afloat(ctx, 'hen', 560 + 26 * t, 700, 1.35, t, boil, { blink: hump(t, 1.2, 0.2) });
    afloat(ctx, 'drake', 1130 + 30 * t, 850, 2.15, t, boil, { headRot: 0.05 * Math.sin(t) });
    reeds(ctx, -60, 260, 1130, 560, 24, 3, 0.1 + 0.02 * Math.sin(t));
    reeds(ctx, 1720, 2000, 1130, 480, 18, 4, -0.12 + 0.02 * Math.sin(t));
  });
}

function shotSign(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const { t } = c;
  const k = cuts(c);
  const age = t - k.sign;
  const turn = ramp(t, k.flip, k.flip + 0.4);
  camera(ctx, { x: 980, y: 560 }, 1.12 + 0.02 * age + 0.06 * turn, () => {
    pondShot(ctx, t);
    dab(ctx, 1330, 400, 900, '255,226,140', 0.5 * turn);
    const looking = ramp(t, c.at('end') - 0.2, c.at('end') + 0.3);
    afloat(ctx, 'drake', 400 + 26 * age, 880, 2.3, t, boil, { headRot: -0.16 * looking + 0.3 * hump(t, c.at('sometimes'), 0.8), blink: hump(t, c.at('trip') + 0.3, 0.22) });
    drawSign(ctx, 1370, 640, 'THE END', 'THE TRIP', turn, boil);
    reeds(ctx, 1080, 1230, 1120, 330, 12, 21, 0.05);
    reeds(ctx, 1440, 1960, 1140, 470, 26, 22, -0.08);
    burst(ctx, { x: 1370, y: 550 }, 420, clamp01((t - k.flip - 0.3) / 0.6), '#fff3b0', 18);
  });
}

const WEEDS: readonly (readonly [number, number, number, number])[] = [[520, 470, 26, 1], [700, 390, 20, 2], [1240, 470, 30, 5], [1420, 540, 34, 7], [1600, 430, 24, 8], [1780, 500, 26, 9], [330, 420, 18, 11]];

function shotDabble(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const { t } = c;
  const age = t - cuts(c).fed;
  const S = 420;
  const dip = ramp(age, 0.45, 1.05);
  camera(ctx, { x: 960, y: mixN(520, 560, dip) }, 1.05 + 0.02 * age, () => {
    ctx.drawImage(dawn(), 0, S - WATER_Y);
    ctx.drawImage(underPond(), 0, S);
    for (const [x, h, eggs, seed] of WEEDS) drawWeed(ctx, { x, y: 1060 }, h, 0.14 * Math.sin(t * 1.4 + x), eggs, seed, 15);
    const bob = 5 * Math.sin(t * 9) * dip;
    // Tips up: tail in the air, neck stretched down to the eggs.
    drawMallard(ctx, {
      x: mixN(880, 930, dip), y: S + mixN(6, -20, dip) + bob, k: 2, face: 1, sex: 'drake', rot: 1.12 * dip,
      head: { x: mixN(HEAD_UP.x, 205, dip), y: mixN(HEAD_UP.y, -62, dip) }, headRot: 0.12 * dip, gape: dip * (0.5 + 0.5 * Math.sin(t * 16)), feet: 0.6 + 0.4 * Math.sin(t * 8),
    }, boil);
    surface(ctx, S, t);
    for (let i = 0; i < 9; i++) {
      const p = (t * 0.8 + i * 0.11) % 1;
      ctx.strokeStyle = `rgba(255,255,255,${0.8 * dip * (1 - p)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(1090 + ((i * 47) % 120) - 60, 830 - p * 380, 6 + (i % 4) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  bigText(ctx, 'CARP EGGS', 1510, 180, 120, '#ffd257', spring(t, c.at('carp')), 0.04);
}

function shotEggs(ctx: CanvasRenderingContext2D, c: SceneClock): void {
  const { t } = c;
  const age = t - cuts(c).eggs;
  ctx.drawImage(underPond(), 0, 0);
  camera(ctx, { x: 960 + 40 * age, y: 560 }, 1.25 - 0.1 * age, () => {
    for (let i = 0; i < 11; i++) drawWeed(ctx, { x: -120 + i * 215, y: 1180 }, 900 + ((i * 131) % 260), 0.12 * Math.sin(t * 1.2 + i), 46, i + 3, 25);
    const rng = seeded(14);
    for (let i = 0; i < 34; i++) {
      const [x, y] = [960 + (rng() - 0.5) * 760, 560 + (rng() - 0.5) * 430];
      const r = 38 + rng() * 26;
      drawEgg(ctx, x + 4 * Math.sin(t * 2 + i), y + 4 * Math.cos(t * 1.7 + i), r, 1, true, i);
    }
  });
  dab(ctx, 960, 200, 900, '255,246,190', 0.3);
}

/** The eggs' places inside the duck cut-out, own units of the mallard. */
const INSIDE: readonly Pt[] = (() => {
  const rng = seeded(23);
  return Array.from({ length: 70 }, () => {
    const [a, r] = [rng() * Math.PI * 2, Math.sqrt(rng())];
    return { x: -14 + Math.cos(a) * r * 84, y: -30 + Math.sin(a) * r * 34 };
  });
})();
const KEPT: readonly number[] = [9, 27, 44, 61];
/** The few that come through, well apart. */
const FEW: readonly Pt[] = [{ x: -62, y: -36 }, { x: -24, y: -14 }, { x: 8, y: -46 }, { x: 40, y: -18 }];

function shotLights(ctx: CanvasRenderingContext2D, c: SceneClock): void {
  const { t } = c;
  const k = cuts(c);
  fillFrame(ctx, vertical(ctx, 0, 1080, [[0, '#33507e'], [0.5, '#e99a72'], [0.72, '#ffd89a'], [0.73, '#7f8fa8'], [1, '#1d3550']]));
  ctx.save();
  ctx.globalAlpha = 0.6;
  ripples(ctx, 800, 1080, t, '#ffe9c0', 60, 31);
  ctx.restore();
  dab(ctx, 960, 620, 760, '255,226,150', 0.7);
  ctx.save();
  ctx.translate(820, 800);
  const z = 4 + 0.12 * (t - k.almost);
  ctx.scale(z, z);
  mallardShadow(ctx, '#152238');
  const last = k.few - 0.05;
  INSIDE.forEach((spot, i) => {
    const kept = KEPT.includes(i);
    const p = kept ? FEW[KEPT.indexOf(i)]! : spot;
    const dies = mixN(k.almost + 0.45, last, ((i * 37) % 70) / 70);
    const light = kept ? 1 : 1 - ramp(t, dies, dies + 0.22);
    const glow = kept ? 1 + 0.5 * ramp(t, k.few, k.few + 0.3) : 1;
    if (light < 0.02) return;
    dab(ctx, p.x, p.y, 13 * glow, '255,196,80', 0.5 * light);
    drawEgg(ctx, p.x, p.y, 4.6 * glow, light, false, i);
  });
  ctx.restore();
  for (let i = 0; i < 26; i++) softLine(ctx, [{ x: 500 + i * 36, y: 803 + ((i * 7) % 9) }, { x: 560 + i * 36, y: 803 + ((i * 5) % 9) }], 5, '#ffe6b8', 0.6, 1);
}

const DISH: readonly (readonly [number, number, number])[] = [[640, 610, 0], [860, 760, 1], [1290, 610, 2], [940, 520, -1], [1090, 660, -1], [770, 500, -1], [1180, 780, -1], [1120, 520, -1]];

function shotDish(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const { t } = c;
  const k = cuts(c);
  const near = ramp(t, k.three, k.hatch + 0.3);
  ctx.drawImage(labBench(), 0, 0);
  camera(ctx, { x: 960, y: 560 + 40 * near }, 1 + 0.05 * (t - k.dish) + 0.1 * near, () => {
    drawDish(ctx, 960, 640, 700, boil, () => {
      ripples(ctx, 330, 960, t, '#ffffff', 26, 5, 300, 1620);
      for (const [x, y, n] of DISH) {
        const born = n < 0 ? 99 : k.hatch - 0.25 + n * 0.2;
        const u = ramp(t, born, born + 0.35);
        dab(ctx, x, y + 40, 90, '30,90,110', 0.4 * (1 - u));
        if (u < 1) drawEgg(ctx, x + (n >= 0 ? 8 * Math.sin(t * 40) * ramp(t, born - 1.1, born) : 0), y, 70 * (1 - 0.35 * u), 1 - u * 0.75, true, n + 4);
        if (u > 0) {
          const swim = 46 * Math.max(0, t - born);
          drawLarva(ctx, x + (n === 1 ? -swim : swim), y - 14 * Math.sin(t * 2 + n), 350 * u, n === 1 ? -1 : 1, t + n, 0.1 * Math.sin(t * 2 + n));
          burst(ctx, { x, y }, 150, clamp01((t - born) / 0.45), '#fff3a8');
        }
      }
    });
  });
  bigText(ctx, '3 HATCHED!', 960, 150, 190, '#ffe14d', spring(t, k.hatch - 0.1), -0.03);
}

/** Two round lenses with black round them. */
function binoculars(ctx: CanvasRenderingContext2D): void {
  ctx.drawImage(bake('binoculars', 1920, 1080, (m) => {
    m.fillStyle = '#0c0d12';
    m.fillRect(0, 0, 1920, 1080);
    m.globalCompositeOperation = 'destination-out';
    for (const x of [650, 1270]) {
      m.beginPath();
      m.arc(x, 540, 505, 0, Math.PI * 2);
      m.fill();
    }
  }), 0, 0);
}

function shotWatch(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const { t } = c;
  const age = t - cuts(c).nobody;
  camera(ctx, { x: 960 + 14 * Math.sin(t * 2.1), y: 590 + 9 * Math.sin(t * 2.9) }, 1.12, () => {
    pondShot(ctx, t);
    const away = ramp(age, 0.55, 0.8);
    afloat(ctx, 'drake', 930, 830, 2.7, t, boil, { headRot: -0.22 * away, blink: hump(age, 0.35, 0.2) + hump(age, 1.0, 0.16) });
    // Whistling, all innocence.
    for (let i = 0; i < 3; i++) {
      const u = ((age - 0.5) * 0.9 + i * 0.33) % 1;
      if (age > 0.55) bigText(ctx, i % 2 ? '♪' : '♫', 1430 + 150 * u + i * 20, 470 - 150 * u, 90, '#ffffff', 0.7 + 0.4 * u, 0.2 * Math.sin(t * 5 + i), 1 - u);
    }
  });
  binoculars(ctx);
}

const FROM: Pt = { x: 420, y: 800 };
const TO: Pt = { x: 1500, y: 770 };
const arc = (u: number): Pt => ({ x: mixN(FROM.x, TO.x, u), y: mixN(FROM.y, TO.y, u) - 560 * Math.sin(Math.PI * u) });

function miniPond(ctx: CanvasRenderingContext2D, at: Pt, t: number, fishAlpha: number): void {
  dab(ctx, at.x, at.y + 30, 360, '30,70,30', 0.5);
  ctx.fillStyle = '#c9b074';
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, 322, 142, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = vertical(ctx, at.y - 130, at.y + 130, [[0, '#a9e4f2'], [0.5, '#46a9d8'], [1, '#1866ac']]);
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, 300, 124, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1a1f';
  ctx.lineWidth = 5;
  ctx.stroke();
  if (fishAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = fishAlpha;
    drawCarp(ctx, at.x - 80 + 10 * Math.sin(t), at.y - 24, 210, 1, t, 0);
    drawCarp(ctx, at.x + 96, at.y + 46, 180, -1, t + 1, 0);
    ctx.restore();
  }
}

function shotRoute(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const { t } = c;
  const k = cuts(c);
  const go = ramp(t, k.route + 0.1, k.notYet - 0.1) * 0.62;
  camera(ctx, { x: 960, y: 548 }, 1.03 + 0.015 * (t - k.route), () => {
    fillFrame(ctx, vertical(ctx, 0, 1080, [[0, '#c8e79a'], [0.5, '#86bf58'], [1, '#3f8a3e']]));
    ctx.drawImage(hillPond(), 0, 0, 1920, 500, 0, 0, 1920, 500);
    const rng = seeded(37);
    for (let i = 0; i < 260; i++) {
      const [x, y] = [rng() * 1920, 540 + rng() * 540];
      softLine(ctx, [{ x, y }, { x: x + 5, y: y - 16 }], 3.4, i % 3 ? '#2d6a30' : '#e0f29a', 0.6, 1);
    }
    miniPond(ctx, FROM, t, 1);
    miniPond(ctx, TO, t, 0);
    for (let i = 1; i < 26; i++) {
      const p = arc(i / 26);
      ctx.fillStyle = i / 26 < go ? '#1b1a1f' : 'rgba(27,26,31,0.28)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i / 26 < go ? '#ffffff' : 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const p = arc(go);
    drawMallard(ctx, { x: p.x, y: p.y + 30, k: 1.15, face: 1, sex: 'drake', rot: mixN(-0.5, 0.35, go), beat: Math.sin(t * 17) }, boil);
    bigText(ctx, '?', TO.x, TO.y - 6, 230, '#ffe14d', spring(t, k.route + 0.35), 0.06 * Math.sin(t * 3));
  });
  bigText(ctx, 'NOT YET', 960, 960, 170, '#ffffff', spring(t, k.notYet), -0.03);
}

function shotWide(ctx: CanvasRenderingContext2D, c: SceneClock): void {
  const age = c.t - cuts(c).wide;
  const near = c.t >= cuts(c).river;
  camera(ctx, { x: near ? 1000 - 12 * age : 960 + 16 * age, y: near ? 664 : 560 + 30 * age }, near ? 1.3 + 0.03 * age : 1.06 + 0.1 * age, () => ctx.drawImage(hillPond(), 0, 0));
  if (near) bigText(ctx, 'NO RIVER', 960, 930, 170, '#ffffff', spring(c.t, cuts(c).river + 0.1), -0.03);
}

function shotLookUp(ctx: CanvasRenderingContext2D, c: SceneClock, boil: number): void {
  const { t } = c;
  const k = cuts(c);
  const tilt = ramp(t, k.look, k.up + 0.35);
  const y = mixN(560, TALL_SUN.y + 10, tilt);
  camera(ctx, { x: 960, y }, 1.05 + 0.08 * tilt, () => {
    drawTall(ctx);
    if (tilt < 0.7) {
      drawWeed(ctx, { x: 420, y: 1090 }, 420, 0.12 * Math.sin(t), 0, 4);
      drawWeed(ctx, { x: 1560, y: 1090 }, 470, 0.12 * Math.sin(t + 1), 0, 6);
      drawCarp(ctx, 830 + 46 * (t - k.fish), 770, 700, 1, t, boil, -0.03);
      drawCarp(ctx, 1500 - 30 * (t - k.fish), 960, 380, -1, t + 1, boil);
      drawCarp(ctx, 330 + 24 * (t - k.fish), 640, 300, 1, t + 2, boil);
      surface(ctx, TALL_SURFACE, t);
    }
    if (tilt > 0.3) {
      const u = t - k.up;
      const at = { x: TALL_SUN.x - 20 + 130 * u, y: TALL_SUN.y + 26 - 16 * u };
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + t * 0.12;
        softLine(ctx, [{ x: TALL_SUN.x + Math.cos(a) * 310, y: TALL_SUN.y + Math.sin(a) * 310 }, { x: TALL_SUN.x + Math.cos(a) * 560, y: TALL_SUN.y + Math.sin(a) * 560 }], 34, '#fffbe0', 0.4, 4);
      }
      drawMallard(ctx, { x: at.x, y: at.y + 60, k: 2.3, face: 1, sex: 'drake', rot: -0.07, beat: Math.sin(t * 14) }, boil);
    }
  });
}

export const draw: DrawScene = (ctx, c) => {
  const { t } = c;
  const k = cuts(c);
  const boil = boilAt(t);
  if (t < k.sign) shotDawn(ctx, t, boil);
  else if (t < k.fed) shotSign(ctx, c, boil);
  else if (t < k.eggs) shotDabble(ctx, c, boil);
  else if (t < k.almost) shotEggs(ctx, c);
  else if (t < k.dish) shotLights(ctx, c);
  else if (t < k.nobody) shotDish(ctx, c, boil);
  else if (t < k.route) shotWatch(ctx, c, boil);
  else if (t < k.wide) shotRoute(ctx, c, boil);
  else if (t < k.fish || (t >= k.river && t < k.back)) shotWide(ctx, c);
  else shotLookUp(ctx, c, boil);
  // The numbers were counted in a lab; it leaves before the open question.
  if (t < k.nobody) stamp(ctx, 'COUNTED', t - c.at('digested'));
};

export function sounds(c: SceneClock): readonly SceneSound[] {
  const k = cuts(c);
  return [
    { sfx: 'rustle', at: 0.2, gain: 0.07 }, { sfx: 'click', at: k.flip + 0.05, gain: 0.2 }, { sfx: 'powerup', at: k.flip + 0.3, gain: 0.098 },
    { sfx: 'splash', at: k.fed + 0.75, gain: 0.2 }, { sfx: 'eat', at: k.fed + 1.4, gain: 0.14 }, { sfx: 'eat', at: k.fed + 2, gain: 0.14 },
    ...[0.6, 0.9, 1.2, 1.5].map((d) => ({ sfx: 'drop' as const, at: k.almost + d, gain: 0.07 })), { sfx: 'grow', at: k.few, gain: 0.084 },
    ...[0, 0.2, 0.4].map((d) => ({ sfx: 'free' as const, at: k.hatch - 0.25 + d, gain: 0.15 })), { sfx: 'click', at: k.nobody, gain: 0.14 },
    { sfx: 'squawk', at: k.route + 0.2, gain: 0.098 }, { sfx: 'drop', at: k.notYet, gain: 0.14 }, { sfx: 'splash', at: k.fish, gain: 0.084 }, { sfx: 'dash', at: k.look, gain: 0.13 }, { sfx: 'win', at: k.up, gain: 0.098 },
  ];
}
