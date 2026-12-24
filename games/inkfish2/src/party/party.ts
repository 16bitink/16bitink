/** Leads from "Play with friends" through the room and the rounds, and back to the level map. */
import { sound } from '../audio/sound';
import { loadBiome } from '../engine/assets';
import type { Stage } from '../engine/stage';
import type { FishId } from '../logic/evolve';
import { browserStore } from '../logic/save';
import { hostRoom, joinRoom, type Link } from '../net/room';
import { RoomError, type Trouble } from '../net/signal';
import { mapOf } from './maps';
import { createMatch, type Match } from './match';
import { isDevice, isPaint, type ToPlayer } from './messages';
import { isCode, showDoor, showMenu, showResult, showRoom, type DoorChoice } from './panels';
import { cleanName, fishOf, NAMES, paintOf, VERSION } from './rules';

const MAX_EARLY = 200;
/** Keeps what matters while the pictures load: who was put where and who ate what, and only the newest look at the sea. */
export const keepEarly = (had: readonly ToPlayer[], m: ToPlayer): ToPlayer[] => [...(m.k === 'sea' ? had.filter((e) => e.k !== 'sea') : had), m].slice(-MAX_EARLY);
export const PARTY_KEY = 'inkfish2:party';
const TROUBLE: Readonly<Record<Trouble, string>> = {
  offline: 'Playing with friends is not possible right now. Check your connection and try again.',
  'no-room': 'There is no open room with this code. Ask your friend for a new one.',
  full: 'This room is full. Six can play together.',
  version: 'You and the host have different versions of the game. Reload the page, both of you.',
  busy: 'Too many tries. Wait a minute and try again.',
  'no-way': 'Your two networks do not let you connect. Try another network, like mobile data.',
  lost: 'The connection to the room was lost.',
  left: 'The host closed the room.',
};

/** The room somebody invites you to with a link. It stands after the #, so it is never sent to a server with the page. */
export function invitedTo(hash: string): string | undefined {
  const code = new URLSearchParams(hash.slice(1)).get('room')?.toUpperCase();
  return code && isCode(code) ? code : undefined;
}
const linkTo = (code: string): string => `${location.origin}${location.pathname}${location.search}#room=${code}`;

function remembered(): { name: string; fish: string; color?: number } {
  try {
    const d = JSON.parse(browserStore()?.getItem(PARTY_KEY) ?? '{}') as { name?: unknown; fish?: unknown; color?: unknown } | null;
    return { name: typeof d?.name === 'string' ? cleanName(d.name) : '', fish: typeof d?.fish === 'string' ? d.fish : '', ...(isPaint(d?.color) ? { color: d.color } : {}) };
  } catch {
    return { name: '', fish: '' };
  }
}
function remember(c: DoorChoice & { readonly color?: number }): void {
  try {
    browserStore()?.setItem(PARTY_KEY, JSON.stringify(c));
  } catch (err) {
    console.warn('[inkfish2] could not remember your name', err);
  }
}

const DEVICE_KEY = 'inkfish2:device';
/** A random name for this device, so a host knows somebody who left a round and comes back. Nobody but the host gets it. */
function deviceName(): { who?: string } {
  try {
    const store = browserStore();
    const had = store?.getItem(DEVICE_KEY);
    if (isDevice(had)) return { who: had };
    const who = [...crypto.getRandomValues(new Uint8Array(12))].map((n) => n.toString(16).padStart(2, '0')).join('');
    store?.setItem(DEVICE_KEY, who);
    return { who };
  } catch (err) {
    console.warn('[inkfish2] could not remember this device', err);
    return {};
  }
}

export interface PartyHost {
  readonly stage: Stage;
  readonly host: HTMLElement;
  /** The fishes this player has opened. */
  openFishes(): readonly FishId[];
  /** Puts a round on the screen instead of what is there. */
  show(make: () => Match): void;
  /** Goes back to the level map. */
  home(): void;
}
export interface Party { open(code?: string): void; readonly match: Match | undefined; readonly link: Link | undefined }

