// Turns the level's plain numbers into rock, sand, plants, crystal doors, a current and the water surface.
import * as THREE from 'three';
import { WORLD, CRYSTALS, CURRENT, PEARLS, solid, uncut, daylight } from './field.js';
import { shared, seaMaterial } from './sea.js';

const FRONT = 1.25, BACK = -5, CELL = 0.4, CHUNK = 40; // cells to a chunk, so rock off the screen is never drawn
const wobble = (x, y, z) => Math.sin(x * 1.7 + z * 1.3) * Math.cos(y * 1.9 - z * 0.9) + 0.5 * Math.sin(x * 3.7 - y * 3.1 + z * 2.3);

/** Rock as a solid block: a front face cut by the level's outline, and walls running back from that outline. */
function rockLayer(scene, material, f, front, back, skip = () => false, deepest = 0.12) {
  const nx = Math.ceil((WORLD.right - WORLD.left) / CELL), ny = Math.ceil((WORLD.top - WORLD.bottom) / CELL), at = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) at[j * (nx + 1) + i] = f(WORLD.left + i * CELL, WORLD.bottom + j * CELL);
  const slope = (x, y) => { const e = 0.25, gx = f(x + e, y) - f(x - e, y), gy = f(x, y + e) - f(x, y - e), l = Math.hypot(gx, gy) || 1; return [gx / l, gy / l]; };
  for (let cy = 0; cy < ny; cy += CHUNK) for (let cx = 0; cx < nx; cx += CHUNK) {
    const pos = [], nor = [], col = [], put = (x, y, z, n, c) => { pos.push(x, y, z); nor.push(...n); col.push(c, c, c); };
    const face = (p) => { const [x, y, d] = p, w = wobble(x, y, 0), e = 0.3; put(x, y, front + Math.min(0.5, Math.max(0, -d) * 0.35) * (0.6 + 0.4 * w), (() => { const a = (wobble(x + e, y, 0) - w) / e, b = (wobble(x, y + e, 0) - w) / e, l = Math.hypot(a * 0.22, b * 0.22, 1); return [-a * 0.22 / l, -b * 0.22 / l, 1 / l]; })(), deepest + (1 - deepest) * Math.exp(Math.min(0, d) * 0.75)); };
    for (let j = cy; j < Math.min(ny, cy + CHUNK); j++) for (let i = cx; i < Math.min(nx, cx + CHUNK); i++) {
      const x = WORLD.left + i * CELL, y = WORLD.bottom + j * CELL, k = j * (nx + 1) + i, c = [[x, y, at[k]], [x + CELL, y, at[k + 1]], [x + CELL, y + CELL, at[k + nx + 2]], [x, y + CELL, at[k + nx + 1]]];
      if (c.every((q) => q[2] >= 0) || skip(x, y)) continue;
      const poly = [], cut = [];
      for (let e = 0; e < 4; e++) { const a = c[e], b = c[(e + 1) % 4]; if (a[2] < 0) poly.push(a); if ((a[2] < 0) !== (b[2] < 0)) { const t = a[2] / (a[2] - b[2]), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0, a[2] < 0]; poly.push(q); cut.push(q); } }
      for (let e = 2; e < poly.length; e++) for (const q of [poly[0], poly[e - 1], poly[e]]) face(q);
      for (let e = 0; e + 1 < cut.length; e += 2) { // walls: from the front edge back into the picture, dented a little into the rock
        const [p, q] = cut[e][3] ? [cut[e], cut[e + 1]] : [cut[e + 1], cut[e]], steps = 4;
        const ring = [p, q].map((v) => { const g = slope(v[0], v[1]); return Array.from({ length: steps + 1 }, (_, s) => { const z = front + (back - front) * s / steps, dent = s ? 0.22 + 0.2 * wobble(v[0], v[1], z) : 0; return [[v[0] - g[0] * dent, v[1] - g[1] * dent, z], [g[0] * 0.95 + 0.25 * wobble(v[1], z, v[0]), g[1] * 0.95 + 0.25 * wobble(z, v[0], v[1]), 0.25]]; }); });
        for (let s = 0; s < steps; s++) for (const [r, t] of [[0, s], [0, s + 1], [1, s], [1, s], [0, s + 1], [1, s + 1]]) { const [a, n] = ring[r][t]; put(...a, n, 1); }
      }
    }
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.castShadow = front > 0; scene.add(m);
  }
}
export function makeRock(scene, T) {
  const look = { map: T.rock, top: T.sand, kind: 'rock', scale: 0.21, tint: '#8a83d2' }, front = seaMaterial(look), back = seaMaterial({ ...look, tint: '#5d58a6' }); front.side = back.side = THREE.DoubleSide;
  rockLayer(scene, front, solid, FRONT, BACK); rockLayer(scene, back, uncut, BACK, BACK - 5, (x, y) => solid(x, y) < -1.4, 0.8);
}
/** Daylight as a small picture of the whole level, read by every material. */
export function makeLight() {
  const w = 264, h = 92, d = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = 255 * daylight(WORLD.left + (i + 0.5) / w * (WORLD.right - WORLD.left), WORLD.bottom + (j + 0.5) / h * (WORLD.top - WORLD.bottom));
  const t = new THREE.DataTexture(d, w, h, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; shared.uLight.value = t;
}
/** Every ledge a plant could stand on: water above, rock below, fairly flat. */
export function ledges(rnd) {
  const out = []; for (let x = WORLD.left + 3; x < WORLD.right - 3; x += 0.75) for (let y = WORLD.bottom + 1; y < WORLD.surface - 2; y += 0.2) if (solid(x, y) < 0 && solid(x, y + 0.2) >= 0 && solid(x, y + 1.1) > 0.6) { const tilt = Math.abs(solid(x + 0.4, y + 0.1) - solid(x - 0.4, y + 0.1)); if (tilt < 0.62) out.push({ x: x + (rnd() - 0.5) * 0.5, y: y + 0.05, room: solid(x, y + 1.1), dark: 1 - daylight(x, y + 0.5) }); }
  return out;
}
const glass = (color) => new THREE.ShaderMaterial({ transparent: true, uniforms: { ...shared, uC: { value: new THREE.Color(color) }, uHit: { value: 0 } },
  vertexShader: 'varying vec3 vN,vV,vP; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform vec3 uC; uniform float uTime,uHit; varying vec3 vN,vV,vP; void main(){ float r=pow(1.-abs(dot(normalize(vN),vV)),2.); float band=.5+.5*sin(vP.y*5.+vP.x*3.+uTime*1.4); vec3 c=uC*(.28+r*1.1+band*.18)+vec3(1.)*pow(max(dot(normalize(vN),normalize(vec3(-.4,.7,.6))),0.),18.)*.8+uHit*vec3(1.,.8,.9);
    gl_FragColor=vec4(c,.72+r*.28);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
export function makeCrystals(scene, rnd) {
  return CRYSTALS.map((c, n) => {
    const geo = new THREE.LatheGeometry([[0, -1.1], [0.26, -1.1], [0.34, 0.45], [0, 1.15]].map((q) => new THREE.Vector2(...q)), 6).toNonIndexed(); geo.computeVertexNormals(); const count = 34, m = new THREE.InstancedMesh(geo, glass(n ? '#ff5fc8' : '#46e6ff'), count), o = new THREE.Object3D(), across = n ? 0 : 1;
    for (let i = 0; i < count; i++) { const a = rnd() * 2 - 1, up = rnd() < 0.5 ? 1 : -1, off = up * (0.45 + rnd() * 0.5); o.position.set(c.x + (across ? a * 0.95 : off * 1.5), c.y + (across ? off * 1.5 : a * 0.95), 0.9 - rnd() * 4); o.rotation.set((rnd() - 0.5) * 0.9, rnd() * 3, (rnd() - 0.5) * 0.9 + (across ? (up > 0 ? Math.PI : 0) : (up > 0 ? 1.57 : -1.57))); { const s = 0.6 + rnd() * 0.65; o.scale.set(s * 0.85, s, s * 0.85); } o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.frustumCulled = false; scene.add(m); return { ...c, mesh: m, broken: false, hit: 0, color: n ? '#ff5fc8' : '#46e6ff' };
  });
}
/** The moving ceiling of the sea, seen from below. */
export function makeSurface(scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(200, 60).rotateX(Math.PI / 2).translate(0, WORLD.surface, -26), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: shared,
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uCaustic; uniform float uTime; varying vec3 vP; void main(){ vec2 p=vP.xz*vec2(.06,.09); float a=texture2D(uCaustic,p+uTime*.012).r, b=texture2D(uCaustic,p*1.7-uTime*.017+.3).r; float s=min(a,b)*2.4+max(a,b)*.35; float far=smoothstep(-52.,-4.,vP.z);
      gl_FragColor=vec4(mix(vec3(.07,.2,.75),vec3(.25,.75,1.),s)+vec3(.8,.5,1.)*s*s*.6, (.45+s*.5)*far);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); m.renderOrder = 1; scene.add(m);
}
/** Pearls glow in an open shell of light. */
export function makePearls(scene, lamp) {
  return PEARLS.map((p) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), new THREE.ShaderMaterial({ uniforms: shared, vertexShader: 'varying vec3 vN,vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform float uTime; varying vec3 vN,vV; void main(){ float r=1.-max(dot(vN,vV),0.); vec3 c=mix(vec3(1.,.93,.86),.6+.4*cos(6.28*(r*1.2+vec3(0.,.33,.67))+uTime*.6),.25+r*.6); c+=pow(max(dot(vN,normalize(vec3(-.4,.6,.7))),0.),30.); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
    m.position.set(p.x, p.y, 0.1); scene.add(m); return { ...p, mesh: m, taken: false, lamp: lamp(p.x, p.y, 0.8, '#fff0c8', 2.6, 2.4, { behind: 1.2, shine: 0.6 }) }; });
}
export { CURRENT };
