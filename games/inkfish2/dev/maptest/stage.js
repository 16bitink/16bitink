// Renderer, camera, textures, models and the fish factory: everything the rules need to put a picture on the screen.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MODELS } from './models.js';
import { shared, seaMaterial } from './sea.js';
import { cutMouth, makeInside } from './jaw.js';

export const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.domElement.id = 'sea';
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; document.body.prepend(renderer.domElement);
export const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 130);
export const sun = new THREE.DirectionalLight('#fff', Math.PI); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.003; sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 13, bottom: -13, near: 1, far: 50 }); scene.add(sun, sun.target);

let seed = 11; export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), range = (a, b) => a + rnd() * (b - a);
export const PLANTS = ['finger', 'fan', 'trumpet', 'dome'], SHAPES = ['player', 'hunter', 'prey'], T = {}, G = {};
const loader = new THREE.TextureLoader();
async function tex(name, { color = true, tile = false } = {}) { const t = await loader.loadAsync(`./tex/${name}.webp`); if (color) t.colorSpace = THREE.SRGBColorSpace; if (tile) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; T[name] = t; return t; }
async function model(name) { const g = await new GLTFLoader().parseAsync(Uint8Array.from(atob(MODELS[name]), (c) => c.charCodeAt(0)).buffer, ''); g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) G[name] = o.geometry.clone().applyMatrix4(o.matrixWorld); }); }
await Promise.all([...[...PLANTS, ...SHAPES].flatMap((n) => [tex(n), tex(n + '_n', { color: false })]), tex('ember'), tex('rose'), tex('reef'), tex('sand', { tile: true }), tex('rock', { tile: true }), tex('caustic', { color: false, tile: true }).then((t) => (shared.uCaustic.value = t)), ...[...SHAPES, 'rocks'].map(model)]);

export const PREY = { prey: '#a8ff3c', ember: '#ff8a2a', rose: '#ff4be0' }, GLOW = { player: 0.8, hunter: 2.4, prey: 0.5 }, MOUTH = {};
const planar = (g) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 4 + 0.5; uv[i * 2 + 1] = p.getY(i) / 2.25 + 0.5; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); };
for (const n of SHAPES) planar(G[n]); const sheet = new THREE.PlaneGeometry(4, 2.25, 26, 4);
for (const n of ['player', 'hunter']) { const body = cutMouth(G[n], n); MOUTH[n] = { body, fins: cutMouth(sheet, n, 3).geometry }; }