export function createParty({ stage, host, openFishes, show, home }: PartyHost): Party {
  let link: Link | undefined;
  let match: Match | undefined;
  /** Takes away the panel on screen. */
  let close: () => void = () => undefined;
  let lobby: ReturnType<typeof showRoom> | undefined;
  /** The last word on who is here and what goes on. */
  let room: Extract<ToPlayer, { k: 'room' }> | undefined;
  let round = 0;
  /** A round is on the screen, playing or over. */
  let shown = false;
  /** News that came while the pictures for a round were still loading. */
  let early: ToPlayer[] = [];

  const put = (next: () => void): void => {
    close();
    close = next;
    lobby = undefined;
  };
  /** Back to the level map, if a round is in its place. */
  function clear(): void {
    match = undefined;
    if (!shown) return;
    shown = false;
    home();
  }
  function forget(): void {
    link = room = undefined;
    round = 0;
    early = [];
    if (invitedTo(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  }
  function leave(): void {
    link?.leave();
    forget();
    put(() => undefined);
    clear();
  }
  function over(why: Trouble): void {
    // You have left already.
    if (!link) return;
    forget();
    clear();
    open(undefined, TROUBLE[why]);
  }

  function open(code?: string, trouble = ''): void {
    const fishes = openFishes();
    const had = remembered();
    const placeholder = NAMES[Math.floor(Math.random() * NAMES.length)]!;
    const fish = fishes.find((f) => f === had.fish) ?? fishes[0]!;
    /** Only the newest try may change the screen. */
    let going = true;
    const enter = (choice: DoorChoice, text: string, connect: () => Promise<Link>): void => {
      door.busy(text);
      const me = { name: cleanName(choice.name) || placeholder, fish: choice.fish };
      // Only a colour you chose yourself comes back. Otherwise it is a new one every time.
      const color = had.color === undefined ? {} : { color: had.color };
      remember({ ...me, ...color, name: cleanName(choice.name) });
      connect().then((made) => {
        if (!going) return made.leave();
        link = made;
        made.say({ k: 'hello', v: VERSION, ...me, ...color, ...deviceName() });
      }).catch((err: unknown) => {
        if (!(err instanceof RoomError)) console.error('[inkfish2] could not connect', err);
        door.fail(TROUBLE[err instanceof RoomError ? err.trouble : 'no-way']);
      });
    };
    const door = showDoor(host, { name: had.name, placeholder, fish, code: code ?? '' }, fishes, {
      host: (c) => enter(c, 'Opening a room…', () => hostRoom({ hear, over })),
      join: (to, c) => enter(c, 'Connecting to your friend…', () => joinRoom(to, { hear, over })),
      back() {
        forget();
        put(() => undefined);
      },
    });
    put(() => {
      going = false;
      door.close();
    });
    if (trouble) door.fail(trouble);
  }

  function showLobby(m: NonNullable<typeof room>): void {
    clear();
    if (lobby) return lobby.update(m.players, m.mode);
    const made = showRoom(host, { code: link!.code, link: linkTo(link!.code), map: mapOf(m.map)!, mode: m.mode, host: link!.keeper !== undefined, you: m.you, players: m.players, open: openFishes() }, {
      start: () => link?.keeper?.start(),
      mode: (id) => link?.keeper?.choose(id),
      fish: (fish) => link?.say({ k: 'fish', fish }),
      color(color) {
        const { name, fish } = remembered();
        remember({ name, fish: fish as FishId, color });
        link?.say({ k: 'color', color });
      },
      leave,
    });
    put(made.close);
    lobby = made;
  }

  function begin(m: NonNullable<typeof room>): void {
    round = m.round;
    match = undefined;
    early = [];
    put(() => undefined);
    // Friends may be fishes from chapters whose pictures are not here yet.
    Promise.all([...new Set(m.players.map((p) => fishOf(p.fish).biome))].map(loadBiome)).then(() => {
      if (!room || room.phase !== 'play' || room.round !== m.round) return;
      const me = room.players.find((p) => p.id === m.you);
      if (!me) return;
      const { players } = room;
      shown = true;
      show(() => (match = createMatch(stage, host, mapOf(m.map)!, m.mode, me, players, { say: (msg, sure) => link?.say(msg, sure), menu })));
      for (const e of early) match!.hear(e);
      early = [];
    }).catch((err: unknown) => {
      console.error('[inkfish2] could not start the round', err);
      link?.leave();
      over('lost');
    });
  }
  function join(players: NonNullable<typeof room>['players']): void {
    Promise.all(players.map((p) => loadBiome(fishOf(p.fish).biome))).then(() => match?.seat(room?.players ?? players)).catch((err: unknown) => console.error('[inkfish2] a friend cannot be shown', err));
  }
  function menu(): void {
    if (!match || match.covered) return;
    match.covered = true;
    sound.hush(true);
    const resume = (): void => {
      put(() => undefined);
      sound.hush(false);
      if (match) match.covered = false;
    };
    put(showMenu(match.ui, link?.keeper !== undefined, { resume, leave }));
  }
  function finish(m: NonNullable<typeof room>): void {
    if (!match) return showLobby(m);
    match.covered = true;
    sound.hush(false);
    sound.play('win');
    const color = (id: number): string => match!.friends.get(id)?.color ?? (id === m.you ? match!.color : paintOf(0));
    put(showResult(match.ui, m.mode, m.result.map((r) => ({ name: r.name, points: r.points, place: r.place, you: r.id === m.you, color: color(r.id) })), link?.keeper !== undefined, { again: () => link?.keeper?.start(), room: () => link?.keeper?.lobby(), leave }));
  }
  function hear(m: ToPlayer): void {
    if (m.k !== 'room') return match ? match.hear(m) : void (early = keepEarly(early, m));
    // You have left already.
    if (!link) return;
    const before = room;
    room = m;
    if (m.phase === 'lobby') showLobby(m);
    else if (m.phase === 'end') {
      if (before?.phase !== 'end') finish(m);
      else lobby?.update(m.players, m.mode);
    } else if (m.round !== round) begin(m);
    else if (match) join(m.players);
  }
  return {
    open: (code) => open(code),
    get match() {
      return match;
    },
    get link() {
      return link;
    },
  };
}
