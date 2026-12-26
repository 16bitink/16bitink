import { makeDraw } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { drawTextLine, PAPER_ON_DARK, SPOKEN } from '../captions';
import { ramp, type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { project } from '../titanoboa/gl/math';
import { renderSnakeCaterpillarAudio } from './audio';
import { bonk, fakeTag, fright, noFangs, ring, wingShadow } from './fx';
import { type Item, type Light, makePainter, type Painter, type Skin } from './gl';
import { FAR_K, LEAVES, paintBark, paintFar, paintLeaf, TWIG } from './jungle';
import { bodyMesh, hornMesh, jointAt, jointsOf, legMeshes, LENGTH, noseMesh } from './model';
import { drawMotmot } from './motmot';
import { KEY_WORDS, lineAt } from './script';
import { paintGloss, paintLegs, paintNose, paintSkin } from './skin';
import { AT, birdAt, cameraAt, CUT, eyePoint, eyesOpen, LOOP_S, poseAt, shotAt, sweepAt, wiggleAt, wrap } from './story';

/** Draws the "This is NOT a snake" short: the far jungle in 2D, the caterpillar, twig and leaves as inked models, the motmot and the gags by pen. */

const HOT = '#ffd24a';
const INK = '#14100c';

interface Skins {
  readonly body: Skin;
  readonly nose: Skin;
  readonly legs: Skin;
  readonly bark: Skin;
  readonly leaves: readonly [Skin, Skin];
}

function loadSkins(p: Painter): Skins {
  const gloss = p.texture(paintGloss());
  const flat = (tex: WebGLTexture, hatch: readonly [number, number], soft = 0): Skin => ({ tex, alt: tex, gloss, hatch, shine: 0, soft });
  return {
    body: { tex: p.texture(paintSkin(true)), alt: p.texture(paintSkin(false)), gloss, hatch: [90, 14], shine: 1 },
    nose: flat(p.texture(paintNose()), [3, 26]),
    legs: flat(p.texture(paintLegs()), [6, 1]),
    bark: flat(p.texture(paintBark()), [60, 5]),
    leaves: [flat(p.texture(paintLeaf(3, '#6fae4a', '#3b7d3c')), [20, 9]), flat(p.texture(paintLeaf(5, '#4f9a55', '#246a44')), [20, 9])],
  };
}

const DAY: Light = { dir: [-0.5, 0.75, 0.6], key: '#fff1c8', keyK: 0.86, amb: '#7f9a90', rim: '#cfe88a' };

/** The mood of each sentence as light on the far jungle: its colour, how strong, and how dark the edges close in. */
interface Mood {
  readonly t: number;
  readonly fade: number;
  readonly tint: string;
  readonly k: number;
  readonly edge: number;
}
const MENACE: Mood = { t: 0, fade: 0, tint: '#0d2f2a', k: 0.5, edge: 0.62 };
const MOODS: readonly Mood[] = [
  { t: AT.look, fade: 0.2, tint: '#173a4a', k: 0.6, edge: 0.66 },
  { t: AT.fake, fade: 0.08, tint: '#b04a2a', k: 0.42, edge: 0.3 },
  { t: 4.5, fade: 0.4, tint: '#5a4a86', k: 0.45, edge: 0.4 },
  { t: AT.caterpillar, fade: 0.2, tint: '#f6e27a', k: 0.2, edge: 0.04 },
  { t: CUT.trick, fade: 0.05, tint: '#cfe39a', k: 0.1, edge: 0.1 },
  { t: AT.scares, fade: 0.25, tint: '#2c5a78', k: 0.5, edge: 0.42 },
  { t: AT.flips, fade: 0.3, tint: '#2f7a78', k: 0.4, edge: 0.32 },
  { t: AT.puffs, fade: 0.5, tint: '#c2862a', k: 0.4, edge: 0.34 },
  { t: AT.snakes - 0.2, fade: 0.5, tint: '#4a1420', k: 0.62, edge: 0.7 },
  { t: AT.strikes, fade: 0.08, tint: '#d8431f', k: 0.55, edge: 0.4 },
  { t: 15.12, fade: 0.25, tint: '#8fd0d8', k: 0.35, edge: 0.12 },
  { t: CUT.bird, fade: 0.02, tint: '#d9c86a', k: 0.2, edge: 0.14 },
  { t: AT.bird + 0.14, fade: 0.1, tint: '#3a3f74', k: 0.55, edge: 0.46 },
  { ...MENACE, t: CUT.face, fade: 0.02 },
];

function drawFar(ctx: CanvasRenderingContext2D, far: HTMLCanvasElement, t: number): void {
  const s = shotAt(t);
  const w = VIDEO.width * FAR_K;
  const h = VIDEO.height * FAR_K;
  // It slides against the camera, and swells a little as the camera nears.
  const zoom = 1 + 0.1 * Math.min(1, 5 / s.dist);
  const x = Math.max(-1, Math.min(1, s.at[0] / 9 + s.yaw / 90));
  const y = Math.max(-1, Math.min(1, (s.at[1] + 3) / 9 - s.pitch / 70));
  ctx.drawImage(far, VIDEO.width / 2 - (w * zoom) / 2 - x * (w - VIDEO.width) * 0.45, VIDEO.height / 2 - (h * zoom) / 2 + y * (h - VIDEO.height) * 0.45, w * zoom, h * zoom);
  const wash = (m: Mood, a: number): void => {
    if (a <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = a * m.k;
    ctx.fillStyle = m.tint;
    ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = a * m.k * 0.55;
    ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
    ctx.restore();
  };
  const now = MOODS.reduce((k, m, i) => (t >= m.t ? i : k), -1);
  const u = now < 0 ? 1 : ramp(t, MOODS[now]!.t, MOODS[now]!.t + Math.max(0.001, MOODS[now]!.fade));
  wash(now > 0 ? MOODS[now - 1]! : MENACE, 1 - u);
  wash(now < 0 ? MENACE : MOODS[now]!, u);
}

function edgeShade(ctx: CanvasRenderingContext2D, t: number): void {
  const now = MOODS.reduce((k, m, i) => (t >= m.t ? i : k), -1);
  const m = now < 0 ? MENACE : MOODS[now]!;
  const was = now > 0 ? MOODS[now - 1]! : MENACE;
  const u = now < 0 ? 1 : ramp(t, m.t, m.t + Math.max(0.001, m.fade));
  const g = ctx.createRadialGradient(540, 740, 420, 540, 800, 1250);
  g.addColorStop(0, 'rgba(6,16,16,0)');
  g.addColorStop(1, `rgba(6,16,16,${was.edge + (m.edge - was.edge) * u})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}

/** The motmot's perch: a mossy branch across the lower left. */
function perch(ctx: CanvasRenderingContext2D, boil: number): void {
  const d = makeDraw(ctx, 60 + boil, boil, 0, INK);
  const top: Pt[] = Array.from({ length: 12 }, (_, i) => ({ x: -40 + i * 62, y: 1052 + 7 * Math.sin(i * 1.4) - i * 1.5 }));
  const low = top.map((p, i) => ({ x: p.x, y: p.y + 74 - i * 3.4 }));
  const shape = [...top, ...[...low].reverse()];
  d.pen.fill(shape, '#6e5438', 1);
  d.pen.fill([...top, ...top.map((p, i) => ({ x: p.x, y: p.y + 16 + 9 * Math.sin(i * 2.3) })).reverse()], '#7f9c4a', 1);
  d.pen.hatch([...top.map((p) => ({ x: p.x, y: p.y + 42 })), ...[...low].reverse()], 9, 0.06, 2.6, { color: INK, alpha: 0.6 });
  d.pen.stroke([...shape, shape[0]!], 7, INK, 1, false);
}

/** The line being said: every word solid from the start of its phrase, the words that matter in one colour. */
function caption(ctx: CanvasRenderingContext2D, t: number): void {
  const { words } = lineAt(t);
  ctx.save();
  const size = SPOKEN.size + 14;
  ctx.font = `700 ${size}px Caveat`;
  const space = ctx.measureText(' ').width;
  const widths = words.map((w) => ctx.measureText(w.text).width);
  ctx.restore();
  const total = widths.reduce((s, w) => s + w, 0) + space * (words.length - 1);
  const k = Math.min(1, SPOKEN.maxWidth / total);
  let x = VIDEO.width / 2 - (total * k) / 2;
  words.forEach((w, i) => {
    drawTextLine(ctx, w.text, x + (widths[i]! * k) / 2, SPOKEN.y, size * k, 700, 1, KEY_WORDS.has(w.text) ? { fill: HOT, halo: PAPER_ON_DARK.halo } : PAPER_ON_DARK);
    x += (widths[i]! + space) * k;
  });
}

export function createSnakeCaterpillar(ctx: CanvasRenderingContext2D): Short {
  const painter = makePainter();
  const skins = loadSkins(painter);
  const far = paintFar();

  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const boil = boilAt(t);
    const pose = poseAt(t);
    const camera = cameraAt(t);
    const joints = jointsOf(pose);
    const pen = (seed: number) => makeDraw(ctx, seed * 13 + boil * 1009, boil, 0, INK);
    const items: Item[] = [
      { mesh: TWIG, skin: skins.bark, id: 10 },
      { mesh: bodyMesh(joints, pose), skin: skins.body, mix: eyesOpen(pose), id: 40, sweep: sweepAt(t) },
      { mesh: noseMesh(joints, pose), skin: skins.nose, id: 40 },
      ...legMeshes(joints, pose, wiggleAt(t)).map((mesh, i) => ({ mesh, skin: skins.legs, id: 70 + i * 6 })),
      { mesh: hornMesh(joints, pose), skin: skins.legs, id: 60 },
      ...(t >= CUT.bird && t < CUT.face ? [] : LEAVES.map((l, i) => ({ mesh: l.mesh, skin: skins.leaves[l.kind], id: 200 + i * 12 }))),
    ];
    const near = Math.min(1, 6 / shotAt(t).dist);
    ctx.save();
    drawFar(ctx, far, t);
    const bird = birdAt(t);
    if (bird) {
      perch(ctx, boil);
      drawMotmot(pen(3), bird, { x: bird.x, y: 1060 }, 1);
    }
    ctx.drawImage(painter.paint(camera, DAY, items, boil, 2.2 + 2 * near, 0.9 + 0.7 * near), 0, 0);
    if (bird) fright(pen(4), t, { x: bird.x + 110, y: 1060 - 360 - bird.lift });
    edgeShade(ctx, t);
    wingShadow(ctx, t);
    if (t > AT.fake - 0.1 && t < 4.7) fakeTag(pen(5), t, project(camera, eyePoint(joints, -1, pose.puff)));
    const hold = project(camera, jointAt(joints, 0.1).p);
    ring(pen(6), { x: hold.x, y: hold.y - 0.45 * hold.k }, 1.35 * hold.k, 1.05 * hold.k, ramp(t, AT.back - 0.06, AT.back + 0.3), 1 - ramp(t, 10.12, 10.26));
    const crown = project(camera, jointAt(joints, 1 - 2.1 / LENGTH).p);
    bonk(pen(7), t, { x: crown.x, y: crown.y - 0.75 * crown.k });
    if (t > 15.2 && t < CUT.bird) {
      const tip = jointAt(joints, 0.985);
      noFangs(pen(8), t, project(camera, [tip.p[0], tip.p[1] - 0.3, tip.p[2]]));
    }
    ctx.restore();
    caption(ctx, t);
  };
  return { loopSeconds: LOOP_S, draw, audio: renderSnakeCaterpillarAudio };
}
