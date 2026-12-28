// Everything that shines without a post-processing pass: soft halos, particles, light shafts and jellyfish.
import * as THREE from 'three';
import { shared, LAMPS } from './sea';

export interface Lamp {
  readonly p: THREE.Vector3; readonly color: THREE.Color; power: number; halo: number;
  /** Always lit, however far from the camera. */
  always?: boolean; shine?: number; behind?: number;
}
export interface Jelly { readonly lamp: Lamp; readonly x: number; readonly y: number; readonly z: number; readonly s: number; /** How bright it is, 1 when not set. It may change. */ lit?: number }
type Rnd = () => number;
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

/** Hands the nearest lamps to the shader. A lamp fades out before it loses its place, so none ever pops. */
export function useLamps(lamps: readonly Lamp[], x: number, y: number): void {
  const near = lamps.map((l) => ({ l, d: Math.hypot(l.p.x - x, l.p.y - y) + (l.always ? -99 : 0) + (l.power > 0.01 ? 0 : 99) })).sort((a, b) => a.d - b.d), edge = near[LAMPS]?.d ?? 99;
  for (let i = 0; i < LAMPS; i++) {
    const hit = near[i], at = shared.uLamps.value[i]!; if (!hit) { at.set(0, 0, -99, 0); continue; }
    const { l, d } = hit; at.set(l.p.x, l.p.y, l.p.z, l.power * (1 - THREE.MathUtils.smoothstep(d, edge * 0.7, edge))); shared.uLampCol.value[i]!.copy(l.color);
  }
}

/** One soft disc of light per lamp, all in one draw call. */
export function makeHalos(scene: THREE.Object3D, max: number): (lamps: readonly Lamp[]) => void {
  const g = new THREE.PlaneGeometry(2, 2), m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ ...ADD, uniforms: shared,
    vertexShader: `varying vec2 vU; varying vec3 vC; void main(){ vU=position.xy; vC=instanceColor; vec4 c=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.); c.xy+=position.xy*instanceMatrix[0][0]; gl_Position=projectionMatrix*c; }`,
    fragmentShader: `uniform float uDay; varying vec2 vU; varying vec3 vC; void main(){ float r=max(0.,1.-length(vU)); gl_FragColor=vec4(vC*(r*r*r*.55)*mix(1.25,.8,uDay),1.);${OUT}}` }), max);
  for (let i = 0; i < max; i++) m.setColorAt(i, new THREE.Color(0)); m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
  const M = new THREE.Matrix4(), c = new THREE.Color();
  return (lamps) => { lamps.forEach((l, i) => { m.setMatrixAt(i, M.makeScale(l.halo, l.halo, l.halo).setPosition(l.p.x, l.p.y, l.p.z - (l.behind ?? 0))); m.setColorAt(i, c.copy(l.color).multiplyScalar(l.shine ?? 1)); }); m.count = lamps.length; m.instanceMatrix.needsUpdate = m.instanceColor!.needsUpdate = true; };
}

