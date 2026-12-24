/** The Dash button: a bubble with a dashing fish, and a ring around it that fills until you can dash again. */
import { iconOf } from './cards';
import { el, pressButton } from './dom';

export interface DashButton {
  readonly root: HTMLButtonElement;
  /** `charge` goes from 0, just dashed, to 1. */
  tick(ready: boolean, charge: number): void;
  /** Uses the button for something else, with a word instead of the fish. */
  rename(text: string): void;
}
export function dashButton(onPress: () => void): DashButton {
  const root = pressButton('round dash', '', onPress);
  const fish = el('img');
  fish.src = iconOf('drive');
  fish.alt = '';
  fish.draggable = false;
  const name = el('span', '', 'Dash');
  root.append(fish, name);
  let shown = -1;
  return {
    root,
    tick(ready, charge) {
      if (root.disabled === ready) root.disabled = !ready;
      // Whole percents, so the page only changes when the ring visibly does.
      const now = Math.round((ready ? 1 : Math.max(0, Math.min(1, charge))) * 100);
      if (now === shown) return;
      shown = now;
      root.style.setProperty('--charge', `${now}%`);
    },
    rename(text) {
      fish.remove();
      name.textContent = text;
    },
  };
}
