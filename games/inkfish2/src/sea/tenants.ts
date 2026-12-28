/** After the end of the story: a tiny coral grows on your back, and somebody has moved in. */
import * as THREE from 'three';
import { loadPictures, tex } from '../engine/assets';
import { makeFish, pose, type Fish } from '../engine/fish';
import { relief, type Place } from '../engine/place';
import { seaMaterial } from '../engine/sea';

const PICTURES = ['rosefan', 'rosefan_n', 'pearlcup', 'pearlcup_n'] as const;
/** Against your own size. */
const CORAL = [{ picture: 'rosefan', aspect: 1.3, tall: 0.55, at: [-0.15, 0.66, 0.02] }, { picture: 'pearlcup', aspect: 1.3, tall: 0.3, at: [0.28, 0.62, 0.12] }] as const;
const TENANT = 0.13;

export function makeTenants(place: Place, you: Fish): (dt: number, t: number) => void {
  const hold = new THREE.Group();
  const glow = { value: 1.2 };
  let fry: Fish | undefined;
  loadPictures(PICTURES).then(() => {
    for (const { picture, aspect, tall, at } of CORAL) {
      const mesh = new THREE.Mesh(relief(aspect, 0.3), seaMaterial({ map: tex(picture), normals: tex(`${picture}_n`), kind: 'relief', cut: true, wet: 0.3, glow }));
      mesh.scale.setScalar(tall);
      mesh.position.set(at[0], at[1], at[2]);
      hold.add(mesh);
    }
    you.inner.add(hold);
    fry = makeFish(place.group, 'prey', 'prey', TENANT);
  }).catch((err: unknown) => console.warn('[inkfish2] your tenants are missing', err));
  const spot = new THREE.Vector3();
  let was = 0;
  return (dt, t) => {
    if (!fry) return;
    // Round and round its new home.
    const a = t * 1.3;
    hold.getWorldPosition(spot);
    const x = Math.cos(a) * you.shown * 0.75;
    fry.dir = x > was ? 1 : -1;
    was = x;
    fry.size = fry.shown = Math.max(TENANT, TENANT * you.size * 0.8);
    fry.v.set(-Math.sin(a) * 1.2, 0);
    fry.root.position.set(spot.x + x, spot.y + you.shown * (0.95 + 0.12 * Math.sin(t * 2.1)), Math.sin(a) * you.shown * 0.45);
    fry.root.visible = you.root.visible;
    pose(fry, dt);
  };
}
