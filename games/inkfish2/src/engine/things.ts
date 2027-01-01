import * as THREE from 'three';
import type { Crystal } from '../levels/types';
import { tex } from './assets';
import { seaMaterial, shared } from './sea';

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
    const s = (0.6 + rnd() * 0.65) * Math.max(1, k);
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

/** A tangle of living roots around an amber light. */
export function makeKnot(parent: THREE.Object3D, c: Crystal, bark: string, color: string, rnd: () => number): { mesh: THREE.Mesh; hit: { value: number } } {
  const LOOPS = 15;
  const pos: number[] = [];
  const nor: number[] = [];
  const at = new THREE.Vector3();
  for (let i = 0; i < LOOPS; i++) {
    const turn = new THREE.Euler(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28);
    const wild = rnd() * 6.28;
    const loop = Array.from({ length: 9 }, (_, k) => {
      const a = (k / 9) * Math.PI * 2;
      const r = c.r * (0.8 + 0.2 * Math.sin(a * 3 + wild));
      return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, Math.sin(a * 2 + wild) * c.r * 0.25).applyEuler(turn);
    });
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop, true), 40, c.r * (0.055 + rnd() * 0.055), 7, true).toNonIndexed();
    pos.push(...g.attributes.position!.array);
    nor.push(...g.attributes.normal!.array);
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const m = new THREE.Mesh(geo, seaMaterial({ map: tex(bark), scale: 0.35, wet: 0.5, tint: '#ffd9b0' }));
  m.castShadow = m.receiveShadow = true;
  const hit = { value: 0 };
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(c.r * 0.66, 20, 14),
    new THREE.ShaderMaterial({
      uniforms: { ...shared, uC: { value: new THREE.Color(color) }, uHit: hit },
      vertexShader: 'varying vec3 vN,vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
      fragmentShader: `uniform float uTime,uHit; uniform vec3 uC; varying vec3 vN,vV; void main(){ float f=max(dot(vN,vV),0.); gl_FragColor=vec4(uC*uC*(.55+f*.75+.2*sin(uTime*2.4))+uHit*.6,1.);${OUT}}`,
    }),
  );
  m.add(core);
  m.position.copy(at.set(c.x, c.y, 0));
  parent.add(m);
  return { mesh: m, hit };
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

