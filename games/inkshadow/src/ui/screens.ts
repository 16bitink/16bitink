import { goalLine } from '../sim/goals';
import { itemName } from '../sim/items';
import type { LoopResult } from '../sim/loop';
import type { Profile, SlotSpell } from '../sim/profile';
import { withPrepared } from '../sim/progress';
import { SPELLS } from '../sim/spells';
import { button, h, overlay } from './dom';

/** Enter on a screen presses its primary button. */
function onEnter(fn: () => void): () => void {
  const k = (e: KeyboardEvent): void => {
    if (e.code === 'Enter') {
      e.preventDefault();
      fn();
    }
  };
  addEventListener('keydown', k);
  return () => removeEventListener('keydown', k);
}

function screen(root: HTMLElement, cls: string, kids: readonly Node[], primary: () => void): () => void {
  const remove = overlay(root, cls, kids);
  const unkey = onEnter(primary);
  return () => {
    unkey();
    remove();
  };
}

export function showTitle(root: HTMLElement, hasSave: boolean, onPlay: () => void, onRestart: () => void): () => void {
  let close = (): void => undefined;
  const play = (): void => {
    close();
    onPlay();
  };
  const kids = [
    h('h1', '', 'InkShadow'),
    h('p', 'is-sub', 'Chapter 1 · The Same Night'),
    h('p', '', 'A novice mage wakes in the castle prison. Every fall sends him back to the door; every lesson stays.'),
    h('div', 'is-row', '', [button('is-primary', hasSave ? 'Continue' : 'Wake', play), ...(hasSave ? [button('', 'Start over', () => { close(); onRestart(); })] : [])]),
    h('p', 'is-sub', 'A/D move · Space jump · Shift roll · K wand · U I O P spells · E call/use · Q potion · J journal · Esc pause'),
  ];
  close = screen(root, 'is-title', kids, play);
  return close;
}

/** The door: prepare spells for the next loop (click a slot to cycle through known spells). */
export function showDoor(root: HTMLElement, p: Profile, onGo: (p: Profile) => void): () => void {
  let prepared = [...p.prepared];
  const choices: (SlotSpell | null)[] = [null, ...p.spellsKnown.filter((s): s is SlotSpell => s !== 'call')];
  const slots = h('div', 'is-slots');
  const draw = (): void => {
    slots.replaceChildren(...prepared.map((sp, i) => button('is-slot', `${'UIOP'[i]}: ${sp ? SPELLS[sp].name : 'empty'}`, () => {
      const at = choices.indexOf(sp ?? null);
      prepared = prepared.map((x, j) => (j === i ? (choices[(at + 1) % choices.length] ?? null) : x === choices[(at + 1) % choices.length] && x !== null ? null : x));
      draw();
    })));
  };
  draw();
  let close = (): void => undefined;
  const go = (): void => {
    close();
    onGo(withPrepared(p, prepared));
  };
  close = screen(root, 'is-door', [
    h('h2', '', `The door · loop ${p.loopCount + 1}`),
    h('p', '', `Goals: ${goalLine(p)}`),
    h('p', 'is-sub', 'Prepare your spells (click a slot to change it):'),
    slots,
    h('div', 'is-row', '', [button('is-primary', 'Open the door', go)]),
  ], go);
  return close;
}

const CAUSES: Readonly<Record<string, string>> = {
  fell: 'You fell.',
  swatted: 'The Warden swats you down.',
  pool: 'The Turning Pool pulls you under.',
  quit: 'You let the loop go.',
};

/** Lost (this loop's things) and Kept (what stays): always at least one Kept line. */
export function showEndCard(root: HTMLElement, r: LoopResult, onNext: () => void): () => void {
  const lost = r.lost.length ? r.lost.map((i) => itemName(i)) : ['nothing worth keeping'];
  let close = (): void => undefined;
  const next = (): void => {
    close();
    onNext();
  };
  close = screen(root, 'is-end', [
    h('h2', '', CAUSES[r.cause] ?? 'The loop ends.'),
    h('p', 'is-sub', `${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, "0")} · loop ${r.profile.loopCount}`),
    h('div', 'is-cols', '', [
      h('div', 'is-lost', '', [h('strong', '', 'Lost'), h('ul', '', '', ['Body level and HP', ...lost].map((s) => h('li', '', s)))]),
      h('div', 'is-kept', '', [h('strong', '', 'Kept'), h('ul', '', '', r.kept.map((s) => h('li', '', s)))]),
    ]),
    h('div', 'is-row', '', [button('is-primary', 'Back to the door', next)]),
  ], next);
  return close;
}

export interface ChapterEndOpts {
  readonly canBuy: boolean;
  readonly unlocked: boolean;
  readonly price?: string;
  readonly onBuy: () => void;
  readonly onKeep: () => void;
}

/** Chapter 1 done: the stairs show, closed. "The full game" calls host.onBuy(). */
export function showChapterEnd(root: HTMLElement, o: ChapterEndOpts): () => void {
  let close = (): void => undefined;
  const keep = (): void => {
    close();
    o.onKeep();
  };
  const buy = o.canBuy && !o.unlocked ? [button('is-primary', `The full game${o.price ? ` · ${o.price}` : ''}`, o.onBuy)] : [];
  close = screen(root, 'is-chapter', [
    h('h2', '', 'Chapter 1 · The Same Night — done'),
    h('p', '', 'The stairs below Gnash’s arena wind down into the dark. They are closed.'),
    h('p', 'is-sub', o.unlocked ? 'Chapter 2 is being written.' : 'The deeper chapters are in the full game.'),
    h('div', 'is-row', '', [...buy, button(buy.length ? '' : 'is-primary', 'Keep looping', keep)]),
  ], keep);
  return close;
}

export interface PauseOpts {
  readonly onResume: () => void;
  readonly onJournal: () => void;
  readonly onSound: () => void;
  readonly soundOn: boolean;
  readonly onGiveUp: () => void;
  readonly onExit: () => void;
}

export function showPause(root: HTMLElement, o: PauseOpts): () => void {
  let close = (): void => undefined;
  const act = (fn: () => void) => (): void => {
    close();
    fn();
  };
  close = screen(root, 'is-pause', [
    h('h2', '', 'Paused'),
    h('div', 'is-row', '', [
      button('is-primary', 'Resume', act(o.onResume)),
      button('', 'Journal', act(o.onJournal)),
      button('', o.soundOn ? 'Sound: on' : 'Sound: off', act(o.onSound)),
      button('', 'End this loop', act(o.onGiveUp)),
      button('', 'Exit', act(o.onExit)),
    ]),
  ], act(o.onResume));
  return close;
}
