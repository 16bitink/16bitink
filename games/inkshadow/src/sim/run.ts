import { botPrepare, createBot, type BotSkill } from './bot';
import { goalsDone } from './goals';
import { Loop, type LoopResult } from './loop';
import { freshProfile, type Profile } from './profile';
import { withPrepared } from './progress';
import { hashInt } from './rng';
import type { Input, LoopStats, World } from './state';

/** Loops longer than this (sim seconds) are stopped: the bot is lost. */
export const LOOP_CAP = 20 * 60;

export interface LoopRun {
  readonly n: number;
  readonly result: LoopResult;
  readonly stats: LoopStats;
  readonly level: number;
  readonly rooms: number;
  readonly totalRooms: number;
  readonly before: Profile;
  readonly timedOut: boolean;
  readonly goals: number;
}

/** One loop played by a bot, headless. */
export type StepHook = (w: World, input: Input) => void;

export function runLoop(profile: Profile, skill: BotSkill, botSeed: number, hook?: StepHook): LoopRun {
  const p = withPrepared(profile, botPrepare(profile));
  const loop = new Loop(p);
  const bot = createBot(skill, botSeed);
  let timedOut = false;
  while (!loop.ended) {
    const input = bot.think(loop.w);
    hook?.(loop.w, input);
    loop.step(input);
    if (loop.w.time > LOOP_CAP) {
      timedOut = true;
      loop.quit();
    }
  }
  const w = loop.w;
  return {
    n: profile.loopCount + 1, result: loop.finish(), stats: w.stats, level: w.flint.level, rooms: w.stats.roomsReached.size,
    totalRooms: w.layout.rooms.length, before: profile, timedOut, goals: goalsDone(w.profile),
  };
}

/** A fresh profile played for `loops` loops. */
export function runCampaign(skill: BotSkill, loops: number, seed = 1, start: Profile = freshProfile(), hook?: (loopN: number) => StepHook | undefined): LoopRun[] {
  const out: LoopRun[] = [];
  let p = start;
  for (let i = 0; i < loops; i++) {
    const run = runLoop(p, skill, hashInt(seed * 1000 + i), hook?.(i + 1));
    out.push(run);
    p = run.result.profile;
  }
  return out;
}
