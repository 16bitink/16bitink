import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MODELS } from './models.js';
import { COMMON, shared, inkMaterial, outlineMaterial, addSmoothNormals } from './ink.js';

const HALF_W = 26, FLOOR = -5.2, TOP = 6.4;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 1, 120);
const sun = new THREE.DirectionalLight('#fff', Math.PI);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.04;
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 14, bottom: -14, near: 1, far: 50 });
scene.add(sun, sun.target);

// Deterministic scatter, so every visit shows the same reef.
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); const range = (a, b) => a + rnd() * (b - a);

async function load(name) {
  const bytes = Uint8Array.from(atob(MODELS[name]), (c) => c.charCodeAt(0));
  const gltf = await new GLTFLoader().parseAsync(bytes.buffer, '');
  gltf.scene.updateMatrixWorld(true);
  const parts = {};
  gltf.scene.traverse((o) => { if (o.isMesh) parts[o.name || o.parent.name] = addSmoothNormals(o.geometry.clone().applyMatrix4(o.matrixWorld)); });
  return parts;
}
const [inkling, hunter, reef] = await Promise.all(['inkling', 'hunter', 'reef'].map(load));

function mesh(geo, mat, line = 0.0032) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true;
  if (line) m.add(new THREE.Mesh(geo, outlineMaterial(mat, line)));
  return m;
}
function makeFish(parts, look, size) {
  const swim = { phase: { value: rnd() * 9 }, beat: { value: 0.12 } }, o = { swim, gloss: 0.9 };
  const mats = { body: inkMaterial(look.a, look.b, look.pat, { ...o, hatch: 15 }), fin: inkMaterial(look.f, look.f2, 4, { ...o, gloss: 0, hatch: 12, glow: look.glow ?? 0 }),
    eyes: inkMaterial(look.eye ?? '#fff', '#fff', 0, { ...o, hatch: 0.01, glow: 0.5 }), pupils: inkMaterial('#160a35', '#000', 0, { ...o, hatch: 0.01, gloss: 1 }), mouth: inkMaterial('#8c1040', '#000', 0, o), teeth: inkMaterial('#fffbe8', '#fff', 0, { ...o, hatch: 0.01 }) };
  const inner = new THREE.Group(), root = new THREE.Group(); root.add(inner);
  for (const [name, geo] of Object.entries(parts)) {
    const m = mesh(geo, mats[name] ?? mats.fin, name === 'pupils' ? 0 : name === 'eyes' || name === 'teeth' ? 0.0018 : 0.0034); m.name = name; inner.add(m);
  }
  scene.add(root);
  return { root, inner, swim, size, shown: size, v: new THREE.Vector2(), yaw: 0, dir: 1, chomp: 0 };
}
const LOOKS = {
  you: { a: '#1467ff', b: '#6fe9ff', f: '#ffb300', f2: '#ff5a1f', pat: 1, glow: 0.5 },
  fry: [{ a: '#ffd400', b: '#fff6b0', f: '#ff7a00', f2: '#ff3d6e', pat: 2 }, { a: '#ff3f8e', b: '#ffd0e6', f: '#8a3dff', f2: '#ff3f8e', pat: 1 }, { a: '#3ddc3a', b: '#eaff8a', f: '#00b3a4', f2: '#0a7cff', pat: 3 }, { a: '#ff6a13', b: '#ffffff', f: '#ff9a2e', f2: '#ff3b00', pat: 2 }],
  hunter: { a: '#f0263c', b: '#ffc23d', f: '#ff7a1a', f2: '#c4126b', pat: 3, eye: '#ffe45c' },
};

// Water: a backdrop with slanting light, drawn behind everything.
const back = new THREE.Mesh(new THREE.PlaneGeometry(190, 90), new THREE.ShaderMaterial({ uniforms: shared, depthWrite: false,
  vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
  fragmentShader: COMMON + `varying vec3 vW; void main(){ vec3 c = waterAt(vW.y*.42); float s = vW.x*.16+vW.y*.1;
    float r = smoothstep(.35,1.,sin(s*3.+uTime*.12)*.5+.5)*.5 + smoothstep(.5,1.,sin(s*7.3-uTime*.2)*.5+.5)*.3;
    c += vec3(.55,.95,.8)*r*smoothstep(-14.,20.,vW.y)*.42*uDay; gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }` }));
back.position.z = -45; back.renderOrder = -1; scene.add(back);

// Sand with slow dunes.
const sandGeo = new THREE.PlaneGeometry(130, 46, 160, 60).rotateX(-Math.PI / 2);
const dune = (x, z) => 0.35 * Math.sin(x * 0.32 + z * 0.2) + 0.2 * Math.sin(x * 0.7 - z * 0.5) + (z < -6 ? (-z - 6) * 0.1 : 0);
{ const p = sandGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, dune(p.getX(i), p.getZ(i) - 13)); sandGeo.computeVertexNormals(); addSmoothNormals(sandGeo); }
const sand = mesh(sandGeo, inkMaterial('#ffc65c', '#ff9e6b', 0, { hatch: 5, local: false }), 0); sand.position.set(0, FLOOR, -13); sand.castShadow = false; scene.add(sand);

