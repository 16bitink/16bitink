// Photo skins under real light. One material for everything, one pass, no post-processing.
import * as THREE from 'three';

export const shared = {
  uTime: { value: 0 }, uDay: { value: 1 }, uCaustic: { value: null },
  uFog: { value: new THREE.Color('#0a78c2') }, uLamp: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(-0.45, 0.8, 0.5).normalize() },
};

/**
 * kind 'fish' and 'relief' read an object-space normal map baked from the photo; 'solid' uses the mesh's own normals
 * and wraps its texture from the front and the top. `swim` holds the phase and beat of a fish's tail.
 */
export function seaMaterial({ map, normals = null, kind = 'solid', wet = 0, swim = null, sway = 0, scale = 0.3, cut = false, thin = 0 }) {
  const m = new THREE.MeshLambertMaterial({ map, side: cut ? THREE.DoubleSide : THREE.FrontSide, alphaTest: cut ? 0.5 : 0 });
  if (cut) m.alphaToCoverage = true;
  const u = { uN: { value: normals }, uWet: { value: wet }, uSway: { value: sway }, uScale: { value: scale }, uThin: { value: thin }, uPhase: swim?.phase ?? { value: 0 }, uBeat: swim?.beat ?? { value: 0 } };
  const solid = kind === 'solid';
  m.customProgramCacheKey = () => `sea-${kind}-${cut}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uTime, uPhase, uBeat, uSway; varying vec3 vO, vW, vNW; varying mat3 vM;`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; vO = position;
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
      uniform float uTime, uDay, uWet, uScale, uThin; uniform sampler2D uCaustic, uN; uniform vec3 uFog, uLamp, uSun;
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
        vec3 sunCol = vec3(1.16,1.06,.88), sky = mix(vec3(.10,.30,.46), vec3(.42,.72,.90), gN.y*.5+.5);
        vec3 light = sunCol*sun*(.7+ca*4.6) + sky*.72;                                  // warm rippling key, cool water fill
        float through = uThin*max(0.,.55-.45*dot(gN,uSun)); light += sunCol*through*.45;
        light *= mix(.035,1.,uDay);
        vec3 L2 = uLamp-vW; float d2 = dot(L2,L2); vec3 l2 = normalize(L2);
        light += (1.-uDay)*vec3(1.05,1.15,1.)*(max(dot(gN,l2),0.)*.9+.22)*(20./(5.+d2*1.1))*smoothstep(11.,4.,sqrt(d2));
        vec3 col = alb*light;
        vec3 H1 = normalize(uSun+V), H2 = normalize(l2+V); float f = pow(1.-max(dot(gN,V),0.),4.);
        col += uWet*(sunCol*pow(max(dot(gN,H1),0.),42.)*.55*min(sun*1.3,1.)*uDay + vec3(1.)*pow(max(dot(gN,H2),0.),60.)*.5*(1.-uDay)*smoothstep(8.,2.,sqrt(d2)));
        col += uWet*f*mix(uFog*.15, vec3(.45,.78,.95), uDay)*.22*(gN.y*.5+.5);
        float far = max(-.6-vW.z,0.)*1.25; vec3 fade = exp(-far*vec3(.058,.030,.021));       // water takes the red first
        col = mix(uFog*(.75+.25*smoothstep(-6.,8.,vW.y)), col, fade);
        outgoingLight = col;
        #include <opaque_fragment>`);
  };
  return m;
}
