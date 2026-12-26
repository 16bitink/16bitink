/**
 * A real mouth for close-ups. The game's own lining is a few flat sheets, made for a small fish seen from the side.
 * This is one closed cave: it starts exactly on both lips, follows the jaws as they open, and narrows into a throat.
 */
import * as THREE from 'three';
import { shape } from '../../src/engine/assets';
import type { Fish } from '../../src/engine/fish';
import { cutMouth, type Cut, type MouthId } from '../../src/engine/jaw';
import { CELLS, OUTPUT } from './stone';

const AROUND = 96;
const DEEP = 40;
const { smoothstep, lerp } = THREE.MathUtils;

interface MawLook {
  /** How far behind the hinge the throat ends, and how wide it is there, for size 1. */
  readonly back: number;
  readonly throat: number;
  /** The rim is tucked this far under the skin of the lips, so no light shows between them, and this share of the head's width wide, so it stays inside a narrow chin. */
  readonly tuck: number;
  readonly wide: number;
  /** Sets `c` from: `vD` 0 at the lips to 1 in the throat, `vP` the place, `face` 1 where the wall looks at the lens. */
  readonly paint: string;
  /** The flat fin sheet runs through the head. Its part ahead of the hinge and below this height is taken out. */
  readonly clearBelow: number;
  /** Leaves the sheet in the lower jaw, where it gives a small chin its depth from the side. */
  readonly keepChin?: boolean;
}
export const STONE_MAW: MawLook = {
  back: 0.75, throat: 0.29, tuck: 0.022, wide: 0.985, clearBelow: 9,
  paint: `vec2 big=cells(vP*vec3(4.6,5.,5.)), fine=cells(vP*21.); float pulse=.75+.25*sin(uT*7.+vD*6.), lit=smoothstep(0.,.45,vD);
    vec3 stone=mix(vec3(.007,.006,.010),vec3(.050,.030,.030),fine.x)*(.3+1.2*face);
    c=stone*mix(1.2,.4,vD)+vec3(.85,.085,.004)*smoothstep(.085,0.,big.y)*pulse*(.22+.78*lit)+vec3(.9,.35,.03)*smoothstep(.03,0.,big.y)*lit*.5;
    c+=vec3(.30,.030,.002)*exp(-big.y*7.)*(.10+.55*lit);
    c*=1.-.92*smoothstep(.70,1.,vD);`,
};
export const FLESH_MAW: MawLook = {
  back: 0.42, throat: 0.13, tuck: 0.006, wide: 0.88, clearBelow: 0.05, keepChin: true,
  paint: `float in1=vD+.42*pow(1.-abs(sin(vA)),1.3), fold=.5+.5*sin(vD*46.+sin(vA*3.)*1.2); vec3 flesh=mix(vec3(.60,.07,.27),vec3(.16,.006,.09),smoothstep(.02,.26,in1));
    c=flesh*(.35+.8*face)*(.8+.2*fold); c=mix(c,vec3(.012,0.,.018),smoothstep(.16,.46,in1));
    c+=vec3(.75,.22,.42)*exp(-vD*60.)*.5;`,
};
export const EMBER_MAW: MawLook = {
  back: 0.5, throat: 0.14, tuck: 0.006, wide: 0.9, clearBelow: 0.05,
  paint: `float fold=.5+.5*sin(vD*40.+sin(vA*3.)); c=mix(vec3(.20,.030,.014),vec3(.06,.006,.004),smoothstep(0.,.3,vD))*(.4+.8*face)*(.8+.2*fold);
    c=mix(c,vec3(.85,.12,.008),smoothstep(.3,.8,vD)*.7);`,
};

type Line = Cut['line'];
/** The same turn as the skin right at the lips (`turn` in src/engine/jaw.ts), so the edges stay together. */
function turnAt(line: Line, x: number, upper: boolean): number {
  const [dx, dy] = [x - line.hinge.x, line.at(x) - line.hinge.y];
  const a = Math.abs(Math.atan2(line.dir.x * dy - line.dir.y * dx, line.dir.x * dx + line.dir.y * dy));
  return upper ? line.lift * (1 - smoothstep(a, 0.35, 1.5)) : line.drop * (1 - smoothstep(a, 0.5, 2.1));
}

/** Half the head's width along the lips, from the skin's own cut. */
function widthAlong({ widths }: Cut): { readonly at: (x: number) => number; readonly tip: number } {
  const list = [...widths].sort((a, b) => a[0] - b[0]);
  const at = (x: number): number => {
    const i = list.findIndex(([wx]) => wx >= x);
    if (i <= 0) return list[i === 0 ? 0 : list.length - 1]![1];
    const [[x0, w0], [x1, w1]] = [list[i - 1]!, list[i]!];
    return x1 - x0 < 1e-6 ? w1 : lerp(w0, w1, (x - x0) / (x1 - x0));
  };
  return { at, tip: list[list.length - 1]![0] };
}