/** Air that seeps out of the seabed in small bubbles: it marks a place to swim to, as in a real sea. `open` 0 is a few faint ones, 1 is many. */
export function makeSeep(parent: THREE.Object3D, x: number, y: number, r: number, color: string): { open: { value: number }; mesh: THREE.Mesh } {
  const open = { value: 0.2 };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(r * 3, r * 3),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uC: { value: new THREE.Color(color) }, uOpen: open, uR: { value: r } },
      vertexShader: 'varying vec2 vU; void main(){ vU=(uv-.5)*3.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uTime,uOpen,uR; uniform vec3 uC; varying vec2 vU;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
        // One layer of bubbles: each square of the grid holds at most one, rising and swaying on its own.
        float bubbles(vec2 p,float size,float speed,float few){ p.x+=.06*sin(p.y*2.+uTime); p.y-=uTime*speed; vec2 c=floor(p/size), f=fract(p/size)-.5; float h=hash(c); if(h<few) return 0.;
          f.x+=.2*sin(uTime*2.+h*40.); float r=.07+.17*hash(c+7.), d=length(f); return smoothstep(r,r-.05,d)*(.2+.9*smoothstep(r*.5,r,d))+.9*smoothstep(.06,.0,length(f-vec2(-r,r)*.4)); }
        void main(){ vec2 p=vU*uR; float few=mix(.74,.42,uOpen), side=smoothstep(1.,.35,abs(vU.x)), up=smoothstep(-1.15,-.8,vU.y)*smoothstep(1.4,.3,vU.y);
          float b=bubbles(p,.44,.9,few)+bubbles(p+3.7,.27,1.3,few)*.8+bubbles(p+9.1,.66,.7,few+.12)*.8;
          gl_FragColor=vec4(mix(vec3(.85,.97,1.),uC,.55)*b*side*up*mix(.55,1.1,uOpen),1.);${OUT}}`,
    }),
  );
  m.position.set(x, y, -0.6);
  m.renderOrder = 3;
  parent.add(m);
  return { open, mesh: m };
}

/** A column of rising bubbles, wider and brighter towards its foot. Stops at the water's surface. */
export function makeSpring(parent: THREE.Object3D, x: number, y: number, half: number, surface: number): THREE.Mesh {
  const tall = surface - y;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(half * 3, tall),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uTall: { value: tall }, uWide: { value: half * 3 } },
      vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
      fragmentShader: `uniform float uTime,uTall,uWide,uSurf; varying vec2 vU; varying vec3 vW;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
        // One layer of bubbles: each square of the grid holds at most one, rising and swaying on its own.
        float bubbles(vec2 p,float size,float speed){ p.y-=uTime*speed; vec2 c=floor(p/size), f=fract(p/size)-.5; float h=hash(c); if(h<.42) return 0.;
          f.x+=.22*sin(uTime*2.+h*40.); float r=.12+.24*hash(c+7.), d=length(f); return smoothstep(r,r-.05,d)*(.22+.9*smoothstep(r*.55,r,d))+.9*smoothstep(.07,.0,length(f-vec2(-r,r)*.4)); }
        void main(){ if(cameraPosition.y+(vW.y-cameraPosition.y)*cameraPosition.z/(cameraPosition.z-vW.z)>uSurf) discard;
          vec2 p=vec2((vU.x-.5)*uWide,vU.y*uTall); float e=abs(vU.x-.5)*2.+.07*sin(p.y*1.7-uTime*4.); float in1=smoothstep(.8,.3,e);
          float stream=.5+.5*sin(p.x*5.+sin(p.y*.9-uTime*3.)*1.6)*sin(p.y*.7-uTime*5.);
          float b=bubbles(p,.62,3.6)+bubbles(p+3.7,.38,4.8)*.8+bubbles(p+9.1,1.05,2.9)*.7;
          vec3 c=vec3(.35,.95,.85)*in1*(.12+.16*stream)+vec3(.8,1.,.95)*b*in1*.75; gl_FragColor=vec4(c*smoothstep(0.,.06,vU.y),1.);${OUT}}`,
    }),
  );
  m.position.set(x, y + tall / 2, 0.5);
  m.renderOrder = 3;
  parent.add(m);
  return m;
}

/** A clear bubble with a bright skin. `full` fills it with a soft light of its colour. */
export function makeBubble(parent: THREE.Object3D, r: number, color: string, full = 0): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(r * 2, r * 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...shared, uC: { value: new THREE.Color(color) }, uFull: { value: full } },
      vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 uC; uniform float uTime,uFull; varying vec2 vU; void main(){
        float a=atan(vU.y,vU.x); float l=length(vU)*(1.03+.025*sin(a*3.+uTime*2.2)); if(l>1.) discard;
        float rim=smoothstep(.7,.95,l)*(1.-smoothstep(.96,1.,l)); float glint=smoothstep(.2,.0,length(vU-vec2(-.42,.55)))*.85+smoothstep(.1,.0,length(vU-vec2(.5,-.5)))*.4;
        vec3 film=.6+.4*cos(6.28*(l*.8+a*.16+vec3(0.,.33,.67))+uTime*.5); float core=uFull*exp(-l*l*3.)*(.8+.2*sin(uTime*3.));
        vec3 c=mix(uC,film,.3)*rim*1.5+uC*(.16+core)+vec3(glint); gl_FragColor=vec4(c,max(max(.1+.45*uFull,rim),glint)*(1.-smoothstep(.97,1.,l)));${OUT}}`,
    }),
  );
  m.renderOrder = 4;
  parent.add(m);
  return m;
}
