// Alien skins under real light, with glowing markings and nearby lamps. One material for everything, one pass, no post-processing.
import * as THREE from 'three';

export interface Val<T> { value: T }
export interface Swim { readonly phase: Val<number>; readonly beat: Val<number> }
export interface SeaLook {
  map: THREE.Texture; normals?: THREE.Texture | null; kind?: 'fish' | 'relief' | 'solid' | 'rock' | 'body'; wet?: number; swim?: Swim | null; sway?: number; wave?: number; scale?: number; cut?: boolean; thin?: number;
  glow?: Val<number>; /** From 0 to 1 it turns into light, tail first. */ gone?: Val<number>; /** A thin red edge, 0 to 1: too big for you. */ dread?: Val<number>; tint?: string; near?: number; top?: THREE.Texture | null; mark?: Val<THREE.Color>; fin?: Val<number>; gape?: Val<number>; hinge?: THREE.Vector2;
  /** Ice lying on the water: daylight shines through it from above. */
  lid?: boolean;
  /** Rock of the Warm Deep: a wave runs through it, and the gold in it lights up. */
  pulses?: boolean;
  /** Rock that turns into another kind around `at`, in ragged patches over so far to each side. */
  meets?: Meeting;
}
export interface Meeting { readonly map: THREE.Texture; readonly top: THREE.Texture; readonly tint: string; readonly at: number; readonly over: number }
export const LAMPS = 8;
/** Four, and the last one. */
const HALLS = 5;
export const shared = {
  uTime: { value: 0 }, uDay: { value: 1 }, uLight: { value: null as THREE.Texture | null }, uBox: { value: new THREE.Vector4() }, uCaustic: { value: null as THREE.Texture | null },
  /** Height of the water, for things that must stop there, and the last splash: x, seconds ago, strength. */
  uSurf: { value: 999 }, uRing: { value: new THREE.Vector3(0, 9, 0) },
  /** What the sky does to things above the water: light on rock, far water, glints, and a flash of lightning from 0 to 1. */
  uDry: { value: new THREE.Vector3() }, uFar: { value: new THREE.Vector3() }, uGlint: { value: new THREE.Vector3() }, uFlash: { value: 0 },
  uFog: { value: new THREE.Color('#1c3fc0') },
  /** The wave of the Warm Deep: where it comes from, how far it has got, and how strong it is. Nothing west of `uPulseFrom` feels it. */
  uPulse: { value: new THREE.Vector4() }, uPulseFrom: { value: 0 },
  /** The halls of the Warm Deep: the middle and half of the width and height, then the colour of the rock and how much of it shows. The last one is the light at the end. */
  uHalls: { value: Array.from({ length: HALLS }, () => new THREE.Vector4(0, 0, 1, 1)) }, uHallC: { value: Array.from({ length: HALLS }, () => new THREE.Vector4()) },
  // Set by the biome: sun, fill light from below and above, what distance takes away, the surface from below and above, and the far picture.
  uSunC: { value: new THREE.Vector3() }, uLow: { value: new THREE.Vector3() }, uHigh: { value: new THREE.Vector3() }, uFade: { value: new THREE.Vector3() },
  uUnderA: { value: new THREE.Vector3() }, uUnderB: { value: new THREE.Vector3() }, uUnderC: { value: new THREE.Vector3() }, uOver: { value: new THREE.Vector3() }, uBack: { value: null as THREE.Texture | null }, /** Between two regions: the far picture of the next, and how much of it shows. */ uNext: { value: null as THREE.Texture | null }, uNextK: { value: 0 },
  // The nearest lamps: xyz is the place, w the strength.
  uLamps: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) }, uLampCol: { value: Array.from({ length: LAMPS }, () => new THREE.Color()) }, uSun: { value: new THREE.Vector3(-0.45, 0.8, 0.5).normalize() },
};

