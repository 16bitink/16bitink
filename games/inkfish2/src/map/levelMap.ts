import * as THREE from 'three';
import { makeFish, pose, PREY_COLORS, type Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import { createPlace, type Place } from '../engine/place';
import type { Stage } from '../engine/stage';
import { makeGate, makePearl } from '../engine/things';
import { CHAPTERS, LEVELS, type Chapter } from '../levels/chapters';
import type { LevelDef, Point } from '../levels/types';
import { isDone, isOpen, nextLevel, pearlsOf, type SaveData } from '../logic/save';
import { makePasserBy } from '../play/giant';
import { button, el, soundButton } from '../ui/dom';
import { pearlRow } from '../ui/panels';
import { atlasOf } from './atlas';

export interface LevelMap {
  frame(real: number, t: number): void;
  dispose(): void;
}
export interface MapEvents { play(level: LevelDef): void; go(chapter: Chapter): void; friends(): void; exit(): void;
  /** Shows what the full game holds. Absent for owners, and where nothing may be sold. */
  offer?(): void;
  /** Loads the paid chapters again, for an owner. */
  retry?(): void;
  /** Keeps the progress in an account. Absent when there is nothing to keep yet. */
  signIn?(): void }
interface Node { readonly level: LevelDef; readonly at: Point; readonly tag: HTMLButtonElement; readonly lamp: Lamp; readonly state: 'done' | 'next' | 'open' | 'shut' }

const COLORS = { done: '#46d9ff', next: '#ffd98a', open: '#46d9ff', shut: '#6a6fb8' } as const;
/** Steps between one level's pearl and the next. */
const BEADS = 5;

function trail(parent: THREE.Object3D, nodes: readonly Point[], lit: number): void {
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

/** The way through the chapter: swim along the slope and tap a pearl to see its level. */
export function createLevelMap(stage: Stage, host: HTMLElement, chapter: Chapter, save: SaveData, allOpen: boolean, on: MapEvents): LevelMap {
  const { levels } = chapter;
  const { terrain, nodes: NODES, door: DOOR, back: BACK } = atlasOf(chapter.number, levels.length);
  const place = createPlace(stage, terrain, 2 + chapter.number);
  const ids = LEVELS.map((l) => l.id);
  const next = nextLevel(save, ids);
  const ui = el('div', 'map');
  host.append(ui);
  const found = levels.reduce((n, l) => n + pearlsOf(save, l.id).length, 0);
  const total = levels.reduce((n, l) => n + l.pearls.length, 0);
  const head = el('div', 'maphead');
  const name = el('h1', '', 'InkFish 2');
  name.append(el('small', '', ' Glowing Sea'));
  head.append(name, el('p', '', `Chapter ${chapter.number}: ${chapter.name}`), el('p', 'count', `Pearls ${found} of ${total}`));
  const panel = el('div', 'mapcard');
  const side = el('div', 'mapside');
  side.append(soundButton('corner'), button('withfriends', 'Play with friends', on.friends));
  if (on.signIn) side.append(button('', 'Sign in to save', on.signIn));
  side.append(button('', 'Exit', on.exit));
  ui.append(head, panel, side);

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
  const here = nodes.findIndex((n) => n.level.id === next);
  const allDone = nodes.every((n) => n.state === 'done');
  trail(place.group, NODES, here < 0 && allDone ? nodes.length : here);

  /** A gate of light with a label. It leads to another chapter once that one is open. */
  function gate([x, y]: Point, go: (() => void) | undefined, open: boolean, text: string): (() => void) {
    const color = open ? '#ffd98a' : '#a58bff';
    makeGate(place.group, x, y, 2.6, color).open.value = open ? 0.5 : 0.25;
    place.lamp(x, y, 0.5, color, open ? 3 : 1.6, 4, { shine: 0.35 });
    const tag = go ? button('door go', text, go) : el('div', 'door', text);
    ui.append(tag);
    return () => pin(tag, [x, y + (go ? 0 : 3.6)]);
  }
  const before = CHAPTERS[chapter.number - 2];
  const after = CHAPTERS[chapter.number];
  const missing = after !== undefined && !after.levels.length;
  const afterOpen = after !== undefined && !missing && (allOpen || isOpen(save, ids, after.levels[0]!.id) || isDone(save, after.levels[0]!.id));
  const title = after ? `Chapter ${after.number}: ${after.name}` : '';
  const pinDoor = !after ? gate(DOOR, undefined, false, 'More chapters are coming')
    : missing ? gate(DOOR, on.offer ?? on.retry, false, on.offer || on.retry ? title : 'The end of the reef')
      : gate(DOOR, afterOpen ? () => on.go(after) : undefined, afterOpen, afterOpen ? title : `Finish level ${levels[levels.length - 1]!.number} to open chapter ${after.number}`);
  const pinBack = BACK && before ? gate(BACK, () => on.go(before), true, `Back to chapter ${before.number}`) : undefined;

  let chosen = here >= 0 ? here : allDone ? nodes.length - 1 : 0;
  const you = makeFish(place.group, place.biome.player, place.biome.player, 0.62);
  const besides = ([x, y]: Point): THREE.Vector2 => new THREE.Vector2(x - 0.3, y + 1.75);
  const spot = besides(nodes[chosen]!.at);
  you.root.position.set(spot.x, spot.y, 0.4);
  const yours = place.lamp(spot.x, spot.y, 1.5, place.biome.aura, 2.4, 2.2, { always: true, shine: 0.4, behind: 2.3 });
  const extras = makeExtras(place, NODES);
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
  const inside = (x: number): number => THREE.MathUtils.clamp(x, BACK ? BACK[0] : -3, DOOR[0] + 2);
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
    const all = [...(BACK ? [BACK] : []), ...NODES, DOOR];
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
    const menu = side.getBoundingClientRect();
    const off = Math.abs(v.x) > 1.15 || (px < title.right + 24 && py < title.bottom + 16) || (px > menu.left - 24 && py < menu.bottom + 16);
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
      pinDoor();
      pinBack?.();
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
