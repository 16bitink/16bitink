/** Your room, while you play alone: who is there, your microphone, and the way back. It sits in the corner with the other words. */
import { button, el } from '../ui/dom';
import type { PlayerCard } from './messages';

export interface BarView {
  readonly code: string;
  readonly you: number;
  readonly players: readonly PlayerCard[];
  /** The others are in the water without you. */
  readonly round: boolean;
  /** You are in a level, which going back would end. */
  readonly inLevel: boolean;
}
export interface RoomBar {
  readonly root: HTMLElement;
  /** Undefined: there is no room any more. */
  update(v: BarView | undefined): void;
  /** Says this for a few seconds. `bad` for trouble and warnings. */
  tell(text: string, bad?: boolean): void;
  hush(): void;
  /** Where the microphone goes: beside the loudspeaker, where there is one. Otherwise it is in the bar. */
  seatMic(spot: Element | undefined): void;
}
const LONG = 6000;

/** What the bar says when nothing special is going on. */
export function barText({ players, you, round, inLevel }: BarView): string {
  const others = players.filter((p) => p.id !== you);
  if (round && others.some((p) => !p.away)) return 'Your friends are playing. Join them';
  if (!others.length) return 'Waiting for a friend';
  const who = others.length === 1 ? `${others[0]!.name} is` : `${others.length} friends are`;
  const here = others.filter((p) => !p.away);
  if (here.length && here.every((p) => p.ready)) return `${who} ready. Join them`;
  return `${who} ${inLevel ? 'in the room' : 'here'}. Go back`;
}

export function makeRoomBar(mic: HTMLElement, back: () => void): RoomBar {
  const root = el('div', 'roombar');
  root.hidden = true;
  const title = el('b');
  const words = el('span');
  words.setAttribute('role', 'status');
  const go = button('goback', '', () => {
    // The space bar must dash again, not press this.
    go.blur();
    back();
  });
  go.append(title, words);
  root.append(go);
  let view: BarView | undefined;
  let said: { readonly text: string; readonly bad: boolean } | undefined;
  let spot: Element | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function paint(): void {
    root.hidden = !view && !said;
    title.textContent = view ? `Room ${view.code}` : 'Multiplayer';
    const text = said?.text ?? (view ? barText(view) : '');
    if (words.textContent !== text) words.textContent = text;
    root.classList.toggle('bad', said?.bad === true);
    root.classList.toggle('calls', view?.round === true);
    // The same button serves in a round, so it is fetched back each time.
    const home = spot ?? root;
    if (view && mic.parentElement !== home) home.append(mic);
    if (!view && mic.parentElement === home) mic.remove();
  }
  function hush(): void {
    clearTimeout(timer);
    said = undefined;
    paint();
  }
  return {
    root, hush,
    seatMic: (to) => void (spot = to),
    update(v) {
      view = v;
      paint();
    },
    tell(text, bad = false) {
      clearTimeout(timer);
      said = { text, bad };
      timer = setTimeout(hush, LONG);
      paint();
    },
  };
}
