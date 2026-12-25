// The look: colour is light, ink is shadow. One material for everything in the sea.
import * as THREE from 'three';

export const shared = {
  uTime: { value: 0 }, uDay: { value: 1 }, uInkOn: { value: 1 },
  uLamp: { value: new THREE.Vector3() }, uLampR: { value: 9 },
  uWaterTop: { value: new THREE.Color('#25e6e0') }, uWaterLow: { value: new THREE.Color('#1c46e8') },
  uInk: { value: new THREE.Color('#1a0f5c') },
};

export const COMMON = /* glsl */`
uniform float uTime, uDay, uInkOn, uLampR; uniform vec3 uLamp, uWaterTop, uWaterLow, uInk;
vec3 waterAt(float y){ return mix(uWaterLow, uWaterTop, smoothstep(-7., 8., y)); }
float caustic(vec2 p){
  p *= .62; float t = uTime*.55; vec2 q = p; float c = 0.;
  for(int i=0;i<3;i++){ q += vec2(sin(q.y*1.7+t+float(i)), cos(q.x*1.5-t*.8+float(i)*2.))*.55; c += abs(sin(q.x+q.y*.6)); }
  return pow(1.-clamp(c/2.3,0.,1.), 2.2)*2.4;
}
float penLine(float s, float w){ float f = abs(fract(s)-.5)*2.; float a = fwidth(s)*2.; return 1.-smoothstep(w-a, w+a, f); }
`;
const SWIM = /* glsl */`
uniform float uPhase, uBeat, uSway;
vec3 move3(vec3 p, vec3 w){
  float rear = clamp((.55-p.x)/2.2, 0., 1.);
  p.z += uBeat*pow(rear,1.4)*sin(uPhase+p.x*2.2);
  p.x += uSway*p.y*p.y*.035*sin(uTime*1.1+w.x*.5+p.y*.7);
  return p;
}`;
const PATTERNS = /* glsl */`
uniform vec3 uA, uB; uniform float uPat; varying vec3 vO, vW;
vec3 albedoAt(){
  vec3 c = uA;
  if(uPat==1.||uPat==2.||uPat==3.) c = mix(uB, uA, smoothstep(-.34,-.18, vO.y + .03*sin(vO.x*9.)));   // belly
  if(uPat==2.){ float s = sin(vO.x*7.5 + sin(vO.y*4.)*.7); c = mix(c, uB, smoothstep(.35,.5,s)); }        // bands
  if(uPat==3.){ vec2 g = vec2(vO.x*4.6, vO.y*5.2); g.x += .5*mod(floor(g.y),2.); vec2 f = fract(g)-.5; c = mix(c, uB, (1.-smoothstep(.2,.26,length(f)))*step(-.2,vO.y)); }
  if(uPat==4.) c = mix(uB, uA, smoothstep(.2,1.5, length(vO.xy)));                                       // fins
  if(uPat==5.) c = mix(uB, uA, smoothstep(0.,2., vO.y));                                                // coral: base to tip
  if(uPat==6.){ float m = sin(vO.x*13.+sin(vO.z*8.)*2.2+sin(vO.y*9.)*1.6); c = mix(uA, uB, smoothstep(-.1,.25,m)); } // brain
  return c;
}
float drawnAt(){  // pen marks that belong to the thing itself, light or shade
  if(uPat>=1. && uPat<=3.){ vec2 g = vec2(vO.x*8.,vO.y*9.); g.x += .5*mod(floor(g.y),2.); vec2 f = vec2(fract(g.x)-.5, fract(g.y));
    float r = length(vec2(f.x, f.y-.95)); float a = fwidth(vO.y)*10.; return (1.-smoothstep(.05,.05+a, abs(r-.62)))*.42*step(vO.x,.42)*step(-.85,vO.x); }
  if(uPat==4.){ float a = atan(vO.y, vO.x+.3); return penLine(a*9., .1)*.6; }
  return 0.;
}`;

