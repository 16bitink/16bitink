import { freeOf, trackNear, trackStreet } from '../../city/desert/trackLine';
import { roomSteps } from '../../city/widenRoom';
import { portStreetIdea } from '../../city/bots/growthStreets';
import type { Cell, CityView, Lot, Pt } from '../../sim/types';
import { atJunction, BUILD, clockOf, coins, controlOf, look, redAt, roadIds, secs, selected, ui, waitAt } from '../parts';
import { byPain, isCalm, junctionName, mid, ptOf, realJunctions } from '../places';
import type { GuideView, Memo, Script, Step, Target } from '../types';
import { FIRST_SCREEN, NIGHT_ONE, YEAR_END } from './saffron1';

/**
 * Year 1 of Saffron Bay in the desert (the city grows on the player's streets): the port needs its road, the lorries
 * wear a track, the player draws the street on it; then the port's own street north to its gate; the karak van and then the petrol station are the city's first
 * business; land is reserved for an avenue; and when the camp grows and a junction of the player's own gets busy, the
 * roundabout lesson.
 */
const FAST = 3;
const DAWN_END = 26;
const EVENING = 78;
const DAY_END = 112;
/** Visible track cells before the guide points at the track. */
const TRACK_SEEN = 8;
/** Cars on a junction before the guide calls it busy. */
const BUSY_CARS = 6;
const WIDE = 150;

const portOf = (c: CityView): Lot | undefined => c.lots.find((l) => l.kind === 'port');
const linked = (v: GuideView): boolean => v.city.portLinked === true;
/** The player's first street reaches the works' junction (the port's own street comes next), or the port is linked. */
const firstDone = (v: GuideView): boolean => linked(v) || portStreetIdea(v.city) !== null;
const needLot = (c: CityView, need: string): Lot | undefined => c.lots.find((l) => l.need === need && l.level > 0);

/** The end of the ministry's road from the capital, nearest the port. */
function highwayEnd(c: CityView): Pt | null {
  const port = portOf(c);
  // The ministry's highway from a map gate (the Port Authority's own fixed roads by the port are not it).
  const fromGate = (r: CityView['roads'][number]): boolean => c.def.gates.some((g) => r.cells.some((q) => q.gx === g.cell[0] && q.gy === g.cell[1]));
  const ends = c.roads.filter((r) => r.fixed && !r.flyover && fromGate(r)).flatMap((r) => [r.cells[0]!, r.cells[r.cells.length - 1]!]);
  if (!port || ends.length === 0) return null;
  const p = mid(port);
  return ptOf([...ends].sort((a, b) => Math.hypot(ptOf(a).x - p.x, ptOf(a).y - p.y) - Math.hypot(ptOf(b).x - p.x, ptOf(b).y - p.y))[0]!);
}

const seenTrack = (c: CityView): number => (c.tracks ?? []).length;

/** The street the track offers, from a track cell halfway between the highway and the port. */
function trackPlan(c: CityView): readonly Cell[] | null {
  const port = portOf(c);
  const end = highwayEnd(c);
  if (!port || !end || !c.tracks?.length) return null;
  const p = mid(port);
  // The track runs on along the highway's row to the port's gate: half way along it.
  const half = { gx: Math.round((p.x + end.x) / 80), gy: Math.round(end.y / 40) };
  const start = trackNear(c.tracks, half);
  if (!start) return null;
  const roads = new Set(c.roads.flatMap((r) => r.cells.map((x) => `${x.gx},${x.gy}`)));
  const plan = trackStreet(c.tracks, { gx: start.gx, gy: start.gy }, roads, freeOf(c.lots));
  return plan ? toJunction(c, plan) : null;
}

/** The track's street runs on along its row to the works' junction (below the terminal's gate), worn that far or not yet. */
function toJunction(c: CityView, plan: readonly Cell[]): readonly Cell[] {
  const e = c.def.growth?.works.junction;
  if (!e) return plan;
  const [ex, ey] = e;
  const near = [plan[0]!, plan[plan.length - 1]!].sort((a, b) => Math.abs(a.gx - ex) - Math.abs(b.gx - ex))[0]!;
  if (near.gy !== ey || near.gx === ex) return plan;
  const step = Math.sign(ex - near.gx);
  const more: Cell[] = [];
  for (let gx = near.gx + step; gx !== ex + step; gx += step) more.push({ gx, gy: ey });
  return near === plan[0] ? [...more.reverse(), ...plan] : [...plan, ...more];
}

