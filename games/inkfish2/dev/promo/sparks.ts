/** Bursts of light like the game's, but every spark's place is a formula of the time since its burst. */
import * as THREE from 'three';
import { seeded } from '../../src/engine/place';

export interface Burst {
  readonly at: number;
  readonly x: number;
  readonly y: number;
  readonly z?: number;
  readonly count: number;
  readonly speed: number;
  readonly colors: readonly string[];
  readonly size?: number;
  readonly life?: number;
}
const DRAG = 2.4;
const FRAG = `varying vec3 vC; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float s=1.-r; gl_FragColor=vec4(vC*(s*s*.4+smoothstep(.62,.9,s)*.95)*vA,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const VERT = `attribute vec3 aC,aV; attribute vec3 aL; uniform float uT,uPx; varying vec3 vC; varying float vA; void main(){
  float age=uT-aL.x, k=clamp(1.-age/aL.y,0.,1.); vC=aC; vA=step(0.,age)*min(1.,k*2.);
  vec3 q=position+aV*(1.-exp(-age*${DRAG.toFixed(1)}))/${DRAG.toFixed(1)}; q.x+=sin(age*5.+aL.y*40.)*.06; q.y+=age*age*.12;
  vec4 mv=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*mv; gl_PointSize=age<0.||k<=0.?0.:aL.z*min(1.,k*1.6)*uPx/-mv.z; }`;

export function makeBursts(scene: THREE.Object3D, bursts: readonly Burst[], seed = 5): { readonly px: { value: number }; set(t: number): void } {
  const rnd = seeded(seed * 7919 + 3);
  const [pos, col, vel, life]: [number[], number[], number[], number[]] = [[], [], [], []];
  const c = new THREE.Color();
  for (const b of bursts) {
    for (let i = 0; i < b.count; i++) {
      const [a, tilt, v] = [rnd() * 6.283, rnd() * 2 - 1, b.speed * (0.25 + rnd() * 1.1)];
      const flat = Math.sqrt(1 - tilt * tilt * 0.6);
      const off = b.speed * 0.045 * rnd();
      pos.push(b.x + Math.cos(a) * off, b.y + Math.sin(a) * off, b.z ?? 0.5);
      vel.push(Math.cos(a) * v * flat, Math.sin(a) * v * flat, tilt * v * 0.6);
      c.set(i % 9 ? b.colors[i % b.colors.length]! : '#ffffff').toArray(col, col.length);
      life.push(b.at, (b.life ?? 1) * (0.5 + rnd() * 0.9), (0.1 + rnd() * 0.2) * (b.size ?? 1));
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list] of [['position', pos], ['aC', col], ['aV', vel], ['aL', life]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  const uniforms = { uT: { value: 0 }, uPx: { value: 1 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms, vertexShader: VERT, fragmentShader: FRAG }));
  m.frustumCulled = false;
  m.renderOrder = 4;
  scene.add(m);
  return { px: uniforms.uPx, set: (t) => void (uniforms.uT.value = t) };
}
