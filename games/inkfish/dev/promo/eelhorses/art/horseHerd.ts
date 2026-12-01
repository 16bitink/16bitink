import type { Pt } from '../../../../src/art/pen';
import { path, smoothLoop, softLine, taper } from '../../seal/art/paint';

/**
 * A whole horse or mule, side on, as a dusk silhouette (one dark colour, a
 * soft rim of light along its back): the herd behind and the horses driven
 * into the pool. Real joints: shoulder, elbow, knee, fetlock in front; stifle,
 * hock, fetlock behind. A mule has long ears, a heavier head, a short upright
 * mane and a thin tail with a tuft. Local units: hooves at y 0, withers 150
 * up, facing left (`face` 1) or right (-1). `walk` is the gait's phase.
 */
export interface Silhouette {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly face: 1 | -1;
  readonly mule?: boolean;
  /** 0 head up .. 1 head hung low. */
  readonly low?: number;
  readonly walk?: number;
  readonly colour?: string;
  readonly rim?: string;
}

const BODY: readonly Pt[] = [
  { x: -58, y: -138 }, { x: -46, y: -151 }, { x: -20, y: -146 }, { x: 20, y: -142 }, { x: 56, y: -145 }, { x: 86, y: -151 }, { x: 110, y: -144 },
  { x: 126, y: -128 }, { x: 130, y: -108 }, { x: 122, y: -90 }, { x: 100, y: -80 }, { x: 70, y: -78 }, { x: 30, y: -74 }, { x: -14, y: -74 },
  { x: -48, y: -80 }, { x: -70, y: -90 }, { x: -84, y: -104 }, { x: -86, y: -122 },
];

/** The head in its own frame (poll at 0,0, the muzzle along -x): a long wedge with a round jowl. */
const HEAD: readonly Pt[] = [
  { x: 2, y: -2 }, { x: -16, y: 2 }, { x: -36, y: 5 }, { x: -52, y: 8 }, { x: -60, y: 13 }, { x: -60, y: 19 }, { x: -54, y: 22 },
  { x: -40, y: 21 }, { x: -24, y: 25 }, { x: -10, y: 31 }, { x: 2, y: 28 }, { x: 8, y: 16 },
];

const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;

function headPt(q: Pt, poll: Pt, tilt: number, big: number): Pt {
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  return { x: poll.x + (q.x * c + q.y * s) * big, y: poll.y + (-q.x * s + q.y * c) * big };
}

/** A leg as joint-to-joint tapered segments, a little round at each joint. */
function limb(ctx: CanvasRenderingContext2D, joints: readonly Pt[], widths: readonly number[], colour: string): void {
  for (let i = 0; i < joints.length - 1; i++) taper(ctx, [joints[i]!, joints[i + 1]!], widths[i]!, widths[i + 1]!, colour, 1);
  ctx.fillStyle = colour;
  joints.slice(1).forEach((j, i) => {
    ctx.beginPath();
    ctx.arc(j.x, j.y, widths[i + 1]! * 0.55, 0, Math.PI * 2);
    ctx.fill();
  });
}

function legs(ctx: CanvasRenderingContext2D, w: number, colour: string): void {
  const fore = (x: number, ph: number): void => {
    const swing = Math.sin(w + ph);
    const lift = Math.max(0, Math.cos(w + ph));
    const knee = { x: x - 2 + swing * 4 - lift * 4, y: -46 - lift * 4 };
    const fet = { x: knee.x + swing * 5 + lift * 8, y: -12 - lift * 8 };
    const hoof = { x: fet.x - 4 + lift * 3, y: -lift * 4 };
    limb(ctx, [{ x, y: -96 }, { x: x + 2, y: -76 }, knee, fet, hoof], [24, 15, 9, 8, 9], colour);
  };
  const hind = (x: number, ph: number): void => {
    const swing = Math.sin(w + ph);
    const lift = Math.max(0, Math.cos(w + ph));
    const hock = { x: x + 18 + swing * 3, y: -50 - lift * 4 };
    const fet = { x: hock.x - 4 + swing * 6 + lift * 6, y: -12 - lift * 8 };
    const hoof = { x: fet.x - 4, y: -lift * 4 };
    limb(ctx, [{ x, y: -108 }, { x: x + 4, y: -80 }, hock, fet, hoof], [36, 20, 10, 8, 9], colour);
  };
  fore(-70, 0);
  fore(-54, Math.PI);
  hind(100, Math.PI / 2);
  hind(114, Math.PI * 1.5);
}

