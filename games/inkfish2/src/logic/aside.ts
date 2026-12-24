/** A fish that corks a narrow way swims aside, deeper into the picture, once you have pushed against it for a moment. */
export interface Aside { /** Seconds you have been held by it. */ readonly held: number; /** Seconds left in which it gives you the way. */ readonly gives: number }
export const IN_PLACE: Aside = { held: 0, gives: 0 };
const PATIENCE = 0.6;
const GIVES = 2;

/** `blocked`: it touches you and you get nowhere. */
export function asideAfter(a: Aside, dt: number, blocked: boolean): Aside {
  if (a.gives > 0) return { held: 0, gives: Math.max(0, a.gives - dt) };
  if (!blocked && a.held === 0) return a;
  const held = blocked ? a.held + dt : Math.max(0, a.held - dt);
  return held > PATIENCE ? { held: 0, gives: GIVES } : { held, gives: 0 };
}
/** You steer, but get less than a third of the way you should. */
export const getsNowhere = (wish: number, progress: number): boolean => wish > 1 && progress < wish * 0.3;
