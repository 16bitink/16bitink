import { lerp, ramp } from '../short';
import { drawMeerkat, drawScorpion, shadow } from './actors';
import type { Cast } from './cast';
import { burrow, dustPuff, sandSpray, vignette, wash } from './fx';
import { drawHolding } from './hook';
import {
  caughtAt, chillAt, CUT, digAt, emergeAt, glowAt, huntPounceAt, LIVE_AT, LUNCH_AT, PUPS_AT, SCHOOL_AT, schoolPounceAt, shrinkAt, threatAt, THEM_AT, WORKS_AT, wrap,
} from './story';

/** "In the Kalahari, meerkats hunt them for lunch.": the red dunes, a sentry, a digger; a scorpion pops out, the pounce, sat up with it. */
export function drawHunt(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const u = wrap(t);
  const push = 1 + 0.06 * ramp(u, CUT.hunt, CUT.pup);
  ctx.save();
  ctx.translate(540, 1300);
  ctx.scale(push, push);
  ctx.translate(-540, -1300);
  ctx.drawImage(cast.bg.hunt, 0, 0);
  // The sentry on watch in the distance.
  shadow(ctx, 860, 1052, 60, 10, 0.3);
  drawMeerkat(ctx, cast, boil, { at: { x: 860, y: 1050 }, scale: 0.85, body: 'stand', head: 'shut', mirror: true, nod: 0.04 * Math.sin(u * 2) });
  const ground = 1440;
  const emerge = emergeAt(t);
  // The pit it is digging, where the scorpion comes up.
  burrow(ctx, 590, ground + 6, 120);
  const pounce = huntPounceAt(t);
  // The scorpion: up out of the dug sand on "them", scuttling off to the right until it is caught.
  if (!caughtAt(t)) {
    const run = ramp(u, THEM_AT + 0.1, LUNCH_AT);
    const x = lerp(590, 700, run);
    if (emerge > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 1080, ground + 2);
      ctx.clip();
      shadow(ctx, x, ground + 30, 80, 12, 0.35 * emerge);
      drawScorpion(ctx, cast, boil, { at: { x, y: ground - 15 * 2.1 + (1 - emerge) * 70 }, scale: 2.1, pose: emerge > 0.6 && run < 0.6 ? 'alarm' : 'side', alpha: emerge });
      ctx.restore();
    }
  }
  if (caughtAt(t)) {
    const k = ramp(u, LUNCH_AT - 0.04, LUNCH_AT + 0.25);
    shadow(ctx, 560, ground + 26, 200, 26, 0.4);
    drawHolding(ctx, cast, boil, { place: { at: { x: 560, y: ground + 26 }, scale: 1.9, body: 'sit', head: 'bite', nod: -0.04 * Math.sin(u * 6) }, scorpionScale: 2.4, pose: 'side', wiggle: Math.sin(u * 9) });
    dustPuff(ctx, 600, ground + 26, k, 120);
  } else if (pounce > 0) {
    const x = lerp(300, 560, pounce);
    const y = ground + 26 - Math.sin(pounce * Math.PI) * 120;
    drawMeerkat(ctx, cast, boil, { at: { x, y }, scale: 1.9, body: 'pounce', head: 'bite', roll: lerp(-0.2, 0.15, pounce) });
  } else {
    shadow(ctx, 300, ground + 28, 200, 24, 0.4);
    drawMeerkat(ctx, cast, boil, { at: { x: 300, y: ground + 26 }, scale: 1.9, body: 'dig', head: 'shut', nod: 0.12 * digAt(t) });
    sandSpray(ctx, 450, ground + 10, digAt(t) > 0 ? 1 : 0, u, -1, 1.2);
  }
  ctx.restore();
  vignette(ctx, 540, 1200, 0.35);
}

/** "But a baby meerkat can't handle one yet…": the pup shrinking back from a scorpion raising its pincers; the light cools. */
export function drawPup(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const u = wrap(t);
  const push = 1 + 0.08 * ramp(u, CUT.pup, CUT.snip);
  const shrink = shrinkAt(t);
  const threat = threatAt(t);
  ctx.save();
  ctx.translate(380, 1350);
  ctx.scale(push, push);
  ctx.translate(-380, -1350);
  ctx.drawImage(cast.bg.pup, 0, 0);
  const ground = 1420;
  const tremble = shrink * Math.sin(u * 60) * 2.5;
  const px = 330 - 50 * shrink + tremble;
  shadow(ctx, px, ground + 4, 150, 20, 0.4);
  drawMeerkat(ctx, cast, boil, { at: { x: px, y: ground }, scale: 1.75, body: 'crouch', head: 'wide', headK: 1.5, roll: -0.08 * shrink, nod: -0.12 * shrink, pup: true });
  const sx = 760 - 50 * threat;
  shadow(ctx, sx, ground + 4, 130, 16, 0.35);
  drawScorpion(ctx, cast, boil, { at: { x: sx, y: ground - 15 * 2.6 }, scale: 2.6, pose: threat > 0.3 ? 'alarm' : 'side', mirror: true, rotation: 0.02 * Math.sin(u * 7) });
  ctx.restore();
  wash(ctx, '#2c3a66', 0.22 * chillAt(t), 'multiply');
  vignette(ctx, 540, 1250, 0.55);
}

