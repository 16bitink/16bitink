import { INK, type Pt } from '../../../../src/art/pen';
import { type Brush, dab, flukeLoop, line, oval, paintedWhale, px, softLine, whaleEye } from './toothed';
import type { RawWhale } from './contract';

/**
 * The narwhal, Monodon monoceros, a grown male: a small rounded head with
 * almost no beak and a small mouth, no dorsal fin (a low uneven ridge along
 * the back half), small flippers with upturned tips, flukes whose trailing
 * edge bulges back. Mottled: grey-black blotches crowding into a near-black
 * back, scattering down a pale grey-white flank, a few on the belly. The
 * tusk is drawn by `drawTusk` past the snout (not measured): the left upper
 * canine, a straight ivory tooth spiralled LEFT-handed, out through the
 * upper lip, grown by `u` to 0.59 of the body (2.7 m on 4.6 m). Snout at +x
 * (x 160), about 312 units to the fluke tips.
 */

const BACK = line([
  { x: 160, y: 7 }, { x: 159.4, y: 0 }, { x: 157, y: -7 }, { x: 151, y: -15 }, { x: 141, y: -22 }, { x: 127, y: -27.5 }, { x: 108, y: -31.5 },
  { x: 84, y: -34.5 }, { x: 55, y: -37 }, { x: 25, y: -38.5 }, { x: -5, y: -38 }, { x: -35, y: -34.5 }, { x: -62, y: -28.5 },
  { x: -86, y: -21 }, { x: -106, y: -14.5 }, { x: -122, y: -10 }, { x: -134, y: -7.5 }, { x: -142, y: -6.5 },
], 5);
const BELLY = line([
  { x: 160, y: 7 }, { x: 159, y: 12 }, { x: 155, y: 17 }, { x: 147, y: 21 }, { x: 133, y: 25 }, { x: 112, y: 28.5 }, { x: 85, y: 31.5 },
  { x: 55, y: 33.5 }, { x: 25, y: 33.5 }, { x: -5, y: 30.5 }, { x: -35, y: 25 }, { x: -62, y: 18 }, { x: -86, y: 12 }, { x: -106, y: 8.5 },
  { x: -122, y: 6.5 }, { x: -134, y: 5.5 }, { x: -142, y: 5 },
], 5);
const MOUTH = line([{ x: 158.6, y: 11 }, { x: 153, y: 13 }, { x: 147.5, y: 13.4 }, { x: 143, y: 12.2 }], 4);
const EYE: Pt = { x: 131, y: 4 };

/** One mottle blot: a soft-edged irregular round, its halo first. */
function blot(k: Brush, x: number, y: number, rx: number, ry: number, a: number, colour: string, alpha: number): void {
  const pts = oval(x, y, rx, ry, a, 14).map((p, i) => {
    const w = 1 + 0.16 * Math.sin(i * 1.9 + x * 0.7) + 0.1 * Math.cos(i * 3.1 + y);
    return { x: x + (p.x - x) * w, y: y + (p.y - y) * w };
  });
  const { ctx } = k;
  ctx.save();
  ctx.globalAlpha = alpha * 0.35;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 1.35, ry * 1.35, a, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  k.pen.fill(pts, colour, alpha);
}

export const NARWHAL_BODY = paintedWhale({
  id: 'narwhal', name: 'NARWHAL', seed: 7307,
  build: { depth: 0.2, head: 'round', dorsal: 'none', flipper: 0.1 },
  mouth: { along: 0.035, below: 0.017 },
  back: BACK, belly: BELLY, stock: -126,
  flukes: flukeLoop(-124, 7.5, 30, 30, 1),
  flipper: {
    root: { x: 115, y: 23 }, angle: 2.2,
    shape: line([
      { x: -5, y: -6.5 }, { x: 7, y: -8 }, { x: 18, y: -7.5 }, { x: 27, y: -5 }, { x: 33, y: -0.5 }, { x: 36, y: 5 }, { x: 33, y: 7.5 },
      { x: 26, y: 6 }, { x: 16, y: 7 }, { x: 4, y: 7.5 }, { x: -5, y: 6.5 }, { x: -5, y: -6.5 },
    ], 4),
  },
  mouthLine: MOUTH, jawMax: 0.28,
  eye: whaleEye(EYE, 2.8, '#5f666c', 'rgba(220,224,226,0.5)'),
  blowhole: 113,
  stops: () => [[0, '#22262b'], [0.2, '#353a40'], [0.38, '#62686e'], [0.55, '#a5a7a3'], [0.72, '#d8d6cd'], [0.88, '#ebe8de'], [1, '#c4c9cb']],
  ink: {
    sheen: '#d4dee6', dark: '#1a1e23', cool: '#8199ad', fin: ['#59616a', '#363c43', '#1d2126'],
    scar: '#d8dcdc', scars: 4, hatch: 0.7,
  },
  decorate(k, b, rng) {
    const { ctx } = k;
    // The mottle: blotches crowding and merging on the back, scattering down the flanks, a few on the belly.
    for (let i = 0; i < 1100; i++) {
      const x = -128 + rng() * 286;
      const v = Math.pow(rng(), 1.25);
      if (rng() > 1.08 - v * 1.15) continue;
      const top = b.topAt(x);
      const y = top + (b.bottomAt(x) - top) * v;
      const r = (0.7 + rng() * rng() * 3.4) * (1.15 - v * 0.55);
      blot(k, x, y, r * (1 + rng() * 0.5), r * (0.55 + rng() * 0.3), (rng() - 0.5) * 0.8, '#1b2025', 0.45 + rng() * 0.4 * (1 - v));
    }
    // Pale grey flecks left between the blots on the back.
    for (let i = 0; i < 220; i++) {
      const x = -126 + rng() * 280;
      const top = b.topAt(x);
      const y = top + (b.bottomAt(x) - top) * (0.04 + rng() * 0.3);
      blot(k, x, y, 0.5 + rng() * 1.1, 0.4 + rng() * 0.6, rng(), '#9da3a6', 0.18 + rng() * 0.18);
    }
    // The low uneven ridge along the back half.
    softLine(ctx, b.along(0.03, -8, -86, 3), 4, '#14171b', 0.35);
    // Light on the small round head.
    dab(ctx, 142, -16, 10, '210,220,228', 0.25);
  },
  decorateFlipper(k) {
    for (let i = 0; i < 14; i++) blot(k, 4 + ((i * 7.3) % 28), -5 + ((i * 4.1) % 11), 1 + (i % 3) * 0.5, 0.7, i, '#15191d', 0.5);
  },
  over(k) {
    k.pen.hair(line([{ x: 158, y: 9.5 }, { x: 155, y: 10.5 }], 2), px(k, 0.8), INK, 0.4);
  },
});

