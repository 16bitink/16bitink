import { INK } from '../../../../src/art/pen';
import { placeholderWhale, type RawWhale } from './contract';
import type { WhaleId } from './ids';

/**
 * The labelled placeholders for the cetaceans with no painting yet, each in
 * its build and colours, with the one mark that makes it read (MISSING.md
 * has the painters' briefs): the vaquita's eye ring and lip patch, the
 * beluga's melon, the narwhal's spots and tusk, the gray whale's mottling and
 * barnacles, the bowhead's white chin and bowed mouth, the fin whale's dark
 * left jaw. Perucetus is only ever a dashed ghost (twist.ts), never filled.
 */

const dots = (ctx: CanvasRenderingContext2D, len: number, d: number, n: number, colour: string, r: number, seed: number, from = 0.05, to = 0.9): void => {
  ctx.fillStyle = colour;
  for (let i = 0; i < n; i++) {
    const u = (Math.sin(i * 12.9898 + seed) * 43758.5453) % 1;
    const v = (Math.sin(i * 78.233 + seed) * 12345.678) % 1;
    const x = -(from + (to - from) * Math.abs(u)) * len;
    const y = (Math.abs(v) - 0.6) * d * 0.9;
    ctx.beginPath();
    ctx.ellipse(x, y, r * len * (0.6 + Math.abs(u)), r * len * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
};

/** The narwhal's tusk: a spiralled ivory tooth from the upper left jaw, `u` of its full 9 ft (0.59 of the body). */
function drawTusk(ctx: CanvasRenderingContext2D, len: number, u: number): void {
  const t = len * 0.59 * u;
  if (t < 1) return;
  ctx.save();
  ctx.translate(-len * 0.01, -len * 0.012);
  ctx.rotate(-0.04);
  ctx.fillStyle = '#efe4c6';
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1, len * 0.003);
  ctx.beginPath();
  ctx.moveTo(0, -len * 0.006);
  ctx.lineTo(t, -len * 0.001);
  ctx.lineTo(t, len * 0.001);
  ctx.lineTo(0, len * 0.006);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = Math.max(0.6, len * 0.0015);
  for (let x = len * 0.02; x < t; x += len * 0.02) {
    ctx.beginPath();
    ctx.moveTo(x, -len * 0.005 * (1 - x / t));
    ctx.lineTo(x + len * 0.008, len * 0.005 * (1 - x / t));
    ctx.stroke();
  }
  ctx.restore();
}

export const PLACEHOLDERS: Partial<Record<WhaleId, RawWhale>> = {
  vaquita: placeholderWhale('vaquita', 'VAQUITA', { depth: 0.24, head: 'round', dorsal: 'low', flipper: 0.12 }, {
    back: '#6f7880', belly: '#d9dcd8',
    marks: (c, len, d) => {
      c.fillStyle = '#15171a';
      c.beginPath();
      c.ellipse(-0.1 * len, d * 0.08, len * 0.022, len * 0.016, 0, 0, Math.PI * 2);
      c.ellipse(-0.02 * len, d * 0.14, len * 0.025, len * 0.012, 0.2, 0, Math.PI * 2);
      c.fill();
    },
  }, { along: 0.04, below: 0.05 }),
  beluga: placeholderWhale('beluga', 'BELUGA', { depth: 0.22, head: 'melon', dorsal: 'none', flipper: 0.12 }, { back: '#f2f0ea', belly: '#e4e2dc' }, { along: 0.04, below: 0.05 }),
  narwhal: placeholderWhale('narwhal', 'NARWHAL', { depth: 0.2, head: 'round', dorsal: 'none', flipper: 0.1 }, {
    back: '#59636c', belly: '#e9e6dc',
    marks: (c, len, d) => dots(c, len, d, 70, 'rgba(25,30,36,0.75)', 0.006, 3),
  }, { along: 0.04, below: 0.05 }, { drawExtra: (c, len, u) => drawTusk(c, len, u) }),
  pilot: placeholderWhale('pilot', 'LONG-FINNED PILOT WHALE', { depth: 0.18, head: 'round', dorsal: 'falcate', flipper: 0.2 }, { back: '#22262c', belly: '#4a5058' }, { along: 0.04, below: 0.05 }),
  gray: placeholderWhale('gray', 'GRAY WHALE', { depth: 0.18, head: 'rorqual', dorsal: 'hump', flipper: 0.12 }, {
    back: '#7c858c', belly: '#9aa2a6',
    marks: (c, len, d) => {
      dots(c, len, d, 90, 'rgba(225,228,224,0.6)', 0.008, 7);
      dots(c, len, d, 40, 'rgba(240,236,220,0.95)', 0.004, 11, 0.02, 0.3);
    },
  }, { along: 0.05, below: 0.05 }),
  bowhead: placeholderWhale('bowhead', 'BOWHEAD', { depth: 0.26, head: 'bow', dorsal: 'none', flipper: 0.1 }, {
    back: '#17191d', belly: '#24272c',
    marks: (c, len, d) => {
      c.fillStyle = '#ecebe4';
      c.beginPath();
      c.ellipse(-0.08 * len, d * 0.42, len * 0.08, d * 0.16, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#9aa0a8';
      c.lineWidth = len * 0.004;
      c.beginPath();
      c.moveTo(-0.005 * len, d * 0.05);
      c.quadraticCurveTo(-0.2 * len, -d * 0.35, -0.3 * len, d * 0.12);
      c.stroke();
    },
  }, { along: 0.06, below: 0.06 }),
  fin: placeholderWhale('fin', 'FIN WHALE', { depth: 0.11, head: 'rorqual', dorsal: 'small', flipper: 0.09 }, {
    back: '#3b4048', belly: '#dfe0dc',
    marks: (c, len, d) => {
      c.fillStyle = '#2a2e34';
      c.beginPath();
      c.ellipse(-0.1 * len, d * 0.3, len * 0.12, d * 0.22, 0, 0, Math.PI * 2);
      c.fill();
    },
  }, { along: 0.04, below: 0.05 }),
  perucetus: placeholderWhale('perucetus', 'PERUCETUS', { depth: 0.26, head: 'round', dorsal: 'none', flipper: 0.08 }, { back: '#8b8478', belly: '#a39b8d' }, { along: 0.04, below: 0.05 }),
};
