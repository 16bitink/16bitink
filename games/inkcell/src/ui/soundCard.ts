import type { SoundKind, SoundSettings } from '../audio/soundSettings';
import { showCard, type CardButton } from './screens';

/**
 * The Sound card: Music (with the ambient water) and Effects switch apart.
 * Each switch brings the card straight back with the new state so both can be
 * set in one go; Done closes it. Buttons are the card's usual 44-48 px ones.
 */
export function showSoundCard(root: HTMLElement, current: () => SoundSettings, acts: { toggle(kind: SoundKind): void; done(): void }): void {
  const draw = (): void => {
    const s = current();
    const row = (kind: SoundKind, label: string): CardButton => ({
      label: `${label}: ${s[kind] ? 'On' : 'Off'}`,
      run: () => {
        acts.toggle(kind);
        draw();
      },
      ...(s[kind] ? {} : { kind: 'plain' as const }),
    });
    showCard(root, 'Settings', 'Sound', '<p>Music is the tune and the water around the cell. Effects are the gulps and pops.</p>', [
      row('music', 'Music'),
      row('effects', 'Effects'),
      { label: 'Done', run: acts.done, kind: 'big go' },
    ]);
  };
  draw();
}
