import * as THREE from 'three';
import { shared } from './sea';

/** Renderer, camera, sun and the far backdrop: one of each, shared by the levels and the map. */
export interface Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  /** Points the camera at a spot from `z` away; `shake` is in units. */
  look(x: number, y: number, z: number, day: number, shake?: number, t?: number): void;
  /** Particle sizes depend on the picture's height. */
  onFit(fn: (px: number) => void): () => void;
  /** Call once a frame with the real time passed. */
  pace(dt: number): void;
  readonly fps: () => number;
  /** Runs `lost` when the browser takes the graphics away, and what that returns once they are back. */
  onLost(lost: () => () => void): () => void;
  dispose(): void;
}

const MAX_RATIO = Math.min(window.devicePixelRatio, 2);
const MIN_RATIO = 0.8;

function makeSun(scene: THREE.Scene): THREE.DirectionalLight {
  const sun = new THREE.DirectionalLight('#fff', Math.PI);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.003;
  sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 13, bottom: -13, near: 1, far: 50 });
  scene.add(sun, sun.target);
  return sun;
}

function makeBackdrop(scene: THREE.Scene): (x: number, y: number, day: number) => void {
  const deep = { value: 1 };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(96, 54),
    new THREE.ShaderMaterial({
      depthWrite: false,
      uniforms: { ...shared, uDeep: deep },
      vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D uBack,uNext; uniform float uDeep,uTime,uNextK; varying vec2 vU; void main(){
        vec2 at=vU+vec2(sin(vU.y*14.+uTime*.5),cos(vU.x*11.+uTime*.4))*.0009; vec3 c=mix(texture2D(uBack,at).rgb,texture2D(uNext,at).rgb,uNextK)*1.25; float lit=smoothstep(.25,.7,max(c.r,max(c.b,c.g*.8)));
        gl_FragColor=vec4(mix(c*(.10+lit*.5),c,uDeep)*smoothstep(-.12,.5,uDeep),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  m.renderOrder = -1;
  scene.add(m);
  return (x, y, day) => {
    m.position.set(x * 0.9, y * 0.82 + 3.4, -34);
    // Past the sea's edge the drift would show the picture's border, so it stays centred on the view.
    m.position.x = x + THREE.MathUtils.clamp(m.position.x - x, -9, 9);
    m.position.y = y + THREE.MathUtils.clamp(m.position.y - y, -6, 6);
    deep.value += (day - deep.value) * 0.04;
  };
}

export function createStage(host: HTMLElement): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.domElement.className = 'sea';
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 130);
  const sun = makeSun(scene);
  const moveBack = makeBackdrop(scene);

  // Sharpness follows the frame rate: if a device falls behind, draw fewer pixels rather than fewer frames.
  const listeners = new Set<(px: number) => void>();
  let ratio = MAX_RATIO;
  const px = (): number => (window.innerHeight * ratio) / (2 * Math.tan(Math.PI / 12));
  const fit = (): void => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    listeners.forEach((f) => f(px()));
  };
  window.addEventListener('resize', fit);
  fit();
  let frames = 0;
  let since = 0;
  let warm = 3;
  let good = 0;
  let fps = 60;
  const pace = (dt: number): void => {
    frames++;
    since += dt;
    if (since < 1) return;
    fps = frames / since;
    frames = since = 0;
    if (warm-- > 0) return;
    good = fps > 57 ? good + 1 : 0;
    if (fps < 50 && ratio > MIN_RATIO) ratio = Math.max(MIN_RATIO, ratio * 0.85);
    else if (good > 8 && ratio < MAX_RATIO) {
      good = 0;
      ratio = Math.min(MAX_RATIO, ratio * 1.1);
    } else return;
    fit();
  };

  const look: Stage['look'] = (x, y, z, day, shake = 0, t = 0) => {
    camera.position.set(x, y, z);
    camera.lookAt(x + Math.sin(t * 90) * shake, y - 0.7 + Math.cos(t * 77) * shake, 0);
    camera.updateMatrixWorld();
    sun.position.set(x - 7, y + 15, 14);
    sun.target.position.set(x, y, 0);
    moveBack(x, y, day);
  };
  const onFit: Stage['onFit'] = (fn) => {
    listeners.add(fn);
    fn(px());
    return () => void listeners.delete(fn);
  };
  const canvas = renderer.domElement;
  const onLost: Stage['onLost'] = (lost) => {
    let back: (() => void) | undefined;
    const gone = (e: Event): void => {
      // Without this the browser never gives them back.
      e.preventDefault();
      back ??= lost();
    };
    const here = (): void => {
      back?.();
      back = undefined;
      fit();
    };
    canvas.addEventListener('webglcontextlost', gone);
    canvas.addEventListener('webglcontextrestored', here);
    return () => {
      canvas.removeEventListener('webglcontextlost', gone);
      canvas.removeEventListener('webglcontextrestored', here);
    };
  };
  function dispose(): void {
    window.removeEventListener('resize', fit);
    renderer.setAnimationLoop(null);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  return { renderer, scene, camera, look, onFit, pace, fps: () => fps, onLost, dispose };
}