/** The tusk, facing right from the snout tip at (0, 0): `len` the body length (px), `u` 0..1 how much of its 0.59 of the body is out. */
export function drawTusk(ctx: CanvasRenderingContext2D, len: number, u: number): void {
  const full = len * 0.59 * Math.max(0, Math.min(1, u));
  if (full < 2) return;
  const r0 = len * 0.0085;
  const rAt = (x: number): number => {
    const f = x / full;
    return r0 * (1 - 0.72 * f) * (f > 0.95 ? Math.sqrt(Math.max(0, (1 - f) / 0.05)) : 1);
  };
  const n = 60;
  const xs = Array.from({ length: n + 1 }, (_, i) => (full * i) / n);
  const top = xs.map((x) => ({ x, y: -rAt(x) }));
  const bottom = xs.map((x) => ({ x, y: rAt(x) }));
  ctx.save();
  // Out through the left upper lip, just behind the front of the head, a touch upward.
  ctx.translate(-len * 0.017, len * 0.0075);
  ctx.rotate(-0.025);
  ctx.beginPath();
  [...top, ...bottom.reverse()].forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  const across = ctx.createLinearGradient(0, -r0, 0, r0);
  across.addColorStop(0, '#fffaf0');
  across.addColorStop(0.35, '#efe5ca');
  across.addColorStop(0.75, '#d3c29c');
  across.addColorStop(1, '#a8956c');
  ctx.fillStyle = across;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // The base stained olive-brown (algae), cleaning up to polished ivory at the tip.
  const along = ctx.createLinearGradient(0, 0, full, 0);
  along.addColorStop(0, 'rgba(120,104,62,0.55)');
  along.addColorStop(0.3, 'rgba(150,132,86,0.2)');
  along.addColorStop(0.75, 'rgba(255,255,255,0)');
  along.addColorStop(1, 'rgba(255,255,255,0.35)');
  ctx.fillStyle = along;
  ctx.fillRect(0, -r0 * 1.2, full, r0 * 2.4);
  // The left-hand spiral: grooves slanting across the near face (mirrored on screen, they read as a left-hand thread).
  const pitch = Math.max(4, len * 0.024);
  ctx.lineCap = 'round';
  for (let x = pitch * 0.4; x < full - 2; x += pitch) {
    const r = rAt(x);
    const slant = r * 1.25;
    ctx.strokeStyle = 'rgba(110,92,58,0.6)';
    ctx.lineWidth = Math.max(0.8, len * 0.0016);
    ctx.beginPath();
    ctx.moveTo(x - slant * 0.5, -rAt(x) * 0.98);
    ctx.quadraticCurveTo(x - slant * 0.1, 0, x + slant * 0.5, rAt(x + slant * 0.5) * 0.98);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,252,240,0.55)';
    ctx.lineWidth = Math.max(0.6, len * 0.0011);
    ctx.beginPath();
    ctx.moveTo(x - slant * 0.5 + pitch * 0.3, -rAt(x) * 0.9);
    ctx.quadraticCurveTo(x - slant * 0.1 + pitch * 0.3, -r * 0.2, x + slant * 0.2 + pitch * 0.3, r * 0.3);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.1, len * 0.0022);
  ctx.stroke();
  // Where it leaves the lip: a soft collar of skin.
  ctx.fillStyle = 'rgba(40,44,50,0.6)';
  ctx.beginPath();
  ctx.ellipse(0, 0, r0 * 0.6, r0 * 1.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const NARWHAL: RawWhale = { ...NARWHAL_BODY, drawExtra: (ctx, len, u) => drawTusk(ctx, len, u) };