const both = (c: CityView): Pt[] | null => { const port = portOf(c); const end = highwayEnd(c); return port && end ? [mid(port), end] : null; };
const planLine = (v: GuideView): readonly Pt[] | null => { const p = trackPlan(v.city); return p ? p.map(ptOf) : null; };
const goodGhost = (v: GuideView): boolean => !!v.ghost && !v.ghost.dragging && v.ghost.quote.ok && v.ghost.cmd.t === 'road';

const ROAD: readonly Step[] = [
  {
    id: 'welcome', stage: 0, who: 'sulo', pause: true, ok: 'Let us go', why: 'The port works need lorries. The lorries cross the sand.',
    say: 'They crawl, and the works run late.', look: (v) => both(v.city),
  },
  {
    id: 'watch', stage: 0, why: 'Watch them come in from the capital.', say: 'Their wheels wear a track in the sand.',
    target: (v) => { const p = portOf(v.city); return p ? { t: 'spot', at: mid(p), r: 60 } : null; }, look: (v) => both(v.city),
    rate: (v) => (clockOf(v) < DAWN_END ? FAST : 1), until: (v) => seenTrack(v.city) >= TRACK_SEEN || firstDone(v), skipIf: firstDone,
  },
  {
    id: 'track', stage: 0, pause: true, ok: 'Show me', why: 'A track is where people want to go.', say: 'Your first street goes on it.',
    skipIf: (v) => firstDone(v) || trackPlan(v.city) === null, marks: (v) => { const l = planLine(v); return l ? [{ line: l, label: 'the track' }] : []; }, look: planLine,
    enter: (v, m) => { m.lastRoad = roadIds(v.city); },
  },
  {
    id: 'pick-street', stage: 0, pause: true, why: 'Let us pave it.', say: 'Tap Street.', reveals: ['tool:street'], skipIf: firstDone,
    target: () => ({ t: 'tool', tool: 'street' }), until: (v) => v.tool === 'street' || firstDone(v),
  },
  {
    id: 'draw', stage: 0, pause: true, why: 'Start on the track: it becomes a street.', say: 'From the highway to the port.',
    skipIf: firstDone, target: (v): Target | null => { const l = planLine(v); return l ? { t: 'twoTaps', line: l } : null; }, look: planLine,
    until: (v) => goodGhost(v) || firstDone(v), back: { when: (v) => v.tool !== 'street' && !v.ghost, to: 'pick-street' },
  },
  {
    id: 'build-street', stage: 0, pause: true, why: (v) => `It costs ${coins(v.ghost?.quote.cost ?? 0)}: you have ${coins(v.city.money)}.`, say: 'Tap Build.',
    skipIf: firstDone, target: () => BUILD, until: firstDone, back: { when: (v) => !v.ghost && !firstDone(v), to: 'draw' },
  },
  {
    id: 'port-road', stage: 0, who: 'sulo', why: 'The port road is open.', say: 'Watch the lorries take it.', skipIf: (v) => !firstDone(v),
    look: (v) => both(v.city), rate: (v) => (clockOf(v) < DAWN_END ? FAST : 1), until: (v) => clockOf(v) > DAWN_END + 16,
    reward: () => 'No more sand. The works will be on time.',
  },
];

/** The port's own street: straight north from the player's first street to the terminal's land gate. */
const portStreetLine = (v: GuideView): readonly Pt[] | null => { const p = portStreetIdea(v.city); return p ? p.map(ptOf) : null; };
/** The purse pays for the port's street now (its lesson waits for the payday that does). */
const canPayPortStreet = (v: GuideView): boolean => { const p = portStreetIdea(v.city); return !!p && v.city.quote({ t: 'road', type: 'street', cells: p }).ok; };

