import type { Pt } from '../../../../src/art/pen';
import { makeSprite, type Sprite } from '../../sprites';
import { drawPuffer, type PufferLook } from '../../puffercircle/fishfx';
import { dab } from '../../seal/art/paint';
import { clamp01, lerp, ramp, smooth } from '../../short';
import { drawBullfrog } from '../art/bullfrog';
import { BULLFROG_FRONT, drawFront } from '../art/frontFace';
import { clock, CREAM, crossSign, frogFlag, gloveHand, impact, napkin, notebook, popIn, rays, shout, writeLine, writeOne } from '../art/gags';
import { drawInside, floorY, signpost } from '../art/inside';
import { drawNewt, drawNewtFront } from '../art/newt';
import { lab, lookAt, mixPan, pond, through } from '../art/places';
import { baked, boilOf, pinned, rod } from '../art/wash';
import type { DrawScene, SceneClock, SceneSound } from '../contract';

/**
 * Level 4, the newt: one lab test (Brodie 1968). A bullfrog is GIVEN a
 * rough-skinned newt; ten minutes later the frog's little flag droops, and
 * five minutes after that its mouth opens and the newt climbs out.
 */

const BANK = 800;
const TABLE = 780;

const beats = (c: SceneClock) => ({
  same: c.at('Same') - 0.12,
  worse: c.at('Much') - 0.1,
  sixties: c.at('In the 1960s') - 0.12,
  what: c.at('what happens'),
  bull: c.at('a bullfrog') - 0.1,
  eats: c.at('eats'),
  name: c.at('rough-skinned'),
  skin: c.at("The newt's skin") - 0.1,
  tetro: c.at('tetrodotoxin'),
  poison: c.at('the same poison') - 0.05,
  puffer: c.at('pufferfish'),
  ten: c.at('Ten minutes') - 0.12,
  dead: c.at('dead'),
  five: c.at('And five') - 0.1,
  mouth: c.at('its mouth') - 0.05,
  opened: c.at('opened'),
  climbed: c.at('climbed'),
  unharmed: c.at('Unharmed') - 0.08,
  test: c.at('one test') - 0.12,
  oneLab: c.at('one lab'),
  frogs: c.at('But I think') - 0.12,
  message: c.at('got the message'),
});
type Beats = ReturnType<typeof beats>;

let pufferSprite: Sprite | undefined;
const puffer = (): Sprite => (pufferSprite ??= makeSprite('puffer', 6));

/** The game's paper puffer, washed in its living colours: sandy olive above, cream below. */
function colouredPuffer(ctx: CanvasRenderingContext2D, look: PufferLook, boil: number): void {
  const c = baked('pufferLayer', 900, 900, () => undefined).getContext('2d')!;
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, 900, 900);
  drawPuffer(c, puffer(), boil, { ...look, x: 450, y: 450 });
  const g = c.createLinearGradient(0, 450 - look.length * 0.55, 0, 450 + look.length * 0.55);
  for (const [at, col] of [[0, '#b98a34'], [0.42, '#e8c25c'], [0.62, '#fff2cc'], [1, '#ffffff']] as const) g.addColorStop(at, col);
  c.globalCompositeOperation = 'multiply';
  const m = baked('pufferMask', 900, 900, () => undefined).getContext('2d')!;
  m.save();
  m.globalCompositeOperation = 'copy';
  m.drawImage(c.canvas, 0, 0);
  m.globalCompositeOperation = 'source-in';
  m.fillStyle = g;
  m.fillRect(0, 0, 900, 900);
  m.restore();
  c.drawImage(m.canvas, 0, 0);
  c.restore();
  ctx.drawImage(c.canvas, look.x - 450, look.y - 450);
}

function meet(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const boil = boilOf(t);
  const cam = mixPan(lookAt(1090, 500, 1.02), lookAt(1180, 450, 1.25), smooth(t / b.same));
  pond(ctx, cam);
  through(ctx, cam, () => drawBullfrog(ctx, { x: 960, y: BANK + 50, k: 3.5, face: 1, look: 0.4, blink: ramp(t, 0.7, 0.78) * (1 - ramp(t, 0.84, 0.94)) }, boil));
}

function sameStomach(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  drawInside(ctx, { camX: lerp(1240, 1330, (t - b.same) / 1.1), camY: 590, z: 1.2, t, boil: boilOf(t), light: 1, signs: false }, () => signpost(ctx, 1450, floorY(1450), 'STOMACH (AGAIN)', boilOf(t), false, 1.9 * popIn(t, b.same + 0.05)));
}

