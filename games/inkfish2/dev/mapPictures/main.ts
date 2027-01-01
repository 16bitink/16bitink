/**
 * Photographs a whole map in the game's own sea, for the map picker. Used by dev/bots/mapPictures.mjs.
 * The camera stands far away, so nothing leans, and the picture is made of small pieces: rock is lit by the eight nearest lamps and by a sun that covers only what is near.
 */
import * as THREE from 'three';
import { HUNTS } from '../../src/coop/hunts';
import { COOP_LEVELS } from '../../src/coop/levels';
import { loadAssets, loadBiome } from '../../src/engine/assets';
import { createPlace } from '../../src/engine/place';
import { createStage } from '../../src/engine/stage';
import { ASPECT, MAPS, type PartyMap } from '../../src/party/maps';

const FAR = 420;
const PIECE = 4;
const PIECE_PX = 96;
/** A little sky over the water, and none of the plain rock at the sides. */
const TOP = 11.5;
const SIDE = 1.5;
/** Below 1 brightens the dark, so caves show in a small picture. */
const GAMMA = 0.72;

const stage = createStage(document.getElementById('app')!);
const { camera, renderer, scene } = stage;

function shoot(map: PartyMap): string {
  const place = createPlace(stage, map, 41);
  const wide = map.world.right - map.world.left - SIDE * 2;
  // Never deeper than the sea itself: under it there is only an empty blue strip.
  const high = Math.min(wide / ASPECT[map.size], TOP - map.world.bottom);
  const [cx, cy] = [(map.world.left + map.world.right) / 2, TOP - high / 2];
  const [nx, ny] = [Math.ceil(wide / PIECE), Math.ceil(high / PIECE)];
  const out = document.createElement('canvas');
  [out.width, out.height] = [Math.round((wide / PIECE) * PIECE_PX), Math.round((high / PIECE) * PIECE_PX)];
  const g = out.getContext('2d')!;
  renderer.setPixelRatio(1);
  renderer.setSize(PIECE_PX, PIECE_PX, false);
  camera.far = FAR + 120;
  camera.near = FAR - 60;
  camera.aspect = 1;
  camera.fov = (Math.atan(PIECE / 2 / FAR) * 360) / Math.PI;
  const backdrop = scene.children.find((o) => o instanceof THREE.Mesh && (o.geometry as THREE.PlaneGeometry).parameters?.width === 96)!;
  // Drifting specks follow the camera in the game; from here they would be a small cloud in the middle.
  place.group.traverse((o) => { if (o instanceof THREE.Points) o.visible = false; });
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const [x, y] = [cx - wide / 2 + (i + 0.5) * PIECE, TOP - (j + 0.5) * PIECE];
      stage.look(x, y, 14, 1);
      place.update(0, 5, x, y);
      camera.position.set(cx, cy, FAR);
      camera.rotation.set(0, 0, 0);
      // A piece of the one big view, so far things stay where they are from piece to piece.
      camera.setViewOffset(PIECE_PX, PIECE_PX, ((x - cx) / PIECE) * PIECE_PX, ((cy - y) / PIECE) * PIECE_PX, PIECE_PX, PIECE_PX);
      camera.updateMatrixWorld();
      backdrop.position.set(cx, cy, -34);
      backdrop.scale.setScalar(Math.max((wide * 1.12) / 96, (high * 1.12) / 54));
      renderer.render(scene, camera);
      g.drawImage(renderer.domElement, i * PIECE_PX, j * PIECE_PX);
    }
  }
  place.dispose();
  const picture = g.getImageData(0, 0, out.width, out.height);
  picture.data.forEach((v, i) => { if (i % 4 < 3) picture.data[i] = 255 * (v / 255) ** GAMMA; });
  g.putImageData(picture, 0, 0);
  return out.toDataURL('image/png');
}
const ALL: readonly PartyMap[] = [...MAPS, ...HUNTS, ...COOP_LEVELS];
const ready = loadAssets().then(() => Promise.all((['forest', 'ice', 'city'] as const).map(loadBiome)));
Object.assign(window, { mapPictures: { ready, ids: ALL.map((m) => m.id), shoot: (id: string) => shoot(ALL.find((m) => m.id === id)!) } });
