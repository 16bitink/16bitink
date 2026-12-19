import { type ShellKind, shellPx } from '../../../src/logic/shells';

/**
 * Where the queue stands, in a shape that fills the frame: the big empty
 * shell (slot 0) sits centre, high up; the line runs under it in two rows
 * from the biggest crab (slot 1, left of the first row) to the smallest
 * (slot 6, the left end of the second row), which turns back along it.
 * Each crab faces the way the line moves, towards the shell ahead of it.
 */

/** Shell size in each slot, and its kind. Slot 0 is the new, too-big shell. */
export const SLOT_SIZES = [14, 10, 9, 8, 7, 6, 5] as const;
export const SLOT_KINDS: readonly ShellKind[] = ['horseconch', 'lightningwhelk', 'tulip', 'murex', 'figshell', 'nassa', 'nerite'];
export const SLOTS = SLOT_SIZES.length;

/** Screen px per world px (the game's size units, see shellPx). */
export const Z = 4.5;
/** A shell's width on screen for a size. */
export const widthOf = (size: number): number => shellPx(size) * Z;

/** Room left in front of each shell for its crab's claws, as a share of its width. */
const REACH = 0.4;
const GAP = 8;

export interface Row {
  readonly slots: readonly number[];
  /** Screen y of the sand the row stands on. */
  readonly y: number;
  /** The way its crabs face: towards the head of the line. */
  readonly facing: 1 | -1;
  /** Where its first slot starts: from the left edge (facing left) or the right edge (facing right). */
  readonly inset: number;
}

export const ROWS: readonly Row[] = [
  { slots: [0], y: 700, facing: -1, inset: 0 },
  { slots: [1, 2, 3], y: 940, facing: -1, inset: 24 },
  { slots: [4, 5, 6], y: 1112, facing: 1, inset: 70 },
];

/** Each slot's row. */
export const SLOT_ROW: readonly number[] = Array.from({ length: SLOTS }, (_, s) => ROWS.findIndex((r) => r.slots.includes(s)));
export const SLOT_Y: readonly number[] = SLOT_ROW.map((r) => ROWS[r]!.y);
export const SLOT_FACING: readonly (1 | -1)[] = SLOT_ROW.map((r) => ROWS[r]!.facing);

/** Screen x of each slot's shell middle. */
export const SLOT_X: readonly number[] = (() => {
  const xs: number[] = Array.from({ length: SLOTS }, () => 0);
  xs[0] = 540;
  for (const row of ROWS.slice(1)) {
    const dir = -row.facing;
    let x = row.facing === -1 ? row.inset : 1080 - row.inset;
    for (const s of row.slots) {
      const w = widthOf(SLOT_SIZES[s]!);
      x += dir * w * REACH;
      xs[s] = x + (dir * w) / 2;
      x += dir * (w + GAP);
    }
  }
  return xs;
})();

/** Roughly the top of a slot's shell: where hop arcs and labels point. */
export const shellTop = (slot: number): { readonly x: number; readonly y: number } => ({ x: SLOT_X[slot]!, y: SLOT_Y[slot]! - widthOf(SLOT_SIZES[slot]!) * 0.5 });

/** A tiny crab running in from off the left edge comes along the last row. */
export const OFF_LEFT_X = -160;

/** The lane the size ruler follows, on the sand just in front of the rows, from the biggest crab to the smallest. */
export function lanePath(): { readonly x: number; readonly y: number }[] {
  const [, r1, r2] = ROWS as [Row, Row, Row];
  const d = 14;
  const head = SLOT_X[1]! - widthOf(SLOT_SIZES[1]) * 0.7;
  const tail = SLOT_X[SLOTS - 1]! - widthOf(SLOT_SIZES[SLOTS - 1]!) * 0.7;
  return [
    { x: head, y: r1.y + d },
    { x: 1050, y: r1.y + d },
    { x: 1050, y: r2.y + d },
    { x: Math.max(40, tail), y: r2.y + d },
  ];
}