const DECOR = {
  sponge: [['#b52cff', '#ff4fc3'], ['#ff8a00', '#ffd400'], ['#00c2b8', '#3dff9e']], brain: [['#ff5470', '#ffc2a1'], ['#7bdc2c', '#1fa36b']],
  staghorn: [['#ff4a1c', '#c4126b'], ['#ff5fb0', '#7a2cff'], ['#ffe14d', '#ff7a00']], rock: [['#5a6cff', '#3a2bb8'], ['#7a54e8', '#3a2bb8']], kelp: [['#35e06a', '#078a78'], ['#b8ec2f', '#0b9a5e']],
};
const matCache = new Map();
function decor(kind, x, z, s) {
  const i = Math.floor(rnd() * DECOR[kind].length), id = kind + i;
  if (!matCache.has(id)) { const [a, b] = DECOR[kind][i]; matCache.set(id, inkMaterial(a, b, kind === 'brain' ? 6 : 5, { hatch: 8, sway: kind === 'kelp' ? 1 : 0, flat: kind === 'rock', gloss: 0, glow: kind === 'staghorn' ? 0.55 : 0 })); }
  const m = mesh(reef[kind], matCache.get(id), 0.0026); m.position.set(x, FLOOR + dune(x, z) - 0.08, z); m.rotation.y = kind === 'kelp' ? range(-0.4, 0.4) : rnd() * 6.3; m.scale.setScalar(s); scene.add(m);
}
for (let c = -25; c <= 25; c += 8.3) { // clumps, with open water between them
  const z = range(-4.5, -2.8);
  decor('rock', c, z - 1, range(1.1, 1.7)); decor('sponge', c + 1.9, z, range(0.9, 1.35)); decor('staghorn', c - 1.8, z + 0.9, range(0.9, 1.3));
  decor('brain', c + 0.5, z + 1.7, range(0.6, 0.95)); decor('kelp', c - 2.9, z - 1.2, range(1, 1.5)); decor('kelp', c + 3.3, z - 0.6, range(0.8, 1.2));
}
for (let i = 0; i < 16; i++) { decor('rock', range(-45, 45), range(-26, -12), range(2, 4.4)); decor(rnd() < 0.5 ? 'kelp' : 'sponge', range(-36, 36), range(-19, -9), range(1.6, 2.8)); }

const you = makeFish(inkling, LOOKS.you, 0.8);
const place = (f) => { f.root.position.set((you.root.position.x + (rnd() < 0.5 ? -1 : 1) * range(5, 18)), range(FLOOR + 1.8, TOP - 1), 0); f.dir = rnd() < 0.5 ? -1 : 1; f.speed = range(1, 2.1); f.bob = rnd() * 6; };
const shoal = Array.from({ length: 13 }, (_, i) => { const f = makeFish(inkling, LOOKS.fry[i % 4], range(0.28, 0.58)); place(f); return f; });
const hunters = [1.7, 2.1].map((s, i) => { const f = makeFish(hunter, LOOKS.hunter, s); f.hunter = true; f.root.position.set(i ? -13 : 7.5, i ? -1.4 : 3, 0); f.dir = i ? 1 : -1; f.speed = 1.3; f.bob = i * 3; return f; });

const bubbleMat = inkMaterial('#d8ffff', '#fff', 0, { hatch: 0.01, gloss: 1, glow: 0.4 }), bubbleGeo = addSmoothNormals(new THREE.SphereGeometry(1, 14, 10));
const bubbles = Array.from({ length: 26 }, () => { const m = mesh(bubbleGeo, bubbleMat, 0.002); m.castShadow = false; m.position.set(range(-20, 20), range(FLOOR, TOP), range(-3, 1)); m.scale.setScalar(range(0.04, 0.12)); m.userData.v = range(0.6, 1.4); scene.add(m); return m; });
let nextBubble = 0; const puff = (p, n) => { for (let i = 0; i < n; i++) { const b = bubbles[nextBubble++ % bubbles.length]; b.position.set(p.x + range(-0.3, 0.3), p.y + range(-0.3, 0.3), range(-0.3, 0.6)); } };

const aim = new THREE.Vector2(0.25, 0.05), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
let steering = false;
const point = (e) => { steering = true; aim.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); };
renderer.domElement.addEventListener('pointermove', point); renderer.domElement.addEventListener('pointerdown', point);
const press = (id, on) => document.getElementById(id).setAttribute('aria-pressed', on), msg = document.getElementById('msg');
let day = 1; const WATER = { day: ['#25e6e0', '#1c46e8'], night: ['#0d1a66', '#07051f'] };
const setDay = (d) => { day = d; press('day', !!d); press('night', !d); };
document.getElementById('day').onclick = () => setDay(1); document.getElementById('night').onclick = () => setDay(0);
document.getElementById('ink').onclick = () => { const on = shared.uInkOn.value ? 0 : 1; shared.uInkOn.value = on; press('ink', !!on); };

