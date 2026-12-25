/** Leads from "Play with friends" through the room and the rounds, and back to the level map. */
import { sound } from '../audio/sound';
import { loadBiome } from '../engine/assets';
import type { Stage } from '../engine/stage';
import type { FishId } from '../logic/evolve';
import { bellState, signUp } from '../net/bell';
import { enterRoom, ownRoom, type Link } from '../net/room';
import { endLink, RoomError, setBell, type Trouble } from '../net/signal';
import { mapOf } from './maps';
import { createMatch, type Match } from './match';
import type { ToPlayer } from './messages';
import { deviceName, keepLink, myLink, remember, remembered } from './mine';
import { showDoor, showMenu, showResult, showRoom, type DoorChoice } from './panels';
import { makeVoice, type Voice } from './voice';
import { cleanName, fishOf, isCode, NAMES, paintOf, VERSION } from './rules';

const MAX_EARLY = 200;
/** Keeps what matters while the pictures load: who was put where and who ate what, and only the newest look at the sea. */
export const keepEarly = (had: readonly ToPlayer[], m: ToPlayer): ToPlayer[] => [...(m.k === 'sea' ? had.filter((e) => e.k !== 'sea') : had), m].slice(-MAX_EARLY);
const TROUBLE: Readonly<Record<Trouble, string>> = {
  offline: 'Playing with friends is not possible right now. Check your connection and try again.',
  'no-room': 'This room is closed. Ask for a new link, or open a room of your own.',
  full: 'This room is full. Six can play together.',
  version: 'You and the host have different versions of the game. Reload the page, both of you.',
  busy: 'Too many tries. Wait a minute and try again.',
  'no-way': 'Your two networks do not let you connect. Try another network, like mobile data.',
  lost: 'The connection to the room was lost.',
  left: 'The host left. Join again, and the room goes on.',
  removed: 'The host took you out of this room.',
  taken: 'Somebody else opened the room while you were away. Join them.',
};

/** The room somebody invites you to with a link. It stands after the #, so it is never sent to a server with the page. */
export function invitedTo(hash: string): string | undefined {
  const code = new URLSearchParams(hash.slice(1)).get('room')?.toUpperCase();
  return code && isCode(code) ? code : undefined;
}
const linkTo = (code: string): string => `${location.origin}${location.pathname}${location.search}#room=${code}`;

/** After these the same link still leads somewhere. */
const GOES_ON: ReadonlySet<Trouble> = new Set<Trouble>(['left', 'lost', 'taken']);

export interface PartyHost {
  readonly stage: Stage;
  readonly host: HTMLElement;
  /** The fishes this player has opened. */
  openFishes(): readonly FishId[];
  /** This player has the full game. */
  readonly owner: boolean;
  /** Shows what the full game costs. Left out where it cannot be bought. */
  readonly offer?: () => void;
  /** Puts a round on the screen instead of what is there. */
  show(make: () => Match): void;
  /** Goes back to the level map. */
  home(): void;
}
export interface Party { open(code?: string): void; /** The game closes. */ quit(): void; readonly match: Match | undefined; readonly link: Link | undefined; readonly voice: Voice }