function worse(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.worse;
  const boil = boilOf(t);
  const cam = mixPan(lookAt(1120, 600, 1.15), lookAt(1170, 610, 1.32), smooth(s / 1.7));
  pond(ctx, cam);
  through(ctx, cam, () => {
    drawBullfrog(ctx, { x: 730, y: BANK + 20, k: 3.1, face: 1, look: 1 }, boil);
    const x = 2060 - 520 * smooth(s / 1.35);
    drawNewt(ctx, { x, y: BANK + 100, k: 1.9, face: -1, step: x / 22, stride: 1 - ramp(s, 1.1, 1.4), smile: 0.9, t, boil });
  });
}

function sixties(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.sixties;
  const boil = boilOf(t);
  const cam = mixPan(lookAt(1110, 540, 1), lookAt(1120, 600, 1.16), smooth(s / 3.4));
  lab(ctx, cam);
  through(ctx, cam, () => {
    const [u1, u2, u3] = [ramp(t, b.sixties + 0.2, b.sixties + 0.75), ramp(t, b.what - 0.75, b.what - 0.05), ramp(t, b.what, b.what + 0.6)];
    notebook(ctx, 600, 350, 1.04, -0.035, boil, () => {
      writeLine(ctx, '1960s', 130, 80, 110, u1, '#b8322c');
      writeLine(ctx, 'What happens when', 130, 235, 100, u2);
      writeLine(ctx, 'a bullfrog eats', 130, 370, 100, u3);
      writeLine(ctx, 'a newt…?', 130, 505, 100, ramp(t, b.what + 0.45, b.bull));
    });
    // The pencil and the glove follow the writing.
    const row = u3 > 0 ? 2 : u2 > 0 ? 1 : 0;
    const uu = [u1, u2, u3][row]!;
    const tip: Pt = { x: 740 + uu * [180, 660, 560][row]!, y: [440, 590, 730][row]! + 8 * Math.sin(t * 28) };
    rod(ctx, [tip, { x: tip.x + 86, y: tip.y - 122 }], 15, '#f0b83c', 2);
    rod(ctx, [tip, { x: tip.x + 9, y: tip.y - 13 }], 7, '#2a2438', 1.5);
    gloveHand(ctx, tip.x + 26, tip.y - 34, 1.3, boil);
  });
}

function offered(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.bull;
  const boil = boilOf(t);
  const gulpAt = b.skin - 0.42;
  const open = ramp(t, b.eats - 0.1, b.eats + 0.25) * (1 - ramp(t, gulpAt - 0.06, gulpAt + 0.05));
  const cam = mixPan(lookAt(1110, 560, 1.05), lookAt(1160, 560, 1.2), smooth(s / 2.4));
  lab(ctx, cam);
  through(ctx, cam, () => {
    const frog = { x: 760, y: TABLE + 60, k: 3.2, face: 1 as const };
    const down = smooth(s / 1.1);
    const go = ramp(t, gulpAt - 0.22, gulpAt);
    const p = { x: lerp(1560, 1270, go), y: lerp(330, 560, down) - 60 * go };
    const newt = (): void => {
      if (go < 1) drawNewt(ctx, { x: p.x, y: p.y + 60, k: 1.65 * (1 - 0.35 * go), face: -1, a: 0.06 * Math.sin(t * 4), step: t * 9, stride: 0.5, smile: 0.8, t, boil });
    };
    drawBullfrog(ctx, { ...frog, gape: open, look: 0.9, press: Math.sin(Math.PI * clamp01((t - gulpAt - 0.02) / 0.4)), gulp: clamp01((t - gulpAt) / 0.42) }, boil);
    newt();
    gloveHand(ctx, 1560 + 420 * go, lerp(330, 560, down) + 10 - 260 * go, 1.45, boil);
  });
  shout(ctx, 'ROUGH-SKINNED NEWT', 1390, 150, 100, t, b.name);
}

