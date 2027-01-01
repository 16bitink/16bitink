/** What the screen for friends shows, as plain data: who is here, what can be played, and what the big button does. */
import { HUNTS } from '../coop/hunts';
import { COOP_LEVELS, coopOf, coopOpen, needsFull, titleOf, type CoopLevel } from '../coop/levels';
import type { FishId } from '../logic/evolve';
import { isDone, pearlsOf, type SaveData } from '../logic/save';
import type { LinkView } from './linkRow';
import { isOpen, MAPS, SIZES } from './maps';
import type { PlayerCard } from './messages';
import { modeOf, type ModeId } from './modes';
import { presentOf } from './ready';
import { FISHES, MAX_PLAYERS } from './rules';

export interface Stop { readonly id: string; readonly name: string; readonly sub: string; readonly brief: string; readonly state: 'done' | 'next' | 'open' | 'shut'; /** Only levels have a number and pearls. */ readonly number?: number; /** The fish you win here, until you have it. */ readonly prize?: FishId; readonly pearls?: { readonly found: readonly number[]; readonly of: number } }
export type Act = 'ready' | 'unready' | 'alone' | 'invite' | 'offer' | 'join' | 'back' | 'stop';
export interface Choice { readonly act: Act | null; readonly text: string }
export interface CrewView {
  readonly mode: ModeId;
  readonly stops: readonly Stop[];
  /** The pearl that is picked. */
  readonly chosen: string;
  readonly you: number;
  /** Only you, while there is no room. */
  readonly players: readonly PlayerCard[];
  readonly code?: string;
  /** You choose what is played. */
  readonly leads: boolean;
  /** A round is on, and you left it or did not join. */
  readonly round?: boolean;
  /** That round is yours to end. */
  readonly ends?: boolean;
  /** The room somebody invited you to. */
  readonly invited?: string;
  /** What is going on right now, while nothing can be pressed. */
  readonly busy?: string;
  readonly note?: { readonly text: string; readonly bad?: true };
  readonly own?: LinkView;
  readonly fishes: readonly FishId[];
  readonly owner: boolean;
  /** The full game can be bought here. */
  readonly sells: boolean;
}

/** `had`: the fishes you have already, so nothing you own is offered as a prize. */
export function stopsFor(mode: ModeId, players: readonly PlayerCard[], save: SaveData, had: readonly FishId[] = []): readonly Stop[] {
  if (modeOf(mode).hunts) {
    const has = players.some((p) => p.full);
    const next = HUNTS.find((l) => !needsFull(l, has) && !isDone(save, l.id));
    return HUNTS.map((l): Stop => {
      const open = !needsFull(l, has);
      return { id: l.id, name: l.name, number: l.number, sub: `${titleOf(l)} · 2 to 6 friends`, pearls: { found: pearlsOf(save, l.id), of: l.pearls.length }, brief: open ? l.brief : 'In the full game. It opens for everybody when anyone here has it.', state: !open ? 'shut' : isDone(save, l.id) ? 'done' : l === next ? 'next' : 'open' };
    });
  }
  if (modeOf(mode).team) {
    // Whoever got furthest opens the levels for the whole room.
    const best = Math.max(0, ...players.map((p) => p.coop));
    const has = players.some((p) => p.full);
    const isOpenNow = (l: CoopLevel): boolean => coopOpen(l, best, has);
    const next = COOP_LEVELS.find((l) => !isDone(save, l.id));
    const prize = (n: number): { prize?: FishId } => {
      const f = FISHES.find((o) => o.together === n && n > 0 && !had.includes(o.id));
      return f ? { prize: f.id } : {};
    };
    return COOP_LEVELS.map((l): Stop => ({
      ...prize(l.number),
      id: l.id, name: l.name, number: l.number, sub: `Level ${l.number} · 2 to 6 friends`, pearls: { found: pearlsOf(save, l.id), of: l.pearls.length },
      brief: isOpenNow(l) ? l.brief : needsFull(l, has) ? 'In the full game. It opens for everybody when anyone here has it.' : `Finish level ${l.number - 1} to open this one, or play with a friend who has.`,
      state: !isOpenNow(l) ? 'shut' : isDone(save, l.id) ? 'done' : l === next ? 'next' : 'open',
    }));
  }
  const full = players.some((p) => p.full);
  return MAPS.map((m): Stop => {
    const size = SIZES.find((s) => s.id === m.size)!;
    const open = isOpen(m, full);
    return { id: m.id, name: m.name, sub: `${modeOf(mode).name} · ${size.name} map`, brief: open ? modeOf(mode).brief : 'In the full game. It opens for everybody when anyone here has it.', state: open ? 'open' : 'shut' };
  });
}

/** Shut because nobody here has the full game, and not because of the levels before it. */
function sold({ chosen, players }: CrewView): boolean {
  const level = coopOf(chosen);
  return !level || needsFull(level, players.some((p) => p.full));
}

/** What ends a round for everybody, so the host can pick something else. */
export const otherOf = (mode: ModeId): string => (modeOf(mode).hunts ? 'Choose another hunt' : modeOf(mode).team ? 'Choose another level' : 'Choose another map');

/** What the buttons of the panel do. The first one is the main one. */
export function choices(v: CrewView): readonly Choice[] {
  if (v.busy) return [{ act: null, text: v.busy }];
  if (v.invited) return [{ act: 'join', text: 'Join' }];
  if (v.round) return [{ act: 'back', text: 'Join the round' }, ...(v.ends ? [{ act: 'stop', text: otherOf(v.mode) } as const] : [])];
  const many = presentOf(v.players).length > 1;
  // Everybody has the same button, the host too.
  const ready: Choice = v.players.some((p) => p.id === v.you && p.ready) ? { act: 'unready', text: 'You are ready' } : { act: 'ready', text: 'Ready' };
  if (!v.leads && many) return [ready];
  if (!v.leads) return [{ act: null, text: `Waiting for ${v.players[0]?.name ?? 'the host'}…` }];
  if (v.stops.find((s) => s.id === v.chosen)?.state === 'shut') return [sold(v) && v.sells ? { act: 'offer', text: 'See the full game' } : { act: null, text: 'Locked' }];
  if (v.players.length > 1) {
    const more: readonly Choice[] = v.players.length < MAX_PLAYERS ? [{ act: 'invite', text: 'Invite' }] : [];
    // A round goes on without those who are in a level of their own.
    if (many) return [ready, ...more];
    return [modeOf(v.mode).team ? { act: null, text: 'Waiting for friends…' } : { act: 'alone', text: 'Swim while you wait' }, ...more];
  }
  return [{ act: 'invite', text: 'Invite friends' }, ...(modeOf(v.mode).team ? [] : [{ act: 'alone', text: 'Swim while you wait' } as const])];
}
