/** Leads from the map for friends into the rounds and back. A room opens by itself once you invite somebody. */
import { INVITE_PARAM, inviteIn, newInvite, type GameEvent } from '@16bitink/game-sdk';
import { sound } from '../audio/sound';
import { HUNTS } from '../coop/hunts';
import { QUARRY_PICTURES } from '../coop/quarryScene';
import { COOP_LEVELS, coopOf, titleOf } from '../coop/levels';
import { showTeamResult } from '../coop/panels';
import { BOSS_PICTURES } from '../coop/bossScene';
import { DUSK_PICTURES } from '../coop/duskScene';
import { STONE } from '../coop/scene';
import { loadBiome, loadPictures } from '../engine/assets';
import type { Stage } from '../engine/stage';
import type { FishId } from '../logic/evolve';
import type { SaveData } from '../logic/save';
import { bellState, signUp } from '../net/bell';
import { enterRoom, ownRoom, type Link } from '../net/room';
import { endLink, RoomError, setBell, type Trouble } from '../net/signal';
import { createCrewMap, type CrewMap } from './crewMap';
import { otherOf, stopsFor, type Act, type CrewView } from './crewView';
import { FIRST_MAP, mapOf } from './maps';
import { modeOf, type ModeId } from './modes';
import { createMatch, type Match } from './match';
import type { PlayerCard, ToPlayer } from './messages';
import { deviceName, keepLink, myLink, remember, remembered } from './mine';
import { decide, give, type Me } from './me';
import { showMenu, showResult } from './panels';
import { makeReadyRow, type ReadyRow } from './ready';
import { makeRoomBar } from './roomBar';
import { makeVoice, type Voice } from './voice';
import { cleanName, fishOf, FISHES, isCode, NAMES, paintOf, PAINTS, VERSION, type PartyFish } from './rules';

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
/** Every link sent has an id of its own, so the site can count who came with it. */
const linkTo = (code: string, invite: string): string => `${location.origin}${location.pathname}${location.search}#room=${code}&${INVITE_PARAM}=${invite}`;

/** After these the same link still leads somewhere. */
const GOES_ON: ReadonlySet<Trouble> = new Set<Trouble>(['left', 'lost', 'taken']);

const LEAVING = 'This takes you out of the room. Tap again if you are sure.';
const ENDING = 'This ends your level. Tap again to go.';
/** Those who take part: a friend in a level of their own does not. */
/** Pictures that only the level with this boss needs. */
const picturesFor = (boss: 'Moonback' | 'Duskmane' | undefined): readonly ('moonback' | 'moonback_n' | 'duskmane' | 'duskmane_n')[] => (boss === 'Duskmane' ? DUSK_PICTURES : boss ? BOSS_PICTURES : []);
const present = (players: readonly PlayerCard[], you: number): readonly PlayerCard[] => players.filter((p) => !p.away || p.id === you);
/** Nobody has a number before there is a room. */
const NOBODY = -1;

export interface PartyHost {
  readonly stage: Stage;
  readonly host: HTMLElement;
  /** The fishes this player has won, for every mode. */
  fishes(): readonly FishId[];
  /** This player has the full game. */
  readonly owner: boolean;
  /** Shows what the full game costs. Left out where it cannot be bought. */
  readonly offer?: () => void;
  save(): SaveData;
  /** Your name, fish or colour is another one, and the account should know. */
  changed(): void;
  /** Puts this on the screen instead of what is there. */
  show(make: () => Match | CrewMap): void;
  /** Goes to the levels for you alone. The room stays open. */
  alone(): void;
  /** Something on the levels' map must not be interrupted. */
  held(): boolean;
  /** You have changed your mind, and stay here. */
  stay(): void;
  exit(): void;
  /** Tells the site about links sent and rooms joined. */
  readonly track?: ((e: GameEvent) => void) | undefined;
  /** The highest level for friends this player has finished. */
  coop(): number;
  /** The team made it, with these hidden pearls. */
  finished(level: string, pearls: readonly number[]): void;
}
export interface Party { /** Shows the map for friends. With `code`, somebody invited you to that room. */ open(code?: string): void; /** A screen for you alone is up. While you are in a room, `spot` gets the way back to it. */ beside(spot: Element, inLevel: boolean): void; /** Whether you may go: with friends in the room it warns you once. */ mayExit(): boolean; /** The game closes. */ quit(): void; readonly match: Match | undefined; readonly link: Link | undefined; readonly voice: Voice }