function skin(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.skin;
  const boil = boilOf(t);
  const both = ramp(t, b.poison, b.poison + 0.35);
  rays(ctx, 1110, 620, t, '#7a4fb8', '#5a3494');
  const toxic = ramp(s, 0.4, 1.1);
  drawNewt(ctx, { x: lerp(1080, 720, both), y: lerp(840, 890, both), k: lerp(4.6, 2.3, both) + 0.12 * s, face: 1, toxic, step: 0.6, smile: 0.9, t, boil });
  if (both > 0) {
    const puff = popIn(t, b.puffer, 0.4);
    const len = 240 + 170 * puff;
    dab(ctx, 1560, 640, 420, '255,240,190', 0.35 * both);
    colouredPuffer(ctx, { x: lerp(2300, 1560, both), y: 640 + 14 * Math.sin(t * 3), length: len, mirrored: true, beat: t * 6, effort: 0.3, spines: puff, smug: 0.5 }, boil);
    const eq = popIn(t, b.poison + 0.2);
    if (eq > 0) for (const d of [-1, 1]) rod(ctx, [{ x: 1205 - 48 * eq, y: 660 + 32 * d }, { x: 1205 + 48 * eq, y: 660 + 32 * d }], 30, CREAM, 6);
  }
  shout(ctx, 'TETRODOTOXIN', 1110, 160, 170, t, b.tetro, 1e9, '#e2b0ff');
}

function tenMinutes(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.ten;
  const boil = boilOf(t);
  const droop = ramp(t, b.dead - 0.25, b.dead + 0.4);
  const mins = 10 * ramp(t, b.ten + 0.1, b.dead - 0.5);
  const cam = mixPan(lookAt(1110, 540, 1), lookAt(1110, 560, 1.12), smooth(s / 2.6));
  lab(ctx, cam, 0.2 + 0.4 * droop);
  through(ctx, cam, () => {
    frogFlag(ctx, 800, TABLE + 90, 2.05, droop, t, boil);
    clock(ctx, 1480, 470, 215, mins, `${Math.max(0, Math.round(mins))} MIN`, boil);
    const k = popIn(t, b.dead + 0.12);
    if (k > 0) crossSign(ctx, 1130, TABLE + 150, 1.5 * k, boil);
  });
}

function climbsOut(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.five;
  const boil = boilOf(t);
  const near = ramp(t, b.mouth - 0.3, b.opened + 0.5);
  const cam = mixPan(lookAt(1110, 560, 1.02), lookAt(1330, 600, 1.5), near);
  lab(ctx, cam, 0.55 * (1 - 0.6 * ramp(t, b.climbed, b.climbed + 0.5)));
  // A door doesn't fly open: it creaks, sticks, then swings.
  const gape = 0.3 * ramp(t, b.mouth, b.mouth + 0.3) + 0.7 * ramp(t, b.opened, b.opened + 0.42);
  const out = ramp(t, b.climbed - 0.55, b.unharmed - 0.02);
  through(ctx, cam, () => {
    const frog = { x: 800, y: TABLE + 60, k: 3.3, face: 1 as const };
    const m = { x: lerp(1000, 1500, out), y: lerp(560, TABLE + 100, out * out) };
    const newt = (): void => {
      if (out > 0) drawNewt(ctx, { x: m.x, y: m.y, k: 1.6, face: 1, a: 0.42 * Math.sin(Math.PI * Math.min(1, out * 1.05)), step: t * 13, stride: 0.9, smile: 0.9, t, boil });
    };
    drawBullfrog(ctx, { ...frog, gape, blink: 1 }, boil, pinned(ctx, newt));
    if (gape > 0.3 && out < 0.05) dab(ctx, 1150, 560, 200, '255,210,140', 0.25 * gape);
    frogFlag(ctx, 470, TABLE + 60, 1.3, 1, t, boil);
    clock(ctx, 1580, 330, 135, lerp(10, 15, ramp(s, 0.35, 1.2)), s < 0.6 ? '10 MIN' : '+5 MIN', boil, 1 - ramp(t, b.mouth + 0.2, b.mouth + 0.6));
  });
}

function unharmed(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.unharmed;
  const boil = boilOf(t);
  const walk = smooth((s - 0.75) / 1.1);
  const cam = lookAt(1110, 560, 1.06);
  lab(ctx, cam);
  through(ctx, cam, () => drawBullfrog(ctx, { x: 640, y: TABLE + 20, k: 2.1, face: 1, gape: 0.8 * (1 - ramp(s, 0.4, 0.8)), blink: 1 }, boil));
  drawNewtFront(ctx, { x: 1140, y: lerp(980, 1330, walk), k: lerp(2.1, 3.5, walk), step: s * 11, stride: ramp(s, 0.7, 0.85), brush: ramp(s, 0.05, 0.2) * (1 - ramp(s, 0.62, 0.8)), smug: 1, t, boil });
  shout(ctx, 'UNHARMED!', 1110, 140, 170, t, b.unharmed + 0.05, 1e9, '#ffa03c');
}

