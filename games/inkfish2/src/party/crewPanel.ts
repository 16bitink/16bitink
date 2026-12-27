/** The one panel under the sea for friends: who is here, what to play, and the button that starts it. It turns over to show your own fish or the room, and never covers the sea. */
import { COOP_LEVELS } from '../coop/levels';
import { pictureUrl, showDyed } from '../engine/assets';
import { button, el } from '../ui/dom';
import { pearlRow } from '../ui/panels';
import { showCode } from './codeBox';
import { choices, type Act, type CrewView, type Stop } from './crewView';
import { linkRow, type LinkEvents } from './linkRow';
import { fishRow, paintRow } from './looks';
import type { Me } from './mine';
import { mapPictureOf } from './mapPicture';
import { MODES, modeOf, type ModeId } from './modes';
import { removeRow } from './panels';
import { fishOf, NAME_LONG, paintOf, skinOf, type PartyFish } from './rules';
import { speechSign, type Voice } from './voice';

export interface CrewPanelEvents extends LinkEvents {
  act(what: Act): void;
  mode(id: ModeId): void;
  /** You go to the room with this code. */
  join(code: string): void;
  me(change: Partial<Me>): void;
  leave(): void;
  remove(id: number): void;
}
export interface CrewPanel { readonly root: HTMLElement; update(v: CrewView): void }
type Side = 'play' | 'you' | 'room';