/** The other rock comes first in the dark cracks of this one, then in patches, then everywhere. */
const MEET = `
        float reach = (vW.x-uMeet.x)/(2.*uMeet.y)+.5;
        if (reach > -.5) {
          vec4 t2 = mix(mix(texture2D(uMap2, vW.xy*uScale), texture2D(uMap2, vW.zy*uScale), sideness), texture2D(uTop2, vW.xz*uScale)*1.25, topness);
          vec2 q = vW.xy+vW.z*vec2(.6,.4); float patches = sin(q.x*.55+2.1*sin(q.y*.31))+sin(q.y*.62+q.x*.23+1.7*sin(q.x*.37))+.5*sin(q.x*1.7+q.y*1.3);
          float take = smoothstep(.36, .64, reach+patches*.13+(dot(t2.rgb,vec3(.33))-dot(tx.rgb,vec3(.33)))*.3);
          tx.rgb = mix(tx.rgb, t2.rgb*uTint2/max(diffuse, vec3(.01)), take);
        }
        `;
/** The rock of the Warm Deep keeps its grain and its gold, and takes the colour of the hall it stands in: violet between them. */
const HUES = `
        float warm = smoothstep(uPulseFrom+12., uPulseFrom+80., vW.x);
        if (warm > 0.) {
          float g = dot(tx.rgb, vec3(.33)), gold = smoothstep(.3, .52, tx.r-tx.b); vec3 hue = vec3(.62,.36,1.); float lift = .8;
          for (int i=0;i<${HALLS};i++) { float at = 1.-smoothstep(.72, 1.2, length((vW.xy-uHalls[i].xy)/uHalls[i].zw)+.07*sin(vW.x*.5+vW.z)*sin(vW.y*.7)); hue = mix(hue, uHallC[i].rgb, at); lift = mix(lift, uHallC[i].w, at); }
          tx.rgb = mix(tx.rgb, mix(pow(g, .62)*1.45*hue*lift, tx.rgb*vec3(1.5,1.25,.8), gold), warm);
        }
        `;
/** 0 to 1: how much of the wave is here now. It comes with a sharp front and leaves slowly. */
const PULSE = `
      uniform vec4 uPulse; uniform float uPulseFrom;
      float pulseAt(vec2 p){ float d = uPulse.z-distance(p, uPulse.xy); return uPulse.w*smoothstep(uPulseFrom, uPulseFrom+24., p.x)*(d < 0. ? exp(-d*d*.12) : exp(-d*.13)); }`;
/**
 * kind 'body' has a round shape of its own and takes only the fine grain from the photo; 'fish' and 'relief' read an object-space normal map baked from the photo; 'solid' uses the mesh's own normals
 * and wraps its texture from the front and the top. `swim` holds the phase and beat of a fish's tail.
 */