function oneTest(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.test;
  const boil = boilOf(t);
  const cam = mixPan(lookAt(1130, 600, 1.12), lookAt(1130, 620, 1.3), smooth(s / 2));
  lab(ctx, cam);
  through(ctx, cam, () => notebook(ctx, 620, 330, 1.04, 0.03, boil, () => {
    writeLine(ctx, 'Tests done:', 130, 130, 120, 1);
    const u = ramp(t, b.test + 0.1, b.test + 0.4);
    writeOne(ctx, 720, 172, 125, u, boil);
    writeLine(ctx, 'Labs:', 130, 330, 120, ramp(t, b.oneLab - 0.5, b.oneLab - 0.2));
    const v = ramp(t, b.oneLab, b.oneLab + 0.2);
    writeOne(ctx, 490, 372, 125, v, boil);
    writeLine(ctx, 'The newt says hi.', 130, 505, 84, ramp(t, b.oneLab + 0.25, b.oneLab + 0.6), '#d0641a');
  }));
  impact(ctx, 1450, 420, 130, (t - b.test - 0.35) / 0.35, '#ffcf33');
}

const GUESTS = [{ x: 560, y: 480 }, { x: 1085, y: 450 }, { x: 1610, y: 480 }] as const;

function message(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const s = t - b.frogs;
  const boil = boilOf(t);
  const cam = mixPan(lookAt(1110, 560, 1), lookAt(1110, 545, 1.05), smooth(s / 2));
  pond(ctx, cam);
  through(ctx, cam, () => {
    const nx = lerp(150, 1960, s / 2.2);
    GUESTS.forEach((g, i) => {
      const away = ramp(t, b.message - 0.45 + i * 0.16, b.message + 0.05 + i * 0.16);
      const gaze = Math.max(-1, Math.min(1, (nx - g.x) / 420));
      drawFront(ctx, BULLFROG_FRONT, { x: g.x, y: g.y, k: 1.32, smile: 0.5 - 1.2 * away, look: gaze, lookY: 0.7, sweat: away, hold: away * (1 - ramp(away, 0.85, 1) * 0.4), t, boil }, () => {
        napkin(ctx, 0, lerp(122, 262, away), 1.05, away, boil);
      });
    });
    drawNewt(ctx, { x: nx, y: BANK + 200, k: 1.5, face: 1, step: nx / 20, stride: 1, smile: 1, t, boil });
  });
}

export const draw: DrawScene = (ctx, c) => {
  const b = beats(c);
  const t = c.t;
  if (t < b.same) meet(ctx, t, b);
  else if (t < b.worse) sameStomach(ctx, t, b);
  else if (t < b.sixties) worse(ctx, t, b);
  else if (t < b.bull) sixties(ctx, t, b);
  else if (t < b.skin) offered(ctx, t, b);
  else if (t < b.ten) skin(ctx, t, b);
  else if (t < b.five) tenMinutes(ctx, t, b);
  else if (t < b.unharmed) climbsOut(ctx, t, b);
  else if (t < b.test) unharmed(ctx, t, b);
  else if (t < b.frogs) oneTest(ctx, t, b);
  else message(ctx, t, b);
};

export function sounds(c: SceneClock): SceneSound[] {
  const b = beats(c);
  return [
    { sfx: 'drop', at: b.same + 0.1 }, { sfx: 'rustle', at: b.worse + 0.1 }, { sfx: 'rustle', at: b.sixties + 0.2 }, { sfx: 'rustle', at: b.what - 0.7 }, { sfx: 'rustle', at: b.what },
    { sfx: 'eatBig', at: b.skin - 0.42 }, { sfx: 'spotted', at: b.tetro }, { sfx: 'grow', at: b.puffer, gain: 0.18 },
    ...[0, 1, 2, 3].map((i): SceneSound => ({ sfx: 'click', at: b.ten + 0.2 + i * 0.4, gain: 0.1 })),
    { sfx: 'drop', at: b.dead + 0.12, gain: 0.18 }, { sfx: 'clang', at: b.opened, gain: 0.08 }, { sfx: 'free', at: b.climbed }, { sfx: 'powerup', at: b.unharmed + 0.05 },
    { sfx: 'click', at: b.test + 0.35, gain: 0.2 }, ...[0, 1, 2].map((i): SceneSound => ({ sfx: 'rustle', at: b.message - 0.4 + i * 0.16, gain: 0.1 })),
  ];
}
