import { inStickZone, knobOffset, stickCentre, stickVector, type Vec } from './joystick';

/** Side of the bottom-right square round the Dash button. A finger there never steers, so a near miss does not turn the fish, px. */
export const DASH_ZONE = 170;

interface Finger {
  readonly id: number;
  readonly down: Vec;
  readonly at: Vec;
}
export interface Fingers {
  down(id: number, x: number, y: number): void;
  move(id: number, x: number, y: number): void;
  up(id: number): void;
  clear(): void;
  /** The pull on the thumbstick: which way and how hard (0 to 1), and where the knob is. Undefined when no thumb is on it. */
  stick(height: number): { readonly push: Vec; readonly knob: Vec } | undefined;
  /** The place on the screen another finger points at, if one does. */
  point(width: number, height: number): Vec | undefined;
}

/** Follows every finger on the sea. Where a finger came down decides what it does until it lifts. */
export function trackFingers(): Fingers {
  let all: readonly Finger[] = [];
  return {
    down: (id, x, y) => void (all = [...all.filter((f) => f.id !== id), { id, down: { x, y }, at: { x, y } }]),
    move: (id, x, y) => void (all = all.map((f) => (f.id === id ? { ...f, at: { x, y } } : f))),
    up: (id) => void (all = all.filter((f) => f.id !== id)),
    clear: () => void (all = []),
    stick(height) {
      const f = all.find((q) => inStickZone(q.down.x, q.down.y, height));
      if (!f) return undefined;
      const o = stickCentre(height);
      const dx = f.at.x - o.x;
      const dy = f.at.y - o.y;
      return { push: stickVector(dx, dy), knob: knobOffset(dx, dy) };
    },
    point: (width, height) => all.find((q) => !inStickZone(q.down.x, q.down.y, height) && !(q.at.x > width - DASH_ZONE && q.at.y > height - DASH_ZONE))?.at,
  };
}
