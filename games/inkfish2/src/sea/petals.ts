/** A door of the Warm Deep: petals of rose stone, hinged all round the passage. They fold back into the rock when a wave opens them. */
import * as THREE from 'three';
import { tex } from '../engine/assets';
import { seaMaterial, type Val } from '../engine/sea';

const COUNT = 7;
const ACROSS = 8;
const ALONG = 12;
/** Radians from shut to open: past straight back, so nothing stands in the way. */
const FOLDS = 1.75;
/** Before the fish while shut, so they cover the whole passage. */
const DEPTH = -0.35;
const RIM = 0.17;

/** One petal, from its hinge at 0 to its tip along -y, a little hollow like a spoon. */
function petal(r: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1, ACROSS, ALONG);
  const p = g.attributes.position!;
  const wide = Math.sin(Math.PI / COUNT) * r * 1.32;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [p.getX(i) * 2, 0.5 - p.getY(i)];
    const half = wide * Math.pow(Math.max(0, 1 - v), 0.72) * (1 + 0.35 * Math.sin(v * Math.PI));
    p.setXYZ(i, u * half, -v * r * 1.04, (1 - u * u) * 0.5 + Math.sin(v * Math.PI) * 0.7 - u * 0.22);
  }
  g.computeVertexNormals();
  return g;
}

/** The golden edge of a petal, as on the heart itself. */
function rim(shape: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = shape.attributes.position!;
  const spot = (across: number, along: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(p, along * (ACROSS + 1) + across);
  const down = Array.from({ length: ALONG + 1 }, (_, i) => spot(0, i));
  const up = Array.from({ length: ALONG }, (_, i) => spot(ACROSS, ALONG - 1 - i));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...down, ...up], false, 'centripetal'), 60, RIM, 6);
}

export interface Petals { /** 0 shut, 1 folded away. */ fold(k: number): void; readonly glow: Val<number> }
export function makePetals(parent: THREE.Object3D, r: number): Petals {
  const glow = { value: 1 };
  const skin = seaMaterial({ map: tex('quartz'), top: tex('quartz'), kind: 'solid', scale: 0.13, wet: 0.7, tint: '#ffd9d2', glow });
  skin.side = THREE.DoubleSide;
  const gold = seaMaterial({ map: tex('quartz'), kind: 'solid', wet: 0.9, tint: '#ffb03a', glow: { value: 2 } });
  const shape = petal(r);
  const edge = rim(shape);
  const hinges = Array.from({ length: COUNT }, (_, i) => {
    const turn = new THREE.Group();
    turn.rotation.z = (i / COUNT) * Math.PI * 2;
    const hinge = new THREE.Group();
    hinge.position.set(0, r, DEPTH);
    const mesh = new THREE.Mesh(shape, skin);
    mesh.castShadow = mesh.receiveShadow = true;
    hinge.add(mesh, new THREE.Mesh(edge, gold));
    turn.add(hinge);
    parent.add(turn);
    return hinge;
  });
  return {
    glow,
    fold(k) {
      const e = k * k * (3 - 2 * k);
      hinges.forEach((h, i) => (h.rotation.x = e * (FOLDS + (i % 2) * 0.12)));
    },
  };
}
