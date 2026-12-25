/** The screens around a round: the door to a room, the room itself, the menu and the result. */
import { pictureUrl, showDyed } from '../engine/assets';
import type { FishId } from '../logic/evolve';
import { button, el, soundButton } from '../ui/dom';
import { SIZES, type PartyMap } from './maps';
import { showMapPick, type MapPick } from './mapPick';
import { mapPicture } from './mapPicture';
import { MODES, modeOf, type ModeId } from './modes';
import type { PlayerCard } from './messages';
import { linkRow, type LinkEvents, type LinkView } from './linkRow';
import { speechSign } from './voice';
import { FISHES, fishOf, isCode, MAX_PLAYERS, NAME_LONG, paintOf, PAINTS, skinOf } from './rules';

const CODE_LONG = 5;
export const cleanCode = (raw: string): string => raw.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, CODE_LONG);

function panel(host: HTMLElement, kind: string, label: string): { box: HTMLElement; close(): void } {
  const p = el('div', `panel friends ${kind}`);
  const box = el('div', 'box');
  p.setAttribute('role', 'dialog');
  p.setAttribute('aria-label', label);
  p.append(box);
  host.append(p);
  return { box, close: () => p.remove() };
}
function fishRow(open: readonly FishId[], owner: boolean, chosen: FishId, pick: (id: FishId) => void): HTMLElement {
  const row = el('div', 'fishrow');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Choose your fish');
  const all = FISHES.map((f) => {
    const can = open.includes(f.id);
    const b = button('fish', '', () => {
      all.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      pick(f.id);
    });
    const img = el('img');
    img.src = pictureUrl(f.shape);
    img.alt = '';
    b.append(img, el('b', '', f.name));
    if (!can) b.append(el('span', '', owner ? `Finish level ${f.after}` : 'In the full game'));
    b.disabled = !can;
    b.setAttribute('aria-pressed', String(f.id === chosen));
    return b;
  });
  row.append(...all);
  return row;
}

/** The colours. Those of the others in the room cannot be picked. */
function paintRow(pick: (color: number) => void): { row: HTMLElement; mark(mine: number, taken: readonly number[]): void } {
  const row = el('div', 'paints');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Choose your colour');
  const all = PAINTS.map((p, i) => {
    const b = button('paint', '', () => pick(i));
    b.style.setProperty('--paint', p.color);
    return b;
  });
  row.append(...all);
  return {
    row,
    mark: (mine, taken) => all.forEach((b, i) => {
      b.disabled = i !== mine && taken.includes(i);
      b.setAttribute('aria-pressed', String(i === mine));
      b.setAttribute('aria-label', `${PAINTS[i]!.name}${b.disabled ? ', taken' : ''}`);
    }),
  };
}

export interface DoorChoice { readonly name: string; readonly fish: FishId }
export interface Door { busy(text: string): void; fail(text: string, /** This link leads nowhere: offer a room of your own. */ dead?: boolean): void; close(): void }
/** Who you are, and open a room or join one. With an invitation there is only one thing to press. */
export function showDoor(host: HTMLElement, start: DoorChoice & { readonly code: string; readonly placeholder: string }, open: readonly FishId[], owner: boolean, on: { host(c: DoorChoice): void; join(code: string, c: DoorChoice): void; back(): void }): Door {
  const { box, close } = panel(host, 'entry', 'Play with friends');
  let { fish } = start;
  const name = el('input');
  Object.assign(name, { value: start.name, placeholder: start.placeholder, maxLength: NAME_LONG, autocomplete: 'off', spellcheck: false, id: 'party-name' });
  const label = el('label', 'field', 'Your name');
  label.append(name);
  const note = el('p', 'note');
  note.setAttribute('role', 'status');
  const choice = (): DoorChoice => ({ name: name.value, fish });
  const code = el('input', 'code');
  Object.assign(code, { value: start.code, placeholder: 'Code', maxLength: 12, autocomplete: 'off', spellcheck: false, autocapitalize: 'characters' });
  code.setAttribute('aria-label', 'Room code');
  const make = button('main', 'Open a room', () => on.host(choice()));
  const join = button(start.code ? 'main' : '', start.code ? `Join room ${start.code}` : 'Join', () => {
    code.value = cleanCode(code.value);
    if (isCode(code.value)) on.join(code.value, choice());
    else fail('A room code has 5 letters or digits.');
  });
  code.addEventListener('input', () => {
    code.value = cleanCode(code.value);
    note.textContent = '';
  });
  code.addEventListener('keydown', (e) => e.key === 'Enter' && join.click());
  const back = button('', 'Back', on.back);
  const actions = el('div', 'actions');
  box.append(el('h2', '', 'Play with friends'), el('p', 'tip', start.code ? 'You are invited. Choose your fish and jump in.' : `Up to ${MAX_PLAYERS} players in one sea.`), label, fishRow(open, owner, fish, (f) => (fish = f)));
  if (start.code) actions.append(join, back);
  else {
    const or = el('div', 'join');
    or.append(el('span', '', 'Got a code?'), code, join);
    actions.append(make, back);
    box.append(actions, or, note);
  }
  if (start.code) box.append(actions, note);
  const lock = (on: boolean): void => [make, join, name, code].forEach((b) => (b.disabled = on));
  function fail(text: string, dead = false): void {
    if (dead && start.code) join.replaceWith(make);
    lock(false);
    note.textContent = text;
    note.classList.add('bad');
  }
  return {
    close, fail,
    busy(text) {
      lock(true);
      note.textContent = text;
      note.classList.remove('bad');
    },
  };
}