export function makeFish(shape, skin, size) {
  const swim = { phase: { value: rnd() * 9 }, beat: { value: 0.1 } }, mouth = MOUTH[shape], gape = { value: 0 }, mark = { value: new THREE.Color('#fff') }, fin = { value: 0 }, glow = { value: GLOW[shape] };
  const o = { kind: 'fish', gape, mark, glow, hinge: mouth?.body.line.hinge, map: T[skin], normals: T[shape + '_n'], swim, wet: 1, near: shape === 'hunter' ? 0.6 : 0.28 };
  const body = new THREE.Mesh(mouth ? mouth.body.geometry : G[shape], seaMaterial(o)), fins = new THREE.Mesh(mouth ? mouth.fins : sheet, seaMaterial({ ...o, fin, cut: true, thin: 1, wet: 0.6 }));
  body.receiveShadow = true; fins.castShadow = true; const inner = new THREE.Group(), root = new THREE.Group(); inner.add(body, fins); if (mouth) inner.add(makeInside(shape, mouth.body, gape).mesh); root.add(inner); scene.add(root);
  return { root, inner, swim, gape, mark, fin, glow, base: GLOW[shape], skin, size, shown: size, v: new THREE.Vector2(), yaw: 0, dir: 1, want: 0, shut: 0, chomp: 0, flash: 0, stun: 0, caught: null, from: new THREE.Vector3() };
}
/** Where the lips are now. `reach` 1 is the nose, less is further back in the throat. */
export const mouthAt = (f, out, reach = 1) => { const a = f.inner.rotation.z, x = 1.86 * reach, y = -0.16; return out.set(f.root.position.x + f.dir * f.shown * (x * Math.cos(a) - y * Math.sin(a)), f.root.position.y + f.shown * (x * Math.sin(a) + y * Math.cos(a)), 0.2); };
/** Turning, tail beat, jaws and glow. Mouths open fast, shut faster, and stay shut for a moment after a bite. */
export function pose(f, dt) {
  f.shut = Math.max(0, f.shut - dt); const open = f.shut > 0 ? 0 : f.want; f.gape.value += (open - f.gape.value) * Math.min(1, dt * (open > f.gape.value ? 15 : 38)); f.want = 0;
  const want = f.dir > 0 ? -0.22 : Math.PI + 0.22, sp = f.v.length(); f.yaw += (want - f.yaw) * Math.min(1, dt * 7); f.shown += (f.size - f.shown) * Math.min(1, dt * 5); f.chomp = Math.max(0, f.chomp - dt * 4); f.stun = Math.max(0, f.stun - dt);
  f.flash = Math.max(0, f.flash - dt * 1.6); f.glow.value = f.base * (1 + f.flash * 1.6) * (f.stun > 0 ? 0.25 : 1); if (f.lamp) f.lamp.p.set(f.root.position.x, f.root.position.y, f.root.position.z + 0.9);
  f.swim.phase.value += dt * (4.5 + sp * 1.7) * Math.min(1.4, 0.75 / Math.sqrt(f.size)) * (f.stun > 0 ? 0.2 : 1); f.swim.beat.value = 0.16 + Math.min(0.26, sp * 0.04);
  f.root.rotation.y = f.yaw; f.inner.rotation.z += (Math.atan2(f.v.y, Math.abs(f.v.x) + 1.4) * 0.75 - f.inner.rotation.z) * Math.min(1, dt * 7);
  const k = Math.sin(f.chomp * Math.PI) * 0.1; f.root.scale.set(f.shown * (1 + k), f.shown * (1 - k * 0.6), f.shown);
}
/** Many copies in one draw call. spots: [x, y, z, scale, turn]. */
export function scatter(geo, mat, spots) {
  const m = new THREE.InstancedMesh(geo, mat, spots.length), o = new THREE.Object3D(); spots.forEach(([x, y, z, s, turn = 0], i) => { o.position.set(x, y, z); o.rotation.y = turn; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
}
/** A plant photo pressed into a shallow dome, so it turns, catches light and casts a shadow. Base on y = 0, 1 unit high. */
export function relief(aspect, depth) {
  const g = new THREE.PlaneGeometry(aspect, 1, 8, 6).translate(0, 0.47, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / aspect * 2, v = p.getY(i) * 1.6 - 0.6; p.setZ(i, depth * Math.sqrt(Math.max(0, 1 - Math.min(1, u * u + v * v)))); } return g;
}
/** The far sea. It drifts with the camera and darkens with depth. */
export function makeBackdrop() {
  const deep = { value: 1 }, m = new THREE.Mesh(new THREE.PlaneGeometry(96, 54), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { ...shared, uDeep: deep, map: { value: T.reef } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D map; uniform float uDeep,uTime; varying vec2 vU; void main(){ vec3 c=texture2D(map,vU+vec2(sin(vU.y*14.+uTime*.5),cos(vU.x*11.+uTime*.4))*.0009).rgb*1.25; float lit=smoothstep(.25,.7,max(c.r,c.b)); gl_FragColor=vec4(mix(c*(.10+lit*.5),c,uDeep),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  m.renderOrder = -1; scene.add(m); return (day) => { m.position.set(camera.position.x * 0.9, camera.position.y * 0.82 + 3.4, -34); deep.value += (day - deep.value) * 0.04; };
}
// Sharpness follows the frame rate: if a device falls behind, draw fewer pixels rather than fewer frames.
const MAX = Math.min(devicePixelRatio, 2); let ratio = MAX, frames = 0, since = 0, warm = 3, good = 0; export const onFit = [];
export const fit = () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); onFit.forEach((f) => f(innerHeight * ratio / (2 * Math.tan(Math.PI / 12)))); };
export function pace(dt) { frames++; since += dt; if (since < 1) return; const fps = frames / since; frames = since = 0; document.getElementById('fps').textContent = `${Math.round(fps)} fps`; if (warm-- > 0) return; good = fps > 57 ? good + 1 : 0; if (fps < 50 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.85); fit(); } else if (good > 8 && ratio < MAX) { good = 0; ratio = Math.min(MAX, ratio * 1.1); fit(); } }
