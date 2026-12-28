/** Brings the open sea a piece at a time: what lies ahead is shaped in a worker and put up over several frames, what lies far behind is dropped. */
import * as THREE from 'three';
import { hasBiome, loadBiome, loadPictures, tex } from '../engine/assets';
import { wallGardens } from './wallGarden';
import { HALLS, insideOf } from './warmHalls';
import { biomeOf, picturesOf, type Biome, type BiomeName } from '../engine/biomes';
import { makeJellies, makeShafts, type Lamp } from '../engine/glow';
import { disposeGroup, paint, placeJellies, plantLedges, seeded, shaftsFor, type Place, type Streamed } from '../engine/place';
import type { Stage } from '../engine/stage';
import { rockMaterials, rockMesh } from '../engine/terrain';
import { readRock } from '../levels/distance';
import { fieldOver } from '../levels/field';
import type { Terrain } from '../levels/types';
import { crop, PIECE, pieceAt, pieceBox, pieceCount, type PieceShape } from './piece';
import { BORDERS, MIX, REGIONS, regionAt, shareOf } from './openSea';
import { makeShaper } from './shaper';

/** Pieces this near are fetched, and dropped again only much farther off, so nobody can make them come and go. */
export const FETCH = 60;
export const DROP = 100;
/** You may only swim where the sea stands this far to each side: more than any screen shows. */
const STANDS = 24;

interface Piece {
  readonly i: number;
  readonly group: THREE.Group;
  readonly lamps: Lamp[];
  rock?: THREE.Group;
  solid?: (x: number, y: number) => number;
  jellies?: (t: number) => void;
  /** What is still to be put up, one thing a frame. */
  todo: (() => void)[];
  done: boolean;
}

export interface SeaStream extends Streamed {
  /** All that can be seen from here is there. */
  stands(x: number): boolean;
  /** Puts up everything around a place at once, before the game begins. */
  settle(x: number): Promise<void>;
  /** For the bots: which pieces are in memory. */
  readonly here: readonly number[];
}