function pose(f, dt) {
  const want = f.dir > 0 ? -0.3 : Math.PI + 0.3; f.yaw += (want - f.yaw) * Math.min(1, dt * 7);
  const sp = f.v.length(); f.shown += (f.size - f.shown) * Math.min(1, dt * 5); f.chomp = Math.max(0, f.chomp - dt * 4);
  f.swim.phase.value += dt * (4 + sp * 1.7); f.swim.beat.value = 0.09 + Math.min(0.16, sp * 0.025);
  f.root.rotation.y = f.yaw; f.inner.rotation.z += (Math.atan2(f.v.y, Math.abs(f.v.x) + 1.2) * 0.8 - f.inner.rotation.z) * Math.min(1, dt * 8);
  const k = Math.sin(f.chomp * Math.PI) * 0.16; f.root.scale.set(f.shown * (1 + k), f.shown * (1 - k), f.shown * (1 + k));
}
function step(dt, t) {
  ray.setFromCamera(aim, camera); ray.ray.intersectPlane(plane, hit);
  const p = you.root.position, to = new THREE.Vector2(hit.x - p.x, hit.y - p.y), far = to.length();
  const wish = to.normalize().multiplyScalar(steering ? Math.min(7.5, far * 2.4) : 0);
  you.v.lerp(wish, Math.min(1, dt * 4)); p.x = THREE.MathUtils.clamp(p.x + you.v.x * dt, -HALF_W, HALF_W); p.y = THREE.MathUtils.clamp(p.y + you.v.y * dt, FLOOR + 0.9, TOP);
  if (Math.abs(you.v.x) > 0.4) you.dir = Math.sign(you.v.x);
  pose(you, dt);
  for (const f of [...shoal, ...hunters]) {
    const q = f.root.position; f.v.set(f.dir * f.speed, Math.sin(t * 0.8 + f.bob) * 0.45); q.x += f.v.x * dt; q.y += f.v.y * dt;
    if (Math.abs(q.x) > HALF_W + 3) f.dir = -Math.sign(q.x);
    const reach = Math.hypot(q.x - p.x, (q.y - p.y) * 1.4);
    if (!f.hunter && steering && reach < you.size * 0.75 + f.size * 0.5) { puff(q, 4); place(f); eaten++; you.chomp = 1; you.size = Math.min(1.45, you.size + 0.03); }
    if (f.hunter && steering && reach < f.size * 1.05 && !f.chomp) { f.chomp = 1; puff(p, 8); you.v.set(Math.sign(p.x - q.x || 1) * 16, 3); you.size = Math.max(0.8, you.size - 0.15); msg.textContent = 'Too big for you yet!'; }
    pose(f, dt);
  }
  for (const b of bubbles) { b.position.y += b.userData.v * dt; b.position.x += Math.sin(t * 2 + b.position.y * 2) * dt * 0.25; if (b.position.y > TOP + 2) b.position.set(p.x + range(-14, 14), FLOOR, range(-3, 1)); }
}
const top = new THREE.Color(), low = new THREE.Color();
function frame(dt, t) {
  step(dt, t); shared.uTime.value = t; shared.uDay.value += (day - shared.uDay.value) * Math.min(1, dt * 3);
  shared.uWaterTop.value.lerpColors(top.set(WATER.night[0]), low.set(WATER.day[0]), shared.uDay.value).clone(); shared.uWaterLow.value.lerpColors(top.set(WATER.night[1]), low.set(WATER.day[1]), shared.uDay.value);
  const p = you.root.position, dist = innerHeight > innerWidth ? 27 : 23;
  shared.uLamp.value.set(p.x + you.dir * 0.8, p.y + 0.6, 2.2);
  const cx = THREE.MathUtils.clamp(p.x, -HALF_W + 6, HALF_W - 6); camera.position.x += (cx - camera.position.x) * Math.min(1, dt * 3); camera.position.y += (p.y * 0.45 + 1.1 - camera.position.y) * Math.min(1, dt * 3); camera.position.z = dist;
  camera.lookAt(camera.position.x, camera.position.y - 1.2, 0); back.position.x = camera.position.x;
  sun.position.set(camera.position.x - 7, 16, 15); sun.target.position.set(camera.position.x, -2, -3);
  renderer.render(scene, camera);
}
const fit = () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false); };
addEventListener('resize', fit); fit(); camera.position.set(0, 1, 23); shared.uTime.value = 3;
let last = 0; renderer.setAnimationLoop((ms) => { const dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms; frame(dt, ms / 1000 + 3); });
// For the screenshot script: steer at the nearest small fish for a while, and report how many were eaten.
let eaten = 0;
const chase = (ms) => new Promise((done) => { const end = performance.now() + ms, from = eaten; (function go() {
  const q = shoal.map((f) => f.root.position).sort((a, b) => a.distanceTo(you.root.position) - b.distanceTo(you.root.position))[0].clone().project(camera);
  steering = true; aim.set(q.x, q.y); if (performance.now() < end) requestAnimationFrame(go); else done(eaten - from); })(); });
window.artTest = { renderer, setDay, you, chase };
