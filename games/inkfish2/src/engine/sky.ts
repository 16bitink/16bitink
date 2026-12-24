// The world above the water: sky, waterline and splashes. Only levels with a `sky` have it.
import * as THREE from 'three';
import type { Terrain } from '../levels/types';
import { tex } from './assets';
import { shared } from './sea';

const DEPTH = -33;
/** Picture size at that depth. The horizon sits a little above the picture's lower edge. */
const WIDE = 80;
const TALL = 45;
const HORIZON = 0.045;

export interface Sky {
  /** Rings run along the waterline from here. */
  splash(x: number, power: number): void;
  update(dt: number, camera: THREE.Vector3): void;
}

/**
 * The sea is seen as if through the glass of a tank: a line of sight that meets the front of the scene above the waterline shows sky.
 * That works from any camera, under the water or over it.
 */
export function makeSky(parent: THREE.Object3D, t: Terrain): Sky {
  const ring = shared.uRing.value.set(0, 9, 0);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 110),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...shared, map: { value: tex('sky') } },
      vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
      fragmentShader: `uniform sampler2D map; uniform float uTime,uSurf; uniform vec3 uRing; varying vec3 vW; void main(){
        vec2 f=cameraPosition.xy+(vW.xy-cameraPosition.xy)*cameraPosition.z/(cameraPosition.z-vW.z);
        float d=abs(f.x-uRing.x)-uRing.y*6.; float wave=.07*sin(f.x*1.3+uTime*1.4)+.04*sin(f.x*3.1-uTime*2.1)+uRing.z*sin(d*3.)*exp(-abs(d)*.7);
        float up=f.y-uSurf-wave, line=exp(-abs(up)*9.); if(up<-.45) discard;
        vec2 uv=vec2(.5+(vW.x-cameraPosition.x*.93)/${WIDE.toFixed(1)}, ${HORIZON}+(vW.y-cameraPosition.y)/${TALL.toFixed(1)}); uv.x=1.-abs(mod(uv.x,2.)-1.);
        vec3 c=texture2D(map,clamp(uv,.002,.998)).rgb*1.12;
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
    update(dt, camera) {
      ring.y += dt;
      ring.z *= Math.exp(-dt * 1.5);
      m.position.set(camera.x, camera.y, DEPTH);
    },
  };
}
