import * as THREE from 'three';
import { makeFish, pose, PREY_COLORS, PREY_SKINS, type Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import { createPlace } from '../engine/place';
import type { Stage } from '../engine/stage';
import { makeGate, makePearl } from '../engine/things';
import type { LevelDef, Point } from '../levels/types';
import { isDone, isOpen, nextLevel, pearlsOf, type SaveData } from '../logic/save';
import { makePasserBy } from '../play/giant';
import { button, el, soundButton } from '../ui/dom';
import { pearlRow } from '../ui/panels';
import { ATLAS, DOOR, NODES } from './atlas';

export interface LevelMap {
  frame(real: number, t: number): void;
  dispose(): void;
}
export interface MapEvents { play(level: LevelDef): void; openAll(): void }
interface Node { readonly level: LevelDef; readonly at: Point; readonly tag: HTMLButtonElement; readonly lamp: Lamp; readonly state: 'done' | 'next' | 'open' | 'shut' }

const COLORS = { done: '#46d9ff', next: '#ffd98a', open: '#46d9ff', shut: '#6a6fb8' } as const;
/** Steps between one level's pearl and the next. */
const BEADS = 5;

function trail(parent: THREE.Object3D, lit: number): void {
  const geo = new THREE.SphereGeometry(0.09, 10, 8);
  NODES.slice(1).forEach((b, i) => {
    const a = NODES[i]!;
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
function makeExtras(parent: THREE.Object3D): Fish[] {
  return Array.from({ length: 14 }, (_, i) => {
    const skin = PREY_SKINS[i % 3]!;
    const f = makeFish(parent, 'prey', skin, 0.2 + (i % 4) * 0.07, PREY_COLORS[skin]);
    const near = NODES[i % NODES.length]!;
    f.root.position.set(near[0] + (i % 5) * 2 - 4, near[1] - 2.2 + (i % 3) * 1.6, -1.5 - (i % 3));
    f.speed = 0.7 + (i % 4) * 0.25;
    f.dir = i % 2 ? 1 : -1;
    return f;
  });
}

/** The way through the chapter: swim along the slope and tap a pearl to see its level. */
export function createLevelMap(stage: Stage, host: HTMLElement, levels: readonly LevelDef[], save: SaveData, allOpen: boolean, on: MapEvents): LevelMap {
  const place = createPlace(stage, ATLAS, 3);
  const ids = levels.map((l) => l.id);
  const next = nextLevel(save, ids);
  const ui = el('div', 'map');
  host.append(ui);
  const found = levels.reduce((n, l) => n + pearlsOf(save, l.id).length, 0);
  const total = levels.reduce((n, l) => n + l.pearls.length, 0);
  const head = el('div', 'maphead');
  head.append(el('h1', '', 'InkFish 2'), el('p', '', 'Chapter 1'), el('p', 'count', `Pearls ${found} of ${total}`));
  const panel = el('div', 'mapcard');
  ui.append(head, panel, soundButton('corner'));
  if (!allOpen) ui.append(button('test', 'Open all levels (for testing)', on.openAll));

  const nodes: Node[] = levels.map((level, i) => {
    const at = NODES[i]!;
    const state = isDone(save, level.id) ? 'done' : level.id === next ? 'next' : allOpen || isOpen(save, ids, level.id) ? 'open' : 'shut';
    const { lit } = makePearl(place.group, at[0], at[1], state === 'next' ? 0.95 : 0.78, COLORS[state]);
    lit.value = state === 'shut' ? 0.25 : 0.62;
    const lamp = place.lamp(at[0], at[1], 0.6, COLORS[state], state === 'shut' ? 0.7 : 3, state === 'shut' ? 1.5 : 3.2, { behind: 1.4, shine: 0.6 });
    const tag = button(`node ${state}`, String(level.number), () => choose(i));
    tag.setAttribute('aria-label', `Level ${level.number}, ${level.name}${state === 'shut' ? ', locked' : ''}`);
    ui.append(tag);
    return { level, at, tag, lamp, state };
  });
  trail(place.group, nodes.findIndex((n) => n.level.id === next));
  makeGate(place.group, DOOR[0], DOOR[1], 2.6, '#a58bff').open.value = 0.25;
  place.lamp(DOOR[0], DOOR[1], 0.5, '#a58bff', 1.6, 4, { shine: 0.35 });
  const door = el('div', 'door', 'Chapter 2, coming later');
  ui.append(door);

  let chosen = nodes.findIndex((n) => n.level.id === next);
  const you = makeFish(place.group, 'player', 'player', 0.62);
  const besides = ([x, y]: Point): THREE.Vector2 => new THREE.Vector2(x - 0.3, y + 1.75);
  const spot = besides(nodes[chosen]!.at);
  you.root.position.set(spot.x, spot.y, 0.4);
  const yours = place.lamp(spot.x, spot.y, 1.5, '#5fd8ff', 2.4, 2.2, { always: true, shine: 0.4, behind: 2.3 });
  const extras = makeExtras(place.group);
  const passBy = makePasserBy(place);

  let pan = nodes[chosen]!.at[0];
  let goTo = pan;
  function choose(i: number): void {
    chosen = i;
    goTo = nodes[i]!.at[0];
    show();
  }
  function show(): void {
    const { level, state } = nodes[chosen]!;
    nodes.forEach((n, i) => n.tag.classList.toggle('chosen', i === chosen));
    const go = button('main', state === 'shut' ? 'Locked' : 'Play', () => on.play(level));
    go.disabled = state === 'shut';
    const words = el('div', 'words');
    words.append(el('p', 'sub', `Level ${level.number}`), el('h2', '', level.name), el('p', 'brief', state === 'shut' ? `Finish level ${level.number - 1} to open this one.` : level.brief), pearlRow(pearlsOf(save, level.id), level.pearls.length));
    panel.replaceChildren(words, go);
  }
  show();

  // Drag, wheel or arrow keys move along the slope.
  const canvas = stage.renderer.domElement;
  const inside = (x: number): number => THREE.MathUtils.clamp(x, -3, DOOR[0] + 2);
  let held: number | null = null;
  const unitsPerPixel = (): number => (2 * stage.camera.position.z * Math.tan(Math.PI / 12)) / window.innerHeight;
  const down = (e: PointerEvent): void => void (held = e.clientX);
  const move = (e: PointerEvent): void => {
    if (held === null) return;
    goTo = pan = inside(pan - (e.clientX - held) * unitsPerPixel());
    held = e.clientX;
  };
  const up = (): void => void (held = null);
  const wheel = (e: WheelEvent): void => void (goTo = inside(goTo + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.02));
  const key = (e: KeyboardEvent): void => {
    const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (by) choose(THREE.MathUtils.clamp(chosen + by, 0, nodes.length - 1));
  };
  canvas.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  canvas.addEventListener('wheel', wheel, { passive: true });
  window.addEventListener('keydown', key);

  /** Height of the slope at a place along it. */
  const heightAt = (x: number): number => {
    const all = [...NODES, DOOR];
    const i = Math.max(1, all.findIndex(([nx]) => nx >= x));
    const [a, b] = [all[i - 1]!, all[i]!];
    return a[1] + (b[1] - a[1]) * THREE.MathUtils.clamp((x - a[0]) / (b[0] - a[0]), 0, 1);
  };
  const v = new THREE.Vector3();
  /** Keeps a label over its spot in the sea, and out from under the title. */
  const pin = (tag: HTMLElement, [x, y]: Point): void => {
    v.set(x, y, 0.2).project(stage.camera);
    const px = ((v.x + 1) / 2) * window.innerWidth;
    const py = ((1 - v.y) / 2) * window.innerHeight;
    const title = head.getBoundingClientRect();
    const off = Math.abs(v.x) > 1.15 || (px < title.right + 24 && py < title.bottom + 16);
    tag.style.visibility = off ? 'hidden' : 'visible';
    tag.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%)`;
  };

  let height = heightAt(pan);
  function swim(dt: number, t: number): void {
    const to = besides(nodes[chosen]!.at);
    const p = you.root.position;
    you.v.set((to.x - p.x) * 2.2, (to.y + Math.sin(t * 1.3) * 0.12 - p.y) * 2.2).clampLength(0, 17);
    if (Math.abs(you.v.x) > 0.4) you.dir = Math.sign(you.v.x);
    p.x += you.v.x * dt;
    p.y += you.v.y * dt;
    yours.p.set(p.x, p.y + 0.2, 1.5);
    pose(you, dt);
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
    frame(real, t) {
      pan += (goTo - pan) * Math.min(1, real * 4);
      height += (heightAt(pan) - height) * Math.min(1, real * 4);
      const tall = window.innerHeight > window.innerWidth;
      swim(real, t);
      passBy(real, t, height);
      const lit = place.field.daylight(pan, height);
      stage.look(pan, height - (tall ? 3.4 : 1.6), tall ? 62 : 31, Math.min(1, lit + 0.15));
      for (const n of nodes) {
        if (n.state === 'next') n.lamp.halo = 3.4 + Math.sin(t * 2.6) * 0.7;
        pin(n.tag, n.at);
      }
      pin(door, [DOOR[0], DOOR[1] + 3.6]);
      place.update(real, t, you.root.position.x, you.root.position.y);
    },
    dispose() {
      canvas.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      canvas.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', key);
      ui.remove();
      place.dispose();
    },
  };
}
