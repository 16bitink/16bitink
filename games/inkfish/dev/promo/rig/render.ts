import type { Mat } from './skeleton';
import { skinMatrices, skinPositions, type Mesh } from './skin';
import type { Solved } from './skeleton';

/**
 * Draws a skinned mesh onto a 2D canvas. With WebGL2 (the recorder's headless Chrome has it): the mesh is drawn,
 * textured and premultiplied, into one shared offscreen WebGL canvas the size of the target, then only the mesh's box is
 * copied onto the 2D canvas with drawImage (so the 2D context's alpha and compositing apply as usual). Without WebGL:
 * affine-textured triangles on the 2D canvas, each clipped and slightly expanded so no hairline seams show.
 * Both are deterministic: the picture depends only on the mesh, the pose and the transform.
 */

export type TextureSource = HTMLCanvasElement | HTMLImageElement;

interface Gl {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  readonly prog: WebGLProgram;
  readonly pos: WebGLBuffer;
  readonly uv: WebGLBuffer;
  readonly fade: WebGLBuffer;
  readonly idx: WebGLBuffer;
  readonly uSize: WebGLUniformLocation;
  readonly uFade: WebGLUniformLocation;
  readonly textures: WeakMap<TextureSource, WebGLTexture>;
}

const VS = `#version 300 es
in vec2 aPos; in vec2 aUv; in float aFade;
uniform vec2 uSize; uniform float uFade;
out vec2 vUv; out float vAlpha;
void main() {
  vUv = aUv;
  vAlpha = mix(1.0, uFade, aFade);
  gl_Position = vec4(aPos.x / uSize.x * 2.0 - 1.0, 1.0 - aPos.y / uSize.y * 2.0, 0.0, 1.0);
}`;
const FS = `#version 300 es
precision highp float;
in vec2 vUv; in float vAlpha; uniform sampler2D uTex; out vec4 o;
void main() { o = texture(uTex, vUv) * vAlpha; }`;

let shared: Gl | null | undefined;
let forced: 'webgl' | 'canvas' | null = null;

/** Forces a renderer (for checks); null picks WebGL when it can. */
export function forceRenderer(kind: 'webgl' | 'canvas' | null): void {
  forced = kind;
}

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type);
  if (!s) throw new Error('rig: no shader');
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`rig: shader: ${gl.getShaderInfoLog(s)}`);
  return s;
}

function makeGl(): Gl | null {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`rig: program: ${gl.getProgramInfoLog(prog)}`);
  const buf = (): WebGLBuffer => {
    const b = gl.createBuffer();
    if (!b) throw new Error('rig: no buffer');
    return b;
  };
  const uSize = gl.getUniformLocation(prog, 'uSize');
  const uFade = gl.getUniformLocation(prog, 'uFade');
  if (!uSize || !uFade) throw new Error('rig: no uniforms');
  return { canvas, gl, prog, pos: buf(), uv: buf(), fade: buf(), idx: buf(), uSize, uFade, textures: new WeakMap() };
}

function glOf(): Gl | null {
  if (forced === 'canvas') return null;
  if (shared === undefined) shared = makeGl();
  return shared;
}

export function rendererKind(): 'webgl' | 'canvas' {
  return glOf() ? 'webgl' : 'canvas';
}

function textureOf(g: Gl, src: TextureSource): WebGLTexture {
  const have = g.textures.get(src);
  if (have) return have;
  const { gl } = g;
  const tex = gl.createTexture();
  if (!tex) throw new Error('rig: no texture');
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  g.textures.set(src, tex);
  return tex;
}

const matOf = (t: DOMMatrix): Mat => ({ a: t.a, b: t.b, c: t.c, d: t.d, e: t.e, f: t.f });

function bounds(p: Float32Array, w: number, h: number): readonly [number, number, number, number] | null {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 2) {
    x0 = Math.min(x0, p[i]!);
    x1 = Math.max(x1, p[i]!);
    y0 = Math.min(y0, p[i + 1]!);
    y1 = Math.max(y1, p[i + 1]!);
  }
  const bx = Math.max(0, Math.floor(x0) - 2);
  const by = Math.max(0, Math.floor(y0) - 2);
  const bx1 = Math.min(w, Math.ceil(x1) + 2);
  const by1 = Math.min(h, Math.ceil(y1) + 2);
  return bx1 > bx && by1 > by ? [bx, by, bx1 - bx, by1 - by] : null;
}

