/** The sea that every level map is drawn in: you drag along its slope, fish swim about, and labels stay over their spots. */
import * as THREE from 'three';
import { makeFish, pose, PREY_COLORS, type Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import { createPlace, type Place } from '../engine/place';
import type { Stage } from '../engine/stage';
import type { Point } from '../levels/types';
import { makePasserBy } from '../play/giant';
import type { Atlas } from './atlas';
import { clearOf } from './clear';
import { slopeAt } from './slope';

/** A fish that keeps beside the chosen pearl. */
export interface Swimmer { readonly fish: Fish; readonly lamp: Lamp; /** Its place beside the pearl. */ offset: Point; /** 1 follows at once, less trails behind. */ readonly keen: number }
export interface SeaMap {
  readonly place: Place;
  /** Everybody who swims from pearl to pearl. */
  readonly swimmers: Set<Swimmer>;
  /** The camera and the swimmers go there. With `look` the camera goes to that x instead. */
  goTo(at: Point, look?: number): void;
  /** The spot in the sea under a point of the screen, once the camera has come to `look`. */
  under(px: number, py: number, look: number): Point;
  /** Keeps a label over its spot, and hides it under the title and the buttons. */
  pin(tag: HTMLElement, at: Point): void;
  frame(real: number, t: number, after: () => void): void;
  dispose(): void;
}

/** Steps between one level's pearl and the next. */
const BEADS = 5;
export function trail(parent: THREE.Object3D, nodes: readonly Point[], lit: number): void {
  const geo = new THREE.SphereGeometry(0.09, 10, 8);
  nodes.slice(1).forEach((b, i) => {
    const a = nodes[i]!;
    const on = i < lit;
    const beads = new THREE.InstancedMesh(geo.clone(), new THREE.MeshBasicMaterial({ color: on ? '#9ff2ff' : '#7d84e0' }), BEADS);
    const m = new THREE.Matrix4();
    for (let k = 0; k < BEADS; k++) {
      const s = (k + 1.6) / (BEADS + 2.2);
      beads.setMatrixAt(k, m.setPosition(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s + Math.sin(s * Math.PI) * 0.7, 0));
    }
    parent.add(beads);
  });
}

/** Small fish that only pass by. */
function makeExtras(place: Place, nodes: readonly Point[]): Fish[] {
  const { shape, skins } = place.biome.prey;
  return Array.from({ length: 14 }, (_, i) => {
    const skin = skins[i % 3]!;
    const f = makeFish(place.group, shape, skin, 0.2 + (i % 4) * 0.07, PREY_COLORS[skin]);
    const near = nodes[i % nodes.length]!;
    f.root.position.set(near[0] + (i % 5) * 2 - 4, near[1] - 2.2 + (i % 3) * 1.6, -1.5 - (i % 3));
    f.speed = 0.7 + (i % 4) * 0.25;
    f.dir = i % 2 ? 1 : -1;
    return f;
  });
}

/** How far the camera stands off, and how far under the pearls it looks. */
const eye = (): { far: number; drop: number } => (window.innerHeight > window.innerWidth ? { far: 62, drop: 3.4 } : { far: 31, drop: 1.6 });

/** `covers` are the words and buttons at the top that labels must not run into. With `between`, the chosen pearl stands clear of the title above and the card below. */
export function makeSeaMap(stage: Stage, atlas: Atlas, seed: number, start: Point, covers: readonly HTMLElement[], between?: { readonly head: HTMLElement; readonly floor: HTMLElement }): SeaMap {
  const { terrain, nodes, door, back } = atlas;
  const place = createPlace(stage, terrain, seed);
  const extras = makeExtras(place, nodes);
  const passBy = makePasserBy(place);
  const swimmers = new Set<Swimmer>();
  const way = [...(back ? [back] : []), ...nodes, door];
  let to = start;
  let pan = start[0];
  let goal = pan;
  let height = slopeAt(way, pan);

  // Drag or wheel moves along the slope.
  const canvas = stage.renderer.domElement;
  const inside = (x: number): number => THREE.MathUtils.clamp(x, back ? back[0] : -3, door[0] + 2);
  let held: number | null = null;
  const unitsPerPixel = (): number => (2 * stage.camera.position.z * Math.tan(Math.PI / 12)) / window.innerHeight;
  const down = (e: PointerEvent): void => void (held = e.clientX);
  const move = (e: PointerEvent): void => {
    if (held === null) return;
    goal = pan = inside(pan - (e.clientX - held) * unitsPerPixel());
    held = e.clientX;
  };
  const up = (): void => void (held = null);
  const wheel = (e: WheelEvent): void => void (goal = inside(goal + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.02));
  canvas.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  canvas.addEventListener('wheel', wheel, { passive: true });

  /** How far the camera moves over for that, in the sea. */
  function clear({ far, drop }: ReturnType<typeof eye>): Point {
    if (!between) return [0, 0];
    const unit = (2 * far * Math.tan(Math.PI / 12)) / window.innerHeight;
    const by = clearOf({ wide: window.innerWidth, high: window.innerHeight, head: between.head.getBoundingClientRect(), floor: between.floor.getBoundingClientRect().top }, window.innerHeight / 2 - drop / unit);
    return [by.x * unit, by.y * unit];
  }

  const v = new THREE.Vector3();
  function swim(dt: number, t: number): void {
    for (const { fish, lamp, offset, keen } of swimmers) {
      const p = fish.root.position;
      fish.v.set((to[0] + offset[0] - p.x) * 2.2 * keen, (to[1] + offset[1] + Math.sin(t * 1.3 + offset[0] * 2) * 0.12 - p.y) * 2.2 * keen).clampLength(0, 17);
      if (Math.abs(fish.v.x) > 0.4) fish.dir = Math.sign(fish.v.x);
      p.x += fish.v.x * dt;
      p.y += fish.v.y * dt;
      lamp.p.set(p.x, p.y + 0.2, 1.5);
      pose(fish, dt);
    }
    for (const f of extras) {
      const q = f.root.position;
      f.v.set(f.dir * f.speed, Math.sin(t * 0.7 + f.bob) * 0.3);
      q.x += f.v.x * dt;
      q.y += f.v.y * dt;
      if (place.field.solid(q.x + f.dir, q.y) < 0.6) f.dir *= -1;
      pose(f, dt);
    }
  }
  return {
    place, swimmers,
    goTo(at, look = at[0]) {
      to = at;
      goal = look;
    },
    under(px, py, look) {
      const { far, drop } = eye();
      const half = far * Math.tan(Math.PI / 12);
      return [look + ((px / window.innerWidth) * 2 - 1) * half * (window.innerWidth / window.innerHeight), slopeAt(way, look) - drop - ((py / window.innerHeight) * 2 - 1) * half];
    },
    pin(tag, [x, y]) {
      v.set(x, y, 0.2).project(stage.camera);
      const px = ((v.x + 1) / 2) * window.innerWidth;
      const py = ((1 - v.y) / 2) * window.innerHeight;
      const under = covers.some((c) => {
        const r = c.getBoundingClientRect();
        return px > r.left - 24 && px < r.right + 24 && py < r.bottom + 16;
      });
      tag.style.visibility = under || Math.abs(v.x) > 1.15 ? 'hidden' : 'visible';
      tag.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%)`;
    },
    frame(real, t, after) {
      pan += (goal - pan) * Math.min(1, real * 4);
      height += (slopeAt(way, pan) - height) * Math.min(1, real * 4);
      swim(real, t);
      passBy(real, t, height);
      const { far, drop } = eye();
      const [aside, down] = clear({ far, drop });
      stage.look(pan - aside, height - drop + down, far, Math.min(1, place.field.daylight(pan, height) + 0.15));
      after();
      place.update(real, t, to[0], to[1] + 1.75);
    },
    dispose() {
      canvas.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      canvas.removeEventListener('wheel', wheel);
      place.dispose();
    },
  };
}
