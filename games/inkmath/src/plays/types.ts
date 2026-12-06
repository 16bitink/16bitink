import type { Given, Item } from '../core/types';
import type { Feedback } from '../engine/jobRun';
import type { Ui } from '../ui/dom';

/**
 * A play: a little game whose action is the maths. It draws an item, takes the
 * child's answer through its own controls, and afterwards shows the model with
 * the right answer (`reveal`). In `demo` (Watch) it shows the worked example.
 */
export interface PlayArgs {
  readonly item: Item;
  readonly ui: Ui;
  readonly demo: boolean;
  onAnswer(given: Given): void;
}

export interface PlayHandle {
  readonly node: HTMLElement;
  reveal(fb: Feedback): void;
  destroy(): void;
}

export type Play = (args: PlayArgs) => PlayHandle;
