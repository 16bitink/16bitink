import { CELL } from '../../sim/constants';
import { addRoad, planRoad, removeRoad, setRoad } from '../../sim/network';
import { piecesFor, stretchLine, stretchOf } from '../../sim/stretch';
import { healJoins } from '../../sim/netRebuild';
import type { Network } from '../../sim/trafficTypes';
import type { Cell, CellRect, Command, Id, Lot, Pt, Quote, Road } from '../../sim/types';
import { roomBeside, roomSteps } from '../widenRoom';
import { reservable } from './reserve';
import { midOf } from '../geometry';
import { blockedBy } from '../net';
import { commitNetwork } from '../network';
import type { City } from '../state';
import { roadById } from '../state';
import { dig, later, newPieces, reach } from '../crews';
import { BUS_LANE_PER_CELL, KERB_COST, ONE_WAY_COST, REMOVE_COST, SQUARE_PER_CELL, TOLL_GATE, TRUCK_BAN_COST, WORKS } from '../tune';
import { jobMonths, middle, isGround, needTool, no, noAt, priced, roadDig, worksEnd, type Handler } from './shared';
import { BUSY, cellsOf, jobWorks, noiseWarn, rebuildQuote } from './widen';
import { freshPrice } from './fresh';
import { overPlan, overQuote, overRun } from './rebuild';

export { cellsOf } from './widen';
const optional = (warn: string | undefined) => (warn ? { warn } : {});

/** The network after a try, or null if the traffic layer refuses it. */
function tryNet(f: () => Network): Network | null {
  try { return f(); } catch (e) { console.warn('InkRoad: network change refused', e); return null; }
}

/** The pieces a command names, as roads (a gone piece drops out). */
const piecesOf = (c: City, road: Id, stretch: boolean | undefined): Road[] => piecesFor(c.net, road, stretch).flatMap((id) => { const r = roadById(c, id); return r ? [r] : []; });

/** The line a command's pieces draw: the stretch end to end, or the one piece. */
const lineOf = (c: City, road: Id, stretch: boolean | undefined): readonly Pt[] => (stretch ? stretchLine(c.net, stretchOf(c.net, road)) : roadById(c, road)?.line ?? []);

/** The middle of what a command touched, for the dust and the camera. */
function midOfLine(c: City, road: Id, stretch: boolean | undefined): Pt {
  const r = roadById(c, road);
  if (!stretch && r) return midOf(r);
  const line = lineOf(c, road, stretch);
  return line.length > 0 ? middle(line) : { x: 0, y: 0 };
}

type RoadCmd = Extract<Command, { t: 'road' }>;

/** The open sand beside a drawn road that its `room` kind would take. */
const roomCells = (c: City, cmd: RoadCmd): readonly Cell[] =>
  cmd.room ? roomBeside(cmd.cells, roomSteps(cmd.type, cmd.room)).filter((x) => reservable(c, x)) : [];

/** A road quote that also says what land it keeps free to widen it later. */
function withRoom(c: City, cmd: RoadCmd, q: Quote): Quote {
  const cells = roomCells(c, cmd);
  if (!q.ok || !cmd.room || cells.length === 0) return q;
  return { ...q, note: `Keeps room for ${cmd.room === 'avenue' ? 'an' : 'a'} ${cmd.room}: ${cells.length} cells reserved, free` };
}

/** After the road is built, the land beside it is kept as road reserve. */
function reserveRoom(c: City, cmd: RoadCmd): void {
  const cells = roomCells(c, cmd);
  if (cells.length > 0) c.reserve = new Set([...(c.reserve ?? []), ...cells.map((x) => `${x.gx},${x.gy}`)]);
}

export const road: Handler<'road'> = {
  quote: (c, cmd) => withRoom(c, cmd, roadQuote(c, cmd)),
  run(c, cmd) {
    const at = roadRun(c, cmd);
    reserveRoom(c, cmd);
    return at;
  },
};

