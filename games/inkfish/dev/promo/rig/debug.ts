import { apply, type Solved } from './skeleton';
import { posedPositions } from './render';
import type { Mesh } from './skin';

/**
 * The debug overlay (for kit views): the mesh's triangles, each bone as a tapered wedge from joint to tip, and each
 * joint's limits as an arc (green: the range, red tick: where the joint is now). Drawn in the context's current space.
 */

export function drawMeshWire(ctx: CanvasRenderingContext2D, mesh: Mesh, solved: Solved, colour = 'rgba(40, 220, 255, 0.45)'): void {
  const p = posedPositions(mesh, solved);
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const [a, b, c] = [mesh.indices[i]!, mesh.indices[i + 1]!, mesh.indices[i + 2]!];
    ctx.moveTo(p[a * 2]!, p[a * 2 + 1]!);
    ctx.lineTo(p[b * 2]!, p[b * 2 + 1]!);
    ctx.lineTo(p[c * 2]!, p[c * 2 + 1]!);
    ctx.closePath();
  }
  ctx.stroke();
  ctx.restore();
}

export function drawBones(ctx: CanvasRenderingContext2D, solved: Solved, limits = true): void {
  ctx.save();
  for (const [i, b] of solved.bones.entries()) {
    const def = solved.skeleton.bones[i]!;
    const len = def.length * b.k;
    const w = Math.max(6, Math.min(22, Math.abs(len) * 0.12));
    const side = apply(b.world, { x: Math.min(Math.abs(len) * 0.2, 30) * Math.sign(len || 1), y: w });
    const other = apply(b.world, { x: Math.min(Math.abs(len) * 0.2, 30) * Math.sign(len || 1), y: -w });
    ctx.fillStyle = 'rgba(255, 210, 40, 0.55)';
    ctx.strokeStyle = '#1a1206';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.head.x, b.head.y);
    ctx.lineTo(side.x, side.y);
    ctx.lineTo(b.tail.x, b.tail.y);
    ctx.lineTo(other.x, other.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (limits && def.min !== undefined && def.max !== undefined) {
      const pi = solved.skeleton.parents[i]!;
      const parentAngle = pi < 0 ? 0 : solved.bones[pi]!.angle;
      const rest = parentAngle + def.angle;
      ctx.strokeStyle = 'rgba(60, 230, 90, 0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(b.head.x, b.head.y, 34, rest + def.min, rest + def.max);
      ctx.stroke();
      ctx.strokeStyle = '#ff3030';
      ctx.beginPath();
      ctx.moveTo(b.head.x, b.head.y);
      const r = rest + b.rot;
      ctx.lineTo(b.head.x + Math.cos(r) * 44, b.head.y + Math.sin(r) * 44);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.head.x, b.head.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