/** After the first street, before the port opens (the owner, November 29: the player builds the port's street). */
const PORT_STREET: readonly Step[] = [
  {
    id: 'port-street-why', stage: 4, pause: true, ok: 'Show me', who: 'sulo', why: 'The port needs its own street.', say: 'Its people cross the sand today.',
    when: canPayPortStreet, skipIf: (v) => linked(v) || portStreetIdea(v.city) === null, look: portStreetLine,
    marks: (v) => { const l = portStreetLine(v); return l ? [{ line: l, label: 'the port street' }] : []; },
  },
  {
    id: 'port-street-pick', stage: 4, pause: true, why: 'Straight up from your street to its gate.', say: 'Tap Street.', reveals: ['tool:street'],
    skipIf: linked, target: () => ({ t: 'tool', tool: 'street' }), until: (v) => v.tool === 'street' || linked(v),
  },
  {
    id: 'port-street-draw', stage: 4, pause: true, why: 'One straight street, square to the first.', say: 'Tap one ring, then the other.',
    skipIf: linked, target: (v): Target | null => { const l = portStreetLine(v); return l ? { t: 'twoTaps', line: l } : null; }, look: portStreetLine,
    until: (v) => goodGhost(v) || linked(v), back: { when: (v) => v.tool !== 'street' && !v.ghost, to: 'port-street-pick' },
  },
  {
    id: 'port-street-build', stage: 4, pause: true, why: (v) => `It costs ${coins(v.ghost?.quote.cost ?? 0)}: you have ${coins(v.city.money)}.`, say: 'Tap Build.',
    skipIf: linked, target: () => BUILD, until: linked, back: { when: (v) => !v.ghost && !linked(v), to: 'port-street-draw' },
    reward: () => 'The port has its street. Its jobs will bring homes.',
  },
];

const spotAt = (l: Lot | undefined, r = 40): Target | null => (l ? { t: 'spot', at: mid(l), r } : null);

const FIRST_BUSINESS: readonly Step[] = [
  {
    id: 'karak', stage: 2, pause: true, ok: 'Next', why: 'A tea van parked by the lorries\' track.', say: 'Karak for the drivers. Our first business!',
    when: (v) => needLot(v.city, 'karak') !== undefined, skipIf: (v) => needLot(v.city, 'karak') === undefined && clockOf(v) > EVENING,
    target: (v) => spotAt(needLot(v.city, 'karak')), look: (v) => { const l = needLot(v.city, 'karak'); return l ? [mid(l)] : null; },
  },
  {
    id: 'petrol', stage: 2, pause: true, ok: 'Next', why: 'So many cars pass now: a petrol station.', say: 'The tea van moved into its cafe.',
    skipIf: (v) => needLot(v.city, 'petrol') === undefined, target: (v) => spotAt(needLot(v.city, 'petrol'), 50),
    look: (v) => { const l = needLot(v.city, 'petrol'); return l ? [mid(l)] : null; },
  },
];

/** One side of the port road, a row out: where the reserve brush goes. */
function besideRoad(v: GuideView): readonly Pt[] | null {
  const r = v.city.roads.find((x) => !x.fixed && !x.flyover && x.level === 0);
  if (!r || r.cells.length < 4) return null;
  const at = r.cells.slice(1, 4);
  const dx = at[at.length - 1]!.gx - at[0]!.gx, dy = at[at.length - 1]!.gy - at[0]!.gy;
  const side = { gx: Math.sign(dy) || 0, gy: -(Math.sign(dx) || 0) };
  // The side with open land (the coast may be on the other).
  for (const k of [2, -2]) {
    const cells = at.map((c) => ({ gx: c.gx + side.gx * k, gy: c.gy + side.gy * k }));
    if (cells.every((c) => v.city.def.map[c.gy]?.[c.gx] === '.')) return cells.map(ptOf);
  }
  return null;
}
/**
 * The player's own reserve: the Council holds the highway's row east of its end from the start, and the band each
 * side of the row as wide as a full highway needs, the whole way (src/city/desert/corridor.ts).
 */
function reserved(v: GuideView): number {
  const end = highwayEnd(v.city);
  const row = end ? Math.round(end.y / 40) : -1, from = end ? Math.round(end.x / 40) : Infinity;
  const band = roomSteps('street', 'highway');
  const council = (k: string): boolean => { const [gx, gy] = k.split(',').map(Number); return gy === row ? gx! > from : Math.abs(gy! - row) <= band; };
  return [...(v.city.reserve ?? [])].filter((k) => !council(k)).length;
}

