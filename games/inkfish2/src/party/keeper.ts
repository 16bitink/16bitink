/** Runs a room on the host's device: who is in it, when a round starts and ends, and the shared sea. Knows nothing about WebRTC. */
import { readToHost, writeToPlayer, type TeamEnd, type Phase, type PlayerCard, type ToHost, type ToPlayer } from './messages';
import { HUNTS } from '../coop/hunts';
import { COOP_LEVELS, coopOf, coopOpen, needsFull, type CoopLevel } from '../coop/levels';
import { FIRST_MAP, isOpen, mapOf, MAPS, type PartyMap } from './maps';
import { ALONE_MODE, DEFAULT_MODE, modeOf, type ModeId } from './modes';
import { cleanName, freePaint, MAX_PLAYERS, VERSION } from './rules';
import { makeSea, type Sea } from './sea';

/** The way to one player. */
export interface Wire {
  /** `sure` messages always arrive, in order. The others are quick and may get lost. */
  send(text: string, sure: boolean): void;
  close(): void;
}
export interface Keeper {
  /** Someone connected. Give it what they send, and tell it when they are gone. */
  greet(wire: Wire): { hear(raw: unknown): void; gone(): void; /** It has said who it is. */ readonly known: boolean; /** Its place in the room, once it is known. */ readonly id: number | undefined };
  readonly full: boolean;
  readonly phase: Phase;
  readonly count: number;
  /** Starts right away. Friends start a round by all being ready; this is for one alone. */
  start(): void;
  /** Picks what to play. Not during a round. */
  choose(mode: ModeId): void;
  /** Picks where to play. Not during a round, and only a map that is open for this room. */
  goTo(map: string): void;
  /** Takes somebody out of the room. The same device does not get back in. */
  remove(id: number): void;
  /** Whether one player's voice goes to another: the microphone is on, and the other has not muted it. */
  hears(listener: number, speaker: number): boolean;
  /** Tells everybody who is talking, when that changes. */
  talking(ids: readonly number[]): void;
  /** Back to the room, all of them. In the middle of a round that ends it, and nobody has won. */
  lobby(): void;
  /** Call many times a second, with the time in milliseconds. */
  tick(now: number): void;
  /** Ends the round this many seconds from now. For the bots in dev/. */
  hurry(seconds: number): void;
  skip(seconds: number): void;
  give(id: number, points: number): void;
  close(): void;
}

/** News of the sea goes out this often, in milliseconds. The many small fish take turns, half of them in each message. */
const EVERY = 33;
/** More lives than anyone can use up in one round. */
const LIVES = 1000;
const MAX_STEP = 0.05;
/** After a longer pause than this, the time is skipped and not caught up. */
const MAX_PAUSE = 2;
/** Messages a second from one player before the rest is ignored. */
const MAX_TALK = 90;
/** Presses of the microphone button that everybody hears of at once, and after how many milliseconds the last of more counts. */
const MAX_TURNS = 4;
const TURNS_IN = 1500;
interface Seat { readonly wire: Wire; card?: PlayerCard; who?: string | undefined; /** Those it does not want to hear. */ readonly mutes: Set<number>; /** Its microphone, as it last said. */ mic: boolean; turns: number; turned: number; talk: number; since: number }

