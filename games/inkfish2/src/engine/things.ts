import * as THREE from 'three';
import type { Crystal } from '../levels/types';
import { shared } from './sea';

/** Things you touch: crystals, pearls and the level map's gate of light. */
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

export function makeCrystal(parent: THREE.Object3D, c: Crystal, across: boolean, color: string, rnd: () => number): { mesh: THREE.Mesh; hit: { value: number } } {
  const hit = { value: 0 };
  const profile = [[0, -1.1], [0.26, -1.1], [0.34, 0.45], [0, 1.15]].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(profile, 6).toNonIndexed();
  geo.computeVertexNormals();
  const material = new THREE.ShaderMaterial({
    transparent: true, uniforms: { ...shared, uC: { value: new THREE.Color(color) }, uHit: hit },
    vertexShader: `varying vec3 vN,vV,vP; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vP=w.xyz;
      vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uC; uniform float uTime,uHit; varying vec3 vN,vV,vP; void main(){
      float r=pow(1.-abs(dot(normalize(vN),vV)),2.); float band=.5+.5*sin(vP.y*5.+vP.x*3.+uTime*1.4);
      vec3 c=uC*(.28+r*1.1+band*.18)+vec3(1.)*pow(max(dot(normalize(vN),normalize(vec3(-.4,.7,.6))),0.),18.)*.8+uHit*vec3(1.,.8,.9);
      gl_FragColor=vec4(c,.72+r*.28);${OUT}}`,
  });
  const count = 34;
  const m = new THREE.InstancedMesh(geo, material, count);
  const o = new THREE.Object3D();
  const k = c.r / 1.5;
  for (let i = 0; i < count; i++) {
    const a = (rnd() * 2 - 1) * 0.95 * k;
    const up = rnd() < 0.5 ? 1 : -1;
    const off = up * (0.45 + rnd() * 0.5) * 1.5 * k;
    o.position.set(c.x + (across ? a : off), c.y + (across ? off : a), 0.9 - rnd() * 4);
    const lean = across ? (up > 0 ? Math.PI : 0) : up > 0 ? 1.57 : -1.57;
    o.rotation.set((rnd() - 0.5) * 0.9, rnd() * 3, (rnd() - 0.5) * 0.9 + lean);
    const s = 0.6 + rnd() * 0.65;
    o.scale.set(s * 0.85, s, s * 0.85);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  }
  m.frustumCulled = false;
  parent.add(m);
  return { mesh: m, hit };
}

/** A free-standing cluster, spikes pointing out from the middle, for open water. */
export function makeCrystalStar(parent: THREE.Object3D, c: Crystal, color: string, rnd: () => number): { mesh: THREE.Mesh; hit: { value: number } } {
  const made = makeCrystal(parent, { ...c, x: 0, y: 0 }, true, color, rnd);
  const m = made.mesh as THREE.InstancedMesh;
  const o = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < m.count; i++) {
    const out = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, (rnd() * 2 - 1) * 0.8).normalize();
    o.position.copy(out).multiplyScalar(c.r * 0.5);
    o.quaternion.setFromUnitVectors(up, out);
    o.scale.set(0.8, 0.7 + rnd() * 0.5, 0.8);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  }
  m.position.set(c.x, c.y, -0.3);
  return made;
}

/** A pearl: the same rainbow skin at any size and colour. */
export function makePearl(parent: THREE.Object3D, x: number, y: number, r: number, color = '#fff0dc'): { mesh: THREE.Mesh; lit: { value: number } } {
  const lit = { value: 1 };
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(r, 28, 20),
    new THREE.ShaderMaterial({
      uniforms: { ...shared, uC: { value: new THREE.Color(color) }, uLit: lit },
      vertexShader: 'varying vec3 vN,vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
      fragmentShader: `uniform float uTime,uLit; uniform vec3 uC; varying vec3 vN,vV; void main(){ float r=1.-max(dot(vN,vV),0.);
        vec3 c=mix(uC,.6+.4*cos(6.28*(r*1.2+vec3(0.,.33,.67))+uTime*.6),.25+r*.6); c*=mix(.16,1.,uLit); c+=pow(max(dot(vN,normalize(vec3(-.4,.6,.7))),0.),30.)*mix(.35,1.,uLit);
        gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`,
    }),
  );
  m.position.set(x, y, 0.1);
  parent.add(m);
  return { mesh: m, lit };
}

/** A ring of light to swim into. `open` 0 is faint, 1 is bright. */
export function makeGate(parent: THREE.Object3D, x: number, y: number, r: number, color: string): { open: { value: number }; mesh: THREE.Mesh } {
  const open = { value: 0.2 };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(r * 3, r * 3),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uC: { value: new THREE.Color(color) }, uOpen: open },
      vertexShader: 'varying vec2 vU; void main(){ vU=(uv-.5)*3.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uTime,uOpen; uniform vec3 uC; varying vec2 vU; void main(){ float l=length(vU), a=atan(vU.y,vU.x);
        float ring=exp(-pow((l-1.-.04*sin(a*7.+uTime*1.7))*9.,2.)); float swirl=pow(.5+.5*sin(a*3.+l*7.-uTime*2.4),3.)*smoothstep(1.05,.2,l);
        vec3 c=uC*(ring*1.3+swirl*.55*uOpen)+vec3(1.)*exp(-l*l*6.)*.8*uOpen; gl_FragColor=vec4(c*mix(.3,1.,uOpen)*smoothstep(1.5,1.2,l),1.);${OUT}}`,
    }),
  );
  m.position.set(x, y, -0.6);
  m.renderOrder = 3;
  parent.add(m);
  return { open, mesh: m };
}