const RESERVE: readonly Step[] = [
  {
    id: 'reserve-why', stage: 2, pause: true, ok: 'Show me', why: 'One day your street is too small.', say: 'Keep land beside it for an avenue.',
    skipIf: (v) => reserved(v) > 0 || besideRoad(v) === null, look: besideRoad,
  },
  {
    id: 'reserve-pick', stage: 2, pause: true, why: 'Nothing is built on reserved land.', say: 'Tap Reserve.', reveals: ['tool:reserve'],
    skipIf: (v) => reserved(v) > 0 || besideRoad(v) === null, target: () => ({ t: 'tool', tool: 'reserve' }), until: (v) => v.tool === 'reserve' || reserved(v) > 0,
  },
  {
    id: 'reserve-paint', stage: 2, pause: true, why: 'It is free, and you can clear it.', say: 'Tap one end beside your street, then the other.',
    skipIf: (v) => reserved(v) > 0 || besideRoad(v) === null, target: (v): Target | null => { const l = besideRoad(v); return l ? { t: 'twoTaps', line: l } : null; },
    until: (v) => reserved(v) > 0, back: { when: (v) => v.tool !== 'reserve' && reserved(v) === 0, to: 'reserve-pick' },
  },
  { id: 'summer-free', stage: 2, why: 'The rest of the day is yours.', say: 'Press 4x when you are ready for the night.', target: () => ui('[data-k=sp4]'), until: (v) => v.speed >= 4 || clockOf(v) > EVENING, skipIf: (v) => clockOf(v) > EVENING },
];

/** The busiest junction of the player's own, while it is busy. */
function busy(c: CityView): number {
  // Only one a roundabout fits (the service area's slip road meets the port road at a T with no room for a ring).
  const ring = (id: number): boolean => c.quote({ t: 'control', node: id, control: 'roundabout' }).ok;
  const s = byPain(c).find((x) => x.cars >= BUSY_CARS && realJunctions(c).some((j) => j.id === x.j.id) && ring(x.j.id));
  return s?.j.id ?? -1;
}
const node = (m: Memo): number => m.node ?? -1;
const roundabout = (v: GuideView, m: Memo): boolean => controlOf(v, node(m)) === 'roundabout';
const wide = (v: GuideView, m: Memo, tap: boolean): Target | null => { const t = atJunction(v.city, node(m), tap); return t?.t === 'spot' ? { ...t, wide: WIDE } : t; };
const seeIt = (v: GuideView, m: Memo): Pt[] | null => { const t = atJunction(v.city, node(m), false); return t?.t === 'spot' ? [t.at] : null; };
const noJunction = (_v: GuideView, m: Memo): boolean => node(m) < 0;

/** A short street off the middle of the player's first street, either side, that the city lets be built. */
const SIDE = 8;
function sideStreet(c: CityView): readonly Cell[] | null {
  // The longest piece of it: the service area's slip road splits the port road at its T.
  const r = c.roads.filter((x) => !x.fixed && !x.flyover && x.level === 0 && x.cells.length >= 8).sort((a, b) => b.cells.length - a.cells.length)[0];
  if (!r) return null;
  const g = c.def.growth?.grid;
  const line = (v: number, axis: 0 | 1): boolean => !g || (((v - g.origin[axis]) % g.streets) + g.streets) % g.streets === 0;
  const mid = r.cells[Math.floor(r.cells.length / 2)]!;
  // On the city's grid lines, nearest the middle of the street first.
  const starts = [...r.cells].sort((a, b) => Math.abs(a.gx - mid.gx) + Math.abs(a.gy - mid.gy) - Math.abs(b.gx - mid.gx) - Math.abs(b.gy - mid.gy));
  for (const at of starts) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
    if (!line(dx === 0 ? at.gx : at.gy, dx === 0 ? 0 : 1)) continue;
    const cells = [at, { gx: at.gx + dx * SIDE, gy: at.gy + dy * SIDE }];
    if (c.quote({ t: 'road', type: 'street', cells }).ok) return cells;
  }
  return null;
}
/** A junction of the player's own streets (not the service area's slip road meeting the port road). */
const ownJunction = (c: CityView, arms: readonly number[]): boolean => arms.every((id) => !c.roads.find((r) => r.id === id)?.fixed);
const hasJunction = (v: GuideView): boolean => realJunctions(v.city).some((j) => ownJunction(v.city, j.arms));
const sideLine = (v: GuideView): readonly Pt[] | null => { const s = sideStreet(v.city); return s ? s.map(ptOf) : null; };

