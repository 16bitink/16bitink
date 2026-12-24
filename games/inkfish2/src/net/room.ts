/** Opens a room or joins one. Both give the same kind of link, so the game does not care which side it is on. */
import { makeKeeper, type Keeper } from '../party/keeper';
import { readToPlayer, writeToHost, type ToHost, type ToPlayer } from '../party/messages';
import { makeLine, type Line } from './peer';
import { answer, answerTo, callsFor, closeRoom, join, lookAt, openRoom, RoomError, type Trouble } from './signal';
import { startTicker } from './ticker';

export interface Link {
  readonly code: string;
  /** Set on the host's side only. */
  readonly keeper?: Keeper;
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
const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** A page that was left and brought back by the browser still shows a room it is no longer in. */
const returned = (gone: () => boolean, on: LinkEvents) => (e: PageTransitionEvent): void => {
  if (e.persisted && gone()) on.over('lost');
};

export async function hostRoom(on: LinkEvents): Promise<Link> {
  const { code, key, ice } = await openRoom();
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
  async function listen(): Promise<void> {
    while (open) {
      try {
        for (const c of await callsFor(code, key)) letIn(c.id, c.offer).catch((err: unknown) => console.warn('[inkfish2] a friend could not connect', err));
      } catch (err) {
        // The room is gone: whoever is here plays on, only nobody new can come.
        if (err instanceof RoomError && err.trouble === 'no-room') return;
      }
      await pause(keeper.phase === 'play' ? ASK_PLAYING : ASK);
    }
  }
  listen().catch((err: unknown) => console.error('[inkfish2] the room stopped listening', err));

  const stop = startTicker(TICK, () => keeper.tick(performance.now()));
  // The host plays through the same door as everybody else.
  const mine = keeper.greet({
    send: (text) => {
      const m = readToPlayer(text);
      if (m) queueMicrotask(() => open && on.hear(m));
    },
    close: () => undefined,
  });
  const leave = (): void => {
    if (!open) return;
    open = false;
    stop();
    keeper.close();
    closeRoom(code, key);
    window.removeEventListener('pagehide', leave);
  };
  window.addEventListener('pagehide', leave);
  window.addEventListener('pageshow', returned(() => !open, on));
  return { code, keeper, leave, say: (m) => mine.hear(writeToHost(m)) };
}

export async function joinRoom(code: string, on: LinkEvents): Promise<Link> {
  const ice = await lookAt(code);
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
  function leave(): void {
    if (state === 'over') return;
    line.send(writeToHost({ k: 'bye' }), true);
    state = 'over';
    window.removeEventListener('pagehide', leave);
    // A moment for the goodbye to get there.
    setTimeout(line.close, 200);
  }
  window.addEventListener('pagehide', leave);
  window.addEventListener('pageshow', returned(() => state === 'over', on));
  try {
    const call = await join(code, await line.offer());
    const until = Date.now() + ANSWER_WAIT;
    let got: string | undefined;
    while (!(got = await answerTo(code, call))) {
      if (Date.now() > until) throw new RoomError('no-room');
      await pause(700);
    }
    await line.settle(got);
    const timer = setTimeout(() => finish('no-way'), CONNECT_WAIT);
    await through;
    clearTimeout(timer);
  } catch (err) {
    state = 'over';
    window.removeEventListener('pagehide', leave);
    line.close();
    throw err;
  }
  return { code, leave, say: (m, sure = true) => line.send(writeToHost(m), sure) };
}