/** What a new road (or a rebuild along one) costs. */
function roadQuote(c: City, cmd: RoadCmd): Quote {
  const over = cmd.over ? overPlan(c, cmd) : null;
  if (over) return overQuote(c, cmd, over);
  const closed = needTool(c, cmd.type);
  if (closed) return no(closed);
  const part = freshPrice(c, cmd.cells, cmd.type, cmd.oneWay ?? false);
  if ('ok' in part) return part;
  const { plan } = part;
  return priced(c, part.building, { land: part.land, ...jobWorks(c), line: plan.line, level: plan.level, ...optional(noiseWarn(c, cmd.type, plan.line) ?? part.note) });
}

/** Build it: new pieces are dug before they open. */
function roadRun(c: City, cmd: RoadCmd): Pt {
  const over = cmd.over ? overPlan(c, cmd) : null;
  if (over) return overRun(c, cmd, over);
  const plan = planRoad(c.net, cmd.cells, cmd.type, { oneWay: cmd.oneWay ?? false, blocked: blockedBy(c) });
  const net = tryNet(() => addRoad(c.net, plan));
  // The new road is dug before it opens: the pieces it made are under works.
  if (net) commitNetwork(c, dig(c, net, newPieces(c.net, net).map((r) => r.id), jobMonths(c, WORKS.job)));
  return middle(plan.line);
}

export const upgrade: Handler<'upgrade'> = {
  quote(c, cmd) {
    const pieces = piecesOf(c, cmd.road, cmd.stretch);
    if (pieces.length === 0) return no('Pick a road on the ground');
    return rebuildQuote(c, c.net, pieces.map((r) => ({ piece: r, origin: r })), cmd.type, lineOf(c, cmd.road, cmd.stretch));
  },
  run(c, cmd) {
    const months = jobMonths(c, WORKS.job);
    // A wider road is a new road: its surface is new too.
    const pieces = piecesOf(c, cmd.road, cmd.stretch);
    const net = pieces.reduce((n, r) => setRoad(n, r.id, { type: cmd.type, ...roadDig(c, months), condition: 1 }), c.net);
    const at = midOfLine(c, cmd.road, cmd.stretch);
    // A stretch rebuilt as one is one road again (it keeps its lowest id: src/sim/netEdit.ts joinRoads).
    commitNetwork(c, cmd.stretch ? healJoins(net, joinsOf(pieces)) : net);
    return at;
  },
};

/** The cells where consecutive pieces of a stretch meet. */
const joinsOf = (pieces: readonly Road[]): Cell[] => pieces.slice(1).flatMap((r, i) => {
  const p = pieces[i]!;
  return [r.cells[0]!, r.cells[r.cells.length - 1]!].filter((x) => p.cells.some((y) => y.gx === x.gx && y.gy === x.gy));
});

const rectOf = (l: Lot): CellRect => ({ gx: l.gx, gy: l.gy, w: l.w, h: l.h });

/** Each piece's one-way direction for a stretch made one-way `dir` along the tapped piece. */
function waysOf(c: City, cmd: { readonly road: Id; readonly dir: 0 | 1 | -1; readonly stretch?: boolean }): readonly (readonly [Id, 1 | -1])[] {
  if (!cmd.stretch || cmd.dir === 0) return piecesFor(c.net, cmd.road, cmd.stretch).map((id) => [id, cmd.dir === 0 ? 1 : cmd.dir] as const);
  const s = stretchOf(c.net, cmd.road);
  const mine = s.dirs[s.ids.indexOf(cmd.road)] ?? 1;
  return s.ids.map((id, i) => [id, (cmd.dir * mine * s.dirs[i]!) as 1 | -1] as const);
}

