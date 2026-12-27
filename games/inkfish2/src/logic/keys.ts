/** Swimming with the keyboard: arrows or W A S D. Keys go by their place on the board, so other layouts work too. */
import type { Vec } from './joystick';

const WAYS: Readonly<Record<string, Vec>> = {
  ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: 1 }, ArrowDown: { x: 0, y: -1 },
  KeyA: { x: -1, y: 0 }, KeyD: { x: 1, y: 0 }, KeyW: { x: 0, y: 1 }, KeyS: { x: 0, y: -1 },
};
export const steers = (code: string): boolean => Object.hasOwn(WAYS, code);

/** The mouse steers again once it moves this far, px, in this many milliseconds. */
const BUMP = 40;
const SOON = 300;
/** Tells a mouse that is moved on purpose from one that is only bumped, drifts, or lies there while you play with the keys. */
export function trackMouse(): { /** A key was pressed: the mouse starts again from rest. */ rest(): void; /** True once this is a real move. */ moved(x: number, y: number, now: number): boolean } {
  let from: { readonly x: number; readonly y: number; readonly at: number } | undefined;
  return {
    rest: () => void (from = undefined),
    moved(x, y, now) {
      if (!from || now - from.at > SOON) from = { x, y, at: now };
      return Math.hypot(x - from.x, y - from.y) >= BUMP;
    },
  };
}

export interface Keys {
  down(code: string): void;
  up(code: string): void;
  clear(): void;
  /** Which way to swim, up is up, never longer than 1. Undefined while no key is held. */
  way(): Vec | undefined;
}
export function trackKeys(): Keys {
  let held: ReadonlySet<string> = new Set();
  return {
    down: (code) => void (steers(code) && (held = new Set([...held, code]))),
    up: (code) => void (held = new Set([...held].filter((c) => c !== code))),
    clear: () => void (held = new Set()),
    way() {
      if (!held.size) return undefined;
      const all = [...held].map((c) => WAYS[c]!);
      const x = Math.sign(all.reduce((sum, w) => sum + w.x, 0));
      const y = Math.sign(all.reduce((sum, w) => sum + w.y, 0));
      const long = Math.hypot(x, y) || 1;
      return { x: x / long, y: y / long };
    },
  };
}