function caveGeometry(cut: Cut, { back, throat, tuck, wide }: MawLook): THREE.BufferGeometry {
  const { line } = cut;
  const { hinge } = line;
  const width = widthAlong(cut);
  const [pos, jaw, depth, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (let j = 0; j <= DEEP; j++) {
    const v = j / DEEP;
    for (let i = 0; i <= AROUND; i++) {
      // Once round the lips: 0 is one corner of the mouth, a quarter the nose, a half the other corner, then back along the lower lip.
      const a = (i / AROUND) * Math.PI * 2;
      const upper = i <= AROUND / 2;
      const ahead = Math.abs(Math.sin(a));
      const x = lerp(hinge.x, width.tip, ahead);
      // The sides follow the lips, and the front closes across the nose.
      const z = (ahead > 0.999 ? 0 : 1) * Math.sign(Math.cos(a)) * width.at(x) * Math.min(1, Math.abs(Math.cos(a)) * 6);
      const ease = v * v * (3 - 2 * v);
      const inX = lerp(x - tuck * 0.6 * ahead, hinge.x - back, v);
      const inY = lerp(line.at(x) + (upper ? tuck : -tuck) * Math.min(1, ahead * 8), hinge.y + 0.06 + Math.sin(a) * throat, ease);
      const inZ = lerp(z * wide, Math.cos(a) * throat, ease);
      const close = v > 0.94 ? 1 - (v - 0.94) / 0.06 : 1;
      pos.push(inX, lerp(hinge.y + 0.06, inY, close), inZ * close);
      jaw.push(turnAt(line, x, upper) * (1 - smoothstep(v, 0, 0.85)));
      depth.push(v, a);
      if (i < AROUND && j < DEEP) {
        const o = j * (AROUND + 1) + i;
        idx.push(o, o + 1, o + AROUND + 1, o + 1, o + AROUND + 2, o + AROUND + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aJaw', new THREE.Float32BufferAttribute(jaw, 1));
  g.setAttribute('aD', new THREE.Float32BufferAttribute(depth, 2));
  g.setIndex(idx);
  return g;
}

/** Takes the fin sheet out of the head: from the front it hangs in the mouth like a curtain. */
function clearHead(fins: THREE.BufferGeometry, line: Line, { back, throat, clearBelow: below, keepChin }: MawLook): THREE.BufferGeometry {
  const p = fins.attributes.position!;
  const chin = (k: number): boolean => keepChin === true && p.getX(k) > line.hinge.x && p.getY(k) <= line.at(p.getX(k)) + 1e-4;
  const keep: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    const inHead = [i, i + 1, i + 2].some((k) => p.getX(k) > line.hinge.x - 0.1 && p.getY(k) < below);
    const inThroat = [i, i + 1, i + 2].some((k) => p.getX(k) > line.hinge.x - back - 0.1 && Math.abs(p.getY(k) - line.hinge.y - 0.06) < throat + 0.06);
    if ([i, i + 1, i + 2].every(chin) || (!inHead && !inThroat)) keep.push(i, i + 1, i + 2);
  }
  const g = fins.clone();
  g.setIndex(keep);
  return g;
}

/** Swaps the fish's mouth lining. `time` moves the glow. */
export function giveMaw(fish: Fish, kind: MouthId, look: MawLook, time: { value: number }): void {
  const [, fins, inside] = fish.inner.children as THREE.Mesh[];
  if (!fins || !inside) throw new Error(`The ${kind} is built differently now: look at makeFish in src/engine/fish.ts`);
  const cut = cutMouth(shape(kind), kind);
  fins.geometry = clearHead(fins.geometry, cut.line, look);
  inside.removeFromParent();
  const cave = new THREE.Mesh(caveGeometry(cut, look), new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uGape: fish.gape, uHinge: { value: cut.line.hinge }, uT: time },
    vertexShader: `attribute float aJaw; attribute vec2 aD; uniform float uGape; uniform vec2 uHinge; varying float vD,vA; varying vec3 vP,vV; void main(){ vD=aD.x; vA=aD.y; vec3 q=position; float a=aJaw*uGape, c=cos(a), s=sin(a);
      q.xy=uHinge+mat2(c,s,-s,c)*(q.xy-uHinge)*(1.+.4*abs(a)); vP=q; vec4 mv=modelViewMatrix*vec4(q,1.); vV=mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uT; varying float vD,vA; varying vec3 vP,vV; ${CELLS}
      void main(){ vec3 n=normalize(cross(dFdx(vV),dFdy(vV))); float face=abs(dot(n,normalize(vV))); vec3 c=vec3(0.); ${look.paint} gl_FragColor=vec4(c,1.);${OUTPUT}}`,
  }));
  fish.inner.add(cave);
}