const SIDE_STREET: readonly Step[] = [
  {
    id: 'side-why', stage: 4, pause: true, why: 'New villas want a street of their own.', say: 'Draw one off your port road.',
    skipIf: (v) => hasJunction(v) || sideStreet(v.city) === null, reveals: ['tool:street'],
    target: (v): Target | null => (v.tool === 'street' ? (() => { const l = sideLine(v); return l ? { t: 'twoTaps', line: l } : null; })() : { t: 'tool', tool: 'street' }),
    look: sideLine, until: (v) => (v.tool === 'street' && goodGhost(v)) || hasJunction(v),
  },
  { id: 'side-build', stage: 4, pause: true, why: 'Homes rise beside your streets.', say: 'Tap Build.', skipIf: (v) => hasJunction(v) || (!v.ghost && sideStreet(v.city) === null), target: () => BUILD, until: hasJunction, back: { when: (v) => !v.ghost && !hasJunction(v), to: 'side-why' } },
];

const RING: readonly Step[] = [
  {
    id: 'camp-grows', stage: 4, why: 'The camp grows, and the villas with it.', say: 'Busy corners come next. Watch for red.',
    until: (v) => busy(v.city) >= 0 && (redAt(v, busy(v.city)) || clockOf(v) > EVENING), skipIf: (v) => clockOf(v) > DAY_END,
    enter: (v, m) => { m.node = busy(v.city); },
  },
  {
    id: 'busy-tap', stage: 4, pause: true, why: (v, m) => { const j = v.city.junctions.find((x) => x.id === node(m)); return j ? `Everyone waits at ${junctionName(v.city, j)}.` : 'Everyone waits here.'; },
    say: 'Tap it.', enter: (v, m) => { m.node = busy(v.city); m.before = waitAt(v, node(m)); }, skipIf: noJunction,
    target: (v, m) => wide(v, m, true), look: seeIt, until: (v, m) => selected(v, node(m)) || roundabout(v, m),
  },
  {
    id: 'busy-build', stage: 4, pause: true, why: 'Cars from every side alike: a roundabout lets them take turns.', say: 'Tap Roundabout.',
    skipIf: noJunction, target: () => ui('.sel [data-act=control][data-v=roundabout]'), until: roundabout,
    back: { when: (v, m) => !selected(v, node(m)) && !roundabout(v, m), to: 'busy-tap' },
  },
  {
    id: 'busy-clear', stage: 4, why: 'Now let it run.', say: 'Watch the red fade.', skipIf: (v, m) => noJunction(v, m) || !roundabout(v, m),
    target: (v, m) => wide(v, m, false), until: (v, m) => clockOf(v) > DAY_END || isCalm(v.city.junctionStats(node(m)).grade),
    reward: (v, m) => { const after = waitAt(v, node(m)); const before = m.before ?? 0; return after < before - 1 ? `Cleared! The wait fell from ${secs(before)} to ${secs(after)}.` : 'Done. Everyone gets a turn now.'; },
  },
];

const announced = (c: CityView): Lot | undefined => c.lots.find((x) => x.kind === 'market' && x.level === 0 && x.opensYear === c.year + 1);

const WINTER: readonly Step[] = [
  { id: 'goal', stage: 6, pause: true, ok: 'Next', who: 'sulo', why: 'This is your goal for the year.', say: (v) => `${v.city.goal.text}. Tap it to see where.`, reveals: ['goal'], target: () => look('.goalchip') },
  {
    id: 'plan', stage: 6, pause: true, ok: 'Next', who: 'miko', why: 'Next year the port opens, and a souk with it.', say: 'Shoppers will need parking. Save some money.',
    marks: (v) => { const l = announced(v.city); return l ? [{ ring: mid(l), r: l.w * 24 }] : []; }, look: (v) => { const l = announced(v.city); return l ? [mid(l)] : null; },
  },
  { id: 'advisor', stage: 6, pause: true, ok: 'I have got this', why: 'From here the city is yours.', say: 'Not sure what to do? Tap my face.', reveals: ['advisor', 'ovs', 'ticker', 'forecast'], target: () => look('.advbtn') },
];

export const SAFFRON_DESERT_1: Script = {
  key: '1:1', hides: true,
  steps: [...ROAD, ...FIRST_SCREEN, ...NIGHT_ONE, ...FIRST_BUSINESS, ...RESERVE, ...PORT_STREET, ...SIDE_STREET, ...RING, ...WINTER, ...YEAR_END],
};