/** The host picks what to play; the others read it. */
function modeRow(chosen: ModeId, pick: (id: ModeId) => void): { row: HTMLElement; mark(id: ModeId): void } {
  const row = el('div', 'moderow');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'What to play');
  const all = MODES.map((m) => [m.id, button('', m.name, () => pick(m.id))] as const);
  const mark = (id: ModeId): void => all.forEach(([own, b]) => b.setAttribute('aria-pressed', String(own === id)));
  row.append(...all.map(([, b]) => b));
  mark(chosen);
  return { row, mark };
}

export interface RoomView { readonly code: string; readonly mode: ModeId; readonly link: string; readonly map: PartyMap; readonly host: boolean; readonly you: number; readonly players: readonly PlayerCard[]; readonly open: readonly FishId[]; readonly owner: boolean; /** The link is yours. */ readonly own?: LinkView; /** The owner is being told that you are here. */ readonly told: boolean }
/** Who is here, and how to bring more friends. */
export function showRoom(host: HTMLElement, view: RoomView, voices: HTMLElement, on: { start(): void; mode(id: ModeId): void; map(id: string): void; readonly offer?: () => void; fish(id: FishId): void; color(color: number): void; leave(): void; remove(id: number): void } & LinkEvents): { update(players: readonly PlayerCard[], mode: ModeId, map: PartyMap): void; close(): void } {
  const { box, close } = panel(host, 'lobby', 'Your room');
  const seats = el('ul', 'seats');
  const note = el('p', 'note');
  note.setAttribute('role', 'status');
  const invite = button(view.host ? 'main' : '', 'Invite friends', () => {
    const data = { title: 'InkFish 2: Glowing Sea', text: `Come and swim with me! Room ${view.code}`, url: view.link };
    // Phones open their own list of apps to send it with; elsewhere the link is copied.
    const share = window.matchMedia('(pointer: coarse)').matches && navigator.share ? navigator.share(data) : (navigator.clipboard?.writeText(view.link) ?? Promise.reject(new Error('no clipboard'))).then(() => void (note.textContent = 'Link copied. Send it to your friends.'));
    share.catch((err: unknown) => {
      if (err instanceof Error && err.name === 'AbortError') return;
      note.textContent = `Tell your friends the code: ${view.code}`;
    });
  });
  const modes = modeRow(view.mode, on.mode);
  let { map, players: here } = view;
  /** Who opens every map for this room, in words. */
  const giver = (): string | undefined => {
    const p = here.find((c) => c.id === view.you && c.full) ?? here.find((c) => c.full);
    return p && (p.id === view.you ? 'you have' : `${p.name} has`);
  };
  let picking: MapPick | undefined;
  const stopPicking = (): void => {
    picking?.close();
    picking = undefined;
  };
  const place = button('mapline', '', () => {
    stopPicking();
    picking = showMapPick(host, map.id, giver(), { pick: on.map, close: stopPicking, ...(on.offer ? { offer: on.offer } : {}) });
  });
  modes.row.append(place);
  const title = el('h3', 'modename');
  const brief = el('p', 'tip');
  const start = button('main', 'Start', on.start);
  const actions = el('div', 'actions');
  if (view.host) actions.append(start);
  actions.append(invite, button('', 'Leave', on.leave));
  const code = el('p', 'bigcode', view.code);
  code.setAttribute('aria-label', `Room code ${view.code.split('').join(' ')}`);
  const fishes = fishRow(view.open, view.owner, view.players.find((p) => p.id === view.you)?.fish ?? 'ribbonfin', on.fish);
  const paints = paintRow(on.color);
  box.append(el('p', 'sub', 'Room code'), code, seats, fishes, paints.row, ...(view.host ? [modes.row] : [title]), brief, actions, note, voices, ...(view.own ? [linkRow(view.own, on)] : []));
  /** The one the host has tapped once. A second tap takes them out. */
  let armed: number | undefined;
  const waiting = view.own ? 'Waiting for the first friend…' : view.told ? 'We are telling the host that you are here.' : 'You are the first one here. The next ones come to you.';
  function update(players: readonly PlayerCard[], mode: ModeId, to: PartyMap): void {
    [here, map] = [players, to];
    picking?.update(map.id, giver());
    const size = SIZES.find((s) => s.id === map.size)!.name;
    place.replaceChildren(mapPicture(map), el('span', '', map.name));
    place.setAttribute('aria-label', `Map: ${map.name}, ${size}. Change it`);
    modes.mark(mode);
    const mine = players.find((p) => p.id === view.you);
    if (mine) {
      paints.mark(mine.color, players.map((p) => p.color));
      fishes.querySelectorAll('img').forEach((img, i) => FISHES[i] && view.open.includes(FISHES[i].id) && showDyed(img, FISHES[i].shape, skinOf(mine.color)));
    }
    title.textContent = `${modeOf(mode).name} · ${map.name}`;
    brief.textContent = modeOf(mode).brief;
    seats.replaceChildren(...Array.from({ length: MAX_PLAYERS }, (_, i) => {
      const p = players[i];
      const li = el('li', p ? '' : 'seat');
      if (!p) return (li.textContent = 'Free'), li;
      const img = el('img');
      showDyed(img, fishOf(p.fish).shape, skinOf(p.color));
      img.alt = fishOf(p.fish).name;
      li.style.setProperty('--mine', paintOf(p.color));
      if (p.mic) li.append(speechSign('on'));
      li.append(img, el('span', '', p.id === view.you ? `${p.name} (you)` : p.id === armed ? `Remove ${p.name}?` : p.name));
      if (!view.host || p.id === view.you) return li;
      const out = button('kick', '×', () => {
        if (armed === p.id) return on.remove(p.id);
        armed = p.id;
        update(players, mode, map);
      });
      out.setAttribute('aria-label', armed === p.id ? `Really remove ${p.name}` : `Remove ${p.name}`);
      li.classList.toggle('armed', armed === p.id);
      li.append(out);
      return li;
    }));
    const alone = players.length < 2;
    start.textContent = alone ? 'Swim while you wait' : 'Start';
    start.classList.toggle('main', !alone);
    if (view.host) invite.classList.toggle('main', alone);
    if (!note.textContent?.startsWith('Link') || !alone) note.textContent = view.host ? (alone ? waiting : '') : `Waiting for ${players[0]?.name ?? 'the host'} to start…`;
  }
  update(view.players, view.mode, view.map);
  return {
    update,
    close() {
      stopPicking();
      close();
    },
  };
}