const pointFrag = `varying vec3 vC; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float s=1.-r; gl_FragColor=vec4(vC*(s*s*.7+smoothstep(.62,.9,s)*1.6)*vA,1.);${OUT}}`;
/** Living plankton. It moves entirely on the graphics chip and wraps around the camera, so the sea is full everywhere. */
export function makePlankton(scene: THREE.Object3D, count: number, rnd: Rnd, colors: readonly string[]) {
  const g = new THREE.BufferGeometry(), COLORS = colors.map((c) => new THREE.Color(c)), p: number[] = [], c: number[] = [], s: number[] = [];
  for (let i = 0; i < count; i++) { p.push(rnd() * 38, rnd() * 20, rnd() * 13); COLORS[Math.floor(rnd() ** 1.5 * 5)]!.toArray(c, i * 3); s.push(rnd() < 0.08 ? 0.24 : 0.06 + rnd() * 0.08, rnd() * 6.28); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 2));
  const u = { ...shared, uPush: { value: new THREE.Vector3() }, uPx: { value: 1 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...ADD, uniforms: u,
    vertexShader: `attribute vec3 aC; attribute vec2 aS; uniform float uTime,uPx,uSurf; uniform vec3 uPush; varying vec3 vC; varying float vA; void main(){
      vec3 q=position+vec3(sin(uTime*.31+aS.y)*.7+uTime*.12, sin(uTime*.23+aS.y*2.)*.6+uTime*.1, 0.); vec2 c0=cameraPosition.xy; q.xy=mod(q.xy-c0,vec2(38.,20.))+c0-vec2(19.,10.); q.z-=11.;
      vec2 d=q.xy-uPush.xy; float near=exp(-dot(d,d)*.45)*step(-3.,q.z); q.xy+=normalize(d+.001)*near*.7;          // stirred aside, and lit up, by the fish
      vC=aC; vA=(.35+.65*pow(sin(uTime*(.8+aS.y*.2)+aS.y*7.)*.5+.5,2.))*(1.+near*2.5)*smoothstep(-12.,-1.,q.z+3.)*smoothstep(uSurf,uSurf-.6,cameraPosition.y+(q.y-cameraPosition.y)*cameraPosition.z/(cameraPosition.z-q.z)); vec4 mv=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*mv; gl_PointSize=max(1.5,aS.x*(1.+near)*uPx/-mv.z); }`, fragmentShader: pointFrag }));
  m.frustumCulled = false; m.renderOrder = 4; scene.add(m); return u;
}
/** Sparks with a short life: wakes, bites and vent embers share one pool. */
export function makeSparks(scene: THREE.Object3D, max: number, u: { uPx: { value: number } }) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(max * 3), col = new Float32Array(max * 3), size = new Float32Array(max), live = Array.from({ length: max }, () => ({ t: 0, life: 1, v: new THREE.Vector3(), c: new THREE.Color(), s: 0, lift: 0 }));
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aC', new THREE.BufferAttribute(col, 3)); g.setAttribute('aS', new THREE.BufferAttribute(size, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...ADD, uniforms: { uPx: u.uPx }, vertexShader: 'attribute vec3 aC; attribute float aS; uniform float uPx; varying vec3 vC; varying float vA; void main(){ vC=aC; vA=1.; vec4 mv=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=aS*uPx/-mv.z; }', fragmentShader: pointFrag }));
  m.frustumCulled = false; m.renderOrder = 4; scene.add(m); let next = 0;
  return {
    add(x: number, y: number, z: number, vx: number, vy: number, color: THREE.ColorRepresentation, s: number, life: number, lift = 0) { const i = next++ % max, q = live[i]!; pos.set([x, y, z], i * 3); q.v.set(vx, vy, (Math.random() - 0.5) * 0.8); q.c.set(color); q.s = s; q.t = q.life = life; q.lift = lift; },
    step(dt: number) {
      live.forEach((q, i) => { if (q.t <= 0) { size[i] = 0; return; } q.t -= dt; const k = Math.max(0, q.t / q.life), drag = Math.exp(-dt * 1.8); q.v.multiplyScalar(drag); q.v.y += q.lift * dt;
        pos[i * 3]! += (q.v.x + Math.sin(q.t * 5 + i) * 0.25) * dt; pos[i * 3 + 1]! += q.v.y * dt; pos[i * 3 + 2]! += q.v.z * dt; size[i] = q.s * Math.min(1, k * 1.6); q.c.toArray(col, i * 3); for (let j = 0; j < 3; j++) col[i * 3 + j]! *= Math.min(1, k * 2); });
      for (const a of ['position', 'aC', 'aS']) (g.attributes[a] as THREE.BufferAttribute).needsUpdate = true;
    },
  };
}
export function makeShafts(scene: THREE.Object3D, list: readonly (readonly [x: number, z: number, w: number, color: string])[]): void {
  // With nothing to draw there are no colours either, and the shader would not compile.
  if (!list.length) return;
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: shared,
    vertexShader: 'varying vec2 vU; varying float vP; varying vec3 vC,vW; void main(){ vU=uv; vC=instanceColor; vP=instanceMatrix[3].x; vec3 q=position; q.x*=mix(1.5,.6,uv.y); q.x+=(uv.y-.5)*-.9; vW=(modelMatrix*instanceMatrix*vec4(q,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(q,1.); }',
    fragmentShader: `uniform float uTime,uDay,uSurf; varying vec2 vU; varying float vP; varying vec3 vC,vW; void main(){ if(cameraPosition.y+(vW.y-cameraPosition.y)*cameraPosition.z/(cameraPosition.z-vW.z)>uSurf) discard; float x=vU.x; float e=smoothstep(0.,.35,x)*smoothstep(1.,.65,x); float s=.55+.45*sin(x*19.+uTime*.35+vP)*sin(x*7.-uTime*.22+vP); gl_FragColor=vec4(vC*e*s*pow(vU.y,1.4)*(.6+.4*sin(uTime*.3+vP))*.2*uDay,1.);${OUT}}` }), list.length);
  const M = new THREE.Matrix4(); list.forEach(([x, z, w, c], i) => { m.setMatrixAt(i, M.makeScale(w, 17, 1).setPosition(x, 3.4, z)); m.setColorAt(i, new THREE.Color(c)); }); m.frustumCulled = false; m.renderOrder = 2; scene.add(m);
}
const BELL = new THREE.SplineCurve([[0, 0.72], [0.3, 0.68], [0.62, 0.5], [0.86, 0.2], [0.95, -0.08], [0.86, -0.2], [0.7, -0.12]].map(([x, y]) => new THREE.Vector2(x, y)));
/** One ribbon, hanging from 0 down to its length. It narrows to a point, so no end is ever cut off square. */
export function ribbon(width: number, length: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(width, length, 2, 22).translate(0, -length / 2, 0), at = g.attributes.position!;
  for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) * Math.sqrt(Math.max(0, 1 + at.getY(i) / length)));
  return g;
}
/** Jellyfish: a clear bell that beats, and ribbons that follow it. */
export function makeJellies(scene: THREE.Object3D, jellies: readonly Jelly[]): (t: number) => void {
  if (!jellies.length) return () => undefined;
  const pos: number[] = [], nor: number[] = [], kind: number[] = [], strip: number[] = [], idx: number[] = [];
  const push = (g: THREE.BufferGeometry, k: number): void => { const o = pos.length / 3; pos.push(...g.attributes.position!.array); nor.push(...g.attributes.normal!.array); for (let i = 0; i < g.attributes.position!.count; i++) { kind.push(k); strip.push(g.attributes.uv!.getX(i) * 2 - 1, 1 - g.attributes.uv!.getY(i)); } idx.push(...[...g.index!.array].map((i) => i + o)); };
  push(new THREE.LatheGeometry(BELL.getPoints(20), 40), 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = i % 3 ? 0.75 : 0.28, L = i % 3 ? 2.6 : 1.7; push(ribbon(i % 3 ? 0.06 : 0.24, L).translate(Math.cos(a) * r, -0.05, Math.sin(a) * r), 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(kind, 1)); g.setAttribute('aS', new THREE.Float32BufferAttribute(strip, 2)); g.setIndex(idx);
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: shared,
    vertexShader: `attribute float aK; attribute vec2 aS; uniform float uTime; varying vec3 vN,vV,vC,vO; varying float vK; varying vec2 vS; void main(){ vS=aS; float ph=instanceMatrix[0][0]*40.; float b=sin(uTime*2.1+ph); vec3 q=position; float low=clamp(.7-q.y,0.,1.);
      if(aK<.5){ q.xz*=1.+b*.13*low; q.y*=1.-b*.07; } else { q.xz*=1.+b*.1; float d=-q.y; q.x+=sin(d*2.2-uTime*2.1+q.z*4.+ph)*d*.14; q.z+=cos(d*1.8-uTime*1.7+position.x*5.)*d*.08; }
      vec4 mv=modelViewMatrix*instanceMatrix*vec4(q,1.); vN=normalize(normalMatrix*mat3(instanceMatrix)*normal); vV=normalize(-mv.xyz); vC=instanceColor; vK=aK; vO=position; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime; varying vec3 vN,vV,vC,vO; varying float vK; varying vec2 vS; void main(){ float r=pow(1.-abs(dot(normalize(vN),vV)),2.); float a=atan(vO.z,vO.x);
      vec3 c=vK<.5 ? vC*(.10+r*.85+.3*pow(abs(sin(a*6.)),14.)*smoothstep(.75,.1,vO.y)+.5*smoothstep(.02,-.12,vO.y))+vec3(1.)*r*r*.15 : vC*(.5*exp(vO.y*.8)+.5*smoothstep(.75,1.,sin(vO.y*5.+uTime*3.))*exp(vO.y*.5))*(1.-.7*vS.x*vS.x)*smoothstep(1.,.55,vS.y); gl_FragColor=vec4(c,1.);${OUT}}` }), jellies.length);
  jellies.forEach((j, i) => m.setColorAt(i, j.lamp.color)); m.frustumCulled = false; m.renderOrder = 2; scene.add(m); const o = new THREE.Object3D(), c = new THREE.Color();
  return (t) => { jellies.forEach((j, i) => { j.lamp.p.set(j.x + Math.sin(t * 0.11 + i * 2) * 1.6, j.y + Math.sin(t * 0.21 + i) * 0.9, j.z); o.position.copy(j.lamp.p); o.rotation.z = Math.cos(t * 0.11 + i * 2) * -0.2; o.scale.setScalar(j.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (j.lit !== undefined) { m.setColorAt(i, c.copy(j.lamp.color).multiplyScalar(j.lit)); m.instanceColor!.needsUpdate = true; } }); m.instanceMatrix.needsUpdate = true; };
}
