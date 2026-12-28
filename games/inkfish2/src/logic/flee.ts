/** Small fish dart away when you come close, tire, and rest. Plain numbers, so a test can check them. */
import type { BiomeName } from '../engine/biomes';
import type { Owned } from './evolve';
import { noticed } from './growth';

/** Seconds of darting left, then seconds of rest left. */
export interface Nerve { readonly fear: number; readonly tired: number }
export const CALM: Nerve = { fear: 0, tired: 0 };

/** How the small fish of one sea behave. */
export interface Temper {
  /** How near a full-speed fish may come, beyond the reach of its mouth. */
  readonly notice: number;
  /** Units a second at the start of a dart. */
  readonly speed: number;
  /** Seconds a dart lasts, and the rest after it. */
  readonly burst: number;
  readonly breath: number;
}
export const TEMPERS: Readonly<Record<BiomeName, Temper>> = {
  reef: { notice: 1.8, speed: 3.6, burst: 0.7, breath: 3 },
  // Leaf fish wait until you are close, then shoot off.
  forest: { notice: 1.3, speed: 4.4, burst: 0.5, breath: 3 },
  // Snowflake fish see you early and glide for long.
  ice: { notice: 2, speed: 3.1, burst: 0.9, breath: 3.2 },
  // Amber fish dart in short hops from pillar to pillar.
  city: { notice: 1.6, speed: 4, burst: 0.55, breath: 3.1 },
  // Lantern fish of the warm halls are calm, and drift off more than they dart.
  heart: { notice: 1.5, speed: 3.2, burst: 0.8, breath: 3.4 },
};

/** The mouth's reach, for size 1. */
const REACH = 1.4;
const FULL_SPEED = 6.6;
/** A fish that hardly moves is noticed from this share of the distance. */
const CREEP = 0.5;

/** With a giant behind you there is no time to hunt. */
const CHASED = 0.3;
/** The first levels teach eating, so fish there are braver, and so they are while you are chased. */
export const shyness = (level: number, chased = false): number => Math.min(1, 0.3 + level * 0.07) * (chased ? CHASED : 1);

export interface Meeting { readonly gap: number; readonly size: number; readonly speed: number; readonly shy: number; readonly own: Owned }
/** Whether a small fish takes fright. Lantern skin draws them in instead. */
export function startles({ gap, size, speed, shy, own }: Meeting, t: Temper): boolean {
  if (own.glow > 0) return false;
  const pace = CREEP + (1 - CREEP) * Math.min(1, speed / FULL_SPEED);
  return gap < (size * REACH + t.notice * shy) * pace * noticed(own);
}

export function nerveAfter(n: Nerve, dt: number, scared: boolean, t: Temper): Nerve {
  if (n.tired > 0) return { fear: 0, tired: Math.max(0, n.tired - dt) };
  if (n.fear > 0) return n.fear > dt ? { fear: n.fear - dt, tired: 0 } : { fear: 0, tired: t.breath };
  return scared ? { fear: t.burst, tired: 0 } : n;
}
/** Fast at first, then slower as it tires. */
export const fleeSpeed = (n: Nerve, t: Temper): number => (n.fear > 0 ? t.speed * (0.45 + 0.55 * (n.fear / t.burst)) : 0);