/** The last region is so roomy that its plants have to be bigger, or nobody sees them. */
const TALL = 2;
export function makeSeaStream(stage: Stage, sea: Terrain, opened: readonly number[]): SeaStream {
  const { world } = sea;
  const shaper = makeShaper(sea);
  const pieces = new Map<number, Piece>();
  const open = [...opened];
  // Where no piece stands yet the formula answers, with only the rock near that piece: the whole sea would be slow.
  const formulas = new Map<number, (x: number, y: number) => number>();
  const formula = (i: number): ((x: number, y: number) => number) => {
    const known = formulas.get(i);
    if (known) return known;
    const box = pieceBox(sea, i);
    const made = fieldOver(crop({ ...sea, secrets: [] }, box.left, box.right), (outline) => outline).solid;
    formulas.set(i, made);
    return made;
  };
  const field = fieldOver(sea, () => (x, y) => {
    const i = pieceAt(world, x);
    return (pieces.get(i)?.solid ?? formula(i))(x, y);
  });
  let place: Place | undefined;
  let lights: Lamp[] = [];
  let over = false;
  let at = 0;
  /** Biomes whose pictures lie on the graphics chip. */
  const shown = new Set<BiomeName>();

  const range = (x: number, reach: number): number[] => {
    const [a, b] = [pieceAt(world, x - reach), pieceAt(world, x + reach)];
    return Array.from({ length: b - a + 1 }, (_, k) => a + k).sort((p, q) => Math.abs(middle(p) - x) - Math.abs(middle(q) - x));
  };
  const middle = (i: number): number => (pieceBox(sea, i).left + pieceBox(sea, i).right) / 2;
  const biomeAt = (i: number): BiomeName => regionAt(middle(i)).biome;

  /** The border this piece lies at, if any. */
  const borderAt = (i: number): number => {
    const box = pieceBox(sea, i);
    return BORDERS.findIndex((x) => x > box.left - MIX && x < box.right + MIX);
  };
  /** Whose rock and plants it shows: near a border those of both regions. */
  const biomesAt = (i: number): readonly BiomeName[] => {
    const n = borderAt(i);
    return n < 0 ? [biomeAt(i)] : [REGIONS[n]!.biome, REGIONS[n + 1]!.biome];
  };
  function rockTasks(shape: PieceShape, i: number, into: THREE.Group): (() => void)[] {
    const [first, next] = biomesAt(i).map((name) => biomeOf(name).rock);
    const [front, back] = rockMaterials(first!, next && { rock: next, at: BORDERS[borderAt(i)]!, over: MIX }, biomesAt(i).includes('heart'));
    return [...shape.front.map((a) => [a, front, true] as const), ...shape.back.map((a) => [a, back, false] as const)].map(([a, material, casts]) => () => void into.add(rockMesh(a, material, casts)));
  }
  /** The pictures of a new region go to the graphics chip one a frame. All at once would stop the picture for a moment. */
  function pictureTasks(name: BiomeName): (() => void)[] {
    if (shown.has(name)) return [];
    shown.add(name);
    return picturesOf(name).map((n) => () => stage.renderer.initTexture(tex(n)));
  }
  /** Always the same for one spot, so a ledge gets the plants of one region or of the other. */
  const chance = (x: number, y: number): number => {
    const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  function lifeTasks(p: Piece, biome: Biome): (() => void)[] {
    const box = pieceBox(sea, p.i);
    // The same seed each time: what you left is what you come back to.
    const view: Place = Object.create(place!, {
      group: { value: p.group }, biome: { value: biome }, rnd: { value: seeded(p.i * 7919 + 101) },
      terrain: { value: { ...sea, world: { ...world, left: box.left, right: box.right } } },
      lamp: { value: (...a: Parameters<Place['lamp']>) => {
        const l = place!.lamp(...a);
        p.lamps.push(l);
        return l;
      } },
    }) as Place;
    const [half, quarter] = [(box.left + box.right) / 2, (box.right - box.left) / 4];
    const edges = [box.left + (p.i ? 0 : 3), half - quarter, half, half + quarter, box.right - (p.i === pieceCount(world) - 1 ? 3 : 0)];
    const n = borderAt(p.i);
    const both = n < 0 ? [{ view, fits: undefined }] : [0, 1].map((k) => ({
      view: Object.create(view, { biome: { value: biomeOf(REGIONS[n + k]!.biome) } }) as Place,
      fits: (x: number, y: number): boolean => chance(x, y) < shareOf(n + 1, x) === (k === 1),
    }));
    return [
      ...edges.slice(1).flatMap((right, k) => both.flatMap(inHalls).map((b) => () => void plantLedges(b.view, { left: edges[k]!, right, bottom: world.bottom, top: world.top }, b.fits, b.view.biome.name === 'heart' || b.hall ? TALL : 1))),
      ...(biomesAt(p.i).includes('heart') ? wallGardens(view, box.left, box.right) : []),
      () => makeShafts(p.group, shaftsFor(view)),
      () => void (p.jellies = makeJellies(p.group, placeJellies(view))),
    ];
  }

  /** Each hall of the Warm Deep has the plants of the sea it remembers. */
  function inHalls(b: { readonly view: Place; readonly fits: ((x: number, y: number) => boolean) | undefined }): { readonly view: Place; readonly fits: ((x: number, y: number) => boolean) | undefined; readonly hall?: true }[] {
    if (b.view.biome.name !== 'heart') return [b];
    const { left, right } = b.view.terrain.world;
    const halls = HALLS.filter((h) => h.at[0] + h.half[0] > left && h.at[0] - h.half[0] < right);
    const plain = (x: number, y: number): boolean => (b.fits?.(x, y) ?? true) && !halls.some((h) => insideOf(h, [x, y]) > 0);
    return [{ view: b.view, fits: plain }, ...halls.map((h) => ({ view: Object.create(b.view, { biome: { value: biomeOf(h.key) } }) as Place, fits: (x: number, y: number): boolean => insideOf(h, [x, y]) > 0, hall: true as const }))];
  }
  const hallPlants = (i: number): string[] => {
    const box = pieceBox(sea, i);
    return HALLS.filter((h) => h.at[0] + h.half[0] > box.left && h.at[0] - h.half[0] < box.right).flatMap((h) => biomeOf(h.key).plants.flatMap((n) => [n, `${n}_n`]));
  };

  async function fetch(i: number): Promise<void> {
    const p: Piece = { i, group: new THREE.Group(), lamps: [], todo: [], done: false };
    pieces.set(i, p);
    const name = biomeAt(i);
    try {
      const [shape] = await Promise.all([shaper.ask(i, open), ...biomesAt(i).map(loadBiome), loadPictures(hallPlants(i))]);
      if (over || pieces.get(i) !== p) return;
      const biome = biomeOf(name);
      p.solid = readRock(shape.grid);
      p.rock = new THREE.Group();
      p.group.add(p.rock);
      place!.group.add(p.group);
      p.todo = [...biomesAt(i).flatMap(pictureTasks), ...rockTasks(shape, i, p.rock), ...lifeTasks(p, biome), () => {
        p.done = true;
        // The map learns of rooms that were open from the start.
        if (open.length) place!.onDig?.(middle(i), PIECE / 2);
      }];
    } catch (err) {
      // Its pictures did not come. The next look asks again.
      console.warn('[inkfish2] a piece of the sea is missing', err);
      if (pieces.get(i) === p) setTimeout(() => pieces.get(i) === p && pieces.delete(i), 2000);
    }
  }
  function drop(p: Piece): void {
    pieces.delete(p.i);
    disposeGroup(p.group);
    const gone = new Set(p.lamps);
    lights.splice(0, lights.length, ...lights.filter((l) => !gone.has(l)));
    const kept = new Set([...pieces.values()].flatMap((q) => biomesAt(q.i)));
    for (const name of biomesAt(p.i)) {
      // Something of that region is still there. Else its pictures leave the graphics chip and go back up when you return. Your own fish stays.
      if (kept.has(name) || !shown.delete(name)) continue;
      for (const n of picturesOf(name)) if (!n.startsWith('player')) tex(n).dispose();
    }
  }
  function look(x: number): void {
    for (const i of range(x, FETCH)) if (!pieces.has(i)) void fetch(i);
    for (const p of [...pieces.values()]) {
      const box = pieceBox(sea, p.i);
      if (box.right < x - DROP || box.left > x + DROP) drop(p);
    }
  }
  /** Puts up one thing, the nearest first. False when nothing waits. */
  function work(x: number): boolean {
    const next = range(x, DROP).map((i) => pieces.get(i)).find((p) => p?.todo.length);
    next?.todo.shift()!();
    return next !== undefined;
  }
  function tint(x: number): void {
    const n = REGIONS.findIndex((r) => x < r.to + MIX);
    const here = REGIONS[n < 0 ? REGIONS.length - 1 : n]!;
    const next = REGIONS[n + 1];
    // Its pictures are still on their way: the water keeps its old colours until they are here.
    if (!hasBiome(here.biome)) return;
    if (!next || x < here.to - MIX || !shown.has(next.biome)) return paint(biomeOf(here.biome));
    paint(biomeOf(here.biome), biomeOf(next.biome), shareOf(n + 1, x));
  }
  const stands = (x: number): boolean => range(x, STANDS).every((i) => pieces.get(i)?.done);

  return {
    field, stands,
    get biome() {
      return biomeOf(regionAt(at).biome);
    },
    get here() {
      return [...pieces.keys()].sort((a, b) => a - b);
    },
    fill(p, lamps) {
      place = p;
      lights = lamps;
    },
    step(_dt, t, x) {
      at = x;
      look(x);
      work(x);
      tint(x);
      for (const p of pieces.values()) p.jellies?.(t);
    },
    async settle(x) {
      at = x;
      look(x);
      while (!over && !stands(x)) {
        if (!work(x)) await new Promise((next) => setTimeout(next, 16));
      }
    },
    open(secret) {
      open.push(secret);
      const s = sea.secrets![secret]!;
      const xs = (s.caves ?? []).flatMap((c) => c.path.flatMap(([x]) => [x - c.r - 3, x + c.r + 3]));
      for (let i = pieceAt(world, Math.min(...xs)); i <= pieceAt(world, Math.max(...xs)); i++) {
        const p = pieces.get(i);
        if (!p) continue;
        void shaper.ask(i, open).then((shape) => {
          if (over || pieces.get(i) !== p || !place) return;
          const rock = new THREE.Group();
          for (const put of rockTasks(shape, i, rock)) put();
          if (p.rock) disposeGroup(p.rock);
          p.rock = rock;
          p.group.add(rock);
          p.solid = readRock(shape.grid);
          place.holes++;
          place.onDig?.((Math.min(...xs) + Math.max(...xs)) / 2, 8);
        });
      }
    },
    dispose() {
      over = true;
      shaper.dispose();
    },
  };
}
