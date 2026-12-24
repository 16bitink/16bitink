/** An icicle over the way: it shakes when you pass below, falls, and grows back. No graphics here. */
export type IciclePhase = 'hang' | 'shake' | 'fall' | 'gone';
export interface Icicle {
  readonly phase: IciclePhase;
  /** Seconds in this phase. */
  readonly t: number;
  /** How far it has fallen, and how fast it falls. */
  readonly drop: number;
  readonly v: number;
}
export const ICICLE_LONG = 2.3;
/** The warning before it falls. */
export const SHAKE = 0.5;
const PULL = 22;
const FASTEST = 14;
export const REGROW = 8;
/** How close to the line below it you must pass. */
const UNDER = 1.4;

export const hanging: Icicle = { phase: 'hang', t: 0, drop: 0, v: 0 };
/** Shaken loose by something big: no warning, and a fast start. */
export const falling: Icicle = { phase: 'fall', t: 0, drop: 0, v: 9 };
export const shattered: Icicle = { phase: 'gone', t: 0, drop: 0, v: 0 };
/** `dx` to the side of it, `below` its foot. */
export const wakes = (dx: number, below: number, fall: number): boolean => Math.abs(dx) < UNDER && below > 0 && below < fall;

/** `fall` is how far its point can go before it hits the ground. */
export function stepIcicle(s: Icicle, dt: number, woken: boolean, fall: number): Icicle {
  const t = s.t + dt;
  switch (s.phase) {
    case 'hang': return woken ? { ...s, phase: 'shake', t: 0 } : s;
    case 'shake': return t < SHAKE ? { ...s, t } : { ...s, phase: 'fall', t: 0 };
    case 'fall': {
      const v = Math.min(FASTEST, s.v + PULL * dt);
      const drop = s.drop + v * dt;
      return drop >= fall ? shattered : { phase: 'fall', t, drop, v };
    }
    case 'gone': return t < REGROW ? { ...s, t } : hanging;
  }
}
/** 0 to 1: how much of it has grown back. */
export const grown = (s: Icicle): number => (s.phase === 'gone' ? Math.max(0, (s.t - REGROW + 1.5) / 1.5) : 1);
/** Seconds a hunter stays frozen: by an icicle, and by the Cold burst. */
export const FROZEN = 6;
export const BURST_FROZEN = 3;
