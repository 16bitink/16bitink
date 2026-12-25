import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MODELS } from './models.js';
import { shared, seaMaterial } from './sea.js';
import { useLamps, makeHalos, makePlankton, makeSparks, makeShafts, makeJellies } from './glow.js';
import { cutMouth, makeInside } from './jaw.js';

const HALF_W = 26, FLOOR = -5, TOP = 6.2, $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 120);
const sun = new THREE.DirectionalLight('#fff', Math.PI); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.003; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 11, bottom: -11, near: 1, far: 50 }); scene.add(sun, sun.target);

let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), range = (a, b) => a + rnd() * (b - a);
const texLoader = new THREE.TextureLoader();
async function tex(name, { color = true, tile = false } = {}) {
  const t = await texLoader.loadAsync(`./tex/${name}.webp`); if (color) t.colorSpace = THREE.SRGBColorSpace; if (tile) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
async function model(name) {
  const g = await new GLTFLoader().parseAsync(Uint8Array.from(atob(MODELS[name]), (c) => c.charCodeAt(0)).buffer, ''); g.scene.updateMatrixWorld(true);
  let out; g.scene.traverse((o) => { if (o.isMesh) out = o.geometry.clone().applyMatrix4(o.matrixWorld); }); return out;
}
const REEF = ['finger', 'fan', 'trumpet', 'dome'], FISH = ['player', 'hunter', 'prey'], SKINS = ['ember', 'rose'];
const T = {}, G = {};
await Promise.all([
  ...[...REEF, ...FISH].flatMap((n) => [tex(n).then((t) => (T[n] = t)), tex(n + '_n', { color: false }).then((t) => (T[n + '_n'] = t))]), ...SKINS.map((n) => tex(n).then((t) => (T[n] = t))),
  ...['sand', 'rock'].map((n) => tex(n, { tile: true }).then((t) => (T[n] = t))), tex('reef').then((t) => (T.reef = t)), tex('caustic', { color: false, tile: true }).then((t) => (shared.uCaustic.value = t)),
  ...[...FISH, 'rocks'].map((n) => model(n).then((g) => (G[n] = g))),
]);

// The photo of the far reef. It drifts with the camera, so it reads as very far away.
const back = new THREE.Mesh(new THREE.PlaneGeometry(88, 49.5), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { ...shared, map: { value: T.reef } },
  vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D map; uniform float uDay, uTime; varying vec2 vU; void main(){ vec2 u = vU + vec2(sin(vU.y*14.+uTime*.5),cos(vU.x*11.+uTime*.4))*.0009;
    vec3 c = texture2D(map,u).rgb; float s = (vU.x-.12)*5.+(vU.y)*2.4; float ray = pow(sin(s*3.1+uTime*.13)*.5+.5,3.)*.6+pow(sin(s*7.7-uTime*.21)*.5+.5,4.)*.4;
    c *= 1.25; c += vec3(.25,.6,.9)*ray*smoothstep(.45,1.,vU.y)*.14; float lit = smoothstep(.25,.7,max(c.r,c.b)); c = mix(c*(.10+lit*.5), c, uDay); gl_FragColor = vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` }));
back.renderOrder = -1; scene.add(back);

const dune = (x, z) => 0.3 * Math.sin(x * 0.32 + z * 0.3) + 0.12 * Math.sin(x * 0.9 - z * 0.7);
const sandGeo = new THREE.PlaneGeometry(76, 17, 110, 24).rotateX(-Math.PI / 2).translate(0, 0, -2.5);
{ const p = sandGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, dune(p.getX(i), p.getZ(i))); sandGeo.computeVertexNormals(); }
const sand = new THREE.Mesh(sandGeo, seaMaterial({ map: T.sand, scale: 0.17, tint: '#8f8fd6' })); sand.position.y = FLOOR; sand.receiveShadow = true; scene.add(sand);

/** Many copies in one draw call. spots: [x, y, z, scale, turn, scaleX sign]. */
function scatter(geo, mat, spots, shadow = true) {
  const m = new THREE.InstancedMesh(geo, mat, spots.length), o = new THREE.Object3D();
  spots.forEach(([x, y, z, s, turn = 0, flat = 1], i) => { o.position.set(x, y, z); o.rotation.y = turn; o.scale.set(s, s * flat, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
}
/** A coral photo pressed into a shallow dome, so it turns, catches light and casts a shadow. Base on y = 0, 1 unit high. */
function relief(aspect, depth) {
  const g = new THREE.PlaneGeometry(aspect, 1, 12, 9).translate(0, 0.47, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / aspect * 2, v = p.getY(i) * 1.6 - 0.6; p.setZ(i, depth * Math.sqrt(Math.max(0, 1 - Math.min(1, u * u + v * v)))); }
  return g;
}
const SHAPE = { finger: [1.31, 0.4], fan: [1.62, 0.1], trumpet: [1.15, 0.35], dome: [1.5, 0.45] }, spots = { finger: [], fan: [], trumpet: [], dome: [] }, rocks = [];
// Every light in the sea. Plants near the front get one, so they really colour the sand and fish beside them.
const lamps = [], lamp = (x, y, z, color, power, halo, more = {}) => { const l = { p: new THREE.Vector3(x, y, z), color: new THREE.Color(color), power, halo, ...more }; lamps.push(l); return l; };
const LIT = { finger: ['#25e6ff', 0.75], fan: ['#ff2fc0', 0.5], trumpet: ['#ff4f9e', 0.95], dome: ['#4a62ff', 0.6] };
const put = (kind, x, z, s) => spots[kind].push([x, FLOOR + dune(x, z) - 0.12 * s, z, s, range(-0.35, 0.35)]);
for (let c = -28; c <= 28; c += 7) { // living clumps with open sand between them
  const j = range(-0.8, 0.8), kinds = [...REEF].sort(() => rnd() - 0.5);
  rocks.push([c + j, FLOOR, -3.6, range(1.1, 1.5), range(-0.5, 0.5)], [c + j + 2.4, FLOOR - 0.2, -2.6, range(0.6, 0.9), rnd() * 6]);
  put(kinds[0], c + j - 1.7, -1.9, range(1.9, 2.5)); put(kinds[1], c + j + 1.5, -1.6, range(1.6, 2.2)); { const [col, up] = LIT[kinds[0]]; lamp(c + j - 1.7, FLOOR + up * 2.2, -0.9, col, 2.6, 2.7); } if (Math.round(c / 7) % 2) put('fan', c + j + 0.2, -4.6, range(3.2, 4)); else put('finger', c + j + 0.4, -4.8, range(2.8, 3.4)); put(kinds[2], c + j + 3.3, -3, range(1.7, 2.4));
  spots[kinds[3]].push([c + j - 0.3, FLOOR + 0.55, -2.5, range(1.5, 2), range(-0.3, 0.3)]);
}
for (let x = -36; x <= 36; x += 2.1) { rocks.push([x, FLOOR - 0.3, range(-10.5, -9), range(1, 2.1), rnd() * 6]); put(['finger', 'trumpet', 'dome', 'finger', 'dome', 'trumpet', 'fan'][Math.floor(rnd() * 7)], x + range(-0.8, 0.8), range(-9, -6.5), range(1.7, 3)); }
for (const k of REEF) scatter(relief(...SHAPE[k]), seaMaterial({ map: T[k], normals: T[k + '_n'], kind: 'relief', cut: true, sway: k === 'fan' ? 1.4 : 0, wet: 0.25, thin: k === 'fan' ? 1 : 0.35, glow: { value: { finger: 1.5, fan: 1.1, trumpet: 1.2, dome: 1.7 }[k] } }), spots[k]);

const planar = (g) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 4 + 0.5; uv[i * 2 + 1] = p.getY(i) / 2.25 + 0.5; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
for (const n of FISH) planar(G[n]);
const finGeo = new THREE.PlaneGeometry(4, 2.25, 26, 4);
const MOUTH = {}; for (const n of ['player', 'hunter']) { const body = cutMouth(G[n], n); MOUTH[n] = { body, fins: cutMouth(finGeo, n, 3).geometry }; }
const GLOW = { player: 0.8, hunter: 2.4, prey: 0.5 };
function makeFish(shape, skin, size) {
  const swim = { phase: { value: rnd() * 9 }, beat: { value: 0.1 } }, mouth = MOUTH[shape], gape = { value: 0 }, o = { gape, hinge: mouth?.body.line.hinge, map: T[skin], normals: T[shape + '_n'], swim, wet: 1, near: shape === 'hunter' ? 0.6 : 0.28, glow: { value: GLOW[shape] } };
  const body = new THREE.Mesh(mouth ? mouth.body.geometry : G[shape], seaMaterial({ ...o, kind: 'fish' })), fins = new THREE.Mesh(mouth ? mouth.fins : finGeo, seaMaterial({ ...o, kind: 'fish', cut: true, thin: 1, wet: 0.6 }));
  body.receiveShadow = true; fins.castShadow = true; const inner = new THREE.Group(), root = new THREE.Group(); inner.add(body, fins); if (mouth) inner.add(makeInside(shape, mouth.body, gape).mesh); root.add(inner); scene.add(root);
  return { root, inner, swim, gape, want: 0, shut: 0, caught: null, from: new THREE.Vector3(), glow: o.glow, base: GLOW[shape], flash: 0, skin, size, shown: size, v: new THREE.Vector2(), yaw: 0, dir: 1, chomp: 0 };
}
const you = makeFish('player', 'player', 0.62);
const place = (f) => { f.root.position.set(you.root.position.x + (rnd() < 0.5 ? -1 : 1) * range(5, 18), range(FLOOR + 1.6, TOP - 1), range(-0.5, 0.3)); f.dir = rnd() < 0.5 ? -1 : 1; f.speed = range(0.9, 1.9); f.bob = rnd() * 6; };
const PREY = { prey: '#a8ff3c', ember: '#ff8a2a', rose: '#ff4be0' };
const shoal = Array.from({ length: 15 }, (_, i) => { const f = makeFish('prey', Object.keys(PREY)[i % 3], range(0.2, 0.36)); place(f); f.lamp = lamp(0, 0, 0, PREY[f.skin], 0.9, 1.2, { shine: 0.7, behind: 1.7 }); return f; });
const hunters = [1.35, 1.6].map((s, i) => { const f = makeFish('hunter', 'hunter', s); f.hunter = true; f.root.position.set(i ? -14 : 6.4, i ? -1.2 : 2.6, 0); f.dir = i ? 1 : -1; f.speed = 1.1; f.bob = i * 3; f.lamp = lamp(0, 0, 0, '#ff5a1c', 1.9, 2.4, { shine: 0.35, behind: 2.4 }); return f; });
// Something enormous crosses the haze behind the reef. It is scenery: it never comes to the playing plane.
const giant = makeFish('hunter', 'hunter', 6.5); giant.base = 3.4; giant.inner.children.forEach((m) => { m.castShadow = m.receiveShadow = false; }); giant.root.position.set(25, 4.2, -15); giant.dir = -1; giant.speed = 1.3;
const yours = lamp(0, 0, 0, '#5fd8ff', 2.2, 2.6, { always: true, shine: 0.45, behind: 2.3 });

const VENTS = [-17, -3.4, 10.5].map((x) => { rocks.push([x, FLOOR - 0.1, -0.9, 0.6, 1]); return { x, y: FLOOR + dune(x, -0.9) + 0.65, lamp: lamp(x, FLOOR + 1.7, 0.1, '#ff7a1f', 2, 2.2) }; });
scatter(G.rocks, seaMaterial({ map: T.rock, scale: 0.3, tint: '#7f78c8' }), rocks);
const jellies = [[-20, 3.4, -4, 0.9, '#ff5fd2'], [-11, 4.6, -6, 1.2, '#46d9ff'], [-6, 2.2, -3.2, 0.62, '#b07bff'], [2.5, 4.3, -5, 1.1, '#ff5fd2'], [8.5, 1.4, -3.4, 0.7, '#46ffd0'], [15, 3.9, -5, 1.3, '#8f7bff'], [23, 2.5, -4, 0.8, '#46d9ff']]
  .map(([x, y, z, s, c]) => ({ ...lamp(x, y, z, c, 1.6, s * 2.6, { shine: 0.55 }), x, y, z, s }));
const moveJellies = makeJellies(scene, jellies), moveHalos = makeHalos(scene, lamps.length);
makeShafts(scene, [[-19, -7, 5, '#58c8ff'], [-9, -9, 7, '#a06bff'], [-2, -5, 4, '#4fe3ff'], [6, -8, 7, '#d25cff'], [14, -6, 5, '#4fc4ff'], [23, -8, 6, '#a06bff']]);
const plankton = makePlankton(scene, 620, rnd), sparks = makeSparks(scene, 420, plankton);
const burst = (p, color, n, speed) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = speed * (0.3 + Math.random()); sparks.add(p.x, p.y, p.z + 0.4, Math.cos(a) * v, Math.sin(a) * v, i % 4 ? color : '#ffffff', 0.12 + Math.random() * 0.2, 0.5 + Math.random() * 0.9); } };

// Bubbles are clear in the middle and bright at the rim.
const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: shared,
  vertexShader: 'varying vec3 vN,vP; void main(){ vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vP=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform float uDay; varying vec3 vN,vP; void main(){ float r=pow(1.-max(dot(vN,vP),0.),2.2); float h=pow(max(dot(vN,normalize(vec3(-.5,.65,.6))),0.),40.); gl_FragColor=vec4(vec3(.75,.95,1.),(r*.75+h)*mix(.35,1.,uDay)); }' }), 40);
bubbles.frustumCulled = false; scene.add(bubbles);
const drops = Array.from({ length: 40 }, () => ({ p: new THREE.Vector3(range(-14, 14), range(FLOOR, TOP), range(-3, 1)), s: range(0.02, 0.075), v: range(0.7, 1.5) })), M4 = new THREE.Matrix4();
let nextDrop = 0; const puff = (p, n) => { for (let i = 0; i < n; i++) drops[nextDrop++ % 40].p.set(p.x + range(-0.4, 0.4), p.y + range(-0.3, 0.3), range(0, 0.6)); };

const aim = new THREE.Vector2(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(); let steering = false, eaten = 0, day = 1;
const point = (e) => { steering = true; aim.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); };
renderer.domElement.addEventListener('pointermove', point); renderer.domElement.addEventListener('pointerdown', point);
const setDay = (d) => { day = d; $('day').setAttribute('aria-pressed', !!d); $('night').setAttribute('aria-pressed', !d); };
$('day').onclick = () => setDay(1); $('night').onclick = () => setDay(0); $('msg').textContent = 'Steer with the mouse or a finger. Eat smaller fish.';

/** Where the lips are now: `reach` 1 is the nose, less is further back in the throat. */
const mouthAt = (f, out, reach = 1) => { const a = f.inner.rotation.z, x = 1.86 * reach, y = -0.16; return out.set(f.root.position.x + f.dir * f.shown * (x * Math.cos(a) - y * Math.sin(a)), f.root.position.y + f.shown * (x * Math.sin(a) + y * Math.cos(a)), 0.2); };
/** Opens fast and shuts faster. After a bite the mouth stays shut for a moment, so every bite reads as a snap. */
function jaws(f, dt) { f.shut = Math.max(0, f.shut - dt); const want = f.shut > 0 ? 0 : f.want; f.gape.value += (want - f.gape.value) * Math.min(1, dt * (want > f.gape.value ? 15 : 38)); f.want = 0; }
function pose(f, dt) {
  jaws(f, dt);
  const want = f.dir > 0 ? -0.22 : Math.PI + 0.22; f.yaw += (want - f.yaw) * Math.min(1, dt * 7); const sp = f.v.length();
  f.shown += (f.size - f.shown) * Math.min(1, dt * 5); f.chomp = Math.max(0, f.chomp - dt * 4);
  f.flash = Math.max(0, f.flash - dt * 1.6); f.glow.value = f.base * (1 + f.flash * 1.6 + (1 - shared.uDay.value) * (f.hunter ? 0.3 : 1.3)); if (f.lamp) f.lamp.p.set(f.root.position.x, f.root.position.y, f.root.position.z + 0.9);
  f.swim.phase.value += dt * (4.5 + sp * 1.7) * Math.min(1.4, 0.75 / Math.sqrt(f.size)); f.swim.beat.value = 0.16 + Math.min(0.26, sp * 0.04);
  f.root.rotation.y = f.yaw; f.inner.rotation.z += (Math.atan2(f.v.y, Math.abs(f.v.x) + 1.4) * 0.75 - f.inner.rotation.z) * Math.min(1, dt * 7);
  const k = Math.sin(f.chomp * Math.PI) * 0.1; f.root.scale.set(f.shown * (1 + k), f.shown * (1 - k * 0.6), f.shown);
}
const CYAN = new THREE.Color('#5fd8ff'); let wake = 0;
function live(dt, t) { // everything that glows and is not part of the rules
  const p = you.root.position, back = p.x - you.dir * you.shown * 1.7, sp = you.v.length();
  for (wake += dt * sp * 7; wake > 1; wake--) sparks.add(back + range(-0.2, 0.2), p.y + range(-0.4, 0.4) * you.shown, range(-0.2, 0.3), -you.v.x * 0.1, range(-0.3, 0.3), rnd() < 0.5 ? '#ff3fd0' : '#35e8ff', range(0.07, 0.2), range(0.6, 1.5));
  for (const v of VENTS) { if (Math.abs(v.x - p.x) < 18 && rnd() < dt * 16) sparks.add(v.x + range(-0.18, 0.18), v.y, -0.5, range(-0.25, 0.25), range(1, 2), rnd() < 0.6 ? '#ff7a1f' : '#ffd060', range(0.07, 0.2), range(1.4, 3), 0.9); v.lamp.power = 1.7 + Math.sin(t * 9 + v.x) * 0.3 + Math.sin(t * 23) * 0.2; }
  yours.color.lerp(CYAN, Math.min(1, dt * 0.5)); yours.p.set(p.x + you.dir * 0.4, p.y + 0.2, 1.3); yours.power = 2.6 + you.flash * 1.6; yours.halo = 2.4 + you.flash * 0.5;
  const g = giant.root.position; g.x += giant.dir * giant.speed * dt; g.y = 4.2 + Math.sin(t * 0.15) * 0.8; giant.v.set(giant.dir * giant.speed, 0); giant.want = Math.max(0, Math.sin(t * 0.45)) ** 6 * 0.8; if (Math.abs(g.x) > 44) giant.dir = -Math.sign(g.x); pose(giant, dt);
  moveJellies(t); jellies.forEach((j, i) => lamps[jellyAt + i].p.copy(j.p)); sparks.step(dt); plankton.uPush.value.copy(p); useLamps(lamps, camera.position.x); moveHalos(lamps);
}
const jellyAt = lamps.length - jellies.length, wish = new THREE.Vector2(), DAY_FOG = new THREE.Color('#1a36b4'), NIGHT_FOG = new THREE.Color('#060a2c');
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, lips = new THREE.Vector3(); let hold = 0, kick = 0;
/** Your mouth opens as prey comes close in front of it, and the bite starts when it is within reach. */
function seek(f) {
  const q = f.root.position, p = you.root.position; mouthAt(you, lips); const gap = Math.hypot(q.x - lips.x, q.y - lips.y), ahead = (q.x - p.x) * you.dir > -0.3 * you.size;
  if (!steering || !ahead) return;
  you.want = Math.max(you.want, 1 - THREE.MathUtils.smoothstep(gap, 1.1 * you.size + f.size, 3.6 * you.size + f.size));
  if (gap > you.size * 0.95 + f.size * 1.5 || you.shut > 0) return;
  f.caught = 0; f.from.copy(q); you.v.x += (q.x - p.x) * 3.5; you.v.y += (q.y - p.y) * 3.5; // lunge
  for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, r = 0.5 + Math.random() * 0.6; sparks.add(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 0.3, (lips.x - q.x) * 3 - Math.cos(a) * r * 4, (lips.y - q.y) * 3 - Math.sin(a) * r * 4, PREY[f.skin], 0.1, 0.35); }
}
/** The prey is pulled in between the jaws, then they snap. */
function drawIn(f, dt) {
  f.caught += dt / 0.15; you.want = 1; const k = Math.min(1, f.caught), e = k * k; mouthAt(you, lips, 0.86); f.root.position.set(f.from.x + (lips.x - f.from.x) * e, f.from.y + (lips.y - f.from.y) * e, 0); f.shown = f.size * (1 - e * 0.72);
  if (k < 1) return;
  mouthAt(you, lips, 0.95); puff(lips, 4); burst(lips, PREY[f.skin], 38, 4.8); yours.color.set(PREY[f.skin]); f.caught = null; place(f); f.shown = 0.01;
  you.gape.value *= 0.3; you.shut = 0.13; you.chomp = you.flash = 1; you.size = Math.min(1.1, you.size + 0.02); eaten++; hold = 0.05; kick = 0.1;
}
/** Predators gape and lunge when you cross in front of them. */
function hunt(f, dt) {
  const q = f.root.position, p = you.root.position, dx = p.x - q.x; mouthAt(f, lips, 0.95); const gap = Math.hypot(p.x - lips.x, (p.y - lips.y) * 1.5), ahead = (p.x - lips.x) * f.dir > -you.size; if (!steering) return;
  if (ahead && f.shut <= 0) { f.want = 1 - THREE.MathUtils.smoothstep(gap, 1.7 + you.size, 5 + you.size); q.x += f.dir * f.want * 2.6 * dt; q.y += Math.sign(p.y - lips.y) * f.want * 1.3 * dt; }
  if (gap > you.size * 1.5 + f.size * 0.25 || f.shut > 0) return;
  f.chomp = f.flash = 1; f.shut = 0.7; f.gape.value *= 0.3; puff(p, 8); burst(lips, '#ff5a1c', 40, 6); you.v.set(Math.sign(dx || 1) * 16, 3); you.size = Math.max(0.62, you.size - 0.1); hold = 0.07; kick = 0.22; $('msg').textContent = 'Too big for you yet!';
}
function step(dt, t) {
  ray.setFromCamera(aim, camera); ray.ray.intersectPlane(plane, hit); const p = you.root.position;
  wish.set(hit.x - p.x, hit.y - p.y); const far = wish.length(); wish.normalize().multiplyScalar(steering ? Math.min(7.5, far * 2.4) : 0);
  you.v.lerp(wish, Math.min(1, dt * 4)); p.x = THREE.MathUtils.clamp(p.x + you.v.x * dt, -HALF_W, HALF_W); p.y = THREE.MathUtils.clamp(p.y + you.v.y * dt, FLOOR + 0.9, TOP);
  if (Math.abs(you.v.x) > 0.4) you.dir = Math.sign(you.v.x); pose(you, dt);
  for (const f of [...shoal, ...hunters]) {
    const q = f.root.position; f.v.set(f.dir * f.speed, Math.sin(t * 0.8 + f.bob) * 0.4); q.x += f.v.x * dt; q.y += f.v.y * dt; if (Math.abs(q.x) > HALF_W + 3) f.dir = -Math.sign(q.x);
    if (f.hunter) hunt(f, dt); else if (f.caught !== null) drawIn(f, dt); else seek(f);
    pose(f, dt);
  }
  drops.forEach((b, i) => { b.p.y += b.v * dt; b.p.x += Math.sin(t * 2 + b.p.y * 2) * dt * 0.2; if (b.p.y > TOP + 2) b.p.set(p.x + range(-14, 14), FLOOR, range(-3, 1)); bubbles.setMatrixAt(i, M4.makeScale(b.s, b.s, b.s).setPosition(b.p)); }); bubbles.instanceMatrix.needsUpdate = true;
}
function frame(dt, t) {
  if (hold > 0) { hold -= dt; dt *= 0.12; } kick = Math.max(0, kick - dt * 0.7);
  step(dt, t); shared.uTime.value = t; shared.uDay.value += (day - shared.uDay.value) * Math.min(1, dt * 3); shared.uFog.value.lerpColors(NIGHT_FOG, DAY_FOG, shared.uDay.value);
  live(dt, t); const p = you.root.position;
  const cx = THREE.MathUtils.clamp(p.x, -HALF_W + 6, HALF_W - 6); camera.position.x += (cx - camera.position.x) * Math.min(1, dt * 3); camera.position.y += (p.y * 0.4 + 0.9 - camera.position.y) * Math.min(1, dt * 3);
  const jolt = CALM ? 0 : kick; camera.lookAt(camera.position.x + Math.sin(t * 90) * jolt, camera.position.y - 0.9 + Math.cos(t * 77) * jolt, 0); back.position.set(camera.position.x * 0.87, 4.6 + camera.position.y * 0.5, -32);
  sun.position.set(camera.position.x - 9, 16, 10); sun.target.position.set(camera.position.x, 0, 0); renderer.render(scene, camera);
}
// Sharpness follows the frame rate: if a device falls behind, draw fewer pixels rather than fewer frames.
const MAX = Math.min(devicePixelRatio, 2); let ratio = MAX, frames = 0, since = 0, warm = 3, good = 0;
const fit = () => { camera.aspect = innerWidth / innerHeight; camera.position.z = innerHeight > innerWidth ? 27 : 22; camera.updateProjectionMatrix(); renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); plankton.uPx.value = innerHeight * ratio / (2 * Math.tan(Math.PI / 12)); };
addEventListener('resize', fit); fit(); camera.position.y = 0.9;
function pace(dt) { frames++; since += dt; if (since < 1) return; const fps = frames / since; frames = since = 0; $('fps').textContent = `${Math.round(fps)} fps`; if (warm-- > 0) return; good = fps > 57 ? good + 1 : 0;
  if (fps < 50 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.85); fit(); } else if (good > 8 && ratio < MAX) { good = 0; ratio = Math.min(MAX, ratio * 1.1); fit(); } }
let last = 0; renderer.setAnimationLoop((ms) => { const real = (ms - last) / 1000 || 0.016; last = ms; if (real < 0.5) pace(real); frame(Math.min(0.05, real), ms / 1000 + 3); });

// For the screenshot script: chase the nearest small fish, and time a frame with the GPU forced to finish.
const chase = (ms) => new Promise((done) => { const end = performance.now() + ms, from = eaten; (function go() { const q = shoal.map((f) => f.root.position).sort((a, b) => a.distanceTo(you.root.position) - b.distanceTo(you.root.position))[0].clone().project(camera); steering = true; aim.set(q.x, q.y); if (performance.now() < end) requestAnimationFrame(go); else done(eaten - from); })(); });
const cost = (n = 60) => { const gl = renderer.getContext(), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t) / n; };
window.artTest = { shoal, hunters, renderer, setDay, you, chase, cost, ratio: () => ratio, camera };
