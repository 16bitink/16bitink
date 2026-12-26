import * as THREE from 'three';
import { dropCrumbs } from '../levels/distance';
import type { Field } from '../levels/field';
import type { Terrain } from '../levels/types';
import type { Biome } from './biomes';
import { tex } from './assets';
import { seaMaterial, shared } from './sea';

const FRONT = 1.25;
const BACK = -5;
const CELL = 0.4;
/** Cells to a chunk, so rock off the screen is never drawn. */
const CHUNK = 40;
const WALL_STEPS = 4;
type Vec = [number, number, number];
type Corner = [x: number, y: number, d: number];
type Shade = (x: number, y: number) => number;

const wobble = (x: number, y: number, z: number): number =>
  Math.sin(x * 1.7 + z * 1.3) * Math.cos(y * 1.9 - z * 0.9) + 0.5 * Math.sin(x * 3.7 - y * 3.1 + z * 2.3);

interface Layer {
  readonly f: Shade;
  readonly front: number;
  readonly back: number;
  /** How dark the face gets far inside the rock. */
  readonly deepest: number;
  readonly skip?: (x: number, y: number) => boolean;
}
/** Marks the rock around a new hole. It is drawn again a piece at a time, in `step`. */
export interface RockView { dug(x: number, y: number, r: number): void; step(): void }
/** This far into the rock, the light of a new hole still shows. */
const GLOW_IN = 2.5;

/** Collects triangles for one chunk of rock. */
class Chunk {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly col: number[] = [];
  constructor(private readonly layer: Layer) {}

  private put(p: Vec, n: Vec, c: number): void {
    this.pos.push(...p);
    this.nor.push(...n);
    this.col.push(c, c, c);
  }
  /** A corner of the front face: a little rounded and bumpy, darker deeper into the rock. */
  face([x, y, d]: Corner): void {
    const { front, deepest } = this.layer;
    const w = wobble(x, y, 0);
    const a = ((wobble(x + 0.3, y, 0) - w) / 0.3) * 0.22;
    const b = ((wobble(x, y + 0.3, 0) - w) / 0.3) * 0.22;
    const l = Math.hypot(a, b, 1);
    const z = front + Math.min(0.5, Math.max(0, -d) * 0.35) * (0.6 + 0.4 * w);
    this.put([x, y, z], [-a / l, -b / l, 1 / l], deepest + (1 - deepest) * Math.exp(Math.min(0, d) * 0.75));
  }
  private slope(x: number, y: number): [number, number] {
    const { f } = this.layer;
    const gx = f(x + 0.25, y) - f(x - 0.25, y);
    const gy = f(x, y + 0.25) - f(x, y - 0.25);
    const l = Math.hypot(gx, gy) || 1;
    return [gx / l, gy / l];
  }
  /** A wall from the outline back into the picture, dented a little into the rock. */
  wall(p: Corner, q: Corner): void {
    const { front, back } = this.layer;
    const edge = ([x, y]: Corner): [Vec, Vec][] => {
      const [gx, gy] = this.slope(x, y);
      return Array.from({ length: WALL_STEPS + 1 }, (_, s) => {
        const z = front + ((back - front) * s) / WALL_STEPS;
        const dent = s ? 0.22 + 0.2 * wobble(x, y, z) : 0;
        return [[x - gx * dent, y - gy * dent, z], [gx * 0.95 + 0.25 * wobble(y, z, x), gy * 0.95 + 0.25 * wobble(z, x, y), 0.25]];
      });
    };
    const ring = [edge(p), edge(q)] as const;
    for (let s = 0; s < WALL_STEPS; s++) {
      for (const [r, t] of [[0, s], [0, s + 1], [1, s], [1, s], [0, s + 1], [1, s + 1]] as const) this.put(...ring[r][t]!, 1);
    }
  }
  mesh(material: THREE.Material): THREE.Mesh | undefined {
    if (!this.pos.length) return undefined;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const m = new THREE.Mesh(g, material);
    m.receiveShadow = true;
    m.castShadow = this.layer.front > 0;
    return m;
  }
}

