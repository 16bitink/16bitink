import { PAPER } from '../../../src/art/pen';
import { VIDEO } from '../short';
import { LOOP_S, WATER_Y } from './story';

/** The cold North Atlantic in a split view: the overcast sky above the waterline, the dark green-grey sea below. */

const TWO_PI = Math.PI * 2;
const W = VIDEO.width;
const H = VIDEO.height;

/** The waterline's height at x: a slow swell and a ripple, whole cycles over the loop. */
export function surfaceY(x: number, t: number): number {
  return WATER_Y + 7 * Math.sin(x * 0.011 + (TWO_PI * 4 * t) / LOOP_S) + 3 * Math.sin(x * 0.037 - (TWO_PI * 8 * t) / LOOP_S);
}

function waterPath(c: CanvasRenderingContext2D, t: number): void {
  c.beginPath();
  c.moveTo(-W, 3 * H);
  for (let x = -W; x <= 2 * W; x += 12) c.lineTo(x, surfaceY(x, t));
  c.lineTo(2 * W, 3 * H);
  c.closePath();
}

export function drawSky(c: CanvasRenderingContext2D, t: number): void {
  const g = c.createLinearGradient(0, -400, 0, WATER_Y);
  g.addColorStop(0, '#8296a2');
  g.addColorStop(0.6, '#b4c3c9');
  g.addColorStop(1, '#d6dfdf');
  c.fillStyle = g;
  c.fillRect(-W, -1200, 3 * W, WATER_Y + 1200 + 40);
  // A pale sun low behind the cloud and pen-drawn cloud bands drifting by whole screens over the loop.
  c.fillStyle = 'rgba(255,248,226,0.55)';
  c.beginPath();
  c.arc(250, 560, 90, 0, TWO_PI);
  c.fill();
  c.save();
  c.strokeStyle = 'rgba(244,237,220,0.55)';
  c.lineCap = 'round';
  c.lineWidth = 5;
  for (let i = 0; i < 9; i++) {
    const y = 230 + i * 62;
    const x = ((i * 337 + (t / LOOP_S) * (W + 400) * (1 + (i % 3))) % (W + 400)) - 200;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 110, y - 14, x + 240 + 30 * (i % 3), y + 2);
    c.stroke();
  }
  c.restore();
}

export function drawSea(c: CanvasRenderingContext2D, t: number): void {
  c.save();
  waterPath(c, t);
  const g = c.createLinearGradient(0, WATER_Y, 0, WATER_Y + 1300);
  g.addColorStop(0, '#4e7482');
  g.addColorStop(0.35, '#2f5463');
  g.addColorStop(1, '#10222d');
  c.fillStyle = g;
  c.fill();
  c.clip();
  // Faint light shafts slanting down from the surface, swaying a whole cycle per loop.
  for (let i = 0; i < 5; i++) {
    const x0 = -100 + i * 260 + 40 * Math.sin((TWO_PI * t) / LOOP_S + i * 1.7);
    const sg = c.createLinearGradient(0, WATER_Y, 0, WATER_Y + 900);
    sg.addColorStop(0, 'rgba(190,226,232,0.20)');
    sg.addColorStop(1, 'rgba(190,226,232,0)');
    c.fillStyle = sg;
    c.beginPath();
    c.moveTo(x0, WATER_Y);
    c.lineTo(x0 + 90, WATER_Y);
    c.lineTo(x0 + 330, WATER_Y + 900);
    c.lineTo(x0 + 120, WATER_Y + 900);
    c.closePath();
    c.fill();
  }
  // Slow motes drifting up in the cold water, bigger and fainter the deeper they are.
  const span = 1300;
  for (let i = 0; i < 70; i++) {
    const x = (i * 197) % W;
    const y = WATER_Y + 30 + ((i * 331 + (1 - t / LOOP_S) * span) % span);
    const deep = (y - WATER_Y) / span;
    c.fillStyle = `rgba(214,232,236,${(0.4 - 0.22 * deep).toFixed(3)})`;
    c.beginPath();
    c.arc(x + 14 * Math.sin((TWO_PI * 2 * t) / LOOP_S + i), y, 2 + (i % 3) + 2 * deep, 0, TWO_PI);
    c.fill();
  }
  // A few small silvery fish far below, crossing and looping round (whole screens per loop).
  c.fillStyle = 'rgba(150,188,198,0.22)';
  for (let i = 0; i < 6; i++) {
    const x = ((i * 211 + (t / LOOP_S) * (W + 200) * (i % 2 ? 1 : -1)) % (W + 200) + (W + 200)) % (W + 200) - 100;
    const y = WATER_Y + 700 + i * 70;
    const dir = i % 2 ? 1 : -1;
    c.beginPath();
    c.ellipse(x, y, 22, 7, 0, 0, TWO_PI);
    c.moveTo(x - dir * 18, y);
    c.lineTo(x - dir * 34, y - 8);
    c.lineTo(x - dir * 34, y + 8);
    c.fill();
  }
  c.restore();
}