export function createParty({ stage, host, owner, offer, openFishes, show, home }: PartyHost): Party {
  let link: Link | undefined;
  let match: Match | undefined;
  /** Takes away the panel on screen. */
  let close: () => void = () => undefined;
  let lobby: ReturnType<typeof showRoom> | undefined;
  /** The last word on who is here and what goes on. */
  let room: Extract<ToPlayer, { k: 'room' }> | undefined;
  let round = 0;
  /** You closed the link for good while in the room. */
  let ended = false;
  /** A round is on the screen, playing or over. */
  let shown = false;
  /** News that came while the pictures for a round were still loading. */
  let early: ToPlayer[] = [];
  const voice = makeVoice((text) => match?.world.say(text, 5));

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
    voice.exit();
    link = room = undefined;
    ended = false;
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
    const { code } = link;
    forget();
    clear();
    open(GOES_ON.has(why) ? code : undefined, TROUBLE[why]);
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
        voice.enter(made);
        if (made.own) keepLink({ code: made.code, owner: made.own.owner });
        made.say({ k: 'hello', v: VERSION, ...me, ...color, ...(owner ? { full: true } : {}), ...deviceName() });
      }).catch((err: unknown) => {
        if (!(err instanceof RoomError)) console.error('[inkfish2] could not connect', err);
        const why = err instanceof RoomError ? err.trouble : 'no-way';
        door.fail(TROUBLE[why], why === 'no-room');
      });
    };
    const door = showDoor(host, { name: had.name, placeholder, fish, code: code ?? '' }, fishes, owner, {
      host: (c) => enter(c, 'Opening a room…', () => ownRoom({ hear, over }, myLink())),
      join: (to, c) => enter(c, 'Going to the room…', () => enterRoom(to, { hear, over }, myLink()?.code === to ? myLink()!.owner : undefined)),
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
    if (lobby) return lobby.update(m.players, m.mode, mapOf(m.map)!);
    const { own, told, code } = link!;
    const made = showRoom(host, { told, ...(own && !ended ? { own: { bell: own.bell ? bellState() : 'no', rings: own.rings } } : {}), code: link!.code, link: linkTo(link!.code), map: mapOf(m.map)!, mode: m.mode, host: link!.keeper !== undefined, you: m.you, players: m.players, open: openFishes(), owner }, voice.row, {
      start: () => link?.keeper?.start(),
      mode: (id) => link?.keeper?.choose(id),
      map: (id) => link?.keeper?.goTo(id),
      ...(offer ? { offer } : {}),
      fish: (fish) => link?.say({ k: 'fish', fish }),
      color(color) {
        const { name, fish } = remembered();
        remember({ name, fish: fish as FishId, color });
        link?.say({ k: 'color', color });
      },
      leave,
      remove: (id) => link?.keeper?.remove(id),
      async ring(on) {
        const push = on ? await signUp(own!.bell!) : null;
        if (push === undefined) return false;
        await setBell(code, own!.owner, push);
        return on;
      },
      async end() {
        await endLink(code, own!.owner);
        keepLink(undefined);
        ended = true;
      },
    });
    put(made.close);
    lobby = made;
  }

  function begin(m: NonNullable<typeof room>): void {
    round = m.round;
    match = undefined;
    early = [];
    put(() => undefined);
    const map = mapOf(m.map)!;
    // The map and the friends may come from chapters whose pictures are not here yet.
    Promise.all([...new Set([map.biome ?? 'reef', ...m.players.map((p) => fishOf(p.fish).biome)])].map(loadBiome)).then(() => {
      if (!room || room.phase !== 'play' || room.round !== m.round) return;
      const me = room.players.find((p) => p.id === m.you);
      if (!me) return;
      const { players } = room;
      shown = true;
      show(() => (match = createMatch(stage, host, map, m.mode, me, players, { say: (msg, sure) => link?.say(msg, sure), menu, voice })));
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
    put(showMenu(match.ui, link?.keeper !== undefined, (room?.players ?? []).filter((p) => p.id !== room?.you), voice.row, { resume, leave, remove: (id) => link?.keeper?.remove(id) }));
  }
  function finish(m: NonNullable<typeof room>): void {
    if (!match) return showLobby(m);
    match.covered = true;
    sound.hush(false);
    sound.play('win');
    const color = (id: number): string => match!.friends.get(id)?.color ?? (id === m.you ? match!.color : paintOf(0));
    put(showResult(match.ui, m.mode, m.result.map((r) => ({ name: r.name, points: r.points, place: r.place, you: r.id === m.you, color: color(r.id) })), link?.keeper !== undefined, voice.row, { again: () => link?.keeper?.start(), room: () => link?.keeper?.lobby(), leave }));
  }
  function hear(m: ToPlayer): void {
    if (m.k === 'talk') return voice.talk(m.ids);
    if (m.k !== 'room') return match ? match.hear(m) : void (early = keepEarly(early, m));
    // You have left already.
    if (!link) return;
    const before = room;
    room = m;
    voice.seat(m.you, m.players);
    if (m.phase === 'lobby') showLobby(m);
    else if (m.phase === 'end') {
      if (before?.phase !== 'end') finish(m);
      else lobby?.update(m.players, m.mode, mapOf(m.map)!);
    } else if (m.round !== round) begin(m);
    else if (match) join(m.players);
  }
  return {
    open: (code) => open(code),
    quit() {
      link?.leave();
      voice.exit();
      link = room = undefined;
      put(() => undefined);
    },
    get match() {
      return match;
    },
    voice,
    get link() {
      return link;
    },
  };
}
