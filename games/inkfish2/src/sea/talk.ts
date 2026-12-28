/** The story in the water: who tells it, with a bubble over their head, what they miss, and the thump that goes through the sea. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import { floorBelow } from '../levels/field';
import type { Point } from '../levels/types';
import { openWay } from '../play/food';
import type { World } from '../play/world';
import { el } from '../ui/dom';
import { makeFloating } from './floating';
import type { BossId } from './lairs';
import { makeStanding } from './standing';
import { clipOf, spokenBy, timeOf } from './voices';
import { DOUBLE, EVERY, HEARD, linesFor, readTime, stepOf, strength, swell, TELLERS, tellerNow, type Missing, type Teller } from './tale';

/** They talk to you from this near, beside your own size, and stop when you are this far. */
const HEARS = 4.2;
const LEAVES = 10;
const TAKE = 1.1;
const SHOWS = 58;
/** Seconds: what you bring flies over, then the horn is blown, and the answer comes. */
const GIVES = 0.9;
const BLOWS = 0.5;
const ANSWERS = 3;
const TALKS_ON = 4.4;
/** Seconds: what you find goes into your light. */
const GOES_IN = 0.55;
/** Now and then they play again when you are near: so long after a thump, for so long, and this loud. */
const REPLIES = 2;
const PLAYS_FOR = 2.2;
const SOFTLY = 0.35;
const LISTENS = 26;
/** A shimmer in its colour round your fish, so many times a second. */
const SHIMMER = 9;
/** The first thump, and how long after a giant's farewell the sea answers. */
const FIRST = 7;
const HUSH = 1.4;
/** What each of them sounds like. */
export const PLAYS = { horn: 'horn', seed: 'song', pipe: 'pipe', hand: 'ticks' } as const;
const GOLD = '#ffc85a';
/** Their voices are fetched from here. */
const REHEARSES = 40;
/** A line stays until it was said, and a little longer. */
const BREATHES = 0.45;
/** Seconds until somebody says the same to you again. */
const FORGETS = 90;
export const timeFor = (line: string): number => Math.max(readTime(line), timeOf(line) + BREATHES);
/** The bubble keeps this far from the edges, as a share of the picture. */
const EDGE = 0.2;

export interface Talk {
  /** 0 to 1: the light of the thump that goes through the water now. */
  readonly beat: number;
  /** Somebody is talking to you. */
  readonly busy: boolean;
  step(dt: number, t: number, quiet: boolean): void;
}
export interface TalkEvents {
  tell(text: string): void;
  /** Can wait until other news was read. */
  say(text: string): void;
  /** Something of the story was done. */
  marked(teller: Teller): void;
  /** You brought what was missing. */
  thanked(teller: Teller): void;
  /** What you carry has changed. */
  carries(things: readonly Missing[]): void;
  /** The sea goes thump: how long to the next one, when the usual is this long. */
  thumped(usual: number): number;
}