/** Marching squares on one cell: the filled part of the face, and the wall where water meets rock. */
function cell(chunk: Chunk, c: readonly [Corner, Corner, Corner, Corner]): void {
  const poly: Corner[] = [];
  const cut: { at: Corner; leaving: boolean }[] = [];
  c.forEach((a, e) => {
    const b = c[(e + 1) % 4]!;
    if (a[2] < 0) poly.push(a);
    if (a[2] < 0 === b[2] < 0) return;
    const t = a[2] / (a[2] - b[2]);
    const at: Corner = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0];
    poly.push(at);
    cut.push({ at, leaving: a[2] < 0 });
  });
  for (let e = 2; e < poly.length; e++) [poly[0]!, poly[e - 1]!, poly[e]!].forEach((q) => chunk.face(q));
  for (let e = 0; e + 1 < cut.length; e += 2) {
    const [p, q] = cut[e]!.leaving ? [cut[e]!, cut[e + 1]!] : [cut[e + 1]!, cut[e]!];
    chunk.wall(p.at, q.at);
  }
}

function rockLayer(parent: THREE.Object3D, world: Terrain['world'], material: THREE.Material, layer: Layer): RockView {
  const nx = Math.ceil((world.right - world.left) / CELL);
  const ny = Math.ceil((world.top - world.bottom) / CELL);
  const X = (i: number): number => world.left + i * CELL;
  const Y = (j: number): number => world.bottom + j * CELL;
  const traced = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) traced[j * (nx + 1) + i] = layer.f(X(i), Y(j));
  const d = dropCrumbs(traced, nx + 1, CELL);
  const corner = (i: number, j: number): Corner => [X(i), Y(j), d[j * (nx + 1) + i]!];
  const made = new Map<string, THREE.Mesh>();
  const stale = new Map<string, readonly [number, number]>();
  const build = (cx: number, cy: number): void => {
    const chunk = new Chunk(layer);
    for (let j = cy; j < Math.min(ny, cy + CHUNK); j++) {
      for (let i = cx; i < Math.min(nx, cx + CHUNK); i++) {
        const c = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)] as const;
        if (c.every((q) => q[2] >= 0) || layer.skip?.(X(i), Y(j))) continue;
        cell(chunk, c);
      }
    }
    const key = `${cx},${cy}`;
    const old = made.get(key);
    old?.removeFromParent();
    old?.geometry.dispose();
    made.delete(key);
    const m = chunk.mesh(material);
    if (!m) return;
    parent.add(m);
    made.set(key, m);
  };
  for (let cy = 0; cy < ny; cy += CHUNK) for (let cx = 0; cx < nx; cx += CHUNK) build(cx, cy);
  return {
    dug(x, y, r) {
      const reach = r + GLOW_IN;
      const [i0, i1] = [Math.max(0, Math.floor((x - reach - world.left) / CELL)), Math.min(nx, Math.ceil((x + reach - world.left) / CELL))];
      const [j0, j1] = [Math.max(0, Math.floor((y - reach - world.bottom) / CELL)), Math.min(ny, Math.ceil((y + reach - world.bottom) / CELL))];
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) d[j * (nx + 1) + i] = layer.f(X(i), Y(j));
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

/** With `breaks`, the wall behind is there from the start, for the holes to come. */
export function makeRock(parent: THREE.Object3D, t: Terrain, field: Field, rock: Biome['rock'], breaks: boolean): RockView {
  const look = { map: tex(rock.side), top: tex(rock.top), kind: 'rock' as const, scale: 0.21, tint: rock.tint };
  const front = seaMaterial(look);
  const back = seaMaterial({ ...look, tint: rock.behind });
  front.side = back.side = THREE.DoubleSide;
  const box = { ...t.world, top: t.sky ?? t.world.top };
  const view = rockLayer(parent, box, front, { f: field.solid, front: FRONT, back: BACK, deepest: 0.12 });
  rockLayer(parent, box, back, { f: field.uncut, front: BACK, back: BACK - 5, deepest: 0.8, ...(breaks ? {} : { skip: (x: number, y: number) => field.solid(x, y) < -1.4 }) });
  return view;
}

/** Daylight as a small picture of the whole level, read by every material. Returns the texture so it can be freed. */
export function makeLight(t: Terrain, field: Field): THREE.DataTexture {
  const { left, right, bottom, top } = t.world;
  const w = 264;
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