export function makeKeeper(mapId = FIRST_MAP.id, random: () => number = Math.random): Keeper {
  let wish = MAPS.find((m) => m.id === mapId) ?? FIRST_MAP;
  /** The level for friends the host picked. */
  let level = COOP_LEVELS[0]!;
  /** And the hunt. */
  let hunt = HUNTS[0]!;
  let end: TeamEnd | null = null;
  /** Where this round is. It stays, also when the one with the full game leaves. */
  let here = wish;
  const seats = new Set<Seat>();
  let phase: Phase = 'lobby';
  let mode: ModeId = DEFAULT_MODE;
  /** What this round is. Alone there is nobody to beat, so it is a swim until friends come. */
  let kind: ModeId = mode;
  const removed = new Set<string>();
  let sea: Sea | undefined;
  let round = 0;
  /** The lives of those who left this round, by device, or by place in the room. */
  const left = new Map<string, number>();
  let nextId = 0;
  let result: Extract<ToPlayer, { k: 'room' }>['result'] = [];
  let last: number | undefined;
  let clock = 0;
  let sent = 0;
  let half: 0 | 1 = 1;
  let talks = '';

  const seated = (): Seat[] => [...seats].filter((s) => s.card);
  /** Those who play when a round starts. The others are in a level of their own. */
  const present = (): Seat[] => seated().filter((s) => !s.card!.away);
  const cards = (): PlayerCard[] => seated().map((s) => s.card!);
  /** The map the host picked, while somebody here has the full game or it is a free one. */
  const chosen = (): PartyMap => (modeOf(mode).hunts ? (canHunt(hunt) ? hunt : HUNTS[0]!) : modeOf(mode).team ? (isOpenTogether(level.number) ? level : COOP_LEVELS[0]!) : isOpen(wish, cards().some((c) => c.full)) ? wish : FIRST_MAP);
  const canHunt = (l: CoopLevel): boolean => !needsFull(l, cards().some((c) => c.full));
  /** Whoever got furthest opens the levels for everybody in the room. */
  const isOpenTogether = (n: number): boolean => coopOpen(COOP_LEVELS[n - 1]!, Math.max(0, ...cards().map((c) => c.coop)), cards().some((c) => c.full));
  function tellAll(m: ToPlayer, sure: boolean, to = seated()): void {
    const text = writeToPlayer(m);
    for (const s of to) s.wire.send(text, sure);
  }
  /** What they are ready for. Something else, and everybody is asked again. */
  let plan = '';
  const unready = (): void => {
    for (const s of seated()) if (s.card!.ready) s.card = { ...s.card!, ready: false };
  };
  function tellRoom(): void {
    if (plan !== (plan = `${mode} ${chosen().id}`)) unready();
    for (const s of seated()) s.wire.send(writeToPlayer({ k: 'room', you: s.card!.id, phase, map: (phase === 'lobby' ? chosen() : here).id, next: chosen().id, mode: phase === 'lobby' ? mode : kind, players: cards(), round, result, end }), true);
  }
  /** The last one is ready, or the one they waited for has gone. */
  function startIfReady(): void {
    const here = present();
    if (phase !== 'play' && here.length > 1 && here.every((s) => s.card!.ready)) start();
  }
  function start(): void {
    const alone = present().length < 2;
    if (phase === 'play' || (alone && modeOf(mode).team)) return;
    round++;
    kind = alone ? ALONE_MODE : mode;
    left.clear();
    here = chosen();
    sea = makeSea(here, random, round * LIVES, modeOf(kind));
    for (const s of present()) sea.join(s.card!.id);
    result = [];
    end = null;
    phase = 'play';
    unready();
    tellRoom();
  }
  function turnAway(s: Seat, why: 'full' | 'version' | 'removed'): void {
    s.wire.send(writeToPlayer({ k: 'bye', why }), true);
    seats.delete(s);
    // A moment for the message to get there.
    setTimeout(() => s.wire.close(), 500);
  }
  const keyOf = (s: Seat): string => s.who ?? `#${s.card!.id}`;
  function outOfSea(s: Seat): void {
    const lives = sea?.leave(s.card!.id);
    if (lives !== undefined) left.set(keyOf(s), lives);
  }
  /** Nobody swims there any more: the round is over, and nobody has won it. */
  function endEmpty(): void {
    if (phase !== 'play' || present().length) return;
    sea = undefined;
    phase = 'lobby';
  }
  function drop(s: Seat): void {
    if (!seats.delete(s) || !s.card) return;
    outOfSea(s);
    endEmpty();
    tellRoom();
    startIfReady();
  }
  /** Two friends may type the same name. */
  function ownName(name: string): string {
    const taken = new Set(cards().map((c) => c.name));
    if (!taken.has(name)) return name;
    const short = [...name].slice(0, 11).join('');
    for (let n = 2; ; n++) {
      const other = cleanName(`${short} ${n}`);
      if (!taken.has(other)) return other;
    }
  }
  function turnMic(s: Seat): void {
    if (!s.card || s.card.mic === s.mic) return;
    s.turns++;
    s.card = { ...s.card, mic: s.mic };
    tellRoom();
  }
  function hear(s: Seat, m: ToHost): void {
    if (m.k === 'hello') {
      if (s.card) return;
      if (m.v !== VERSION) return turnAway(s, 'version');
      if (m.who && removed.has(m.who)) return turnAway(s, 'removed');
      if (seated().length >= MAX_PLAYERS) return turnAway(s, 'full');
      s.card = { id: nextId++, name: ownName(m.name), fish: m.fish, color: freePaint(m.color, cards().map((c) => c.color), random), mic: false, full: m.full === true, coop: m.coop ?? 0 };
      s.who = m.who;
      if (phase === 'play') sea?.join(s.card.id, left.get(keyOf(s)));
      return tellRoom();
    }
    if (!s.card) return;
    const { id } = s.card;
    if (m.k === 'bye') {
      drop(s);
      s.wire.close();
    } else if (m.k === 'fish') {
      if (phase === 'play' || s.card.fish === m.fish) return;
      s.card = { ...s.card, fish: m.fish };
      tellRoom();
    } else if (m.k === 'name') {
      if (phase === 'play' || s.card.name === m.name) return;
      // Its own old name does not count as taken.
      s.card = { ...s.card, name: '' };
      s.card = { ...s.card, name: ownName(m.name) };
      tellRoom();
    } else if (m.k === 'color') {
      if (phase === 'play' || cards().some((c) => c.color === m.color)) return;
      s.card = { ...s.card, color: m.color };
      tellRoom();
    } else if (m.k === 'away') {
      if ((s.card.away ?? false) === m.on) return;
      s.card = { ...s.card, away: m.on, ready: false };
      if (m.on) {
        outOfSea(s);
        endEmpty();
      } else if (phase === 'play') sea?.join(id, left.get(keyOf(s)));
      tellRoom();
      startIfReady();
    } else if (m.k === 'ready') {
      // It may have looked at a map the host has just left.
      if (phase === 'play' || s.card.away || (s.card.ready ?? false) === m.on || (m.on && m.map !== chosen().id)) return;
      s.card = { ...s.card, ready: m.on };
      tellRoom();
      startIfReady();
    } else if (m.k === 'mic') {
      s.mic = m.on;
      if (clock - s.turned > TURNS_IN) [s.turned, s.turns] = [clock, 0];
      if (s.turns < MAX_TURNS) turnMic(s);
    } else if (m.k === 'mute') {
      if (!m.on) s.mutes.delete(m.id);
      else if (cards().some((c) => c.id === m.id)) s.mutes.add(m.id);
    } else if (phase !== 'play') return;
    else if (m.k === 'me') sea?.moved(id, m);
    else if (m.k === 'use') sea?.use(id);
    else sea?.claim(id, m.what, m.i, m.turn);
  }
  function finish(): void {
    const names = new Map(cards().map((c) => [c.id, c.name]));
    result = sea!.scores().flatMap(({ id, points, place }) => (names.has(id) ? [{ id, points, place, name: names.get(id)! }] : []));
    phase = 'end';
    const { team, time } = sea!;
    end = team ? { won: team.result === 'won', seconds: Math.round(time), pearls: team.view.pearls.flatMap((on, i) => (on ? [i] : [])) } : null;
    // Everybody who was there has finished it, not only the host. Hunts have numbers of their own and open no puzzles.
    if (end?.won && !coopOf(here.id)?.hunt) for (const s of present()) s.card = { ...s.card!, coop: Math.max(s.card!.coop, here.number) };
    if (end?.won) goOn();
    sea = undefined;
    tellRoom();
  }
  /** What comes after a level or a hunt they have won, if it is open to them. */
  function goOn(): void {
    const after = (here as CoopLevel).number;
    if (coopOf(here.id)?.hunt) hunt = HUNTS[after] && canHunt(HUNTS[after]) ? HUNTS[after] : hunt;
    else if (COOP_LEVELS[after] && isOpenTogether(after + 1)) level = COOP_LEVELS[after];
  }

  return {
    greet(wire) {
      const s: Seat = { wire, mutes: new Set(), mic: false, turns: 0, turned: 0, talk: 0, since: 0 };
      seats.add(s);
      return {
        hear(raw) {
          if (!seats.has(s)) return;
          if (clock - s.since > 1000) [s.since, s.talk] = [clock, 0];
          if (++s.talk > MAX_TALK) return;
          const m = readToHost(raw);
          if (m) hear(s, m);
        },
        gone: () => drop(s),
        get known() {
          return s.card !== undefined;
        },
        get id() {
          return s.card?.id;
        },
      };
    },
    get full() {
      return seated().length >= MAX_PLAYERS;
    },
    get phase() {
      return phase;
    },
    get count() {
      return seated().length;
    },
    start,
    choose(next) {
      if (phase === 'play' || next === mode) return;
      mode = next;
      tellRoom();
    },
    goTo(id) {
      const to = coopOf(id);
      if (to?.hunt) {
        if (phase === 'play' || to === hunt || !canHunt(to)) return;
        hunt = to;
        return tellRoom();
      }
      if (to) {
        if (phase === 'play' || to === level || !isOpenTogether(to.number)) return;
        level = to;
        return tellRoom();
      }
      const next = mapOf(id);
      if (!next || phase === 'play' || next === chosen() || !isOpen(next, cards().some((c) => c.full))) return;
      wish = next;
      tellRoom();
    },
    remove(id) {
      const s = seated().find((o) => o.card!.id === id);
      if (!s) return;
      if (s.who) removed.add(s.who);
      s.wire.send(writeToPlayer({ k: 'bye', why: 'removed' }), true);
      drop(s);
      setTimeout(() => s.wire.close(), 500);
    },
    hears(listener, speaker) {
      if (listener === speaker) return false;
      const to = seated().find((s) => s.card!.id === listener);
      return to !== undefined && !to.mutes.has(speaker) && cards().some((c) => c.id === speaker && c.mic);
    },
    talking(ids) {
      const now = cards().filter((c) => c.mic && ids.includes(c.id)).map((c) => c.id);
      if (talks === (talks = now.join())) return;
      tellAll({ k: 'talk', ids: now }, true);
    },
    lobby() {
      if (phase === 'lobby') return;
      sea = undefined;
      phase = 'lobby';
      unready();
      tellRoom();
    },
    hurry: (seconds) => sea?.hurry(seconds),
    skip: (seconds) => sea?.skip(seconds),
    give: (id, points) => sea?.give(id, points),
    tick(now) {
      const passed = last === undefined ? 0 : (now - last) / 1000;
      last = now;
      clock = now;
      for (const s of seated()) if (s.card!.mic !== s.mic && now - s.turned > TURNS_IN) turnMic(s);
      if (phase !== 'play' || !sea || passed > MAX_PAUSE) return;
      for (let rest = passed; rest > 0; rest -= MAX_STEP) sea.step(Math.min(rest, MAX_STEP));
      for (const m of sea.news()) tellAll(m, true, present());
      if (sea.left <= 0) return finish();
      if (now - sent < EVERY - 5) return;
      sent = now;
      sea.mark(now);
      const view = sea.view(now);
      half = half ? 0 : 1;
      tellAll({ ...view, half, prey: view.prey.filter((_, i) => i % 2 === half), flyers: half ? null : view.flyers, crabs: half ? view.crabs : null }, false, present());
    },
    close() {
      tellAll({ k: 'bye', why: 'left' }, true);
      for (const s of [...seats]) setTimeout(() => s.wire.close(), 300);
      seats.clear();
    },
  };
}
