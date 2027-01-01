import * as THREE from 'three';
import { makeFish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import type { Stage } from '../engine/stage';
import { makeSeep, makePearl } from '../engine/things';
import { CHAPTERS, LEVELS, type Chapter } from '../levels/chapters';
import type { LevelDef, Point } from '../levels/types';
import { isDone, isOpen, nextLevel, pearlsOf, type SaveData } from '../logic/save';
import { button, el } from '../ui/dom';
import { soundKey } from '../ui/soundPanel';
import { pearlRow } from '../ui/panels';
import { atlasOf } from './atlas';
import { makeSeaMap, trail } from './seaMap';
import { mapSwitch } from './mapSwitch';
import { seaCard, type SeaDoor } from './seaCard';

export interface LevelMap {
  frame(real: number, t: number): void;
  dispose(): void;
}
/** A level for friends to look forward to: its picture and what it wins. */
export interface Teaser { readonly name: string; readonly picture: HTMLElement; readonly prize?: string }
export interface MapEvents { play(level: LevelDef): void; go(chapter: Chapter): void; /** Over to the levels and maps for friends. */ friends(): void; exit(): void;
  /** Out into the open sea. Absent where it can neither be played nor bought. */
  readonly sea?: SeaDoor;
  /** Shows what the full game holds. Absent for owners, and where nothing may be sold. */
  offer?(): void;
  /** Loads the paid chapters again, for an owner. */
  retry?(): void;
  /** Keeps the progress in an account. Absent when there is nothing to keep yet. */
  signIn?(): void;
  /** Buttons that mute single friends, while you are in a room. */
  readonly mutes?: HTMLElement }
interface Node { readonly level: LevelDef; readonly at: Point; readonly tag: HTMLButtonElement; readonly lamp: Lamp; readonly state: 'done' | 'next' | 'open' | 'shut' }

const COLORS = { done: '#46d9ff', next: '#ffd98a', open: '#46d9ff', shut: '#6a6fb8' } as const;
/** The way through the chapter: swim along the slope and tap a pearl to see its level. */
export function createLevelMap(stage: Stage, host: HTMLElement, chapter: Chapter, save: SaveData, allOpen: boolean, teaser: Teaser | undefined, on: MapEvents): LevelMap {
  const { levels } = chapter;
  const atlas = atlasOf(chapter.number, levels.length);
  const { nodes: NODES, door: DOOR, back: BACK } = atlas;
  const ids = LEVELS.map((l) => l.id);
  const next = nextLevel(save, ids);
  const ui = el('div', 'map');
  host.append(ui);
  const found = levels.reduce((n, l) => n + pearlsOf(save, l.id).length, 0);
  const total = levels.reduce((n, l) => n + l.pearls.length, 0);
  const head = el('div', 'maphead');
  const name = el('h1', '', 'InkFish 2');
  name.append(el('small', '', ' Glowing Sea'));
  head.append(name, el('p', '', `Chapter ${chapter.number}: ${chapter.name}`), el('p', 'count', `Pearls ${found} of ${total}`), mapSwitch('alone', on));
  const cards = el('div', 'mapcards');
  if (on.sea) cards.append(seaCard(on.sea));
  if (teaser) {
    const b = button('teaser', '', on.friends);
    const words = el('span', 'words');
    words.append(el('small', '', 'Only with a friend'), el('b', '', teaser.name), ...(teaser.prize ? [el('small', 'prize', teaser.prize)] : []));
    b.append(teaser.picture, words);
    cards.append(b);
  }
  if (cards.childElementCount) head.append(cards);
  const panel = el('div', 'mapcard');
  const side = el('div', 'mapside');
  // What you hear, and beside it your microphone while you are in a room.
  const keys = el('div', 'keys');
  keys.append(soundKey({ story: on.sea?.locked === false, ...(on.mutes ? { mutes: on.mutes } : {}) }));
  const corner = el('div', 'corner');
  corner.append(keys, button('', 'Exit', on.exit));
  side.append(corner);
  if (on.signIn) side.append(button('', 'Sign in to save', on.signIn));
  ui.append(head, panel, side);
  const at = levels.findIndex((l) => l.id === next);
  const everything = levels.every((l) => isDone(save, l.id));
  let chosen = at >= 0 ? at : everything ? levels.length - 1 : 0;
  const sea = makeSeaMap(stage, atlas, 2 + chapter.number, NODES[chosen]!, [head, side], { head, floor: panel });
  const { place, pin } = sea;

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
  trail(place.group, NODES, at < 0 && everything ? nodes.length : at);

  /** A gate of light with a label. It leads to another chapter once that one is open. */
  function gate([x, y]: Point, go: (() => void) | undefined, open: boolean, text: string): (() => void) {
    const color = open ? '#ffd98a' : '#a58bff';
    makeSeep(place.group, x, y, 2.6, color).open.value = open ? 0.5 : 0.25;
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

  const you = makeFish(place.group, place.biome.player, place.biome.player, 0.62);
  const [x0, y0] = NODES[chosen]!;
  you.root.position.set(x0 - 0.3, y0 + 1.75, 0.4);
  sea.swimmers.add({ fish: you, offset: [-0.3, 1.75], keen: 1, lamp: place.lamp(x0, y0, 1.5, place.biome.aura, 2.4, 2.2, { always: true, shine: 0.4, behind: 2.3 }) });

  function choose(i: number): void {
    chosen = i;
    sea.goTo(nodes[i]!.at);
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

  const key = (e: KeyboardEvent): void => {
    const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    // On a slider the arrow keys belong to the slider.
    if (by && !(e.target instanceof HTMLInputElement)) choose(THREE.MathUtils.clamp(chosen + by, 0, nodes.length - 1));
  };
  window.addEventListener('keydown', key);

  return {
    frame: (real, t) => sea.frame(real, t, () => {
      for (const n of nodes) {
        if (n.state === 'next') n.lamp.halo = 3.4 + Math.sin(t * 2.6) * 0.7;
        pin(n.tag, n.at);
      }
      pinDoor();
      pinBack?.();
    }),
    dispose() {
      window.removeEventListener('keydown', key);
      ui.remove();
      sea.dispose();
    },
  };
}
