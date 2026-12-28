/** Somebody of the story, solid from every side: made of round parts, with eyes that follow you. It turns round to whoever comes. */
import * as THREE from 'three';
import { tex } from '../../engine/assets';
import { seaMaterial, type Val } from '../../engine/sea';
import { coil, loft, mirrored, toBody, type Corners } from './loft';
import { FIGURES, type FigureName, type Part, type Shaped, type Swing } from './shapes';

/** Radians a second. */
const TURNS = 2.2;
/** The eyes look a little out of the picture as well, or you would only see their sides. */
const OUT = 3.2;
const BREATH = 0.014;

export interface Figure {
  readonly root: THREE.Group;
  /** `looksAt` is where you are; `side` is 1 to face right and -1 to face left. */
  step(dt: number, t: number, looksAt: THREE.Vector3, side: 1 | -1): void;
  dispose(): void;
}

function geometry({ at, uv, index }: Corners, [x, y, z]: readonly [number, number, number]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g.translate(-x, -y, -z);
}
/** A ball that wears the photo of one eye on its front. */
function eyeball(shape: Shaped, eye: NonNullable<Part['eye']>): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(eye.size / shape.high, 18, 14);
  const p = g.attributes.normal!;
  const uv = g.attributes.uv!;
  const [cx, cy, half] = eye.photo;
  const [left, top, wide, high] = shape.box;
  for (let i = 0; i < uv.count; i++) {
    const k = p.getZ(i) >= 0 ? 0.92 : 0.92 / Math.max(0.01, Math.hypot(p.getX(i), p.getY(i)));
    uv.setXY(i, (cx + p.getX(i) * k * half - left) / wide, 1 - (eye.layer + (cy - p.getY(i) * k * half - top) / high) / shape.layers);
  }
  return g;
}

export function makeFigure(name: FigureName, glow: Val<number>): Figure {
  const shape: Shaped = FIGURES[name];
  const skin = seaMaterial({ map: tex(`fig_${name}`), normals: tex(`fig_${name}_n`), kind: 'body', wet: 0.45, near: 0.7, glow });
  const root = new THREE.Group();
  const moving: { readonly hold: THREE.Group; readonly swing: Swing; readonly axis: THREE.Vector3 }[] = [];
  const eyes: THREE.Mesh[] = [];
  for (const part of shape.parts) {
    const one = part.coil ? coil(shape, part.coil, part.layer) : loft(shape, part.rings!, part.layer, part);
    const joint = part.joint ? toBody(shape, part.joint) : ([0, 0, 0] as const);
    for (const side of part.pair ? ([1, -1] as const) : ([1] as const)) {
      const hold = new THREE.Group();
      hold.position.set(joint[0], joint[1], joint[2] * side);
      const mesh = new THREE.Mesh(geometry(side > 0 ? one : mirrored(one), [joint[0], joint[1], joint[2] * side]), skin);
      mesh.castShadow = mesh.receiveShadow = true;
      hold.add(mesh);
      root.add(hold);
      if (part.swing) moving.push({ hold, swing: { ...part.swing, from: (part.swing.from ?? 0) + (side > 0 ? 0 : 0.9) }, axis: new THREE.Vector3(part.swing.round[0] * side, part.swing.round[1] * side, part.swing.round[2]).normalize() });
      if (!part.eye) continue;
      const at = toBody(shape, part.eye.at);
      const ball = eyeball(shape, part.eye);
      for (const s of part.pair ? [side] : [1, -1]) {
        const eye = new THREE.Mesh(ball, skin);
        eye.position.set(at[0] - joint[0], at[1] - joint[1], at[2] * s - joint[2] * side);
        hold.add(eye);
        eyes.push(eye);
      }
    }
  }
  const facing = (side: 1 | -1): number => (side > 0 ? -shape.turn : shape.turn - Math.PI);
  let yaw = facing(shape.oneSided ? 1 : -1);
  root.rotation.y = yaw;
  const look = new THREE.Vector3();
  return {
    root,
    step(dt, t, looksAt, side) {
      const to = facing(side) - yaw;
      yaw += Math.sign(to) * Math.min(Math.abs(to), TURNS * dt * Math.min(1, 0.15 + Math.abs(to) * 1.5));
      root.rotation.y = yaw + Math.sin(t * 0.6) * 0.07;
      const breath = Math.sin(t * 1.4) * BREATH;
      root.scale.set(1 - breath, 1 + breath, 1 - breath);
      for (const { hold, swing, axis } of moving) hold.quaternion.setFromAxisAngle(axis, Math.sin(t * swing.pace + (swing.from ?? 0)) * swing.by);
      look.set(looksAt.x, looksAt.y, looksAt.z + OUT);
      for (const eye of eyes) eye.lookAt(look);
    },
    dispose() {
      root.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
      skin.dispose();
    },
  };
}