export function seaMaterial({ map, normals = null, kind = 'solid', wet = 0, swim = null, sway = 0, wave = 0, scale = 0.3, cut = false, thin = 0, glow = { value: 0 }, dread = { value: 0 }, gone = { value: 0 }, tint = '#fff', near = 1, top = null, mark = { value: new THREE.Color('#fff') }, fin = { value: 0 }, gape = { value: 0 }, hinge = new THREE.Vector2(), lid = false, pulses = false, meets }: SeaLook): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ map, color: tint, vertexColors: kind === 'rock', side: cut ? THREE.DoubleSide : THREE.FrontSide, alphaTest: cut ? 0.5 : 0 });
  if (cut) m.alphaToCoverage = true;
  const u = { uN: { value: normals }, uWet: { value: wet }, uSway: { value: sway }, uWave: { value: wave }, uScale: { value: scale }, uThin: { value: thin }, uGlow: glow, uDread: dread, uGone: gone, uGape: gape, uTop: { value: top ?? map }, uMark: mark, uFin: fin, uHinge: { value: hinge }, uNear: { value: near }, uPhase: swim?.phase ?? { value: 0 }, uBeat: swim?.beat ?? { value: 0 } };
  if (meets) Object.assign(u, { uMap2: { value: meets.map }, uTop2: { value: meets.top }, uTint2: { value: new THREE.Color(meets.tint) }, uMeet: { value: new THREE.Vector2(meets.at, meets.over) } });
  const solid = kind === 'solid' || kind === 'rock';
  m.customProgramCacheKey = () => `sea-${kind}-${cut}-${lid}-${pulses}-${meets !== undefined}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uTime, uPhase, uBeat, uSway, uWave, uGape, uFin; uniform vec2 uHinge; attribute float aJaw; varying vec3 vO, vW, vNW; varying mat3 vM;${pulses ? PULSE : ''}`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; vO = position; float ja = aJaw*uGape, jc = cos(ja), js = sin(ja); transformed.xy = uHinge + mat2(jc,js,-js,jc)*(transformed.xy-uHinge)*(1.+.4*abs(ja)); // jaws push forward as they open
      transformed.y *= 1.+uFin*smoothstep(.4,1.1,abs(position.y)); transformed.x -= uFin*.6*smoothstep(1.,2.,-position.x);
      float rear = clamp((.9-position.x)/2.9, 0., 1.);
      transformed.z += uBeat*(pow(rear,1.5)*sin(uPhase+position.x*1.5) + .02*sin(uPhase*1.7+position.x*5.)*step(.62,abs(position.y)));
      transformed.y += uWave*rear*sin(uPhase*.8+position.x*2.1); // long bodies snake up and down too
      #ifdef USE_INSTANCING
        mat4 wm = modelMatrix*instanceMatrix;
      #else
        mat4 wm = modelMatrix;
      #endif
      transformed.x += uSway*max(position.y,0.)*sin(uTime*.9+wm[3].x*.7+position.y*1.5)*.05;
      ${pulses ? 'vec2 away = transformed.xy-uPulse.xy; transformed.xy += normalize(away+vec2(.001))*.42*pulseAt(transformed.xy); // away from the heart, never along the normal, or cracks would open' : ''}
      vW = (wm*vec4(transformed,1.)).xyz; vNW = normalize(mat3(wm)*normal); vM = mat3(wm);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uSurf, uTime, uDay, uWet, uScale, uThin, uGlow, uNear, uDread, uGone; uniform sampler2D uLight, uTop; uniform vec4 uBox; uniform vec3 uMark; uniform sampler2D uCaustic, uN; uniform vec3 uFog, uSun, uDry, uSunC, uLow, uHigh, uFade; uniform float uFlash; uniform vec4 uLamps[8]; uniform vec3 uLampCol[8];
      varying vec3 vO, vW, vNW; varying mat3 vM; vec3 gN;${meets ? ' uniform sampler2D uMap2, uTop2; uniform vec3 uTint2; uniform vec2 uMeet;' : ''}${pulses ? `${PULSE} uniform vec4 uHalls[${HALLS}], uHallC[${HALLS}];` : ''}`)
      .replace('#include <map_fragment>', solid ? `
        vec3 nw = normalize(vNW); float topness = smoothstep(.5,.8,nw.y), sideness = smoothstep(.55,.8,abs(nw.x))*(1.-topness);
        vec4 tx = mix(mix(texture2D(map, vW.xy*uScale), texture2D(map, vW.zy*uScale), sideness), texture2D(uTop, vW.xz*uScale)*1.25, topness);${lid ? ' tx = mix(tx, texture2D(map, vW.xz*uScale), smoothstep(.4,.75,-nw.y));' : ''}
        ${meets ? MEET : ''}${pulses ? HUES : ''}float grain = dot(tx.rgb, vec3(.33)); diffuseColor *= tx; gN = nw;` : kind === 'body' ? `
        vec4 tx = texture2D(map, vMapUv); diffuseColor *= tx;
        vec3 on = texture2D(uN, vMapUv).xyz*2.-1.; gN = normalize(normalize(vNW) + normalize(vM[0])*on.x + vec3(0.,on.y,0.));` : `
        vec4 tx = texture2D(map, vMapUv); diffuseColor *= tx;
        vec3 on = texture2D(uN, vMapUv).xyz*2.-1.; on.z = abs(on.z)*${cut ? '(gl_FrontFacing ? 1. : -1.)' : '(vO.z >= 0. ? 1. : -1.)'}; gN = normalize(vM*on);`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix*vec4(gN,0.)).xyz); vec3 nonPerturbedNormal = normal;')
      .replace('#include <opaque_fragment>', `
        vec3 alb = diffuseColor.rgb, V = normalize(cameraPosition-vW);
        vec3 direct = reflectedLight.directDiffuse/max(alb, vec3(.002));            // sun with its shadow, colour removed
        float sun = dot(direct, vec3(.3333));
        vec2 cp = (vW.xz + vW.y*vec2(.55,-.6))*.13; float t = uTime*.022;
        float ca = min(texture2D(uCaustic, cp+vec2(t,t*.6)).r, texture2D(uCaustic, cp*1.27+vec2(-t*.8,t*.9)+.37).r);
        float day = texture2D(uLight, (vW.xy-uBox.xy)/uBox.zw).r*uDay;
        vec3 sunCol = uSunC, sky = mix(uLow, uHigh, gN.y*.5+.5);
        vec3 light = (sunCol*sun*(.45+ca*3.6) + sky*.62)*day;                // key light and water fill
        float dry = smoothstep(uSurf-.2, uSurf+.4, vW.y);                                   // out of the water: lit by the sky
        light += dry*(uDry+uFlash*vec3(.7,.8,1.))*(.4+.9*max(dot(gN,normalize(vec3(-.5,.45,.75))),0.));
        light += sunCol*uThin*max(0.,.55-.45*dot(gN,uSun))*.4*day;
        vec3 shine = vec3(0.);
        for (int i=0;i<8;i++) {                                                          // glowing plants, jellies, vents and fish
          vec3 L = uLamps[i].xyz-vW; float d2 = dot(L,L); L *= inversesqrt(d2+.01);
          float at = uNear*uLamps[i].w/(1.+d2*.55); light += uLampCol[i]*at*(max(dot(gN,L),0.)*.8+.2+uThin*.3);
          shine += uLampCol[i]*at*pow(max(dot(gN,normalize(L+V)),0.),36.);
        }
        vec3 col = alb*light;
        float hi = max(alb.r,max(alb.g,alb.b)), lo = min(alb.r,min(alb.g,alb.b));          // bright, pure colour is a glowing marking
        float mark = smoothstep(.22,.85,hi)*smoothstep(.35,.8,(hi-lo)/max(hi,.01));
        col += alb*mark*uMark*uGlow*(1.+.25*sin(uTime*2.2+vO.x*3.+vW.x));
        ${pulses ? 'float beat = pulseAt(vW.xy); col += alb*smoothstep(.1,.34,alb.r-alb.b)*vec3(1.,.72,.3)*(beat*7.+.5*uPulse.w) + alb*vec3(1.,.45,.3)*beat*.5;' : ''}
        ${lid ? 'float low=clamp((uSurf-vW.y+.2)*1.1,0.,1.); col += (alb*.75+vec3(.02,.07,.1))*diffuse*sunCol*mix(.55,1.15,max(-gN.y,0.))*(.55+ca*2.2)*mix(.35,1.,day)*(1.-.35*low);' : ''}
        float f = pow(1.-max(dot(gN,V),0.),3.);
        col += uWet*(sunCol*pow(max(dot(gN,normalize(uSun+V)),0.),42.)*.5*min(sun*1.3,1.)*day + shine*.6);
        col += uWet*f*uHigh*.32*(gN.y*.5+.5)*mix(.25,1.,day);
        col = mix(col, col*.78, uDread) + uDread*vec3(1.,.05,.09)*(pow(1.-max(dot(gN,V),0.),3.2)*1.5+.015);
        ${kind === 'fish' ? 'if (uGone > 0.) { float h = (vO.x+2.)*.2 + .1 + .05*sin(vO.x*23.+2.*sin(vO.y*17.)) + .05*sin(vO.y*29.+2.*sin(vO.x*19.)); if (h < uGone) discard; col += uMark*3.*smoothstep(.09, 0., h-uGone); }' : ''}
        float far = max(-.6-vW.z,0.)*1.25; vec3 fade = exp(-far*uFade);       // water takes the red first
        col = mix(uFog*(.08+.92*day), col, fade);
        outgoingLight = col;
        #include <opaque_fragment>`);
  };
  return m;
}
