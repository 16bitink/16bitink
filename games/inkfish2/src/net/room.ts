/** Opens a room or joins one. Both give the same kind of link, so the game does not care which side it is on. */
import { makeKeeper, type Keeper } from '../party/keeper';
import { readToPlayer, writeToHost, type ToHost, type ToPlayer } from '../party/messages';
import { makeLine, type Line } from './peer';
import { answer, answerTo, callsFor, closeRoom, join, lookAt, openRoom, reopen, RoomError, type Own, type Seat as Opened, type Trouble } from './signal';
import { startTicker } from './ticker';

export interface Link {
  readonly code: string;
  /** Set on the host's side only. */
  readonly keeper?: Keeper;
  /** Set when the link to this room is yours. */
  readonly own?: Own | undefined;
  /** The owner of the link is being told that you are here. */
  readonly told: boolean;
  say(m: ToHost, sure?: boolean): void;
  /** Leaves. The host closes the room for everybody. */
  leave(): void;
}
export interface LinkEvents { hear(m: ToPlayer): void; over(why: Trouble): void }

/** How often the host asks for newcomers: in the lobby, and while playing. */
const ASK = 1200;
const ASK_PLAYING = 3000;
const TICK = 1000 / 30;
/** How long a guest waits for the host to answer, and then for the connection. */
const ANSWER_WAIT = 30_000;
const CONNECT_WAIT = 15_000;
/** Connections at once, with those still on their way in, and how long one may stay without saying who it is. */
const MAX_LINES = 10;
const HELLO_WAIT = 10_000;
/** What is remembered about a link of your own. */
export interface Mine { readonly code: string; readonly owner: string }
const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** A page that was left and brought back by the browser still shows a room it is no longer in. */
const returned = (gone: () => boolean, on: LinkEvents) => (e: PageTransitionEvent): void => {
  if (e.persisted && gone()) on.over('lost');
};

/** Your own room: the one your last link leads to, so a posted link keeps working, or a new one. */
export async function ownRoom(on: LinkEvents, mine: Mine | undefined): Promise<Link> {
  if (mine) {
    try {
      return await enterRoom(mine.code, on, mine.owner);
    } catch (err) {
      if (!(err instanceof RoomError) || err.trouble !== 'no-room') throw err;
    }
  }
  return hostRoom(on, await openRoom());
}
/** Goes where a link leads. When nobody is there, you open the room and the next ones come to you. */
export async function enterRoom(code: string, on: LinkEvents, owner?: string): Promise<Link> {
  const { live, ice, own } = await lookAt(code, owner);
  if (!live) {
    try {
      return hostRoom(on, await reopen(code, owner));
    } catch (err) {
      // Somebody was quicker.
      if (!(err instanceof RoomError) || err.trouble !== 'taken') throw err;
    }
  }
  return joinRoom(code, ice, on, own);
}

