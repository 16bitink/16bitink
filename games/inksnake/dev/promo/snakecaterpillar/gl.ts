import { BOIL } from '../../../src/art/palette';
import { VIDEO } from '../short';
import { type Camera, norm, projOf, type V3, viewOf } from '../titanoboa/gl/math';
import { INK_FRAG, QUAD_VERT } from '../titanoboa/gl/shaders';
import { hex } from '../spidertail/noise';
import { type Mesh, STRIDE } from './model';

/**
 * Paints the pen-drawn skins on the 3D models as ink and wash: washes in soft
 * bands, hatching in the shade that keeps its spacing at any distance, then
 * the titanoboa short's pen lines along every edge of form. Its canvas has a
 * clear background, laid over the painted jungle.
 */
const SS = 2;
const NEAR = 0.1;
const FAR = 90;
const [W, H] = [VIDEO.width, VIDEO.height];

const VERT = `#version 300 es
in vec3 aPos; in vec3 aNor; in vec2 aUv;
uniform mat4 uView, uProj;
out vec3 vWorld; out vec3 vNor; out vec2 vUv;
void main() { vWorld = aPos; vNor = aNor; vUv = aUv; gl_Position = uProj * uView * vec4(aPos, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
in vec3 vWorld; in vec3 vNor; in vec2 vUv;
uniform sampler2D uTex, uAlt, uGloss;
uniform vec3 uEye, uLight, uKey, uAmb, uRim; uniform mat4 uView;
uniform float uMix, uShine, uId, uSweep, uSoft; uniform vec2 uHatch;
layout(location = 0) out vec4 oCol; layout(location = 1) out vec4 oData;
float line(float h, float dark) {
  float w = fwidth(h) * 11.0;
  float lod = log2(max(w, 1e-6));
  float f0 = h / exp2(floor(lod)), f1 = f0 * 0.5;
  float k = fract(lod);
  float t = clamp(dark, 0.0, 1.0) * 0.36;
  float aa = fwidth(f0) * 1.2;
  float a = 1.0 - smoothstep(t - aa, t + aa, abs(fract(f0) - 0.5) );
  float b = 1.0 - smoothstep(t - aa, t + aa, abs(fract(f1) - 0.5) );
  return mix(a, b, k) * smoothstep(0.02, 0.12, dark);
}
void main() {
  vec4 base = mix(texture(uAlt, vUv), texture(uTex, vUv), uMix);
  if (base.a < 0.5) discard;
  vec3 col = base.rgb / max(base.a, 0.001);
  vec3 geo = normalize(vNor);
  vec3 v = normalize(uEye - vWorld);
  if (dot(geo, v) < 0.0) geo = -geo;
  vec3 n = geo;
  float lam = dot(n, uLight);
  float w = lam * 0.6 + 0.42;
  float bands = 0.3 * smoothstep(0.1, 0.24, w) + 0.38 * smoothstep(0.38, 0.52, w) + 0.32 * smoothstep(0.7, 0.88, w);
  float lit = mix(clamp(w, 0.0, 1.0), bands, 0.5);
  vec3 c = col * (uAmb * (0.75 + 0.25 * n.y) + uKey * lit);
  float g = texture(uGloss, vUv).r * uShine;
  vec3 h = normalize(uLight + v);
  float sp = pow(max(0.0, dot(n, h)), mix(18.0, 90.0, g));
  c += uKey * sp * mix(0.1, 0.95, g) * smoothstep(0.12, 0.2, g + 0.06);
  // A window of sky in the wet eye.
  vec3 r = reflect(-v, n);
  c += vec3(0.35, 0.5, 0.42) * smoothstep(0.35, 0.8, r.y) * smoothstep(0.55, 0.9, g) * 0.42;
  float fres = pow(1.0 - max(0.0, dot(n, v)), 3.0);
  c += uRim * fres * smoothstep(-0.2, 0.7, n.y + 0.3 * n.x) * 0.6;
  float dark = (0.42 - w) * 1.9 * (1.0 - uSoft);
  float pen = line(vUv.x * uHatch.x + vUv.y * uHatch.y, dark) * (1.0 - smoothstep(0.4, 0.7, g));
  c = mix(c, c * vec3(0.3, 0.24, 0.24), pen * 0.75);
  // The gleam that runs down the "scales" when they are called a pattern.
  float band = exp(-pow((vUv.x - uSweep) * 42.0, 2.0));
  float grey = dot(col, vec3(0.35, 0.5, 0.15));
  c = mix(c, mix(vec3(0.16, 0.11, 0.2), vec3(1.0, 0.97, 0.86), smoothstep(0.16, 0.5, grey)), band * 0.92);
  oCol = vec4(c, 1.0);
  oData = vec4(normalize(mat3(uView) * geo) * 0.5 + 0.5, uId / 255.0);
}`;

export interface Light {
  readonly dir: V3;
  readonly key: string;
  readonly keyK: number;
  readonly amb: string;
  readonly rim: string;
}

