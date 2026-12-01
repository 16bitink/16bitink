import { drawSkinned } from '../rig/render';
import { drawBones, drawMeshWire } from '../rig/debug';
import { apply } from '../rig/skeleton';
import { drawHead } from './head';
import { bearSkins } from './meshes';
import { ARM_LEN, ARM_W, BEAR_PX, FORE, PAW_PX, PAWS, parts } from './parts';
import { armJoints, boneOf, headFrame, solveBear, type ArmJoints } from './skeleton';
import type { BearPose, Side } from './channels';

/**
 * The brown bear on his skeleton (skeleton.ts): the painted parts (parts.ts) as skinned meshes (meshes.ts) drawn by the
 * rig's renderer (WebGL, or textured triangles): the torso bends with the spine and its shoulders lift with the
 * scapulae; each arm is one continuous mesh that bends smoothly at the elbow and grows out of the shoulder; the head
 * and its ears (on their own bones, behind it). Paws are pictures on the paw bone: the forearm's own, or an open palm,
 * a gripping paw or the thinking paw in its place, crossfaded by the pose's numbers. The face is drawn in code (head.ts)
 * in the head's frame. Draw in bear space: translate to (BEAR_X, BEAR_BASE) first.
 */

const angle = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.atan2(b.y - a.y, b.x - a.x);

/** The forearm's own paw (its picture past the wrist), on the paw bone. */
function ownPaw(ctx: CanvasRenderingContext2D, j: ArmJoints, side: Side, alpha: number): void {
  if (alpha <= 0.01) return;
  const f = FORE[side];
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(j.w.x, j.w.y);
  ctx.rotate(j.pa);
  ctx.scale(BEAR_PX * ARM_LEN, BEAR_PX * ARM_W);
  ctx.rotate(-angle(f.a, f.b));
  ctx.translate(-f.b.x, -f.b.y);
  ctx.drawImage(parts().pawOf[side], 0, 0);
  ctx.restore();
}

/** An extra paw at the wrist, pointing along the paw bone; mirrored for the right arm. */
function extraPaw(ctx: CanvasRenderingContext2D, key: keyof typeof PAWS, j: ArmJoints, side: Side, alpha: number): void {
  if (alpha <= 0.01) return;
  const p = PAWS[key];
  ctx.save();
  ctx.globalAlpha *= Math.min(1, alpha);
  ctx.translate(j.w.x, j.w.y);
  ctx.rotate(j.pa);
  ctx.scale(PAW_PX, side === 'r' ? -PAW_PX : PAW_PX);
  ctx.rotate(-angle(p.wrist, p.c));
  ctx.translate(-p.wrist.x, -p.wrist.y);
  ctx.drawImage(parts().paws[key], 0, 0);
  ctx.restore();
}

/** The paws crossfade without going see-through: the own paw stays opaque under an extra paw fading in over it, and
 * only goes once the extra one is nearly whole. */
function paw(ctx: CanvasRenderingContext2D, j: ArmJoints, side: Side): void {
  const extra = Math.min(1, j.palm + j.grip + j.chin);
  ownPaw(ctx, j, side, 1 - Math.max(0, Math.min(1, (extra - 0.7) / 0.3)));
  extraPaw(ctx, 'paw-open', j, side, j.palm);
  extraPaw(ctx, 'paw-grip', j, side, j.grip);
  extraPaw(ctx, 'paw-chin', j, side, j.chin);
}

function limb(ctx: CanvasRenderingContext2D, pose: BearPose, side: Side): void {
  const s = bearSkins().arm[side];
  drawSkinned(ctx, s.mesh, s.tex, solveBear(pose));
  paw(ctx, armJoints(pose, side), side);
}

function head(ctx: CanvasRenderingContext2D, pose: BearPose, boil: number): void {
  const S = bearSkins();
  const sk = solveBear(pose);
  drawSkinned(ctx, S.ear.l.mesh, S.ear.l.tex, sk);
  drawSkinned(ctx, S.ear.r.mesh, S.ear.r.tex, sk);
  drawSkinned(ctx, S.head.mesh, S.head.tex, sk);
  const m = headFrame(pose);
  ctx.save();
  ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  drawHead(ctx, pose, boil);
  ctx.restore();
}

/** Just his head and face again (over the fish he lifts past it in the catch). */
export function drawHeadOver(ctx: CanvasRenderingContext2D, pose: BearPose, boil: number): void {
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  head(ctx, pose, boil);
  ctx.restore();
}

/** The bear in bear space (the caller translates to his base). */
export function drawBear(ctx: CanvasRenderingContext2D, pose: BearPose, boil: number): void {
  const S = bearSkins();
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  drawSkinned(ctx, S.torso.mesh, S.torso.tex, solveBear(pose));
  if (pose.lFront < 0.5) limb(ctx, pose, 'l');
  if (pose.rFront < 0.5) limb(ctx, pose, 'r');
  head(ctx, pose, boil);
  if (pose.lFront >= 0.5) limb(ctx, pose, 'l');
  if (pose.rFront >= 0.5) limb(ctx, pose, 'r');
  ctx.restore();
}

/** Just the paws (both, or only the right one), drawn again over the fish he holds. */
export function drawPaws(ctx: CanvasRenderingContext2D, pose: BearPose, _boil: number, alpha = 1, sides: readonly Side[] = ['l', 'r']): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha *= alpha;
  for (const side of sides) paw(ctx, armJoints(pose, side), side);
  ctx.restore();
}

/** The debug overlay: every mesh's triangles, then the bones and their joint limits. */
export function drawBearRig(ctx: CanvasRenderingContext2D, pose: BearPose, meshes = true): void {
  const S = bearSkins();
  const sk = solveBear(pose);
  if (meshes) {
    for (const s of [S.torso, S.head, S.ear.l, S.ear.r]) drawMeshWire(ctx, s.mesh, sk, 'rgba(40, 220, 255, 0.35)');
    for (const side of ['l', 'r'] as const) drawMeshWire(ctx, S.arm[side].mesh, sk, side === 'l' ? 'rgba(255, 120, 220, 0.45)' : 'rgba(140, 255, 120, 0.45)');
  }
  drawBones(ctx, sk);
  // the paw centres the IK aims at
  for (const side of ['l', 'r'] as const) {
    const p = apply(sk.by(boneOf(side, 'paw')).world, { x: 81, y: 0 });
    ctx.save();
    ctx.strokeStyle = '#ff3030';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
