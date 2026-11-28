import { junctionMeetsBox } from '../validateRoadRoom';
import { CONTROL_COST } from '../../sim/constants';
import { planFlyover, roundaboutFits, setControl, setJunctionWorks, setSplit } from '../../sim/network';
import { cutsOff, dig, later } from '../crews';
import { refuse } from '../../sim/netGround';
import type { Control, Road } from '../../sim/types';
import { commitNetwork } from '../network';
import type { City } from '../state';
import { has, junctionById, roadById, openControls, openTools } from '../state';
import { FLYOVER, SMART_SHARE, WORKS } from '../tune';
import { controlRun } from '../junctionCosts';
import { ringRoom } from './ringRoom';
import { misfit, RETIME_COST, RETIME_FITS, timedSplit } from '../retime';
import { blockedFootprint, homesBeside, landAt, landFor, middle, needTool, jobMonths, nightRate, no, noAt, priced, worksEnd, type Handler } from './shared';

const MIN_GREEN = 0.1;
const names: Readonly<Record<Control, string>> = { yield: 'a plain crossing', roundabout: 'a roundabout', signal: 'signals', smart: 'smart signals' };

const arms = (c: City, node: number): number => {
  const j = junctionById(c, node);
  return j ? j.arms.filter((id) => !c.net.roads.find((r) => r.id === id)?.flyover).length : 0;
};

type Shut = 'night' | 'closed' | 'slow';

/** The ground roads that meet at a junction: what its works dig up. */
const armRoads = (c: City, node: number): readonly Road[] => (junctionById(c, node)?.arms ?? []).map((id) => roadById(c, id)).filter((r): r is Road => r !== undefined && !r.flyover);

/** How a junction's works go: by night the arms stay open by day; else the arms close, unless that would cut a block or a gate off. */
function shutting(c: City, node: number): Shut {
  if (c.policies.nightWorks) return 'night';
  return cutsOff(c, armRoads(c, node).map((r) => r.id)) ? 'slow' : 'closed';
}

const BUSY = 'Men with shovels are here already';
const busy = (c: City, node: number): boolean => (junctionById(c, node)?.works ?? 0) > 0 || armRoads(c, node).some((r) => r.works > 0);

export const control: Handler<'control'> = {
  quote(c, cmd) {
    const closed = needTool(c, 'junction');
    if (closed) return no(closed);
    const j = junctionById(c, cmd.node);
    if (!j || arms(c, cmd.node) < 3) return no('Only where three roads or more meet');
    if (j.control === cmd.control) return no(`It is ${names[cmd.control]} already`);
    if (!openControls(c).includes(cmd.control)) return no(cmd.control === 'smart' ? 'Needs the smart signals technology' : 'Not in this year\'s toolbox yet');
    if (cmd.control === 'roundabout' && c.net.terrain[j.cell.gy]?.[j.cell.gx] === 'h') return noAt(refuse('No room for a circle between old walls', j.cell));
    let land = 0;
    if (cmd.control === 'roundabout') {
      const fits = roundaboutFits(c.net, cmd.node);
      if (!fits.ok) return noAt(refuse(fits.why ?? 'No room for a circle', j.cell));
      const room = ringRoom(c, j);
      const near = blockedFootprint(c, (b) => junctionMeetsBox(b, j.x, j.y, room.reach));
      if (near) return near;
      if (room.blocked) return noAt(room.blocked);
      // The ring is wider than the crossroads: the corners are bought at the city's land price.
      land = room.cells * landAt(c, j.cell);
    }
    // Smart signals over old ones: only the boxes and sensors are new.
    const upgrade = j.control === 'signal' && cmd.control === 'smart' ? CONTROL_COST.signal : 0;
    const list = CONTROL_COST[cmd.control] * (cmd.control === 'smart' ? SMART_SHARE : 1);
    if (busy(c, cmd.node)) return no(BUSY);
    const how = shutting(c, cmd.node);
    const note = how === 'slow' ? 'The only way in and out: it stays open, slowly' : undefined;
    const q = priced(c, Math.max(0, list - upgrade), { land, works: jobMonths(c, WORKS.job), ...(how === 'slow' ? {} : { closes: how === 'closed' }), ...(note ? { note } : {}) });
    const monthly = controlRun(c, cmd.control);
    return monthly > 0 ? { ...q, monthly } : q;
  },
  run(c, cmd) {
    const j = junctionById(c, cmd.node)!;
    const months = jobMonths(c, WORKS.job);
    const how = shutting(c, cmd.node);
    // The box is closed by closing the roads that meet in it; where that cuts someone off, cars crawl through instead.
    let net = how === 'slow' ? c.net : dig(c, c.net, armRoads(c, cmd.node).map((r) => r.id), months);
    net = setControl(net, cmd.node, cmd.control);
    if (how !== 'night') {
      net = setJunctionWorks(net, cmd.node, months);
      later(c, { kind: 'junction', node: cmd.node, ends: worksEnd(c, months) });
    }
    commitNetwork(c, net);
    return { x: j.x, y: j.y };
  },
};