export function createParty({ stage, host, owner, offer, fishes, save, changed, show, alone, held, stay, exit, track, coop, finished }: PartyHost): Party {
  let link: Link | undefined;
  let match: Match | undefined;
  let map: CrewMap | undefined;
  /** Takes away the panel over a round. */
  let close: () => void = () => undefined;
  /** The last word on who is here and what goes on. */
  let room: Extract<ToPlayer, { k: 'room' }> | undefined;
  let round = 0;
  /** The Ready button on the result screen. */
  let again: ReadyRow | undefined;
  /** You closed the link for good while in the room. */
  let ended = false;
  /** News that came while the pictures for a round were still loading. */
  let early: ToPlayer[] = [];
  /** What you want to play, also before there is a room. */
  let mode: ModeId = 'hunt';
  let level = COOP_LEVELS[0]!.id;
  let hunt = HUNTS[0]!.id;
  /** What is picked in this mode. */
  const pickedIn = (m: ModeId): string => (modeOf(m).hunts ? hunt : modeOf(m).team ? level : sea);
  let sea = FIRST_MAP.id;
  /** A locked pearl you only look at. */
  let peek: string | undefined;
  let invited: string | undefined;
  /** You are on the way into a friend's room: how, for the site's statistics. */
  let came: Extract<GameEvent, { type: 'invite_join' }> | undefined;
  let busy: string | undefined;
  let note: CrewView['note'];
  /** Only the newest try to connect may change the screen. */
  let tries = 0;
  /** What to do as soon as the room is open. */
  let then: 'share' | 'start' | undefined;
  /** You were warned once that this leaves the room. */
  let sure = false;
  /** You are on the levels' map or in a level, and the room waits for you. */
  let aside = false;
  let inLevel = false;
  /** The room knows that you do not take part. */
  let away = false;
  const anyOf = (n: number): number => Math.floor(Math.random() * n);
  // Kept, so somebody who never chooses is the same fish every time.
  remember(give(remembered(), { name: NAMES[anyOf(NAMES.length)]!, color: anyOf(PAINTS.length) }));
  /** Where the device keeps nothing. */
  const spare = { name: NAMES[anyOf(NAMES.length)]!, color: anyOf(PAINTS.length) };
  const voice = makeVoice((text) => {
    if (match) return match.world.say(text, 5);
    if (aside) return bar.tell(text, true);
    note = { text };
    refresh();
  });

  const bar = makeRoomBar(voice.key, () => back());
  const paintBar = (): void => bar.update(link && room ? { code: link.code, you: room.you, players: room.players, round: room.phase === 'play', inLevel } : undefined);
  function sayAway(on: boolean): void {
    if (away === on) return;
    away = on;
    link?.say({ k: 'away', on });
  }
  let calm: ReturnType<typeof setTimeout> | undefined;
  /** Asks for a second tap, and forgets the first one after a while. */
  function warn(text: string): void {
    sure = true;
    clearTimeout(calm);
    calm = setTimeout(() => (sure = false), 5000);
    bar.tell(text, true);
  }
  /** From your own levels to your friends: to the room, or into the round that is on. */
  function back(): void {
    if (inLevel && !sure) return warn(ENDING);
    clearTimeout(calm);
    aside = sure = false;
    bar.hush();
    if (!link || !room) return toMap();
    sayAway(false);
    if (room.phase === 'play') begin(room);
    else toMap();
  }
  /** Out of the round, back to the map with the others' names on it. The room and the voices stay. */
  function leaveRound(): void {
    sayAway(true);
    toMap();
  }
  /** News of the room while you play alone. True when it takes you along. */
  function calls(m: NonNullable<typeof room>, before: typeof room): boolean {
    if (m.phase === 'play' && !away) {
      if (!inLevel && !held()) return true;
      sayAway(true);
    } else if (m.phase !== 'play' && !inLevel) sayAway(false);
    const came = m.players.find((p) => !before?.players.some((o) => o.id === p.id));
    if (came) {
      sound.play('tap');
      bar.tell(`${came.name} is here!`);
    } else if (m.phase === 'play' && before?.phase !== 'play') {
      sound.play('tap');
      bar.hush();
    }
    paintBar();
    return false;
  }

  const put = (next: () => void): void => {
    close();
    close = next;
  };
  /** The fish you want. Without a choice it is the last one you won. */
  function fishNow(): FishId {
    const had = remembered().me;
    const won = fishes();
    return won.find((f) => f === had.fish) ?? won.at(-1)!;
  }
  /** The room hears when your fish is another one. */
  function dress(): void {
    const mine = room?.players.find((p) => p.id === room!.you);
    if (mine && room!.phase !== 'play' && mine.fish !== fishNow()) link?.say({ k: 'fish', fish: fishNow() });
  }
  /** You, as the room will see you. */
  function card(): PlayerCard {
    const had = { ...spare, ...remembered().me };
    return { id: NOBODY, name: had.name, fish: fishNow(), color: had.color, mic: false, full: owner, coop: coop() };
  }
  function view(): CrewView {
    const players = room?.players ?? [card()];
    const now = room?.mode ?? mode;
    const chosen = (room?.phase === 'play' ? room.map : room?.next) ?? pickedIn(mode);
    const round = room?.phase === 'play';
    // What is played cannot change while a round is on.
    const leads = !round && (!room || link?.keeper !== undefined);
    const own = link?.own;
    const waiting: CrewView['note'] = room && players.length < 2 ? { text: own ? 'Waiting for the first friend…' : link?.told ? 'We are telling the host that you are here.' : 'You are the first one here. The next ones come to you.' } : undefined;
    const said = note ?? waiting;
    return {
      mode: now, chosen: peek ?? chosen, stops: stopsFor(now, players, save(), fishes()), you: room?.you ?? NOBODY, players, leads, fishes: fishes(), owner, sells: offer !== undefined,
      ...(link && room ? { code: link.code } : {}), ...(invited ? { invited } : {}), ...(busy ? { busy } : {}), ...(round ? { round, ends: link?.keeper !== undefined } : {}), ...(said ? { note: said } : {}),
      ...(own && !ended ? { own: { bell: own.bell ? bellState() : 'no' as const, rings: own.rings } } : {}),
    };
  }
  const refresh = (): void => map?.update(view());
  /** Without a room there is nothing to keep, and one that is still opening is not wanted any more. */
  const loose = (): void => {
    if (room) return;
    link?.leave();
    forget();
  };
  /** The map for friends, in place of whatever is there. */
  function toMap(): void {
    match = undefined;
    aside = inLevel = false;
    // You may come from under the pause menu, or out of the air.
    sound.hush(false);
    sound.surface(false);
    if (map) return refresh();
    put(() => undefined);
    show(() => {
      const made = createCrewMap(stage, host, view(), voice, {
        act, leave, me, pick,
        mode(id) {
          note = peek = undefined;
          mode = id;
          link?.keeper?.choose(id);
          link?.keeper?.goTo(pickedIn(id));
          refresh();
        },
        join: (code) => void connect(code),
        remove: (id) => link?.keeper?.remove(id),
        alone: () => {
          loose();
          alone();
        },
        exit: () => out(exit),
        async ring(on) {
          const { own, code } = link!;
          const push = on ? await signUp(own!.bell!) : null;
          if (push === undefined) return false;
          await setBell(code, own!.owner, push);
          return on;
        },
        async end() {
          await endLink(link!.code, link!.own!.owner);
          keepLink(undefined);
          ended = true;
        },
      });
      const { dispose } = made;
      map = { ...made, dispose: () => ((map = undefined), dispose()) };
      return map;
    });
  }
  /** Leaves this screen. With friends in the room it asks once more. */
  function out(go: () => void): void {
    if ((room?.players.length ?? 0) > 1 && !sure) {
      sure = true;
      note = { text: LEAVING, bad: true };
      return refresh();
    }
    link?.leave();
    forget();
    go();
  }
  function forget(): void {
    voice.exit();
    tries++;
    link = room = peek = invited = came = busy = note = then = undefined;
    ended = sure = aside = away = false;
    paintBar();
    round = 0;
    early = [];
    if (invitedTo(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  }
  function leave(): void {
    link?.leave();
    forget();
    toMap();
  }
  function over(why: Trouble): void {
    // You have left already.
    if (!link) return;
    const { code } = link;
    const wasAside = aside;
    forget();
    if (GOES_ON.has(why)) invited = code;
    note = { text: TROUBLE[why], bad: true };
    // Your own level goes on.
    if (wasAside) return bar.tell(TROUBLE[why], true);
    toMap();
  }

  function pick(id: string): void {
    note = undefined;
    sure = false;
    const now = view();
    if (now.stops.find((s) => s.id === id)?.state === 'shut') {
      peek = id;
      return refresh();
    }
    peek = undefined;
    if (modeOf(now.mode).hunts) hunt = id;
    else if (modeOf(now.mode).team) level = id;
    else sea = id;
    link?.keeper?.goTo(id);
    refresh();
  }
  /** Keeps a choice on this device and in the account. */
  function wear(change: Parameters<typeof decide>[1]): void {
    remember(decide(remembered(), change, Date.now()));
    changed();
  }
  function me(change: Me): void {
    // An empty name keeps the one you had.
    const name = cleanName(change.name ?? '') || card().name;
    wear({ ...change, ...(change.name === undefined ? {} : { name }) });
    if (change.name !== undefined) link?.say({ k: 'name', name });
    dress();
    if (change.color !== undefined) link?.say({ k: 'color', color: change.color });
    refresh();
  }
  function act(what: Act): void {
    note = undefined;
    sure = false;
    if (what === 'offer') return offer?.();
    if (what === 'join') return void connect(invited);
    if (what === 'back') return back();
    if (what === 'stop') return link?.keeper?.lobby();
    if (what === 'ready' || what === 'unready') return sayReady(what === 'ready');
    if (link) return what === 'invite' ? share() : link.keeper?.start();
    then = what === 'invite' ? 'share' : 'start';
    void connect();
  }
  const sayReady = (on: boolean): void => link?.say({ k: 'ready', on, map: room!.next });
  /** Phones open their own list of apps to send the link with. Elsewhere it is copied. */
  function share(): void {
    const { code } = link!;
    const invite = newInvite();
    const url = linkTo(code, invite);
    const say = (text: string): void => {
      note = { text };
      refresh();
    };
    const sheet = window.matchMedia('(pointer: coarse)').matches && navigator.share !== undefined;
    const sent = sheet ? navigator.share({ title: 'InkFish 2: Glowing Sea', text: `Come and swim with me! Room ${code}`, url }) : (navigator.clipboard?.writeText(url) ?? Promise.reject(new Error('no clipboard'))).then(() => say('Link copied. Send it to your friends.'));
    // Some browsers only allow this right after a tap, and opening the room took a moment.
    sent.then(() => track?.({ type: 'invite_send', invite, by: sheet ? 'share' : 'copy' })).catch((err: unknown) => (err instanceof Error && err.name === 'AbortError' ? undefined : say(`Your room is open. Tell your friends the code ${code}, or tap Invite again to send the link.`)));
  }
  /** Into the room with this code, or into one of your own. */
  async function connect(code?: string): Promise<void> {
    const mine = ++tries;
    const byLink = code !== undefined && code === invited;
    stay();
    busy = code ? 'Going to the room…' : 'Opening a room…';
    note = undefined;
    refresh();
    try {
      const known = myLink();
      const invite = byLink && invitedTo(location.hash) === code ? inviteIn(location.hash) : undefined;
      // Going back to a room of your own is no invitation.
      came = code && known?.code !== code ? { type: 'invite_join', by: byLink ? 'link' : 'code', ...(invite ? { invite } : {}) } : undefined;
      const made = await (code ? enterRoom(code, { hear, over }, known?.code === code ? known.owner : undefined) : ownRoom({ hear, over }, known));
      if (tries !== mine) return made.leave();
      link = made;
      voice.enter(made);
      if (made.own) keepLink({ code: made.code, owner: made.own.owner });
      const { name, fish, color } = card();
      made.say({ k: 'hello', v: VERSION, name, fish, color, coop: coop(), ...(owner ? { full: true } : {}), ...deviceName() });
    } catch (err: unknown) {
      if (!(err instanceof RoomError)) console.error('[inkfish2] could not connect', err);
      if (tries !== mine) return;
      const why = err instanceof RoomError ? err.trouble : 'no-way';
      busy = then = undefined;
      // This link leads nowhere: what is left is a room of your own.
      if (why === 'no-room') invited = undefined;
      else if (byLink) invited = code;
      note = { text: TROUBLE[why], bad: true };
      refresh();
    }
  }

  function begin(m: NonNullable<typeof room>): void {
    round = m.round;
    aside = inLevel = sure = false;
    sound.hush(false);
    match = undefined;
    early = [];
    put(() => undefined);
    const where = mapOf(m.map)!;
    // The map and the friends may come from chapters whose pictures are not here yet.
    const team = modeOf(m.mode).team === true;
    Promise.all([...[...new Set([where.biome ?? 'reef', ...present(m.players, m.you).map((p) => fishOf(p.fish).biome)])].map(loadBiome), ...(team ? [loadPictures([...STONE, ...picturesFor(coopOf(where.id)?.boss?.name), ...QUARRY_PICTURES[coopOf(where.id)?.quarry?.kind ?? 'bird']])] : [])]).then(() => {
      if (!room || room.phase !== 'play' || room.round !== m.round) return;
      const me = room.players.find((p) => p.id === m.you);
      if (!me) return;
      const players = present(room.players, room.you);
      // You may have gone on by yourself while it loaded.
      aside = inLevel = false;
      sayAway(false);
      show(() => (match = createMatch(stage, host, where, m.mode, me, players, { say: (msg, sure) => link?.say(msg, sure), menu, voice })));
      for (const e of early) match!.hear(e);
      early = [];
    }).catch((err: unknown) => {
      console.error('[inkfish2] could not start the round', err);
      link?.leave();
      over('lost');
    });
  }
  function join(players: NonNullable<typeof room>['players']): void {
    Promise.all(players.map((p) => loadBiome(fishOf(p.fish).biome))).then(() => match?.seat(present(room?.players ?? players, room?.you ?? NOBODY))).catch((err: unknown) => console.error('[inkfish2] a friend cannot be shown', err));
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
    const level = coopOf(room?.map ?? '');
    const where = level ? `${titleOf(level)} · ${level.name}` : `${modeOf(room?.mode ?? mode).name} · ${mapOf(room?.map ?? '')?.name ?? 'Your sea'}`;
    put(showMenu(match.ui, where, link?.keeper !== undefined, (room?.players ?? []).filter((p) => p.id !== room?.you), voice, { resume, leave: leaveRound, ...(link?.keeper ? { other: { text: otherOf(room?.mode ?? mode), go: () => link?.keeper?.lobby() } } : {}), remove: (id) => link?.keeper?.remove(id) }));
  }
  /** What the button says you get ready for. */
  const readyText = (m: NonNullable<typeof room>): string => {
    const [now, next] = [coopOf(m.map), coopOf(m.next)];
    if (now && next && now !== next) return `Ready for ${titleOf(next)}`;
    return now && m.end?.won === false ? 'Ready to try again' : 'Ready to play again';
  };
  const askAgain = (m: NonNullable<typeof room>): void => again?.update(m.players, m.you, readyText(m));
  function finish(m: NonNullable<typeof room>): void {
    const level = coopOf(m.map);
    const had = fishes();
    if (m.end?.won && level) finished(level.id, m.end.pearls);
    const prize: PartyFish | undefined = FISHES.find((f) => fishes().includes(f.id) && !had.includes(f.id));
    if (prize) {
      // As in the levels alone, you go on with the new one.
      wear({ fish: prize.id });
      dress();
    }
    if (!match) return toMap();
    // The host takes everybody back to the map, a friend only goes there.
    const toRoom = (): void => (link?.keeper ? link.keeper.lobby() : toMap());
    match.covered = true;
    sound.hush(false);
    sound.play(m.end?.won === false ? 'hurt' : 'win');
    const row = makeReadyRow(sayReady, link?.keeper && !level ? { text: 'Play again', go: () => link?.keeper?.start() } : undefined);
    again = row;
    askAgain(m);
    if (m.end && level) {
      const goesOn = m.next !== m.map;
      if (goesOn && link?.keeper) setPick(m.next);
      return put(showTeamResult(match.ui, level, m.end, link?.keeper !== undefined, prize, voice.row, goesOn, row, { other: (on) => choose(on ? m.next : m.map), room: toRoom }));
    }
    const color = (id: number): string => match!.friends.get(id)?.color ?? (id === m.you ? match!.color : paintOf(0));
    put(showResult(match.ui, m.mode, m.result.map((r) => ({ name: r.name, points: r.points, place: r.place, you: r.id === m.you, color: color(r.id) })), link?.keeper !== undefined, voice.row, row, { room: toRoom }));
  }
  function setPick(id: string): void {
    if (coopOf(id)?.hunt) hunt = id;
    else level = id;
  }
  /** The host picks what the team gets ready for. */
  function choose(id: string): void {
    setPick(id);
    link?.keeper?.goTo(id);
  }
  function hear(m: ToPlayer): void {
    if (m.k === 'talk') return voice.talk(m.ids);
    if (m.k !== 'room') return match ? match.hear(m) : void (early = keepEarly(early, m));
    // You have left already.
    if (!link) return;
    const before = room;
    room = m;
    busy = invited = undefined;
    if (before?.phase === 'play' && m.phase === 'lobby' && !link.keeper && !away) note = { text: 'The host ended the round to choose something else.' };
    if (came) track?.(came);
    came = undefined;
    if (before && before.players.length !== m.players.length) {
      note = undefined;
      sure = false;
    }
    voice.seat(m.you, m.players);
    dress();
    if (aside && !calls(m, before)) return;
    if (!before && link.keeper) return opened(link.keeper);
    // A friend had your own link open already: you came in as a guest, and can still send it on.
    if (then === 'share') share();
    then = undefined;
    // What you only looked at may be open now, with a friend who has got further.
    if (peek && link.keeper && view().stops.find((s) => s.id === peek)?.state !== 'shut') return pick(peek);
    // You left the round: it goes on without you, and the next one takes you along.
    if (away) {
      if (m.phase !== 'play') sayAway(false);
      return toMap();
    }
    if (m.phase === 'lobby') toMap();
    else if (m.phase === 'end') {
      // Whoever comes in now has not played this round: it is not theirs to keep.
      if (before?.phase === 'play') finish(m);
      else if (!before) toMap();
      else {
        if (match) askAgain(m);
        refresh();
      }
    } else if (m.round !== round) begin(m);
    else if (match) join(m.players);
    else refresh();
  }
  /** Your own room is there: it plays what you had picked. */
  function opened(keeper: NonNullable<Link['keeper']>): void {
    const next = then;
    then = undefined;
    keeper.choose(mode);
    keeper.goTo(pickedIn(mode));
    toMap();
    if (next === 'share') share();
    if (next === 'start') keeper.start();
  }
  return {
    open(code) {
      if (link) return aside ? back() : undefined;
      if (code) {
        invited = code;
        note = undefined;
      }
      bar.hush();
      level = (COOP_LEVELS[coop()] ?? COOP_LEVELS[0]!).id;
      toMap();
    },
    beside(spot, level) {
      inLevel = level;
      sure = false;
      bar.hush();
      if (!link || !room) return;
      aside = true;
      if (level) sayAway(true);
      else if (room.phase !== 'play') sayAway(false);
      bar.seatMic(level ? undefined : (host.querySelector('.mapside .keys') ?? undefined));
      spot.append(bar.root);
      paintBar();
    },
    mayExit() {
      if ((room?.players.length ?? 0) < 2 || sure) return true;
      warn(LEAVING);
      return false;
    },
    quit() {
      clearTimeout(calm);
      bar.hush();
      link?.leave();
      voice.exit();
      tries++;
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