function drawGl(g: Gl, ctx: CanvasRenderingContext2D, mesh: Mesh, tex: TextureSource, screen: Float32Array, fadeAlpha: number): void {
  const { gl } = g;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  if (g.canvas.width !== W || g.canvas.height !== H) {
    g.canvas.width = W;
    g.canvas.height = H;
  }
  const box = bounds(screen, W, H);
  if (!box) return;
  const [bx, by, bw, bh] = box;
  gl.viewport(0, 0, W, H);
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(bx, H - by - bh, bw, bh);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(g.prog);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const attr = (buf: WebGLBuffer, name: string, data: Float32Array, size: number): void => {
    const loc = gl.getAttribLocation(g.prog, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  };
  attr(g.pos, 'aPos', screen, 2);
  attr(g.uv, 'aUv', mesh.uvs, 2);
  attr(g.fade, 'aFade', mesh.fade ?? new Float32Array(mesh.uvs.length / 2), 1);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.DYNAMIC_DRAW);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, textureOf(g, tex));
  gl.uniform2f(g.uSize, W, H);
  gl.uniform1f(g.uFade, fadeAlpha);
  gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(g.canvas, bx, by, bw, bh, bx, by, bw, bh);
  ctx.restore();
}

/** The canvas fallback: each triangle clipped (expanded ~0.7 px about its centre) and its texture mapped affinely. */
function drawTriangles(ctx: CanvasRenderingContext2D, mesh: Mesh, tex: TextureSource, screen: Float32Array, fadeAlpha: number): void {
  const tw = tex.width;
  const th = tex.height;
  const base = ctx.globalAlpha;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const [i0, i1, i2] = [mesh.indices[i]!, mesh.indices[i + 1]!, mesh.indices[i + 2]!];
    const [x0, y0, x1, y1, x2, y2] = [screen[i0 * 2]!, screen[i0 * 2 + 1]!, screen[i1 * 2]!, screen[i1 * 2 + 1]!, screen[i2 * 2]!, screen[i2 * 2 + 1]!];
    const [u0, v0, u1, v1, u2, v2] = [mesh.uvs[i0 * 2]! * tw, mesh.uvs[i0 * 2 + 1]! * th, mesh.uvs[i1 * 2]! * tw, mesh.uvs[i1 * 2 + 1]! * th, mesh.uvs[i2 * 2]! * tw, mesh.uvs[i2 * 2 + 1]! * th];
    const det = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
    if (Math.abs(det) < 1e-9) continue;
    const f = mesh.fade ? (mesh.fade[i0]! + mesh.fade[i1]! + mesh.fade[i2]!) / 3 : 0;
    ctx.globalAlpha = base * (1 + (fadeAlpha - 1) * f);
    const cx = (x0 + x1 + x2) / 3;
    const cy = (y0 + y1 + y2) / 3;
    const grow = (x: number, y: number): readonly [number, number] => {
      const d = Math.hypot(x - cx, y - cy) || 1;
      return [x + ((x - cx) / d) * 0.7, y + ((y - cy) / d) * 0.7];
    };
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(...grow(x0, y0));
    ctx.lineTo(...grow(x1, y1));
    ctx.lineTo(...grow(x2, y2));
    ctx.closePath();
    ctx.clip();
    const a = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / det;
    const b = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / det;
    const c = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / det;
    const d = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / det;
    ctx.setTransform(a, b, c, d, x0 - a * u0 - c * v0, y0 - b * u0 - d * v0);
    ctx.drawImage(tex, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

/** The mesh's vertices posed by `solved`, in the 2D context's current space. */
export function posedPositions(mesh: Mesh, solved: Solved): Float32Array {
  return skinPositions(mesh, skinMatrices(mesh, solved));
}

/** Draws `mesh` textured with `tex`, posed by `solved`, through the context's current transform and alpha. */
export function drawSkinned(ctx: CanvasRenderingContext2D, mesh: Mesh, tex: TextureSource, solved: Solved, fadeAlpha = 1): void {
  const screen = skinPositions(mesh, skinMatrices(mesh, solved), matOf(ctx.getTransform()));
  const g = glOf();
  if (g) drawGl(g, ctx, mesh, tex, screen, fadeAlpha);
  else drawTriangles(ctx, mesh, tex, screen, fadeAlpha);
}
