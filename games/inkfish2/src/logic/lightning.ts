/** Between two strikes there is always this long, so it never flickers. */
export const REST = 3;
export interface Lightning {
  /** How bright the strike is now, 0 to 1. */
  step(dt: number): number;
  /** Strikes now, if the last one is long enough ago. */
  strike(): void;
}
/** One strike at a time, fading softly. None for players who asked for less motion. */
export function makeLightning(every: number | undefined, onStrike: () => void = () => undefined): Lightning {
  let wait = REST;
  let since = 0;
  let flash = 0;
  const strike = (): void => {
    if (!every || since < REST) return;
    flash = 1;
    onStrike();
    since = 0;
    wait = every * (0.7 + Math.random() * 0.6);
  };
  return {
    strike,
    step(dt) {
      since += dt;
      flash *= Math.exp(-dt * 2.2);
      if (since > wait) strike();
      return flash;
    },
  };
}
