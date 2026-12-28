// The world above the water: sky, waterline and splashes. Only levels with a `sky` have it.
import * as THREE from 'three';
import type { Terrain } from '../levels/types';
import { sound } from '../audio/sound';
import { makeLightning } from '../logic/lightning';
import { tex } from './assets';
import { shared } from './sea';
import { skyLook } from './skies';

const DEPTH = -33;
const NIGHT = new THREE.Vector3();
/** Picture size at that depth. */
const WIDE = 80;
const TALL = 45;

/** Thunder follows the light, seconds. */
const THUNDER_AFTER = 0.45;
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export interface Sky {
  /** Rings run along the waterline from here. */
  splash(x: number, power: number): void;
  /** Lightning, in a stormy sky. */
  strike(): void;
  /** 0 by day, 1 at night. */
  night(k: number): void;
  update(dt: number, camera: THREE.Vector3): void;
}

/**
 * The sea is seen as if through the glass of a tank: a line of sight that meets the front of the scene above the waterline shows sky.
 * That works from any camera, under the water or over it.
 */
export function makeSky(parent: THREE.Object3D, t: Terrain): Sky {
  const look = skyLook(t.weather);
  const dark = skyLook('night');
  const night = { value: 0 };
  const colour = (k: number): void => {
    const mix = (v: { value: THREE.Vector3 }, a: readonly [number, number, number], b: readonly [number, number, number]): void => void v.value.set(...a).lerp(NIGHT.set(...b), k);
    mix(shared.uDry, look.light, dark.light);
    mix(shared.uFar, look.far, dark.far);
    mix(shared.uGlint, look.glint, dark.glint);
    night.value = k;
  };
  colour(0);
  shared.uFlash.value = 0;
  const lightning = makeLightning(CALM ? undefined : look.bolts?.every, () => sound.play('thunder', { delay: THUNDER_AFTER, muffled: !sound.above }));
  const ring = shared.uRing.value.set(0, 9, 0);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 110),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...shared, map: { value: tex(look.picture) }, uBolts: { value: tex(look.bolts?.picture ?? look.picture) }, uDark: { value: tex(dark.picture) }, uNight: night },
      vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
      fragmentShader: `uniform sampler2D map,uBolts,uDark; uniform float uTime,uSurf,uFlash,uNight; uniform vec3 uRing; varying vec3 vW; void main(){
        vec2 f=cameraPosition.xy+(vW.xy-cameraPosition.xy)*cameraPosition.z/(cameraPosition.z-vW.z);
        float d=abs(f.x-uRing.x)-uRing.y*6.; float wave=.07*sin(f.x*1.3+uTime*1.4)+.04*sin(f.x*3.1-uTime*2.1)+uRing.z*sin(d*3.)*exp(-abs(d)*.7);
        float up=f.y-uSurf-wave, line=exp(-abs(up)*9.); if(up<-.45) discard;
        vec2 uv=vec2(.5+(vW.x-cameraPosition.x*.93)/${(WIDE * (look.scale ?? 1)).toFixed(1)}, ${look.horizon.toFixed(3)}+(vW.y-cameraPosition.y)/${(TALL * (look.scale ?? 1)).toFixed(1)}); uv.x=1.-abs(mod(uv.x,2.)-1.);
        uv=clamp(uv,.002,.998); vec3 c=mix(texture2D(map,uv).rgb,texture2D(uBolts,uv).rgb*1.3,smoothstep(0.,.5,uFlash))*(1.12+uFlash*.35);
        if(uNight>0.) { vec2 dv=vec2(.5+(vW.x-cameraPosition.x*.93)/${(WIDE * (dark.scale ?? 1)).toFixed(1)}, ${dark.horizon.toFixed(3)}+(vW.y-cameraPosition.y)/${(TALL * (dark.scale ?? 1)).toFixed(1)}); dv.x=1.-abs(mod(dv.x,2.)-1.); c=mix(c,texture2D(uDark,clamp(dv,.002,.998)).rgb*1.12,uNight); }
        c=mix(c,vec3(.55,.95,1.)*1.25,line*.85); float seen=max(smoothstep(-.02,.03,up),line);
        gl_FragColor=vec4(c,seen);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  // Under the water's own surface, which covers the far sky's lower edge once the camera is above it.
  m.renderOrder = 0.5;
  m.frustumCulled = false;
  parent.add(m);
  shared.uSurf.value = t.surface;
  return {
    splash: (x, power) => void ring.set(x, 0, power),
    strike: lightning.strike,
    night: colour,
    update(dt, camera) {
      shared.uFlash.value = lightning.step(dt);
      ring.y += dt;
      ring.z *= Math.exp(-dt * 1.5);
      m.position.set(camera.x, camera.y, DEPTH);
    },
  };
}
