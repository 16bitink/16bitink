import * as THREE from 'three';
import { tex } from './assets';
import { seaMaterial, shared, type Val } from './sea';

/** The worked stone of the Sunken City: doors that roll, plates that glow, cracked walls, hanging blocks, and its gold. */
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const FLAT = 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';

const masonry = (scale = 0.21): THREE.MeshLambertMaterial => seaMaterial({ map: tex('masonry'), top: tex('mosaic'), scale, tint: '#e6dcc4' });

/** A carved disc of stone that faces us. Its rim is masonry. */
function disc(r: number, thick: number, glow: Val<number>): THREE.Group {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CircleGeometry(r, 48), seaMaterial({ map: tex('door'), normals: tex('door_n'), kind: 'relief', wet: 0.4, glow }));
  face.position.z = thick / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.985, r * 0.985, thick, 40, 1, true).rotateX(Math.PI / 2), masonry(0.4));
  for (const m of [face, rim]) m.castShadow = m.receiveShadow = true;
  g.add(face, rim);
  return g;
}

export interface StoneDoor { readonly root: THREE.Group; readonly hit: Val<number>; /** Rolls it this far aside, from 0 to 1. */ roll(k: number): void }
/** `ux`, `uy` is the way it rolls, into the rock beside the passage. */
export function makeStoneDoor(parent: THREE.Object3D, x: number, y: number, r: number, ux: number, uy: number): StoneDoor {
  const glow = { value: 1.2 };
  // A little more than the opening, so no light shows round it.
  const root = disc(r * 1.06, 1.3, glow);
  root.position.set(x, y, 0);
  parent.add(root);
  return {
    root,
    hit: { value: 0 },
    roll(k) {
      const e = k * k * (3 - 2 * k);
      const far = r * 2.25 * e;
      root.position.set(x + ux * far, y + uy * far, 0);
      root.rotation.z = -(ux + uy) * (far / r);
      glow.value = 1.2 + Math.sin(k * Math.PI) * 2;
    },
  };
}

export interface Plate { readonly root: THREE.Group; readonly lit: Val<number> }
/** A small disc on the wall behind, with a ring of light round it: aqua while it waits, gold once touched. */
export function makePlate(parent: THREE.Object3D, x: number, y: number): Plate {
  const lit = { value: 0 };
  const root = disc(0.85, 0.5, { value: 1.6 });
  root.position.set(x, y, -1.3);
  const ring = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 4),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uLit: lit }, vertexShader: FLAT,
      fragmentShader: `uniform float uTime,uLit; varying vec2 vU; void main(){ float l=length(vU)*2.; float ring=exp(-pow((l-1.02)*9.,2.)); float wave=fract(uTime*.45); float out1=exp(-pow((l-1.-wave*.8)*7.,2.))*(1.-wave)*(1.-uLit);
        vec3 c=mix(vec3(.25,1.,.95),vec3(1.,.72,.22),uLit); gl_FragColor=vec4(c*(ring*(.9+uLit*.8+.25*sin(uTime*2.6))+out1*.7+exp(-l*l*1.6)*.12)*smoothstep(2.,1.7,l),1.);${OUT}}`,
    }),
  );
  ring.position.z = 0.35;
  ring.renderOrder = 3;
  root.add(ring);
  parent.add(root);
  return { root, lit };
}

/** Glowing cracks on the face of a wall that hides a room. `ux`, `uy` points into the rock. */
export function makeCrack(parent: THREE.Object3D, x: number, y: number, r: number, ux: number, uy: number): { readonly mesh: THREE.Mesh; readonly shine: Val<number> } {
  const shine = { value: 0.5 };
  const side = r * 3.2;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(side, side),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { ...shared, uShine: shine, uInto: { value: new THREE.Vector2(ux, uy) }, uSeed: { value: x * 1.7 + y * 3.1 } }, vertexShader: FLAT,
      // Cracks run out from the place to hit: the edges between the cells of a pattern of random points.
      fragmentShader: `uniform float uTime,uShine,uSeed; uniform vec2 uInto; varying vec2 vU;
        vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)))+uSeed)*43758.5); }
        void main(){ vec2 at=vU+uInto*.45; float far=length(at); vec2 p=vU*2.6+vec2(sin(vU.y*7.+uSeed),cos(vU.x*6.))*.12; vec2 c=floor(p), f=p-c; float a=9., b=9.;
          for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ vec2 g=vec2(i,j); float d=length(g+h2(c+g)-f); if(d<a){ b=a; a=d; } else b=min(b,d); }
          float e=b-a, line=smoothstep(.085,.0,e), soft=exp(-e*9.); float fade=smoothstep(1.,.15,far); float breath=.72+.28*sin(uTime*1.8+uSeed);
          vec3 col=vec3(1.,.72,.3)*line*1.5+vec3(1.,.45,.12)*soft*.35; gl_FragColor=vec4(col*fade*fade*breath*uShine*smoothstep(-.47,-.41,dot(vU,uInto)),1.);${OUT}}`,
    }),
  );
  m.position.set(x + ux * r * 0.72, y + uy * r * 0.72, 1.95);
  m.renderOrder = 3;
  parent.add(m);
  return { mesh: m, shine };
}

/** A heavy block that hangs from the ceiling. `glow` 1 is loose, about to fall. */
export function makeBlock(parent: THREE.Object3D, x: number, y: number, half: number): { readonly root: THREE.Group; readonly glow: Val<number> } {
  const glow = { value: 0 };
  const root = new THREE.Group();
  const stone = new THREE.Mesh(new THREE.BoxGeometry(half * 2, half * 1.7, half * 1.8), masonry(0.3));
  const seal = disc(half * 0.62, 0.3, { value: 1.4 });
  seal.position.z = half * 0.9;
  stone.castShadow = stone.receiveShadow = true;
  const light = new THREE.Mesh(
    new THREE.PlaneGeometry(half * 5, half * 5),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uGlow: glow }, vertexShader: FLAT,
      fragmentShader: `uniform float uTime,uGlow; varying vec2 vU; void main(){ vec2 q=abs(vU)*2.5-vec2(1.,.85); float d=length(max(q,0.))+min(max(q.x,q.y),0.); gl_FragColor=vec4(vec3(1.,.7,.25)*uGlow*(exp(-abs(d)*7.)*(.8+.3*sin(uTime*9.))),1.);${OUT}}`,
    }),
  );
  light.position.z = half * 0.95;
  light.renderOrder = 3;
  root.add(stone, seal, light);
  root.position.set(x, y, 0);
  parent.add(root);
  return { root, glow };
}

export const RELICS = ['crown', 'cup', 'sundisc', 'idol'] as const;
/** One of the golden treasures, with a glint that runs over it. */
export function makeRelic(parent: THREE.Object3D, x: number, y: number, i: number): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.9),
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { ...shared, uMap: { value: tex(RELICS[i % RELICS.length]!) } },
      vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D uMap; uniform float uTime; varying vec2 vU; void main(){ vec4 t=texture2D(uMap,vU); if(t.a<.5) discard;
        float g=fract(uTime*.22)*3.-1.; float glint=exp(-pow((vU.x+vU.y*.5-g)*7.,2.)); gl_FragColor=vec4(t.rgb*(1.05+glint*1.3)+glint*vec3(.25,.2,.1),1.);${OUT}}`,
    }),
  );
  m.position.set(x, y, 0.1);
  parent.add(m);
  return m;
}
