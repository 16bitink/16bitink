/** Somebody of the story on the seabed. Comes to life when you are near, turns to you, keeps its eyes on you, and uses what you brought. */
import * as THREE from 'three';
import { loadPictures } from '../engine/assets';
import { bodyBetween, type Body } from '../logic/bodies';
import type { Place } from '../engine/place';
import type { Point } from '../levels/types';
import { setLamp } from '../play/world';
import { makeFigure, type Figure } from './figures/figure';
import { GRIPS, makeHolding, type Holding } from './figures/holding';
import { FIGURES, type FigureName, type Shaped } from './figures/shapes';
import type { Missing } from './tale';

const NEAR = 58;
const DEPTH = -0.9;
const SINKS = 0.05;
/** So much of a turn a second, from -1 to 1. */
const FLIPS = 1.6;

export interface Look { readonly foot: Point; readonly tall: number; readonly light: string; /** What it will hold. */ readonly holds: Missing['key'] }
export interface Standing {
  /** `has` when it holds its thing; `use` from 0 to 1 while it plays. */
  step(you: THREE.Vector3, dt: number, t: number, has: boolean, use: number): void;
  /** Where its thing belongs, in the sea. */
  spot(): THREE.Vector3;
  /** Its body, for those who swim against it. None while it is not there. */
  solid(): readonly Body[];
  /** How tall one unit of its thing is there. */
  readonly size: number;
  tick(): void;
}
export function makeStanding(place: Place, name: FigureName, { foot: [x, y], tall, light, holds }: Look): Standing {
  const names = [`fig_${name}`, `fig_${name}_n`, `fig_item_${holds}`, `fig_item_${holds}_n`];
  const { floats = 0, firm = [], foot, high }: Shaped = FIGURES[name];
  /** A place on its photo, in the sea. */
  const inSea = (px: number, py: number): Point => [x + ((px - foot[0]) / high) * tall * faces, root.position.y + ((foot[1] - py) / high) * tall];
  const glow = { value: 0.8 };
  const shine = { value: 1 };
  const lamp = place.lamp(x, y + tall * 0.5, 0.9, light, 0, 0, { shine: 0.45, behind: 3 });
  const root = new THREE.Group();
  root.scale.setScalar(tall);
  const spot = new THREE.Vector3(x, y + tall, DEPTH);
  let figure: Figure | undefined;
  let holding: Holding | undefined;
  let asked = false;
  let side: 1 | -1 = -1;
  /** Follows `side`, so its body turns round with it and does not jump. */
  let faces = -1;
  function fetch(): void {
    asked = true;
    loadPictures(names).then(() => {
      figure = makeFigure(name, glow);
      holding = makeHolding(holds, shine);
      figure.root.add(holding.root);
      root.add(figure.root);
      place.group.add(root);
    }).catch((err: unknown) => {
      asked = false;
      console.warn('[inkfish2] somebody of the story is missing', err);
    });
  }
  return {
    size: tall * GRIPS[holds].size,
    solid: () => (figure && root.visible ? firm.map(([ax, ay, bx, by, half]) => bodyBetween(inSea(ax, ay), inSea(bx, by), (half / high) * tall)) : []),
    spot: () => holding?.root.getWorldPosition(spot) ?? spot,
    tick: () => holding?.tick(),
    step(you, dt, t, has, use) {
      const shows = Math.abs(you.x - x) < NEAR;
      if (shows && !asked) fetch();
      root.visible = shows;
      const pulse = 0.8 + 0.25 * Math.sin(t * 1.3);
      setLamp(lamp, shows ? 2.2 + pulse + use * 2.5 : 0, shows ? tall * (0.75 + use * 0.3) : 0);
      if (!figure || !holding || !shows) return;
      glow.value = pulse;
      if (Math.abs(you.x - x) > tall * 0.5) side = you.x > x ? 1 : -1;
      faces += Math.sign(side - faces) * Math.min(Math.abs(side - faces), dt * FLIPS);
      root.position.set(x, y + tall * (floats - SINKS + (floats ? Math.sin(t * 0.9) * 0.035 : 0)), DEPTH);
      figure.step(dt, t, you, side);
      holding.root.visible = has;
      shine.value = 1 + 0.25 * Math.sin(t * 2) + use * (1 + Math.sin(t * 9) * 0.5);
      holding.step(dt, t, use, figure.root.rotation.y);
    },
  };
}