export function showMenu(host: HTMLElement, isHost: boolean, others: readonly PlayerCard[], voices: HTMLElement, on: { resume(): void; leave(): void; remove(id: number): void }): () => void {
  const { box, close } = panel(host, 'paused', 'Menu');
  const actions = el('div', 'actions');
  const resume = button('main', 'Keep playing', on.resume);
  actions.append(resume, button('', 'Leave', on.leave), soundButton());
  box.append(el('h2', '', 'The sea goes on'), el('p', 'tip', isHost ? 'Your friends play on while you look at this. When you leave, the round ends for everybody.' : 'Your friends play on while you look at this.'), actions, voices);
  if (isHost && others.length) {
    const list = el('div', 'actions others');
    list.append(...others.map((p) => {
      let sure = false;
      const b = button('', `Remove ${p.name}`, () => {
        if (!sure) {
          sure = true;
          return void (b.textContent = `Really remove ${p.name}?`);
        }
        on.remove(p.id);
        b.remove();
      });
      return b;
    }));
    box.append(list);
  }
  resume.focus({ focusVisible: false } as FocusOptions);
  return close;
}

const ORDER = ['1st', '2nd', '3rd', '4th', '5th', '6th'] as const;
export interface Place { readonly name: string; readonly points: number; readonly place: number; readonly color: string; readonly you: boolean }
export function showResult(host: HTMLElement, mode: ModeId, places: readonly Place[], isHost: boolean, voices: HTMLElement, on: { again(): void; room(): void; leave(): void }): () => void {
  const { box, close } = panel(host, 'result', 'Round over');
  const winners = places.filter((p) => p.place === 1);
  const last = modeOf(mode).lives > 0;
  const list = el('ol', 'places');
  list.append(...places.map((p) => {
    const li = el('li', p.you ? 'you' : '');
    const dot = el('i');
    dot.style.background = p.color;
    li.append(dot, el('span', '', p.name), el('b', '', last ? ORDER[p.place - 1]! : `${p.points} ${p.points === 1 ? 'point' : 'points'}`));
    return li;
  }));
  const actions = el('div', 'actions');
  if (isHost) actions.append(button('main', 'Play again', on.again), button('', 'Back to the room', on.room));
  actions.append(button('', 'Leave', on.leave));
  box.append(el('p', 'sub', last ? 'Last fish swimming' : 'Round over'), el('h2', '', places.length === 1 ? 'Nice swim!' : winners.length > 1 ? 'A tie at the top!' : winners[0]?.you ? 'You win!' : `${winners[0]?.name ?? 'Nobody'} wins!`), list, actions, voices);
  if (!isHost) box.append(el('p', 'tip', 'The host can start another round.'));
  return close;
}