export const split: Handler<'split'> = {
  quote(c, cmd) {
    const j = junctionById(c, cmd.node);
    if (!j || j.control !== 'signal') return no('Only plain signals have a green slider');
    if (cmd.split.length !== j.split.length || cmd.split.some((s) => !(s >= MIN_GREEN && s <= 1))) return no('Everybody needs a little green');
    return priced(c, 0);
  },
  run(c, cmd) {
    const j = junctionById(c, cmd.node)!;
    commitNetwork(c, setSplit(c.net, cmd.node, cmd.split));
    return { x: j.x, y: j.y };
  },
};

/** An engineer counts the traffic and times the signals to it (Webster's method, city/retime.ts): a paid study. */
export const retime: Handler<'retime'> = {
  quote(c, cmd) {
    const j = junctionById(c, cmd.node);
    if (!j || j.control !== 'signal') return no(j?.control === 'smart' ? 'Smart signals time themselves' : 'Only signals have a timing');
    const want = timedSplit(c, cmd.node);
    if (!want || want.length !== j.split.length) return no('Not enough traffic seen here yet to time it');
    if (misfit(j.split, want) < RETIME_FITS) return no('The timing already fits the traffic');
    return priced(c, RETIME_COST);
  },
  run(c, cmd) {
    const j = junctionById(c, cmd.node)!;
    commitNetwork(c, setSplit(c.net, cmd.node, timedSplit(c, cmd.node)!));
    return { x: j.x, y: j.y };
  },
};

export const flyover: Handler<'flyover'> = {
  quote(c, cmd) {
    const tool = cmd.level === 1 ? 'flyover' : 'underpass';
    if (!openTools(c).includes(tool)) return no('Not in this year\'s toolbox yet');
    if (c.projects.some((p) => p.node === cmd.node && p.fromRoad === cmd.fromRoad && p.toRoad === cmd.toRoad)) return no('Already being built');
    const plan = planFlyover(c.net, cmd.node, cmd.fromRoad, cmd.toRoad, cmd.level);
    if (plan.ok && cmd.level === 1 && plan.cells.some((x) => c.net.terrain[x.gy]?.[x.gx] === 'h')) return { ...no('No decks over old roofs'), line: plan.line };
    if (!plan.ok) return { ...no(plan.why ?? 'No room for the ramps'), line: plan.line };
    const building = (FLYOVER.base + plan.length * FLYOVER.perCell) * (cmd.level === -1 ? FLYOVER.under : 1) * (has(c, 'precast') ? 0.85 : 1) * nightRate(c);
    const noisy = cmd.level === 1 ? homesBeside(c, plan.line, 2) : 0;
    const warn = noisy > 0 ? `A deck beside ${noisy} block${noisy > 1 ? 's' : ''} of homes: noise` : undefined;
    // The ground road stays open: the deck is built beside it, so the works close nothing.
    const works = jobMonths(c, WORKS.big);
    return priced(c, building, { land: landFor(c, plan.cells) * 0.5, works, line: plan.line, level: cmd.level, ...(warn ? { warn } : {}) });
  },
  run(c, cmd, q) {
    const line = q.line ?? [];
    c.projects = [...c.projects, { id: c.nextId, node: cmd.node, fromRoad: cmd.fromRoad, toRoad: cmd.toRoad, level: cmd.level, line, left: q.works, ends: worksEnd(c, q.works) }];
    c.nextId += 1;
    return middle(line);
  },
};
