// Alien skins under real light, with glowing markings and nearby lamps. One material for everything, one pass, no post-processing.
import * as THREE from 'three';

export const LAMPS = 8;
export const shared = {
  uTime: { value: 0 }, uDay: { value: 1 }, uCaustic: { value: null },
  uFog: { value: new THREE.Color('#1c3fc0') },
  // The nearest lamps: xyz is the place, w the strength.
  uLamps: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) }, uLampCol: { value: Array.from({ length: LAMPS }, () => new THREE.Color()) }, uSun: { value: new THREE.Vector3(-0.45, 0.8, 0.5).normalize() },
};

/**
 * kind 'fish' and 'relief' read an object-space normal map baked from the photo; 'solid' uses the mesh's own normals
 * and wraps its texture from the front and the top. `swim` holds the phase and beat of a fish's tail.
 */
export function seaMaterial({ map, normals = null, kind = 'solid', wet = 0, swim = null, sway = 0, scale = 0.3, cut = false, thin = 0, glow = { value: 0 }, tint = '#fff', near = 1, gape = { value: 0 }, hinge = new THREE.Vector2() }) {
  const m = new THREE.MeshLambertMaterial({ map, color: tint, side: cut ? THREE.DoubleSide : THREE.FrontSide, alphaTest: cut ? 0.5 : 0 });
  if (cut) m.alphaToCoverage = true;
  const u = { uN: { value: normals }, uWet: { value: wet }, uSway: { value: sway }, uScale: { value: scale }, uThin: { value: thin }, uGlow: glow, uGape: gape, uHinge: { value: hinge }, uNear: { value: near }, uPhase: swim?.phase ?? { value: 0 }, uBeat: swim?.beat ?? { value: 0 } };
  const solid = kind === 'solid';
  m.customProgramCacheKey = () => `sea-${kind}-${cut}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uTime, uPhase, uBeat, uSway, uGape; uniform vec2 uHinge; attribute float aJaw; varying vec3 vO, vW, vNW; varying mat3 vM;`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; vO = position; float ja = aJaw*uGape, jc = cos(ja), js = sin(ja); transformed.xy = uHinge + mat2(jc,js,-js,jc)*(transformed.xy-uHinge)*(1.+.4*abs(ja)); // jaws push forward as they open
      float rear = clamp((.9-position.x)/2.9, 0., 1.);
      transformed.z += uBeat*(pow(rear,1.5)*sin(uPhase+position.x*1.5) + .02*sin(uPhase*1.7+position.x*5.)*step(.62,abs(position.y)));
      #ifdef USE_INSTANCING
        mat4 wm = modelMatrix*instanceMatrix;
      #else
        mat4 wm = modelMatrix;
      #endif
      transformed.x += uSway*max(position.y,0.)*sin(uTime*.9+wm[3].x*.7+position.y*1.5)*.05;
      vW = (wm*vec4(transformed,1.)).xyz; vNW = normalize(mat3(wm)*normal); vM = mat3(wm);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uTime, uDay, uWet, uScale, uThin, uGlow, uNear; uniform sampler2D uCaustic, uN; uniform vec3 uFog, uSun; uniform vec4 uLamps[8]; uniform vec3 uLampCol[8];
      varying vec3 vO, vW, vNW; varying mat3 vM; vec3 gN;`)
      .replace('#include <map_fragment>', solid ? `
        vec3 nw = normalize(vNW); float topness = smoothstep(.45,.75,nw.y);
        vec4 tx = mix(texture2D(map, vW.xy*uScale), texture2D(map, vW.xz*uScale), topness);
        float grain = dot(tx.rgb, vec3(.33)); diffuseColor *= tx; gN = nw;` : `
        vec4 tx = texture2D(map, vMapUv); diffuseColor *= tx;
        vec3 on = texture2D(uN, vMapUv).xyz*2.-1.; on.z = abs(on.z)*${cut ? '(gl_FrontFacing ? 1. : -1.)' : '(vO.z >= 0. ? 1. : -1.)'}; gN = normalize(vM*on);`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix*vec4(gN,0.)).xyz); vec3 nonPerturbedNormal = normal;')
      .replace('#include <opaque_fragment>', `
        vec3 alb = diffuseColor.rgb, V = normalize(cameraPosition-vW);
        vec3 direct = reflectedLight.directDiffuse/max(alb, vec3(.002));            // sun with its shadow, colour removed
        float sun = dot(direct, vec3(.3333));
        vec2 cp = (vW.xz + vW.y*vec2(.55,-.6))*.13; float t = uTime*.022;
        float ca = min(texture2D(uCaustic, cp+vec2(t,t*.6)).r, texture2D(uCaustic, cp*1.27+vec2(-t*.8,t*.9)+.37).r);
        vec3 sunCol = vec3(.62,.95,1.2), sky = mix(vec3(.20,.10,.42), vec3(.22,.42,.95), gN.y*.5+.5);
        vec3 light = (sunCol*sun*(.45+ca*3.6) + sky*.62)*mix(.07,1.,uDay);                // cool moonlit key, violet water fill
        light += sunCol*uThin*max(0.,.55-.45*dot(gN,uSun))*.4*uDay;
        vec3 shine = vec3(0.);
        for (int i=0;i<8;i++) {                                                          // glowing plants, jellies, vents and fish
          vec3 L = uLamps[i].xyz-vW; float d2 = dot(L,L); L *= inversesqrt(d2+.01);
          float at = uNear*uLamps[i].w/(1.+d2*.55); light += uLampCol[i]*at*(max(dot(gN,L),0.)*.8+.2+uThin*.3);
          shine += uLampCol[i]*at*pow(max(dot(gN,normalize(L+V)),0.),36.);
        }
        vec3 col = alb*light;
        float hi = max(alb.r,max(alb.g,alb.b)), lo = min(alb.r,min(alb.g,alb.b));          // bright, pure colour is a glowing marking
        float mark = smoothstep(.22,.85,hi)*smoothstep(.35,.8,(hi-lo)/max(hi,.01));
        col += alb*mark*uGlow*(1.+.25*sin(uTime*2.2+vO.x*3.+vW.x));
        float f = pow(1.-max(dot(gN,V),0.),3.);
        col += uWet*(sunCol*pow(max(dot(gN,normalize(uSun+V)),0.),42.)*.5*min(sun*1.3,1.)*uDay + shine*.6);
        col += uWet*f*vec3(.25,.45,1.)*.3*(gN.y*.5+.5)*mix(.35,1.,uDay);
        float far = max(-.6-vW.z,0.)*1.25; vec3 fade = exp(-far*vec3(.055,.046,.026));       // water takes the red first
        col = mix(uFog*(.75+.25*smoothstep(-6.,8.,vW.y)), col, fade);
        outgoingLight = col;
        #include <opaque_fragment>`);
  };
  return m;
}