export const oneWay: Handler<'oneWay'> = {
  quote(c, cmd) {
    const closed = needTool(c, 'oneway');
    if (closed) return no(closed);
    const r = roadById(c, cmd.road);
    const pieces = piecesOf(c, cmd.road, cmd.stretch);
    if (!r || pieces.some((p) => !isGround(p) || p.fixed)) return no('This one stays two-way');
    if ((cmd.dir === 0) === !r.oneWay && (cmd.dir === 0 || (r.dir ?? 1) === cmd.dir)) return no('It is that way already');
    if (pieces.some((p) => p.works > 0)) return no(BUSY);
    return priced(c, ONE_WAY_COST, { ...jobWorks(c), line: lineOf(c, cmd.road, cmd.stretch) });
  },
  run(c, cmd) {
    const months = jobMonths(c, WORKS.job);
    const net = waysOf(c, cmd).reduce((n, [id, dir]) => setRoad(n, id, { ...(cmd.dir === 0 ? { oneWay: false, dir: 1 } as const : { oneWay: true, dir }), ...roadDig(c, months) }), c.net);
    const at = midOfLine(c, cmd.road, cmd.stretch);
    commitNetwork(c, net);
    return at;
  },
};

export const remove: Handler<'remove'> = {
  quote(c, cmd) {
    const pieces = piecesOf(c, cmd.road, cmd.stretch);
    if (pieces.length === 0) return no('Nothing to remove');
    if (pieces.some((r) => r.fixed)) return no('The highway ministry owns this one');
    const cut = pieces.some((r) => r.flyover) ? undefined : strands(c, pieces);
    if (cut) return noAt({ why: `${cut.name} would be cut off`, at: rectOf(cut) });
    if (pieces.some((r) => r.works > 0)) return no(BUSY);
    return priced(c, pieces.reduce((n, r) => n + cellsOf(r), 0) * REMOVE_COST, { ...jobWorks(c), line: lineOf(c, cmd.road, cmd.stretch) });
  },
  run(c, cmd) {
    const at = midOfLine(c, cmd.road, cmd.stretch);
    startJob(c, piecesOf(c, cmd.road, cmd.stretch), 'remove');
    return at;
  },
};

/** Roads dug up now and gone (or a square) when the works end. */
function startJob(c: City, pieces: readonly Road[], kind: 'remove' | 'square'): void {
  const months = jobMonths(c, WORKS.job);
  commitNetwork(c, dig(c, c.net, pieces.map((r) => r.id), months));
  for (const r of pieces) later(c, { kind, road: r.id, ends: worksEnd(c, months) });
}

/** The block that would lose its way out, or its way to the rest of the city, if these pieces went. */
function strands(c: City, pieces: readonly Road[]): Lot | undefined {
  const gone = new Set(pieces.map((r) => r.id));
  const net = pieces.reduce((n, r) => removeRoad(n, r.id), c.net);
  const was = reach(c.net);
  const mainland = reach(net);
  return c.lots.find((l) => l.access && was.has(l.access.road) && !(!gone.has(l.access.road) ? mainland.has(l.access.road) : stillThere(net, l)));
}

const stillThere = (net: Network, l: { gx: number; gy: number; w: number; h: number }): boolean =>
  net.roads.some((r) => isGround(r) && r.type !== 'highway' && r.line.some((p) => Math.abs(p.x / CELL - (l.gx + l.w / 2)) <= l.w / 2 + 2 && Math.abs(p.y / CELL - (l.gy + l.h / 2)) <= l.h / 2 + 2));

type SwitchKey = 'kerb' | 'toll' | 'busLane' | 'truckBan';
interface SwitchCommand<K> { readonly t: K; readonly road: number; readonly on: boolean; readonly stretch?: boolean }
interface SwitchHandler<K> { readonly quote: (c: City, cmd: SwitchCommand<K>) => Quote; readonly run: (c: City, cmd: SwitchCommand<K>) => Pt }