/** "Scorpion school.": the pup pounces clumsily and lands nose-first in the sand; two grown-ups watch. */
export function drawSchool(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const u = wrap(t);
  const k = schoolPounceAt(t);
  ctx.drawImage(cast.bg.snip, 0, 0);
  const ground = 1440;
  // The teachers, sat up behind, heads tilting as they watch.
  for (const [x, m, n] of [[220, false, 0], [880, true, 1]] as const) {
    shadow(ctx, x, 1194, 90, 12, 0.3);
    drawMeerkat(ctx, cast, boil, { at: { x, y: 1190 }, scale: 1.15, body: 'stand', head: u > SCHOOL_AT ? 'grin' : 'shut', mirror: m, nod: 0.15 * Math.sin(u * 3 + n) + 0.12 });
  }
  // The scorpion skitters aside as the pup comes down.
  const sx = lerp(640, 800, ramp(u, SCHOOL_AT, SCHOOL_AT + 0.4));
  shadow(ctx, sx, ground + 2, 90, 12, 0.35);
  drawScorpion(ctx, cast, boil, { at: { x: sx, y: ground - 15 * 2 }, scale: 2, pose: 'alarmSnipped', mirror: sx < 700 });
  if (k < 1) {
    const x = lerp(260, 600, k);
    const y = ground - Math.sin(k * Math.PI) * 200;
    shadow(ctx, x, ground + 4, 140, 18, 0.3 * (1 - Math.sin(k * Math.PI)));
    drawMeerkat(ctx, cast, boil, { at: { x, y }, scale: 1.25, body: 'pounce', head: 'wide', headK: 1.5, roll: lerp(-0.35, 0.45, k), pup: true });
  } else {
    const wob = Math.sin((u - SCHOOL_AT - 0.42) * 18) * Math.max(0, 1 - (u - SCHOOL_AT - 0.42) * 2) * 0.1;
    shadow(ctx, 600, ground + 4, 140, 18, 0.4);
    drawMeerkat(ctx, cast, boil, { at: { x: 600, y: ground + 6 }, scale: 1.25, body: 'dig', head: 'wide', headK: 1.5, nod: 0.3, roll: 0.12 + wob, pup: true });
    dustPuff(ctx, 690, ground, ramp(u, SCHOOL_AT + 0.42, SCHOOL_AT + 0.9), 110);
  }
  vignette(ctx, 540, 1250, 0.35);
}

/** "And it works: pups that practised on live ones": three pups each at a snipped scorpion, the warm light swelling. */
export function drawPups(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const u = wrap(t);
  ctx.drawImage(cast.bg.pups, 0, 0);
  const rows = [
    { x: 170, y: 1130, s: 1.05, n: 0, from: PUPS_AT - 0.3 },
    { x: 560, y: 1330, s: 1.3, n: 1, from: PUPS_AT },
    { x: 200, y: 1560, s: 1.45, n: 2, from: LIVE_AT - 0.2 },
  ];
  for (const r of rows) {
    const go = ramp(u, r.from, r.from + 0.3);
    const peck = Math.max(0, Math.sin((u - r.from) * 7 + r.n)) * go;
    const sx = r.x + 300 * r.s + 10 * Math.sin(u * 5 + r.n);
    shadow(ctx, sx, r.y + 2, 70 * r.s, 10 * r.s, 0.35);
    drawScorpion(ctx, cast, boil, { at: { x: sx, y: r.y - 15 * 1.6 * r.s }, scale: 1.6 * r.s, pose: peck > 0.6 ? 'alarmSnipped' : 'snipped', mirror: true });
    shadow(ctx, r.x + 40 * r.s, r.y + 2, 130 * r.s, 14 * r.s, 0.35);
    drawMeerkat(ctx, cast, boil, { at: { x: r.x + 30 * peck * r.s, y: r.y }, scale: r.s, body: 'four', head: peck > 0.5 ? 'chomp' : 'shut', headK: 1.45, nod: 0.25 * peck, pup: true });
  }
  wash(ctx, '#ffcf7a', 0.22 * glowAt(t), 'soft-light');
  wash(ctx, '#ffd890', 0.12 * glowAt(t) * (0.8 + 0.2 * Math.sin((u - WORKS_AT) * 6)), 'screen');
  vignette(ctx, 540, 1300, 0.3);
}
