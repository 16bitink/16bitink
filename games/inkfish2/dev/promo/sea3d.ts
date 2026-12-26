/** The game's stage and sea for a promo: one call draws one exact moment, whatever was drawn before it. */
import * as THREE from 'three';
import { createPlace, type Place } from '../../src/engine/place';
import { shared } from '../../src/engine/sea';
import { createStage, type Stage } from '../../src/engine/stage';
import type { Terrain } from '../../src/levels/types';

export type Vec = readonly [number, number, number];
/** Colours of the light. `dusk`, 0 to 1, turns the blue far picture rose. */
export interface SeaLight { readonly sun: Vec; readonly low: Vec; readonly high: Vec; readonly fog: Vec; readonly under: readonly [Vec, Vec, Vec]; readonly dusk: number }
export interface Shot {
  readonly eye: Vec;
  readonly target: Vec;
  readonly fov?: number;
  /** Lean of the picture, in radians. */
  readonly tilt?: number;
  /** Daylight, 0 to 1, and the time that drives plankton, light ripples and plants. */
  readonly day: number;
  readonly clock: number;
  readonly light: SeaLight;
  /** Where the plankton is stirred up. */
  readonly stir?: readonly [number, number];
  readonly exposure?: number;
}
export interface Sea3d { readonly stage: Stage; readonly place: Place; draw(shot: Shot): HTMLCanvasElement }

export function createSea3d(host: HTMLElement, terrain: Terrain, seed: number): Sea3d {
  const stage = createStage(host);
  const { camera, renderer, scene } = stage;
  const place = createPlace(stage, terrain, seed);
  const back = scene.children.find((o): o is THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> => o instanceof THREE.Mesh && (o.geometry as THREE.PlaneGeometry).parameters?.width === 96);
  if (!back) throw new Error('The stage has no backdrop any more: look at makeBackdrop in src/engine/stage.ts');
  const dusk = { value: 0 };
  const frag = back.material.fragmentShader;
  back.material.uniforms.uDusk = dusk;
  back.material.fragmentShader = frag.replace('uniform float uDeep', 'uniform float uDusk,uDeep').replace('gl_FragColor=vec4(mix(', 'c=mix(c,vec3(c.b*.95+c.g*.1,c.g*.42+c.r*.3,c.b*.72),uDusk); gl_FragColor=vec4(mix(');
  if (!back.material.fragmentShader.includes('uDusk); gl')) throw new Error('The backdrop shader changed: dusk no longer fits it');
  return {
    stage,
    place,
    draw({ eye, target, fov = 30, tilt = 0, day, clock, light, stir = [target[0], target[1]], exposure = 1.05 }) {
      stage.look(eye[0], eye[1], eye[2], day);
      // The game eases the far picture's brightness from frame to frame. Here it is set.
      back.material.uniforms.uDeep!.value = day;
      // A wide lens would see past its edges.
      back.scale.setScalar(Math.max(1, (2.7 * (eye[2] + 34) * Math.tan((fov * Math.PI) / 360)) / 54));
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.up.set(Math.sin(tilt), Math.cos(tilt), 0);
      camera.lookAt(...target);
      camera.updateMatrixWorld();
      renderer.toneMappingExposure = exposure;
      shared.uSunC.value.set(...light.sun);
      shared.uLow.value.set(...light.low);
      shared.uHigh.value.set(...light.high);
      shared.uFog.value.setRGB(...light.fog);
      dusk.value = light.dusk;
      // The game leaves the water's surface bright at night, where it is far away. Here the dark has to reach it.
      [shared.uUnderA, shared.uUnderB, shared.uUnderC].forEach((u, i) => u.value.set(...light.under[i]!).multiplyScalar(day));
      // No time passes here, so nothing random happens: `clock` alone moves the sea.
      place.update(0, clock, stir[0], stir[1]);
      shared.uDay.value = day;
      renderer.render(scene, camera);
      return renderer.domElement;
    },
  };
}