/** The pieces a switch is put on: a toll is one gate (the tapped piece), the rest cover the stretch; off takes it from all. */
const switchTargets = (c: City, key: SwitchKey, cmd: SwitchCommand<unknown>): readonly Road[] =>
  key === 'toll' && cmd.on ? piecesOf(c, cmd.road, false) : piecesOf(c, cmd.road, cmd.stretch).filter((r) => r[key] !== cmd.on);

/** A switch on a road: kerb bays, toll, bus lane, lorry ban. */
function roadSwitch<K extends SwitchKey>(key: K, check: (c: City, r: Road) => string | null, cost: (r: Road) => number, digs = false): SwitchHandler<K> {
  return {
    quote(c, cmd) {
      const pieces = piecesOf(c, cmd.road, cmd.stretch);
      if (pieces.length === 0 || pieces.some((r) => !isGround(r))) return no('Pick a road on the ground');
      const why = pieces.map((r) => check(c, r)).find((w) => w !== null);
      if (why) return no(why);
      const has = pieces.some((r) => r[key]);
      if (has === cmd.on) return no(cmd.on ? 'It is here already' : 'There is none here');
      if (digs && pieces.some((r) => r.works > 0)) return no(BUSY);
      // A bus lane is paid by the cell, on every piece; signs and a gate once for the road.
      const price = !cmd.on ? REMOVE_COST : key === 'busLane' ? pieces.reduce((n, r) => n + cost(r), 0) : Math.max(...pieces.map(cost));
      return priced(c, price, { ...(digs ? jobWorks(c) : {}), line: lineOf(c, cmd.road, cmd.stretch) });
    },
    run(c, cmd) {
      const extra = digs ? roadDig(c, jobMonths(c, WORKS.job)) : {};
      const net = switchTargets(c, key, cmd).reduce((n, r) => setRoad(n, r.id, { [key]: cmd.on, ...extra }), c.net);
      const at = midOfLine(c, cmd.road, cmd.stretch);
      commitNetwork(c, net);
      return at;
    },
  };
}

// The ministry's link road of a growing city takes no bays; a test map's fixed roads are only locked from editing.
export const kerb = roadSwitch('kerb',
  (c, r) => needTool(c, 'kerb') ?? (r.type === 'highway' || (r.fixed && c.def.growth) ? 'Nobody parks on a highway. Nobody alive' : r.bridge ? 'No bays on a bridge' : null), () => KERB_COST);
export const toll = roadSwitch('toll', (c, r) => needTool(c, 'toll') ?? (r.fixed ? 'The highway ministry owns this one' : null), () => TOLL_GATE);
export const busLane = roadSwitch('busLane',
  (c, r) => needTool(c, 'buslane') ?? (r.type === 'street' ? 'A street has one lane each way: widen it first' : null), (r) => cellsOf(r) * BUS_LANE_PER_CELL, true);
export const truckBan = roadSwitch('truckBan', (_, r) => (r.fixed ? 'Lorries must get in somewhere' : null), () => TRUCK_BAN_COST);

export const square: Handler<'square'> = {
  quote(c, cmd) {
    const closed = needTool(c, 'square');
    if (closed) return no(closed);
    const pieces = piecesOf(c, cmd.road, cmd.stretch);
    if (pieces.length === 0 || pieces.some((r) => !isGround(r) || r.fixed || r.type !== 'street')) return no('Only a small street can become a square');
    const cut = strands(c, pieces);
    if (cut) return noAt({ why: `${cut.name} would be cut off`, at: rectOf(cut) });
    if (pieces.some((r) => r.works > 0)) return no(BUSY);
    return priced(c, pieces.reduce((n, r) => n + cellsOf(r), 0) * SQUARE_PER_CELL, { ...jobWorks(c), line: lineOf(c, cmd.road, cmd.stretch) });
  },
  run(c, cmd) {
    const at = midOfLine(c, cmd.road, cmd.stretch);
    startJob(c, piecesOf(c, cmd.road, cmd.stretch), 'square');
    return at;
  },
};