export function drawSilhouette(ctx: CanvasRenderingContext2D, s: Silhouette): void {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.scale(s.scale * s.face, s.scale);
  const low = s.low ?? 0;
  const colour = s.colour ?? '#2a1f2c';
  const big = s.mule ? 1.1 : 1;
  const poll = { x: lerp(-104, -134, low), y: lerp(-214, -112, low) };
  const tilt = lerp(0.95, 1.3, low);
  const head = HEAD.map((q) => headPt(q, poll, tilt, big));
  const crestMid = { x: lerp(-82, -100, low), y: lerp(-196, -150, low) };
  const throat = headPt({ x: 6, y: 24 }, poll, tilt, big);
  const underMid = { x: lerp(-96, -112, low), y: lerp(-150, -112, low) };
  // The tail behind, hanging from the croup.
  if (s.mule) {
    taper(ctx, [{ x: 124, y: -136 }, { x: 136, y: -110 }, { x: 138, y: -76 }], 7, 4, colour, 1);
    taper(ctx, [{ x: 138, y: -82 }, { x: 140, y: -66 }, { x: 137, y: -54 }], 10, 3, colour, 1);
  } else {
    taper(ctx, [{ x: 122, y: -140 }, { x: 140, y: -116 }, { x: 146, y: -80 }, { x: 142, y: -40 }], 16, 6, colour, 1);
  }
  legs(ctx, s.walk ?? 0, colour);
  ctx.fillStyle = colour;
  // Body, neck and head as one shape.
  path(ctx, smoothLoop([...BODY.slice(0, -2), { x: -86, y: -122 }, underMid, throat, ...[...head].reverse().slice(0, -1), crestMid, { x: -58, y: -150 }], 4));
  ctx.fill();
  path(ctx, smoothLoop(BODY, 4));
  ctx.fill();
  // Ears: a horse's short and pricked, a mule's long.
  const earLen = s.mule ? 30 : 16;
  for (const [dx, back] of [[0, 0.3], [5, 0.6]] as const) {
    const a = headPt({ x: dx - 4, y: 0 }, poll, tilt, big);
    const b = headPt({ x: dx + 5, y: 0 }, poll, tilt, big);
    const tip = headPt({ x: dx + earLen * Math.sin(back), y: -earLen * Math.cos(back) }, poll, tilt, big);
    path(ctx, [a, { x: (a.x + tip.x) / 2 - 2, y: (a.y + tip.y) / 2 }, tip, b]);
    ctx.fill();
  }
  // The mane: a horse's falls in a few locks, a mule's stands short.
  const crest = [headPt({ x: 6, y: -2 }, poll, tilt, big), crestMid, { x: -54, y: -150 }];
  if (s.mule) softLine(ctx, crest, 5, colour, 1, 2);
  else for (let i = 0; i < 2; i++) taper(ctx, [crest[i]!, { x: crest[i]!.x + 10, y: crest[i]!.y + 12 }, { x: crest[i + 1]!.x + 4, y: crest[i + 1]!.y + 16 }], 7, 2, colour, 1);
  if (s.rim) {
    const muzzle = headPt({ x: -58, y: 12 }, poll, tilt, big);
    softLine(ctx, [muzzle, headPt({ x: -20, y: 2 }, poll, tilt, big), poll, crestMid, { x: -46, y: -152 }, { x: 20, y: -144 }, { x: 86, y: -152 }, { x: 112, y: -144 }], 3, s.rim, 0.6, 3);
  }
  ctx.restore();
}