/** A sea material. pat: see albedoAt; hatch: pen lines per unit; gloss: wet highlight. */
export function inkMaterial(a, b, pat, { hatch = 11, gloss = 0, glow = 0, sway = 0, swim = null, flat = false, local = true } = {}) {
  const m = new THREE.MeshLambertMaterial({ color: '#fff', flatShading: flat });
  const u = { uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uPat: { value: pat }, uHatch: { value: hatch }, uGloss: { value: gloss },
    uGlow: { value: glow }, uSway: { value: sway }, uPhase: swim?.phase ?? { value: 0 }, uBeat: swim?.beat ?? { value: 0 }, uLocal: { value: local ? 1 : 0 } };
  m.userData.u = u;
  m.customProgramCacheKey = () => 'ink' + flat;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vO, vW;' + SWIM)
      .replace('#include <begin_vertex>', 'vec3 transformed = move3(position, modelMatrix[3].xyz); vO = position; vW = (modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON + PATTERNS + '\nuniform float uHatch, uGloss, uGlow, uLocal;')
      .replace('#include <opaque_fragment>', /* glsl */`
      vec3 alb = albedoAt();
      vec3 N = normalize(normal), V = normalize(vViewPosition);
      float sun = dot(reflectedLight.directDiffuse, vec3(.3333))*uDay;
      vec3 toLamp = uLamp - vW; float d = length(toLamp);
      vec3 Ln = normalize((viewMatrix*vec4(toLamp,0.)).xyz);
      float lamp = (1.-uDay)*pow(clamp(1.-d/uLampR,0.,1.),.7)*(.45+.75*max(dot(N,Ln),0.));
      float up = clamp((vec4(N,0.)*viewMatrix).y,0.,1.);
      float L = sun + lamp;
      float lit = smoothstep(.1,.2,L)*.62 + smoothstep(.42,.56,L)*.38;
      // Shade keeps its colour but slides to violet; the darkest night is nearly ink.
      vec3 shade = mix(alb*vec3(.42,.36,.9), vec3(.22,.12,.78), .3)*mix(.16,1.,uDay);
      vec3 col = mix(shade, alb*1.04, lit);
      col += alb*caustic(vW.xz + vW.y*vec2(.35,-.3))*smoothstep(.2,.5,sun)*(.2+.8*up)*.55;
      // Shadow is drawn: one set of pen lines, a second across it where it is deepest.
      vec3 hp = mix(vW, vO, uLocal); float wob = sin(hp.x*3.1+hp.y*2.3)*.12 + sin(hp.y*5.7-hp.z*3.)*.06;
      float dark = 1.-clamp(L*2.4,0.,1.);
      float h1 = penLine((hp.x*.75+hp.y+hp.z*.6)*uHatch*.62+wob, .12+.34*dark)*step(.02,dark);
      float h2 = penLine((hp.x-hp.y*.8+hp.z*.5)*uHatch*.62+wob, .3*dark)*step(.72,dark);
      col = mix(col, uInk*mix(.35,1.,uDay), max(h1,h2)*uInkOn*mix(.55,.78,uDay));
      col = mix(col, uInk, drawnAt()*(.35+.65*lit));
      vec3 H = normalize(V+normalize(vec3(-.35,.9,.55)));
      col = mix(col, vec3(1.), smoothstep(.0,.02, pow(max(dot(N,H),0.),170.)-.55)*uGloss*mix(lit,clamp(lamp*1.6,0.,.85),1.-uDay));
      col += waterAt(9.)*pow(1.-max(dot(N,V),0.),3.)*(.1+.9*up)*.55*uDay;
      col = mix(col, alb*1.3, uGlow*(1.-uDay));
      float fog = 1.-exp(-max(-vW.z-1.5,0.)*.085);
      col = mix(col, waterAt(vW.y), clamp(fog,0.,.93));
      outgoingLight = col;
      #include <opaque_fragment>`);
  };
  return m;
}

/** The pen outline: the same mesh, pushed out along its normals and seen from behind, with an uneven line. */
export function outlineMaterial(src, width = 0.0032) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { ...shared, ...src.userData.u, uWidth: { value: width } },
    vertexShader: `uniform float uTime, uWidth; attribute vec3 aSmooth; varying vec3 vW;` + SWIM + `
    void main(){ vec3 p = move3(position, modelMatrix[3].xyz); vW = (modelMatrix*vec4(p,1.)).xyz; vec4 mv = modelViewMatrix*vec4(p,1.);
      vec3 n = normalize(normalMatrix*aSmooth); float w = uWidth*(.75+.45*sin(position.x*5.+position.y*7.+position.z*3.));
      mv.xyz += n*w*-mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: COMMON + `varying vec3 vW; void main(){ float fog = 1.-exp(-max(-vW.z-1.5,0.)*.085);
      gl_FragColor = vec4(mix(uInk*mix(.3,1.,uDay), waterAt(vW.y), clamp(fog,0.,.95)),1.);
      #include <colorspace_fragment>
    }`,
  });
}

/** Averages normals over vertices that share a place, so outlines have no gaps at hard edges. */
export function addSmoothNormals(g) {
  const p = g.attributes.position, n = g.attributes.normal, sums = new Map(), out = new Float32Array(p.count * 3);
  const key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = sums.get(k) ?? new THREE.Vector3(); sums.set(k, v.add(new THREE.Vector3().fromBufferAttribute(n, i))); }
  for (let i = 0; i < p.count; i++) sums.get(key(i)).clone().normalize().toArray(out, i * 3);
  g.setAttribute('aSmooth', new THREE.BufferAttribute(out, 3));
  return g;
}
