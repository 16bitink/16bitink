/** The map for friends. In the hunts and the puzzles the crew swims from pearl to pearl. The maps for a round have no order, so they lie side by side on a board and the crew waits under it. */
import * as THREE from 'three';
import { HUNTS } from '../coop/hunts';
import { TEAM_CHAPTER, TEAM_CHAPTERS, teamChapterOf } from '../coop/levels';
import { dyed, hasBiome, loadBiome } from '../engine/assets';
import { makeFish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import type { Stage } from '../engine/stage';
import { makePearl } from '../engine/things';
import type { Point } from '../levels/types';
import { teamAtlasOf } from '../map/atlas';
import { mapSwitch } from '../map/mapSwitch';
import { makeSeaMap, trail, type Swimmer } from '../map/seaMap';
import { setLamp } from '../play/world';
import { button, el } from '../ui/dom';
import { soundKey } from '../ui/soundPanel';
import type { Voice } from './voice';
import { makeCrewPanel, type CrewPanelEvents } from './crewPanel';
import type { CrewView } from './crewView';
import { makeMapBoard } from './mapBoard';
import type { PlayerCard } from './messages';
import { modeOf, type ModeId } from './modes';
import { fishOf, paintOf, skinOf } from './rules';

export interface CrewMap { update(v: CrewView): void; frame(real: number, t: number): void; dispose(): void }
export interface CrewMapEvents extends CrewPanelEvents { pick(id: string): void; /** Over to the levels for you alone. */ alone(): void; exit(): void }

const COLORS = { done: '#46d9ff', next: '#ffd98a', open: '#46d9ff', shut: '#6a6fb8' } as const;
/** Where each of the crew keeps beside the chosen pearl. You are the first. */
const PLACES: readonly Point[] = [[-0.3, 1.8], [3, 2.3], [-3, 2.4], [3.3, 0.3], [-3.3, 0.3], [0.4, 3.3]];
/** The same under the board, where it is wide and low. */
const ROW: readonly Point[] = [[0, 0], [2.4, 0.4], [-2.4, 0.4], [4.8, -0.1], [-4.8, -0.1], [1.2, 1.3]];
const SIZE = 0.58;
/** A level for friends is a pair of pearls, one for each of two: nothing in the levels alone looks like it. */
const TWINS = [{ x: -0.62, color: '#46ffe8' }, { x: 0.62, color: '#ff7fd0' }] as const;
/** Hunts and puzzles are pearls along a way. Maps lie on a board. */
const trailIn = (mode: ModeId): boolean => modeOf(mode).team === true;
const huntsIn = (mode: ModeId): boolean => modeOf(mode).hunts === true;
/** The page of the hunts. The puzzles have one for each chapter, from 1. */
const HUNT_PAGE = 0;
interface Crew { readonly look: string; readonly by: Swimmer; readonly tag: HTMLElement }

/** One chapter of it, or the hunts. `turn` goes to another one. */
function createPage(stage: Stage, host: HTMLElement, first: CrewView, voice: Pick<Voice, 'key' | 'mutes'>, on: CrewMapEvents, chapter: number, turn: (chapter: number) => void): CrewMap {
  const hunts = chapter === HUNT_PAGE;
  const LONG = hunts ? HUNTS.length : TEAM_CHAPTER;
  const atlas = teamAtlasOf(Math.max(1, chapter), LONG);
  const stopsOf = (v: CrewView): CrewView['stops'] => (trailIn(v.mode) && !hunts ? v.stops.filter((s) => teamChapterOf(s.number ?? 1) === chapter) : v.stops);
  const ui = el('div', 'map crewmap');
  host.append(ui);
  const head = el('div', 'maphead');
  const name = el('h1', '', 'InkFish 2');
  name.append(el('small', '', ' Glowing Sea'));
  const about = el('p', 'about');
  head.append(name, about, mapSwitch('friends', on));
  const side = el('div', 'mapside');
  // What you hear, and beside it whether the others hear you.
  const keys = el('div', 'keys');
  keys.append(soundKey({ mutes: voice.mutes }));
  const corner = el('div', 'corner');
  corner.append(keys, button('', 'Exit', on.exit));
  side.append(corner);
  const panel = makeCrewPanel(ui, on);
  const labels = el('div', 'labels');
  const board = makeMapBoard(on.pick);
  ui.append(labels, board.root, head, side, panel.root);
  /** Which pearl is chosen here, or -1 when it lies in another chapter. */
  const indexOf = (v: CrewView): number => stopsOf(v).findIndex((s) => s.id === v.chosen);
  /** The crew waits at the way to the chapter it has chosen. */
  const placeOf = (v: CrewView): Point => atlas.nodes[indexOf(v)] ?? (teamChapterOf(v.stops.find((s) => s.id === v.chosen)?.number ?? 1) < chapter ? atlas.nodes[0]! : atlas.nodes[LONG - 1]!);
  const sea = makeSeaMap(stage, atlas, 12, trailIn(first.mode) ? placeOf(first) : atlas.nodes[0]!, [head, side]);
  const { place } = sea;
  const pearls = atlas.nodes.map(([x, y]) => ({ twins: TWINS.map((o) => makePearl(place.group, x + o.x, y, 0.74, o.color)), lamp: place.lamp(x, y, 0.6, COLORS.open, 0, 0, { behind: 1.4, shine: 0.6 }) }));
  const beads = new THREE.Group();
  const long = trailIn(first.mode) ? stopsOf(first).length : LONG;
  trail(beads, atlas.nodes.slice(0, long), long);
  place.group.add(beads);
  const next = hunts ? undefined : TEAM_CHAPTERS[chapter];
  const more = next ? button('door go', `Chapter ${chapter + 1}: ${next.name}`, () => turn(chapter + 1)) : el('div', 'door', hunts ? 'More hunts are coming' : long < LONG ? 'More levels are coming' : 'More chapters are coming');
  labels.append(more);
  const back = !hunts && atlas.back && button('door go', `Chapter ${chapter - 1}: ${TEAM_CHAPTERS[chapter - 2]!.name}`, () => turn(chapter - 1));
  if (back) labels.append(back);

  let view = first;
  let tags: HTMLButtonElement[] = [];
  let shown = '';
  const crew = new Map<number, Crew>();
  /** Lamps cannot be taken out of a place again, so those of who left are used for the next. */
  const spare: Lamp[] = [];
  let gone = false;

  function leave(id: number, c: Crew): void {
    sea.swimmers.delete(c.by);
    c.by.fish.root.removeFromParent();
    // Its shapes are shared with every other fish; its paint is its own.
    c.by.fish.root.traverse((o) => {
      if (o instanceof THREE.Mesh) for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
    });
    setLamp(c.by.lamp, 0, 0);
    spare.push(c.by.lamp);
    c.tag.remove();
    crew.delete(id);
  }
  function come(p: PlayerCard, look: string, offset: Point, from: THREE.Vector3 | undefined): void {
    const { shape } = fishOf(p.fish);
    const color = paintOf(p.color);
    const fish = makeFish(place.group, shape, dyed(shape, skinOf(p.color)), SIZE, color);
    const [x, y] = spot();
    // Somebody new swims in from the side.
    if (from) fish.root.position.copy(from);
    else fish.root.position.set(x + (p.id === view.you ? offset[0] : offset[0] < 0 ? -16 : 16), y + offset[1], 0.3);
    const lamp = spare.pop() ?? place.lamp(x, y, 1.5, color, 0, 0, { always: true, shine: 0.4, behind: 2.3 });
    lamp.color.set(color);
    setLamp(lamp, 2.3, 2.1);
    const by: Swimmer = { fish, lamp, offset, keen: p.id === view.you ? 1 : 0.75 };
    sea.swimmers.add(by);
    const tag = el('div', 'nametag', p.id === view.you ? '' : p.name);
    tag.style.color = color;
    labels.append(tag);
    crew.set(p.id, { look, by, tag });
  }
  const isTeam = (): boolean => trailIn(view.mode);
  /** The middle of the lagoon, where the camera rests while there is a board. */
  const rest = atlas.nodes[Math.floor(LONG / 2)]![0];
  /** Where the crew is now. */
  function spot(): Point {
    if (isTeam()) return placeOf(view);
    const { x, y } = board.free();
    return sea.under(x, y, rest);
  }
  function settle(): void {
    if (!isTeam()) board.lay(head, side, panel.root);
    sea.goTo(spot(), isTeam() ? undefined : rest);
  }
  function gather(): void {
    const places = isTeam() ? PLACES : ROW;
    for (const [id, c] of crew) if (!view.players.some((p) => p.id === id)) leave(id, c);
    const others = view.players.filter((p) => p.id !== view.you);
    for (const p of view.players) {
      const { biome } = fishOf(p.fish);
      if (!hasBiome(biome)) {
        loadBiome(biome).then(() => !gone && gather()).catch((err: unknown) => console.warn('[inkfish2] a fish cannot be shown', err));
        continue;
      }
      const offset = places[p.id === view.you ? 0 : others.indexOf(p) + 1] ?? places[0]!;
      const look = `${p.fish} ${p.color} ${p.name}`;
      const had = crew.get(p.id);
      if (had?.look === look) {
        had.by.offset = offset;
        continue;
      }
      const from = had?.by.fish.root.position.clone();
      if (had) leave(p.id, had);
      come(p, look, offset, from);
      if (from) place.burst(from.x, from.y, paintOf(p.color), 40, 4, 1);
    }
  }
  function paintStops(): void {
    const team = isTeam();
    board.update(team ? undefined : view);
    about.textContent = hunts ? 'Hunt together' : team ? `Puzzles, chapter ${chapter}: ${TEAM_CHAPTERS[chapter - 1]!.name}` : 'Friends against each other';
    beads.visible = team;
    more.hidden = !team;
    if (back) back.hidden = !team;
    const stops = stopsOf(view);
    const now = JSON.stringify([team, view.leads, stops.map((s) => [s.id, s.state])]);
    if (now !== shown) {
      shown = now;
      tags.forEach((b) => b.remove());
      tags = (team ? stops : []).map((s) => {
        const b = button(`node ${s.state} pair`, String(s.number), () => on.pick(s.id));
        b.append(el('b', '', s.name));
        b.setAttribute('aria-label', `${hunts ? 'Hunt' : 'Level'} ${s.number}, ${s.name}${s.state === 'shut' ? ', locked' : ''}`);
        // The host picks; the others only look.
        b.disabled = !view.leads;
        labels.append(b);
        return b;
      });
    }
    pearls.forEach(({ twins, lamp }, i) => {
      const s = team ? stops[i] : undefined;
      const color = COLORS[s?.state ?? 'shut'];
      twins.forEach(({ mesh, lit }, k) => {
        mesh.visible = s !== undefined;
        ((mesh.material as THREE.ShaderMaterial).uniforms['uC']!.value as THREE.Color).set(s?.state === 'shut' ? COLORS.shut : TWINS[k]!.color);
        lit.value = s?.state === 'shut' ? 0.25 : 0.62;
      });
      lamp.color.set(color);
      setLamp(lamp, !s ? 0 : s.state === 'shut' ? 0.7 : 3, !s ? 0 : s.state === 'shut' ? 1.5 : 3.2);
    });
    tags.forEach((b, i) => {
      const on = stops[i]?.id === view.chosen;
      b.classList.toggle('chosen', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }
  function update(v: CrewView): void {
    view = v;
    // The same microphone button serves in the round and at your own levels, so it is fetched back.
    if (v.code && voice.key.parentElement !== keys) keys.append(voice.key);
    if (!v.code && voice.key.parentElement === keys) voice.key.remove();
    panel.update(v);
    paintStops();
    settle();
    gather();
  }
  // The panel grows and shrinks with what it says, and a phone may be turned.
  const sizes = new ResizeObserver(() => settle());
  const key = (e: KeyboardEvent): void => {
    const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!by || !view.leads || e.target instanceof HTMLInputElement) return;
    const to = view.stops[view.stops.findIndex((s) => s.id === view.chosen) + by];
    if (to) on.pick(to.id);
  };
  window.addEventListener('keydown', key);
  update(first);
  for (const e of [ui.ownerDocument.documentElement, head, side, panel.root]) sizes.observe(e);
  return {
    update,
    frame: (real, t) => sea.frame(real, t, () => {
      tags.forEach((b, i) => sea.pin(b, atlas.nodes[i]!));
      sea.pin(more, atlas.door);
      if (back) sea.pin(back, atlas.back!);
      for (const { by, tag } of crew.values()) sea.pin(tag, [by.fish.root.position.x, by.fish.root.position.y + SIZE + 0.45]);
    }),
    dispose() {
      gone = true;
      sizes.disconnect();
      window.removeEventListener('keydown', key);
      ui.remove();
      sea.dispose();
    },
  };
}

/** The map for friends, a page for each chapter. It opens at the chosen level and follows it. */
export function createCrewMap(stage: Stage, host: HTMLElement, first: CrewView, voice: Pick<Voice, 'key' | 'mutes'>, on: CrewMapEvents): CrewMap {
  const pageOf = (v: CrewView): number => (huntsIn(v.mode) ? HUNT_PAGE : trailIn(v.mode) ? teamChapterOf(v.stops.find((s) => s.id === v.chosen)?.number ?? 1) : 1);
  const biomeOf = (n: number) => TEAM_CHAPTERS[Math.max(1, n) - 1]!.biome;
  let view = first;
  let wanted = pageOf(first);
  let shown = wanted === HUNT_PAGE || hasBiome(biomeOf(wanted)) ? wanted : 1;
  let gone = false;
  let page = createPage(stage, host, first, voice, on, shown, turn);
  function open(to: number): void {
    page.dispose();
    shown = to;
    page = createPage(stage, host, view, voice, on, to, turn);
  }
  function turn(to: number): void {
    wanted = to;
    if (to === shown) return;
    if (hasBiome(biomeOf(to))) return open(to);
    loadBiome(biomeOf(to)).then(() => {
      if (!gone && wanted === to && shown !== to) open(to);
    }).catch((err: unknown) => {
      wanted = shown;
      console.warn('[inkfish2] a chapter for friends cannot be shown', err);
    });
  }
  if (wanted !== shown) turn(wanted);
  return {
    update(v) {
      const other = v.mode !== view.mode;
      const moved = other || (trailIn(v.mode) && v.chosen !== view.chosen);
      view = v;
      // The page of the hunts shows no puzzle, not even while the right chapter still loads.
      if (other && shown === HUNT_PAGE && !hasBiome(biomeOf(pageOf(v)))) open(1);
      if (moved) turn(pageOf(v));
      page.update(v);
    },
    frame: (real, t) => page.frame(real, t),
    dispose() {
      gone = true;
      page.dispose();
    },
  };
}