export function makeTalk(w: World, ui: HTMLElement, marks: Set<string>, awake: ReadonlySet<BossId>, on: TalkEvents): Talk {
  const { place, you } = w;
  const p = you.root.position;
  const bubble = el('div', 'bubble');
  bubble.setAttribute('role', 'status');
  ui.append(bubble);
  const people = TELLERS.map((q) => {
    const foot = floorBelow(place.field, ...q.at);
    const view = makeStanding(place, `npc_${q.id}`, { foot: [q.at[0], foot], tall: q.tall, light: q.light, holds: q.item.key });
    const head: Point = [q.at[0], foot + q.tall];
    return { q, view, head, middle: [q.at[0], foot + q.tall * 0.5] as Point, item: makeFloating(place, `item_${q.item.key}`, q.item), at: new THREE.Vector2(...q.item.at),
      /** Seconds since you took it, seconds it still plays, how much it plays now (0 to 1), and seconds until it does. */ taken: 99, plays: 0, use: 0, soon: -1, ready: false };
  });
  w.calm = people.map(({ middle }) => new THREE.Vector2(...middle));
  w.firm = () => people.flatMap(({ view }) => view.solid());
  type One = (typeof people)[number];
  let speaker: One | undefined;
  let lines: readonly string[] = [];
  let line = 0;
  let left = 0;
  /** Said already, until you leave. */
  let told: One | undefined;
  /** The last line each of them said to the end, and when. */
  const said = new Map<One, { readonly text: string; readonly at: number }>();
  let now = 0;
  let giving: { readonly who: One; time: number; readonly from: THREE.Vector2 } | undefined;
  let next = FIRST;
  let since = 99;
  let again = -1;
  let hush = HUSH;
  let heard = false;
  let thumps = 0;
  let sparkles = 0;
  let carried = '';

  const mark = (who: One, what: string): void => {
    marks.add(`${who.q.id}-${what}`);
    on.marked(who.q);
  };
  function thump(loud = 1): void {
    const k = Math.min(1, strength(awake.size) * loud);
    sound.play('thump', { gain: 0.35 + k });
    since = 0;
    again = awake.size >= DOUBLE ? 0.34 : -1;
    next = on.thumped(EVERY);
    thumps++;
    for (const who of people) {
      who.view.tick();
      if (thumps % 2 === 0 && marks.has(`${who.q.id}-done`) && Math.hypot(p.x - who.middle[0], p.y - who.middle[1]) < LISTENS) who.soon = REPLIES;
    }
  }
  function speak(who: One, says: readonly string[]): void {
    speaker = who;
    lines = says;
    line = 0;
    show();
  }
  function show(): void {
    bubble.textContent = lines[line]!;
    left = timeFor(lines[line]!);
    const clip = clipOf(lines[line]!);
    if (clip) sound.speak(clip);
  }
  function spoken(who: One): void {
    speaker = undefined;
    told = who;
    said.set(who, { text: lines.at(-1)!, at: now });
    if (stepOf(who.q, marks, awake) === 'ask') mark(who, 'met');
  }
  function visit(who: One, dt: number): void {
    const far = Math.hypot(p.x - who.middle[0], p.y - who.middle[1]) - you.size;
    if (!who.ready && far < REHEARSES) {
      who.ready = true;
      sound.rehearse(spokenBy(who.q).map(([clip]) => clip));
    }
    if (told === who && far > LEAVES) told = undefined;
    if (speaker === who) {
      if (far > LEAVES) {
        // Not heard to the end: it is said again next time.
        speaker = undefined;
        sound.silence();
        return;
      }
      if ((left -= dt) > 0) return;
      if (++line < lines.length) show();
      else spoken(who);
      return;
    }
    // Not through a rock.
    if (speaker || giving || far > HEARS || w.air > 0 || !openWay(w, who.head[0], who.head[1] + 0.4)) return;
    if (stepOf(who.q, marks, awake) === 'bring') {
      giving = { who, time: 0, from: new THREE.Vector2(p.x, p.y) };
      speak(who, linesFor(who.q, marks, awake, w.step));
      return;
    }
    if (told === who) return;
    const says = linesFor(who.q, marks, awake, w.step);
    const before = said.get(who);
    if (before?.text !== says.at(-1) || now - before!.at > FORGETS) speak(who, says);
  }
  /** It flies over, is blown, and something answers. */
  function give(dt: number): void {
    const g = giving!;
    const { who } = g;
    const before = g.time;
    const passed = (at: number): boolean => before < at && g.time >= at;
    // First it says its thanks. Then everybody is quiet, and it plays.
    if (g.time < GIVES || speaker !== who) g.time += dt;
    const k = THREE.MathUtils.smoothstep(g.time, 0, GIVES);
    const to = who.view.spot();
    // In a small bow, out of your light and into place.
    who.at.set(g.from.x + (to.x - g.from.x) * k, g.from.y + (to.y - g.from.y) * k + Math.sin(k * Math.PI) * 1.4);
    if (passed(GIVES + BLOWS * 0.4)) who.plays = ANSWERS - BLOWS;
    if (passed(GIVES)) {
      place.burst(who.at.x, who.at.y, who.q.item.light, 50, 5, 1.2);
      marks.add(`${who.q.id}-met`);
      mark(who, 'done');
      on.thanked(who.q);
    }
    if (passed(GIVES + BLOWS)) {
      sound.play(PLAYS[who.q.item.key]);
      place.ring(who.at.x, who.at.y, who.q.item.light, 9);
      next = EVERY;
    }
    if (passed(GIVES + ANSWERS)) {
      thump(1.5);
      place.ring(who.middle[0], who.middle[1] - 2, GOLD, 16);
    }
    if (g.time < GIVES + TALKS_ON) return;
    giving = undefined;
    speak(who, awake.has(who.q.boss) ? who.q.says.awake : who.q.says.giant);
  }
  function carry(who: One, dt: number, t: number): void {
    const step = stepOf(who.q, marks, awake);
    const free = step === 'ask' || step === 'fetch';
    if (free && w.air <= 0 && Math.hypot(p.x - who.at.x, p.y - who.at.y) < TAKE + you.size) {
      mark(who, 'item');
      who.taken = 0;
      you.flash = 1;
      sound.play('lantern');
      place.burst(who.at.x, who.at.y, who.q.item.light, 90, 7, 1.4);
      on.tell(`${who.q.name}'s ${who.q.item.name}! You carry it now.`);
    }
    // Yours: it shrinks into your light, and only shimmers there. The picture by your goal says what it is.
    who.taken += dt;
    if (step === 'bring' && giving?.who !== who) {
      const k = Math.min(1, who.taken / GOES_IN);
      who.at.set(who.at.x + (p.x - who.at.x) * k, who.at.y + (p.y - who.at.y) * k);
      who.item.step([who.at.x, who.at.y], k < 1, t, 1 - k * 0.9);
      if (k >= 1) shimmer(who.q.item.light, dt, t);
      return;
    }
    if (giving?.who === who) {
      const k = Math.min(1, giving.time / GIVES);
      who.item.step([who.at.x, who.at.y], k < 1, t, (who.view.size / who.q.item.tall) * (0.2 + 0.8 * k));
      return;
    }
    who.item.step([who.at.x, who.at.y], free && Math.abs(p.x - who.at.x) < SHOWS, t);
  }
  function shimmer(light: string, dt: number, t: number): void {
    if ((sparkles += dt * SHIMMER) < 1) return;
    sparkles = 0;
    const a = t * 2.4;
    place.spark(p.x + Math.cos(a) * you.size * 1.3, p.y + Math.sin(a) * you.size * 0.85, 0.5, -Math.sin(a) * 0.8, 0.5, light, 0.12 + you.size * 0.03, 0.8);
  }
  /** They use what they have: when you bring it, and now and then as an answer to the thump. */
  function play(who: One, dt: number): void {
    if (who.soon > 0 && (who.soon -= dt) <= 0 && speaker === undefined && !giving) {
      sound.play(PLAYS[who.q.item.key], { gain: SOFTLY });
      // The clock only ticks: it runs on the thump.
      if (who.q.item.key !== 'hand') who.plays = PLAYS_FOR;
    }
    const before = who.plays;
    who.plays = Math.max(0, who.plays - dt);
    who.use += ((who.plays > 0 ? 1 : 0) - who.use) * Math.min(1, dt * 5);
    if (who.plays <= 0 || Math.floor(before * 4) === Math.floor(who.plays * 4)) return;
    const { x, y } = who.view.spot();
    const way = p.x > x ? 1 : -1;
    for (let i = 0; i < 5; i++) place.spark(x + way * who.view.size, y + 0.3, 0.6, way * (1.4 + Math.random()), 0.8 + Math.random() * 1.4, who.q.item.light, 0.16, 1.3);
  }
  function tellCarried(): void {
    const things = people.filter((w) => stepOf(w.q, marks, awake) === 'bring' && giving?.who !== w).map((w) => w.q.item);
    const now = things.map((i) => i.key).join();
    if (now === carried) return;
    carried = now;
    on.carries(things);
  }
  function hang(): void {
    const { x, y, across, up } = w.sight!;
    const shows = speaker !== undefined;
    bubble.classList.toggle('on', shows);
    if (!speaker) return;
    const [hx, hy] = speaker.head;
    const left = 0.5 + (hx - x) / (2 * across);
    // Not over the seed on its shell.
    const over = speaker.q.item.key === 'seed' && marks.has(`${speaker.q.id}-done`) ? speaker.view.size : 0;
    const top = 0.5 - (hy + 0.5 + over - y) / (2 * up);
    bubble.style.left = `${(Math.max(EDGE, Math.min(1 - EDGE, left)) * 100).toFixed(1)}%`;
    bubble.style.top = `${(Math.max(0.3, Math.min(0.72, top)) * 100).toFixed(1)}%`;
  }
  /** After the giant's farewell the sea answers louder. */
  function answer(dt: number, quiet: boolean): void {
    const now = people.find(({ q }) => stepOf(q, marks, awake) === 'louder');
    if (!now || quiet || giving || speaker) return void (hush = HUSH);
    if ((hush -= dt) > 0) return;
    hush = HUSH;
    thump(1.8);
    w.kick = Math.max(w.kick, 0.25);
    for (const far of [10, 18, 28]) place.ring(p.x, p.y, GOLD, far);
    on.tell(now.q.louder);
    mark(now, 'louder');
  }

  return {
    get beat() {
      return swell(since) * strength(awake.size);
    },
    get busy() {
      return speaker !== undefined || giving !== undefined;
    },
    step(dt, t, quiet) {
      since += dt;
      now += dt;
      if (again > 0 && (again -= dt) <= 0) sound.play('thump', { pitch: 1.12, gain: 0.2 + strength(awake.size) * 0.7 });
      if (!quiet && !giving && (next -= dt) <= 0) {
        thump();
        const now = tellerNow(marks, awake);
        if (!heard && now && stepOf(now, marks, awake) === 'ask' && !speaker) on.say(HEARD);
        heard = true;
      }
      for (const who of people) {
        play(who, dt);
        const has = marks.has(`${who.q.id}-done`) && (giving?.who !== who || giving.time >= GIVES);
        who.view.step(p, dt, t, has, who.use);
        if (Math.abs(p.x - who.middle[0]) < SHOWS || speaker === who) visit(who, dt);
        carry(who, dt, t);
      }
      if (giving) give(dt);
      answer(dt, quiet);
      tellCarried();
      hang();
    },
  };
}