export interface Skin {
  readonly tex: WebGLTexture;
  readonly alt: WebGLTexture;
  readonly gloss: WebGLTexture;
  readonly hatch: readonly [number, number];
  /** 0 matte, 1 as the gloss sheet says. */
  readonly shine: number;
  /** 1: no hatching (leaves far behind). */
  readonly soft?: number;
}

export interface Item {
  readonly mesh: Mesh;
  readonly skin: Skin;
  /** How much of `tex` over `alt`. */
  readonly mix?: number;
  readonly id: number;
  readonly sweep?: number;
}

export interface Painter {
  texture(canvas: HTMLCanvasElement): WebGLTexture;
  paint(camera: Camera, light: Light, items: readonly Item[], boil: number, outer: number, inner: number): HTMLCanvasElement;
}

function program(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const p = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`snakecaterpillar shader: ${gl.getShaderInfoLog(s)}`);
    gl.attachShader(p, s);
  }
  ['aPos', 'aNor', 'aUv'].forEach((a, i) => gl.bindAttribLocation(p, i, a));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`snakecaterpillar program: ${gl.getProgramInfoLog(p)}`);
  return p;
}

const rgb = (c: string, k = 1): V3 => {
  const [r, g, b] = hex(c);
  return [(r / 255) * k, (g / 255) * k, (b / 255) * k];
};

export function makePainter(): Painter {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('snakecaterpillar: WebGL2 is not available');
  const paintP = program(gl, VERT, FRAG);
  const inkP = program(gl, QUAD_VERT, INK_FRAG);

  const target = (internal: number, format: number, type: number, filter: number): WebGLTexture => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, W * SS, H * SS, 0, format, type, null);
    for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, val);
    return t;
  };
  const colT = target(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
  const dataT = target(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST);
  const depthT = target(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colT, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, dataT, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthT, 0);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // One set of buffers, refilled for every mesh: they are few and most change every frame.
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  let at = 0;
  [3, 3, 2].forEach((size, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, STRIDE * 4, at * 4);
    at += size;
  });
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const u = (p: WebGLProgram, name: string): WebGLUniformLocation | null => gl.getUniformLocation(p, name);
  const v3 = (name: string, v: V3): void => gl.uniform3f(u(paintP, name), v[0], v[1], v[2]);

  return {
    texture(source: HTMLCanvasElement): WebGLTexture {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return t;
    },
    paint(camera, light, items, boil, outer, inner): HTMLCanvasElement {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, W * SS, H * SS);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(paintP);
      gl.uniformMatrix4fv(u(paintP, 'uView'), false, viewOf(camera) as number[]);
      gl.uniformMatrix4fv(u(paintP, 'uProj'), false, projOf(camera, W, H, NEAR, FAR) as number[]);
      v3('uEye', camera.eye);
      v3('uLight', norm(light.dir));
      v3('uKey', rgb(light.key, light.keyK));
      v3('uAmb', rgb(light.amb));
      v3('uRim', rgb(light.rim));
      ['uTex', 'uAlt', 'uGloss'].forEach((name, i) => gl.uniform1i(u(paintP, name), i));
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      for (const it of items) {
        [it.skin.tex, it.skin.alt, it.skin.gloss].forEach((t, i) => {
          gl.activeTexture(gl.TEXTURE0 + i);
          gl.bindTexture(gl.TEXTURE_2D, t);
        });
        gl.uniform1f(u(paintP, 'uMix'), it.mix ?? 1);
        gl.uniform1f(u(paintP, 'uShine'), it.skin.shine);
        gl.uniform1f(u(paintP, 'uSoft'), it.skin.soft ?? 0);
        gl.uniform1f(u(paintP, 'uId'), it.id);
        gl.uniform1f(u(paintP, 'uSweep'), it.sweep ?? -9);
        gl.uniform2f(u(paintP, 'uHatch'), it.skin.hatch[0], it.skin.hatch[1]);
        gl.bufferData(gl.ARRAY_BUFFER, it.mesh.v, gl.DYNAMIC_DRAW);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, it.mesh.i, gl.DYNAMIC_DRAW);
        gl.drawElements(gl.TRIANGLES, it.mesh.i.length, gl.UNSIGNED_INT, 0);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(inkP);
      [colT, dataT, depthT].forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.uniform1i(u(inkP, ['uCol', 'uData', 'uDepth'][i]!), i);
      });
      gl.uniform2f(u(inkP, 'uPx'), 1 / W, 1 / H);
      gl.uniform1f(u(inkP, 'uNear'), NEAR);
      gl.uniform1f(u(inkP, 'uFar'), FAR);
      gl.uniform1f(u(inkP, 'uOuter'), outer);
      gl.uniform1f(u(inkP, 'uInner'), inner);
      gl.uniform1f(u(inkP, 'uSeed'), boil % BOIL);
      gl.uniform1f(u(inkP, 'uInkAlpha'), 1);
      const ink = rgb('#120d09');
      gl.uniform3f(u(inkP, 'uInk'), ink[0], ink[1], ink[2]);
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas;
    },
  };
}