/** The water's veil over whatever is under it (the puffin's feet, the fish): a cool tint, softer with depth. */
export function drawVeil(c: CanvasRenderingContext2D, t: number): void {
  c.save();
  waterPath(c, t);
  const g = c.createLinearGradient(0, WATER_Y, 0, WATER_Y + 700);
  g.addColorStop(0, 'rgba(66,112,128,0.5)');
  g.addColorStop(1, 'rgba(20,44,58,0.28)');
  c.fillStyle = g;
  c.fill();
  c.restore();
}

/** The waterline: a pale pen line along the swell, with short ripples. */
export function drawSurface(c: CanvasRenderingContext2D, t: number): void {
  c.save();
  c.strokeStyle = PAPER;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.globalAlpha = 0.85;
  c.lineWidth = 4;
  c.beginPath();
  for (let x = -W; x <= 2 * W; x += 10) (x === -W ? c.moveTo(x, surfaceY(x, t)) : c.lineTo(x, surfaceY(x, t)));
  c.stroke();
  c.globalAlpha = 0.4;
  c.lineWidth = 3;
  for (let i = 0; i < 10; i++) {
    const x = (i * 131 + (t / LOOP_S) * (W + 200) * 2) % (W + 200) - 100;
    const y = WATER_Y + 26 + (i % 4) * 26;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 40, y - 8, x + 84, y);
    c.stroke();
  }
  c.restore();
}

/** A splash crown: droplets thrown up and a ring along the surface, for `age` seconds since it began. */
export function drawSplash(c: CanvasRenderingContext2D, x: number, age: number, size: number): void {
  if (age < 0 || age > 1.1) return;
  c.save();
  c.strokeStyle = PAPER;
  c.fillStyle = PAPER;
  c.lineCap = 'round';
  const fade = 1 - age / 1.1;
  c.globalAlpha = Math.min(1, fade * 1.6);
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI * (0.08 + (0.84 * i) / 15);
    const speed = size * (0.9 + 0.5 * ((i * 7) % 5) / 4);
    const px = x + Math.cos(a) * speed * age * 1.4;
    const py = WATER_Y + Math.sin(a) * speed * age * 1.6 + 700 * age * age * (size / 200);
    c.beginPath();
    c.arc(px, py, Math.max(2, 9 * fade * (0.6 + 0.4 * ((i * 3) % 4) / 3)), 0, TWO_PI);
    c.fill();
  }
  c.lineWidth = 5;
  c.beginPath();
  c.ellipse(x, WATER_Y + 4, size * (0.3 + age * 1.6), 10 + 18 * age, 0, Math.PI, TWO_PI);
  c.stroke();
  c.restore();
}

/** Bubbles rising from `x`, for a while after `since`. */
export function drawBubbles(c: CanvasRenderingContext2D, x: number, y: number, age: number, spread: number): void {
  if (age < 0 || age > 2.2) return;
  c.save();
  c.strokeStyle = 'rgba(232,244,246,0.8)';
  c.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const rise = age * (160 + 40 * (i % 3));
    const by = y - rise;
    if (by < WATER_Y + 6) continue;
    c.globalAlpha = Math.max(0, 1 - age / 2.2);
    c.beginPath();
    c.arc(x + ((i * 53) % spread) - spread / 2 + 10 * Math.sin(age * 4 + i), by, 5 + (i % 4) * 3, 0, TWO_PI);
    c.stroke();
  }
  c.restore();
}
