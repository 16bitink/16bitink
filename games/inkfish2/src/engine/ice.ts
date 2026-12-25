import * as THREE from 'three';
import { ICE_TOP, iceDepth, type IceChunk } from '../logic/ice';
import { ICICLE_LONG } from '../logic/icicle';
import { tex } from './assets';
import type { Biome } from './biomes';
import { seaMaterial, shared } from './sea';

/** Pieces in front of this are the ones you break; the ice behind them stays. */
const SPLIT = -2.4;
const FRONT = 1.5;
const BACK = -9;
const SEAM = 0.05;

const jag = (x: number, z: number): number => Math.sin(x * 5.1 + z * 2.3) * 0.5 + Math.sin(x * 2.2 - z * 4.7) * 0.5;

/** A slab with a rough underside: 2 wide, its top at 0 and its foot at -1. */
function slab(deep: number): THREE.BufferGeometry {
  const box = new THREE.BoxGeometry(2, 1, deep, 8, 3, 6);
  const p = box.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i) - 0.5, p.getZ(i)];
    const low = -y;
    p.setXYZ(i, x * (1 - 0.05 * low - 0.03 * (1 - low)), y - low * 0.28 * (0.5 + 0.5 * jag(x, z)) + (1 - low) * 0.05 * jag(z, x), z - (z > 0 ? low * 0.12 * (1 + jag(x * 2, y * 3)) : 0));
  }
  const g = box.toNonIndexed();
  box.dispose();
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position!.count * 3).fill(1), 3));
  return g;
}

export interface IceView {
  /** Takes piece `i` away and throws its shards into the air. `up` is how hard it was hit. */
  smash(i: number, up: number): void;
  /** Puts every piece back. */
  restore(): void;
  step(dt: number): void;
}

const SHARDS = 96;
/** Shards from one piece. */
const EACH = 14;
const FALL = 18;
/** Under water they slow down and float up to melt. */
const FLOAT = 3;
interface Shard { readonly p: THREE.Vector3; readonly v: THREE.Vector3; readonly turn: THREE.Euler; readonly spin: number; readonly size: number; readonly left: number }