function hostRoom(on: LinkEvents, { code, key: first, ice, own, told }: Opened): Link {
  let key = first;
  const keeper = makeKeeper();
  let open = true;
  const lines = new Set<Line>();

  async function letIn(id: string, offer: string): Promise<void> {
    if (keeper.full || lines.size >= MAX_LINES) return void (await answer(code, key, id, { refused: 'full' }));
    let seat: ReturnType<Keeper['greet']> | undefined;
    const line: Line = makeLine(ice, {
      open() {
        // The room closed while this friend was on the way in.
        if (!open) return line.close();
        seat = keeper.greet(line);
        setTimeout(() => seat?.known === false && line.close(), HELLO_WAIT);
      },
      hear: (raw) => seat?.hear(raw),
      gone() {
        lines.delete(line);
        seat?.gone();
      },
    });
    lines.add(line);
    // Someone who never gets through must not stay half connected.
    const giveUp = setTimeout(() => !seat && line.close(), ANSWER_WAIT);
    try {
      await answer(code, key, id, { answer: await line.accept(offer) });
    } catch (err) {
      clearTimeout(giveUp);
      line.close();
      throw err;
    }
  }
  /** The server forgot this room, after a restart or a long sleep. Opens it again, unless somebody else has. */
  async function regain(): Promise<void> {
    try {
      const again = await reopen(code, own?.owner);
      if (open) key = again.key;
      else closeRoom(code, again.key);
    } catch (err) {
      if (!open || !(err instanceof RoomError) || (err.trouble !== 'taken' && err.trouble !== 'no-room')) return;
      // Whoever is here plays on, only nobody new can come.
      deaf = true;
      if (keeper.count > 1) return;
      leave();
      on.over(err.trouble);
    }
  }
  let deaf = false;
  let asking = false;
  let asked = -Infinity;
  async function listen(): Promise<void> {
    try {
      const calls = await callsFor(code, key);
      if (open) for (const c of calls) letIn(c.id, c.offer).catch((err: unknown) => console.warn('[inkfish2] a friend could not connect', err));
    } catch (err) {
      if (open && err instanceof RoomError && err.trouble === 'no-room') await regain();
    }
  }
  /** Runs on the ticker, which goes on in a hidden page: a host who looks at another tab still lets friends in. */
  function beat(): void {
    const now = performance.now();
    keeper.tick(now);
    if (asking || deaf || now - asked < (keeper.phase === 'play' ? ASK_PLAYING : ASK)) return;
    asked = now;
    asking = true;
    listen().finally(() => (asking = false));
  }
  const stop = startTicker(TICK, beat);
  // The host plays through the same door as everybody else.
  const mine = keeper.greet({
    send: (text) => {
      const m = readToPlayer(text);
      if (m) queueMicrotask(() => open && on.hear(m));
    },
    close: () => undefined,
  });
  const back = returned(() => !open, on);
  /** The browser may bring back a page it hid, so only then somebody still has to say that the room is gone. */
  const leave = (hidden?: PageTransitionEvent): void => {
    if (!hidden) window.removeEventListener('pageshow', back);
    if (!open) return;
    open = false;
    stop();
    keeper.close();
    closeRoom(code, key);
    window.removeEventListener('pagehide', leave);
  };
  window.addEventListener('pagehide', leave);
  window.addEventListener('pageshow', back);
  return { code, keeper, own, told, leave: () => leave(), say: (m) => mine.hear(writeToHost(m)) };
}

async function joinRoom(code: string, ice: RTCIceServer[], on: LinkEvents, own: Own | undefined): Promise<Link> {
  let state: 'calling' | 'open' | 'over' = 'calling';
  let opened: () => void = () => undefined;
  let failed: (err: Error) => void = () => undefined;
  const through = new Promise<void>((yes, no) => {
    opened = yes;
    failed = no;
  });
  // It may fail before anybody waits for it.
  through.catch(() => undefined);
  const finish = (why: Trouble): void => {
    if (state === 'over') return;
    const was = state;
    state = 'over';
    window.removeEventListener('pagehide', leave);
    window.removeEventListener('pageshow', back);
    line.close();
    if (was === 'open') on.over(why);
    else failed(new RoomError(why === 'lost' ? 'no-way' : why));
  };
  const line = makeLine(ice, {
    open() {
      state = 'open';
      opened();
    },
    hear(raw) {
      const m = readToPlayer(raw);
      if (m?.k === 'bye') finish(m.why);
      else if (m) on.hear(m);
    },
    gone: () => finish('lost'),
  });
  const back = returned(() => state === 'over', on);
  function leave(hidden?: PageTransitionEvent): void {
    if (!hidden) window.removeEventListener('pageshow', back);
    if (state === 'over') return;
    line.send(writeToHost({ k: 'bye' }), true);
    state = 'over';
    window.removeEventListener('pagehide', leave);
    // A moment for the goodbye to get there.
    setTimeout(line.close, 200);
  }
  window.addEventListener('pagehide', leave);
  window.addEventListener('pageshow', back);
  try {
    const call = await join(code, await line.offer(), own?.owner);
    const until = Date.now() + ANSWER_WAIT;
    let got: string | undefined;
    while (!(got = await answerTo(code, call))) {
      if (Date.now() > until) throw new RoomError('no-way');
      await pause(700);
    }
    await line.settle(got);
    const timer = setTimeout(() => finish('no-way'), CONNECT_WAIT);
    await through;
    clearTimeout(timer);
  } catch (err) {
    state = 'over';
    window.removeEventListener('pagehide', leave);
    window.removeEventListener('pageshow', back);
    line.close();
    throw err;
  }
  return { code, own, told: false, leave: () => leave(), say: (m, sure = true) => line.send(writeToHost(m), sure) };
}