/** `windows` is where the window for a code opens. */
export function makeCrewPanel(windows: HTMLElement, voice: Pick<Voice, 'row' | 'key'>, on: CrewPanelEvents): CrewPanel {
  const root = el('div', 'crewcard');
  let view!: CrewView;
  let side: Side = 'play';
  const turn = (to: Side): void => {
    side = to;
    root.replaceChildren(...sides[to]());
    root.dataset['side'] = to;
    update(view);
  };

  // Who is here
  const seats = el('ul', 'seats');
  const codeText = el('b', 'bigcode');
  const chip = button('codechip', '', () => turn('room'));
  chip.append(el('span', '', 'Room'), codeText);
  /** The code of the last try, to correct it. */
  let typed = '';
  let closeCode: (() => void) | undefined;
  const enter = button('gotcode', 'Got a code?', () => {
    closeCode ??= showCode(windows, typed, {
      join(code) {
        typed = code;
        on.join(code);
      },
      closed() {
        closeCode = undefined;
        enter.focus({ focusVisible: false } as FocusOptions);
      },
    });
  });
  const crew = el('div', 'crewrow');
  crew.append(seats, chip, enter);

  // What to play
  const modes = el('div', 'moderow');
  modes.setAttribute('role', 'group');
  modes.setAttribute('aria-label', 'What to play');
  // Playing together comes first: it is the way through the levels.
  const tabs = [...MODES].sort((a, b) => Number(b.team ?? false) - Number(a.team ?? false)).map((m) => [m.id, button('', m.name, () => on.mode(m.id))] as const);
  modes.append(...tabs.map(([, b]) => b));
  const words = el('div', 'words');
  const actions = el('div', 'actions');
  const picture = el('div', 'stoppic');
  const stop = el('div', 'stoprow');
  stop.append(picture, words, actions);
  const note = el('p', 'note');
  note.setAttribute('role', 'status');
  function say(text: string, bad = false): void {
    if (note.textContent !== text) note.textContent = text;
    note.classList.toggle('bad', bad);
  }

  // Your own fish
  const name = el('input');
  Object.assign(name, { maxLength: NAME_LONG, autocomplete: 'off', spellcheck: false, id: 'party-name' });
  const field = el('label', 'field', 'Your name');
  field.append(name);
  name.addEventListener('change', () => on.me({ name: name.value }));
  name.addEventListener('keydown', (e) => e.key === 'Enter' && name.blur());
  let fishes: ReturnType<typeof fishRow> | undefined;
  /** Which fishes the row was made for. They differ between the modes. */
  let shownFishes = '';
  const fishKey = (v: CrewView): string => JSON.stringify([modeOf(v.mode).team, v.fishes]);
  /** Without a boss for friends yet, a fish can only be won alone. */
  const whyShut = (f: PartyFish): string => {
    const team = modeOf(view.mode).team;
    if (team && f.together <= COOP_LEVELS.length) return `Beat the boss of level ${f.together}`;
    return !view.owner ? 'In the full game' : `Finish level ${f.after}${team ? ' alone' : ''}`;
  };
  const paints = paintRow((color) => on.me({ color }));
  const done = (): HTMLElement => {
    const row = el('div', 'actions');
    row.append(button('main', 'Done', () => turn('play')));
    return row;
  };

  // The room
  const people = el('div', 'actions others');
  let shownPeople = '';

  const sides: Readonly<Record<Side, () => HTMLElement[]>> = {
    play: () => [crew, modes, stop, note],
    you() {
      name.value = view.players.find((p) => p.id === view.you)?.name ?? '';
      shownFishes = fishKey(view);
      fishes = fishRow(view.fishes, whyShut, (fish) => on.me({ fish }));
      const top = el('div', 'topline');
      top.append(field, done());
      return [top, fishes.row, paints.row];
    },
    room() {
      shownPeople = '';
      const top = el('div', 'topline');
      const big = el('p', 'roomcode');
      big.append('Room ', el('b', '', view.code ?? ''));
      const leave = el('div', 'actions');
      leave.append(button('', 'Leave the room', () => {
        turn('play');
        on.leave();
      }), button('main', 'Done', () => turn('play')));
      top.append(big, leave);
      return [top, voice.row, people, ...(view.own ? [linkRow(view.own, on)] : [])];
    },
  };

  function paintSeats(v: CrewView): void {
    seats.replaceChildren(...v.players.map((p) => {
      const li = el('li');
      li.style.setProperty('--mine', paintOf(p.color));
      const mine = p.id === v.you;
      const seat = mine ? button('seat you', '', () => turn('you')) : el('div', 'seat');
      const img = el('img');
      showDyed(img, fishOf(p.fish).shape, skinOf(p.color));
      img.alt = fishOf(p.fish).name;
      const who = el('span', '', p.name);
      seat.append(img, who);
      if (p.away) seat.append(el('small', '', v.round ? 'not playing' : 'in a level'));
      seat.classList.toggle('away', p.away === true);
      if (p.mic) seat.append(speechSign('on'));
      if (mine) seat.setAttribute('aria-label', `${p.name}, you. Change your fish`);
      li.append(seat);
      return li;
    }));
  }
  /** What there is to win: the fish, and hidden pearls. */
  function extra(s: Stop): HTMLElement {
    const row = el('div', 'wins');
    if (s.prize) {
      const { name: called, shape } = fishOf(s.prize);
      const prize = el('span', 'prize');
      const img = el('img');
      img.src = pictureUrl(shape);
      img.alt = '';
      prize.append(img, `Win the ${called}`);
      row.append(prize);
    }
    row.append(pearlRow(s.pearls!.found, s.pearls!.of));
    return row;
  }
  function paintStop(v: CrewView): void {
    const s = v.stops.find((o) => o.id === v.chosen);
    if (v.invited) words.replaceChildren(el('p', 'sub', 'You are invited'), el('h2', '', `Room ${v.invited}`), el('p', 'brief', 'Tap your fish to change its name and look, then jump in.'));
    else if (s) words.replaceChildren(el('p', 'sub', s.sub), el('h2', '', s.name), el('p', 'brief', s.brief), ...(s.pearls ? [extra(s)] : []));
    picture.replaceChildren(...(s && !v.invited ? [mapPictureOf(s.id)] : []));
    actions.replaceChildren(...choices(v).map(({ act, text }, i) => {
      const b = button(i === 0 ? 'main' : '', text, () => act && on.act(act));
      b.disabled = act === null;
      return b;
    }));
  }
  function update(v: CrewView): void {
    view = v;
    // The board over the panel shows the picked map already, so small screens leave it out here.
    root.toggleAttribute('data-maps', !modeOf(v.mode).team && !v.invited);
    // The room is gone while you looked at it.
    if (side === 'room' && !v.code) return turn('play');
    if (side === 'you' && fishKey(v) !== shownFishes) return turn('you');
    const me = v.players.find((p) => p.id === v.you);
    if (me) {
      fishes?.mark(me.fish, me.color);
      paints.mark(me.color, v.players.map((p) => p.color));
      if (document.activeElement !== name && side === 'you') name.value = me.name;
    }
    const others = v.players.filter((p) => p.id !== v.you);
    const now = JSON.stringify([v.leads, others.map((p) => [p.id, p.name])]);
    if (side === 'room' && now !== shownPeople) {
      shownPeople = now;
      people.replaceChildren(...(v.leads ? removeRow(others, on.remove) : []));
    }
    if (side !== 'play') return;
    paintSeats(v);
    codeText.textContent = v.code ?? '';
    chip.setAttribute('aria-label', `Room ${v.code?.split('').join(' ') ?? ''}. Voices, link and leaving`);
    chip.hidden = !v.code;
    // The same microphone button serves in the round and at your own levels, so it is fetched back.
    if (v.code && voice.key.parentElement !== crew) chip.before(voice.key);
    if (!v.code && voice.key.parentElement === crew) voice.key.remove();
    enter.hidden = Boolean(v.code ?? v.invited ?? v.busy);
    if (enter.hidden) closeCode?.();
    modes.hidden = !v.leads || v.invited !== undefined;
    for (const [id, b] of tabs) b.setAttribute('aria-pressed', String(id === v.mode));
    paintStop(v);
    say(v.note?.text ?? '', v.note?.bad);
  }
  root.append(...sides.play());
  root.dataset['side'] = side;
  return { root, update };
}
