/** What floats around in a round with friends besides fish: power-up bubbles, golden pearls, blocks of ice and your own crown. */
import * as THREE from 'three';
import type { Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import { makeShell } from '../engine/ice';
import type { Place } from '../engine/place';
import { shared } from '../engine/sea';
import { makePearl } from '../engine/things';
import { setLamp } from '../play/world';
import { iconOf } from '../ui/cards';
import { el } from '../ui/dom';
import { boostOf, BOOSTS, type BoostId } from './boosts';
import type { Bubble, PearlAt } from './messages';

const GOLD = '#ffd98a';
const BUBBLE_WIDE = 2.3;

export interface Extras {
  bubbles(all: readonly Bubble[]): void;
  pearls(all: readonly PearlAt[]): void;
  readonly pearlsAt: readonly PearlAt[];
  readonly bubblesAt: readonly Bubble[];
  /** A block of ice around a fish, for this many seconds. */
  ice(f: Fish, seconds: number): void;
  step(dt: number, t: number): void;
  /** The crown over your own fish, once the camera has moved. */
  crown(camera: THREE.Camera, you: Fish | undefined): void;
  dispose(): void;
}
interface Floating { readonly mesh: THREE.Mesh; readonly lamp: Lamp; at: { readonly x: number; readonly y: number } | undefined }

function bubbleMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...shared, uC: { value: new THREE.Color() }, uIcon: { value: null } },
    vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uIcon; uniform vec3 uC; uniform float uTime; varying vec2 vU; void main(){
      float l=length(vU); if(l>1.) discard;
      float rim=smoothstep(.72,.95,l)*(1.-smoothstep(.96,1.,l));
      float glint=smoothstep(.2,.0,length(vU-vec2(-.42,.55)))*.8;
      vec4 i=texture2D(uIcon,clamp(vU*.68+.5,0.,1.)); i.a*=step(abs(vU.x),.73)*step(abs(vU.y),.73);
      vec3 c=mix(uC*.22,i.rgb*1.15,i.a)+uC*rim*(1.2+.3*sin(uTime*3.))+vec3(glint);
      gl_FragColor=vec4(c,max(max(.38*(1.-smoothstep(.95,1.,l)),i.a),max(rim,glint)));
      #include <colorspace_fragment>
    }`,
  });
}

export function makeExtras(place: Place, ui: HTMLElement): Extras {
  const icons = new Map<BoostId, THREE.Texture>(BOOSTS.map((b) => {
    const t = new THREE.TextureLoader().load(iconOf(b.id));
    t.colorSpace = THREE.SRGBColorSpace;
    return [b.id, t];
  }));
  const bubbles: Floating[] = [];
  const golden: Floating[] = [];
  let pearlsAt: readonly PearlAt[] = [];
  let bubblesAt: readonly Bubble[] = [];
  /** Lamps and meshes stay for the whole round and are used again. */
  function put(pool: Floating[], i: number, make: () => THREE.Mesh, at: Floating['at'], color: string, glow: readonly [number, number]): Floating {
    const f = pool[i] ?? { mesh: make(), lamp: place.lamp(0, 0, 0.8, color, 0, 0, { always: true, behind: 1.2, shine: 0.6 }), at: undefined };
    pool[i] = f;
    f.at = at;
    f.mesh.visible = at !== undefined;
    f.lamp.color.set(color);
    if (at) f.lamp.p.set(at.x, at.y, 0.8);
    setLamp(f.lamp, at ? glow[0] : 0, at ? glow[1] : 0);
    return f;
  }
  const makeBubble = (): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(BUBBLE_WIDE, BUBBLE_WIDE), bubbleMaterial());
    m.renderOrder = 3;
    place.group.add(m);
    return m;
  };
  const shells = new Map<Fish, { readonly mesh: THREE.Mesh; left: number }>();
  const mine = el('i', 'crown yours');
  mine.hidden = true;
  ui.append(mine);
  const v = new THREE.Vector3();
  return {
    get pearlsAt() {
      return pearlsAt;
    },
    get bubblesAt() {
      return bubblesAt;
    },
    bubbles(all) {
      bubblesAt = all;
      for (let i = 0; i < Math.max(all.length, bubbles.length); i++) {
        const b = all[i];
        const color = b ? boostOf(b.boost).color : '#ffffff';
        const { uniforms } = put(bubbles, i, makeBubble, b, color, [2.4, 2.6]).mesh.material as THREE.ShaderMaterial;
        if (!b) continue;
        uniforms['uC']!.value.set(color);
        uniforms['uIcon']!.value = icons.get(b.boost);
      }
    },
    pearls(all) {
      pearlsAt = all;
      for (let i = 0; i < Math.max(all.length, golden.length); i++) put(golden, i, () => makePearl(place.group, 0, 0, 0.42, GOLD).mesh, all[i], GOLD, [3.2, 3]);
    },
    ice(f, seconds) {
      const s = shells.get(f) ?? { mesh: makeShell(place.group), left: 0 };
      s.left = seconds;
      shells.set(f, s);
    },
    step(dt, t) {
      for (const f of golden) if (f.at) f.mesh.position.set(f.at.x, f.at.y + Math.sin(t * 2) * 0.12, 0);
      for (const f of bubbles) if (f.at) f.mesh.position.set(f.at.x, f.at.y + Math.sin(t * 1.6 + f.at.x) * 0.16, 0.7);
      for (const [f, s] of shells) {
        s.left -= dt;
        s.mesh.visible = s.left > 0 && f.root.visible;
        if (!s.mesh.visible) continue;
        s.mesh.position.copy(f.root.position);
        s.mesh.rotation.y = f.root.rotation.y;
        s.mesh.scale.setScalar(f.shown);
      }
    },
    crown(camera, you) {
      mine.hidden = !you;
      if (!you) return;
      const p = you.root.position;
      v.set(p.x, p.y + you.shown * 0.95 + 0.15, 0).project(camera);
      mine.style.transform = `translate(${((v.x + 1) / 2) * window.innerWidth}px, ${((1 - v.y) / 2) * window.innerHeight}px) translate(-50%, -100%)`;
    },
    dispose() {
      for (const t of icons.values()) t.dispose();
    },
  };
}
