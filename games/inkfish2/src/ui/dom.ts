import { sound } from '../audio/sound';

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
}
export function button(className: string, text: string, onClick: () => void): HTMLButtonElement {
  const b = el('button', className, text);
  b.type = 'button';
  const act = (): void => {
    sound.play('tap');
    onClick();
  };
  b.addEventListener('click', act);
  // Browsers send no click for a second finger, and a thumb may still rest on the stick.
  b.addEventListener('pointerup', (e) => {
    const r = b.getBoundingClientRect();
    if (!e.isPrimary && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) act();
  });
  return b;
}
/** A button for the heat of the game: it acts as the finger lands, with any finger. */
export function pressButton(className: string, text: string, onPress: () => void): HTMLButtonElement {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('pointerdown', onPress);
  // A click with no pointer behind it comes from the keyboard or a screen reader.
  b.addEventListener('click', (e) => e.detail === 0 && onPress());
  return b;
}
/** Turns all sound on or off, and says which it is. */
export function soundButton(className = ''): HTMLButtonElement {
  const show = (): void => {
    b.textContent = sound.on ? 'Sound on' : 'Sound off';
    b.setAttribute('aria-pressed', String(sound.on));
  };
  const b = button(`sound ${className}`, '', () => {
    sound.toggle();
    show();
    sound.play('tap');
  });
  b.setAttribute('aria-label', 'Sound');
  show();
  return b;
}
export const isTouch = (): boolean => window.matchMedia('(pointer: coarse)').matches;

/** One life: a glowing heart, or its empty outline. */
export const heart = (full: boolean): HTMLElement => el('i', full ? 'heart full' : 'heart');