/** Loose bits of ice, all in one draw call. */
function makeShards(parent: THREE.Object3D, material: THREE.Material, surface: number): { throwFrom(c: IceChunk, up: number): void; step(dt: number): void } {
  const g = new THREE.TetrahedronGeometry(1, 1);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position!.count * 3).fill(1), 3));
  const m = new THREE.InstancedMesh(g, material, SHARDS);
  m.frustumCulled = false;
  m.count = 0;
  m.setColorAt(0, new THREE.Color('#ffffff'));
  m.instanceColor!.array.fill(1);
  parent.add(m);
  const o = new THREE.Object3D();
  const any = (a: number): number => (Math.random() * 2 - 1) * a;
  let live: readonly Shard[] = [];
  return {
    throwFrom(c, up) {
      const more = Array.from({ length: EACH }, (): Shard => ({
        p: new THREE.Vector3(c.x + any(c.half), surface + any(0.3), any(1.4)), v: new THREE.Vector3(any(6), up * (0.35 + Math.random() * 0.75), any(2)),
        turn: new THREE.Euler(any(3), any(3), any(3)), spin: any(9), size: 0.12 + Math.random() ** 2 * 0.42, left: 1.3 + Math.random() * 0.9,
      }));
      live = [...live, ...more].slice(-SHARDS);
    },
    step(dt) {
      if (!live.length && !m.count) return;
      live = live.flatMap((s) => {
        if (s.left <= dt) return [];
        const wet = s.p.y < surface;
        const v = s.v.clone();
        v.y += (wet ? FLOAT : -FALL) * dt;
        if (wet) v.multiplyScalar(Math.exp(-dt * 3));
        return [{ ...s, v, p: s.p.clone().addScaledVector(v, dt), turn: new THREE.Euler(s.turn.x + s.spin * dt, s.turn.y, s.turn.z + s.spin * 0.7 * dt), left: s.left - dt }];
      });
      live.forEach((s, i) => {
        o.position.copy(s.p);
        o.rotation.copy(s.turn);
        o.scale.set(s.size, s.size * 0.7, s.size).multiplyScalar(Math.min(1, s.left * 2));
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.count = live.length;
      m.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Ice on the water. A few draw calls for a whole level: the pieces you can reach, the ice behind them, and loose shards. */
export function makeIce(parent: THREE.Object3D, chunks: readonly IceChunk[], surface: number, rock: Biome['rock']): IceView {
  const material = seaMaterial({ map: tex(rock.side), top: tex(rock.top), kind: 'rock', scale: 0.21, thin: 1.6, wet: 0.7, lid: true });
  const M = new THREE.Matrix4();
  const lay = (m: THREE.InstancedMesh, front: number, back: number): void =>
    chunks.forEach((c, i) => m.setMatrixAt(i, M.makeScale(c.half - SEAM, ICE_TOP + iceDepth(c.need), 1).setPosition(c.x, surface + ICE_TOP, (front + back) / 2)));
  const row = (front: number, back: number, shade: number): THREE.InstancedMesh => {
    const m = new THREE.InstancedMesh(slab(front - back), material, chunks.length);
    lay(m, front, back);
    chunks.forEach((c, i) => {
      // Thin ice is pale and lets light through, hard ice is deep blue.
      m.setColorAt(i, new THREE.Color('#ffffff').lerp(new THREE.Color('#7ba6ee'), Math.min(1, (c.need - 1) / 5)).multiplyScalar(shade));
    });
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    parent.add(m);
    return m;
  };
  const near = row(FRONT, SPLIT, 1);
  // Darker, so a hole in front of it is easy to see.
  row(SPLIT, BACK, 0.42);
  const shards = makeShards(parent, material, surface);
  return {
    step: shards.step,
    restore() {
      lay(near, FRONT, SPLIT);
      near.instanceMatrix.needsUpdate = true;
    },
    smash(i, up) {
      shards.throwFrom(chunks[i]!, up);
      near.setMatrixAt(i, M.makeScale(0, 0, 0));
      near.instanceMatrix.needsUpdate = true;
    },
  };
}

/** An icicle with small ones around its foot. Its root is at y = 0 and its point at -`ICICLE_LONG`. */
export function makeIcicle(parent: THREE.Object3D, x: number, y: number, rnd: () => number): THREE.Mesh {
  const parts = [[0, 0, 1, 0.42], ...Array.from({ length: 5 }, () => [(rnd() - 0.5) * 1.1, (rnd() - 0.5) * 0.9, 0.25 + rnd() * 0.35, 0.16 + rnd() * 0.12])] as [number, number, number, number][];
  const pos: number[] = [];
  const nor: number[] = [];
  for (const [px, pz, long, wide] of parts) {
    const tall = long * (ICICLE_LONG + 0.4);
    const cone = new THREE.ConeGeometry(wide, tall, 7, 4).rotateX(Math.PI);
    const p = cone.attributes.position!;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.05 * Math.sin(p.getY(i) * 6 + px * 9));
    cone.translate(px, 0.4 - tall / 2, pz);
    const flat = cone.toNonIndexed();
    flat.computeVertexNormals();
    pos.push(...flat.attributes.position!.array);
    nor.push(...flat.attributes.normal!.array);
    cone.dispose();
    flat.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const m = new THREE.Mesh(g, frozenGlass('#7fdcff', 0.8, 1, tex('ice')));
  m.position.set(x, y, 0);
  parent.add(m);
  return m;
}

/** Clear ice that catches the light at its edges. A picture on it makes it rough; hunters freeze in every chapter, so theirs has none. */
function frozenGlass(color: string, solid: number, lit = 0, rough?: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true, defines: rough ? { ROUGH: '' } : {}, uniforms: { ...shared, uC: { value: new THREE.Color(color) }, uSolid: { value: solid }, uLit: { value: lit }, uMap: { value: rough ?? null } },
    vertexShader: 'varying vec3 vN,vV,vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=position; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform vec3 uC; uniform sampler2D uMap; uniform float uSolid,uLit,uTime; varying vec3 vN,vV,vP; void main(){ vec3 n=normalize(vN); float r=pow(1.-abs(dot(n,vV)),2.);
      float vein=smoothstep(.05,0.,abs(sin(vP.x*2.6+vP.y*1.9+vP.z+sin(vP.y*5.+vP.x*2.)*.4)));
      vec3 c=uC*(.4+r*1.7+vein*.45+.3*n.y)+vec3(1.)*pow(max(dot(n,normalize(vec3(-.4,.7,.6))),0.),14.)*.9+uLit*uC*(.35+.9*smoothstep(-.4,-2.2,vP.y)*(.8+.2*sin(uTime*2.+vP.x)));
      #ifdef ROUGH
      c*=mix(vec3(1.),.3+texture2D(uMap,vec2(vP.x+vP.z*.7,vP.y*.55)*.55).rgb*2.1,.9);
      #endif
      gl_FragColor=vec4(c,mix(.3+r*.7+vein*.2,1.,uSolid));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}

/** The block of ice around a frozen hunter of size 1. Hidden until it is needed. */
export function makeShell(parent: THREE.Object3D): THREE.Mesh {
  const ball = new THREE.IcosahedronGeometry(1, 2);
  const p = ball.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const k = 1 + 0.09 * jag(p.getX(i) * 1.3 + p.getY(i), p.getZ(i) * 1.7);
    p.setXYZ(i, p.getX(i) * 2.15 * k, p.getY(i) * 1.15 * k, p.getZ(i) * 0.9 * k);
  }
  ball.computeVertexNormals();
  const m = new THREE.Mesh(ball, frozenGlass('#7fdcff', 0));
  m.visible = false;
  m.renderOrder = 2;
  parent.add(m);
  return m;
}
