import * as THREE from 'three';
import type { Field } from '../levels/field';
import type { Terrain } from '../levels/types';
import type { Biome } from './biomes';
import { tex } from './assets';
import { backLayer, CELL, CHUNK, frontLayer, traceRock, type Layer, type RockArrays } from './rockShape';
import { seaMaterial, shared, type SeaLook } from './sea';

/** Marks the rock around a new hole. It is drawn again a piece at a time, in `step`. */
export interface RockView { dug(x: number, y: number, r: number): void; step(): void }
/** This far into the rock, the light of a new hole still shows. */
const GLOW_IN = 2.5;

export function rockMesh({ pos, nor, col }: RockArrays, material: THREE.Material, front: boolean): THREE.Mesh {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, material);
  m.receiveShadow = true;
  m.castShadow = front;
  return m;
}

function rockLayer(parent: THREE.Object3D, world: Terrain['world'], material: THREE.Material, layer: Layer): RockView {
  const trace = traceRock(world, layer);
  const { nx, ny } = trace;
  const made = new Map<string, THREE.Mesh>();
  const stale = new Map<string, readonly [number, number]>();
  const build = (cx: number, cy: number): void => {
    const key = `${cx},${cy}`;
    const old = made.get(key);
    old?.removeFromParent();
    old?.geometry.dispose();
    made.delete(key);
    const arrays = trace.build(cx, cy);
    if (!arrays) return;
    const m = rockMesh(arrays, material, layer.front > 0);
    parent.add(m);
    made.set(key, m);
  };
  for (let cy = 0; cy < ny; cy += CHUNK) for (let cx = 0; cx < nx; cx += CHUNK) build(cx, cy);
  return {
    dug(x, y, r) {
      const reach = r + GLOW_IN;
      const [i0, i1] = [Math.max(0, Math.floor((x - reach - world.left) / CELL)), Math.min(nx, Math.ceil((x + reach - world.left) / CELL))];
      const [j0, j1] = [Math.max(0, Math.floor((y - reach - world.bottom) / CELL)), Math.min(ny, Math.ceil((y + reach - world.bottom) / CELL))];
      trace.again(i0, i1, j0, j1);
      // A corner belongs to the cells on both sides of it.
      const first = (n: number): number => Math.floor(Math.max(0, n - 1) / CHUNK) * CHUNK;
      for (let cy = first(j0); cy < Math.min(ny, j1 + 1); cy += CHUNK) for (let cx = first(i0); cx < Math.min(nx, i1 + 1); cx += CHUNK) stale.set(`${cx},${cy}`, [cx, cy]);
    },
    step() {
      const next = stale.entries().next().value;
      if (!next) return;
      stale.delete(next[0]);
      build(...next[1]);
    },
  };
}

/** `meets`: near a border the rock turns into that of the next region. */
export function rockMaterials(rock: Biome['rock'], meets?: { readonly rock: Biome['rock']; readonly at: number; readonly over: number }, pulses = false): readonly [front: THREE.Material, back: THREE.Material] {
  const look = { map: tex(rock.side), top: tex(rock.top), kind: 'rock' as const, scale: 0.21, tint: rock.tint, pulses };
  const other = (tint: string): Pick<SeaLook, 'meets'> => (meets ? { meets: { map: tex(meets.rock.side), top: tex(meets.rock.top), tint, at: meets.at, over: meets.over } } : {});
  const front = seaMaterial({ ...look, ...other(meets?.rock.tint ?? '') });
  const back = seaMaterial({ ...look, tint: rock.behind, ...other(meets?.rock.behind ?? '') });
  front.side = back.side = THREE.DoubleSide;
  return [front, back];
}
/** With `breaks`, the wall behind is there from the start, for the holes to come. */
export function makeRock(parent: THREE.Object3D, t: Terrain, field: Field, rock: Biome['rock'], breaks: boolean): RockView {
  const [front, back] = rockMaterials(rock);
  const box = { ...t.world, top: t.sky ?? t.world.top };
  const view = rockLayer(parent, box, front, frontLayer(field.solid));
  rockLayer(parent, box, back, backLayer(field.solid, field.uncut, breaks));
  return view;
}

/** Daylight as a small picture of the whole level, read by every material. Returns the texture so it can be freed. */
export function makeLight(t: Terrain, field: Field): THREE.DataTexture {
  const { left, right, bottom, top } = t.world;
  // The usual level is no wider than this many units.
  const w = Math.max(264, Math.round(right - left));
  const h = 92;
  const d = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) d[j * w + i] = 255 * field.daylight(left + ((i + 0.5) / w) * (right - left), bottom + ((j + 0.5) / h) * (top - bottom));
  }
  const light = new THREE.DataTexture(d, w, h, THREE.RedFormat);
  light.minFilter = light.magFilter = THREE.LinearFilter;
  light.needsUpdate = true;
  shared.uLight.value = light;
  shared.uBox.value.set(left, bottom, right - left, top - bottom);
  return light;
}

/** The moving ceiling of the sea, seen from below. */
export function makeSurface(parent: THREE.Object3D, t: Terrain): THREE.Mesh {
  const { left, right } = t.world;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(right - left + 80, 60).rotateX(Math.PI / 2).translate((left + right) / 2, 0, t.sky ? -30 : -26),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: shared,
      vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D uCaustic; uniform float uTime,uSurf; uniform vec3 uRing,uFar,uGlint,uUnderA,uUnderB,uUnderC,uOver; uniform float uFlash; varying vec3 vP; void main(){
        float d=length(vP.xz-vec2(uRing.x,0.))-uRing.y*6.;
        vec2 p=vP.xz*vec2(.06,.09); float a=texture2D(uCaustic,p+uTime*.012).r, b=texture2D(uCaustic,p*1.7-uTime*.017+.3).r;
        float s=min(a,b)*2.4+max(a,b)*.35+uRing.z*2.*exp(-d*d*1.5); float far=smoothstep(-52.,-4.,vP.z);
        if(cameraPosition.y>uSurf){ float back=smoothstep(0.,-50.,vP.z); vec3 top=mix(uOver,uFar,back*.75+s*.22)+uGlint*s*s*(.25+back*.5)+uFlash*vec3(.2,.26,.34)*(.4+s);
          gl_FragColor=vec4(top,mix(.5+s*.3,.96,smoothstep(-3.,-14.,vP.z))-.5*smoothstep(-46.,-60.,vP.z)); } else
        gl_FragColor=vec4(mix(uUnderA,uUnderB,s)+uUnderC*s*s*.6,(.45+s*.5)*far);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  m.renderOrder = 1;
  m.position.y = t.surface;
  parent.add(m);
  return m;
}
