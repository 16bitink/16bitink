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
  b.addEventListener('click', () => {
    if (!className.includes('dash')) sound.play('tap');
    onClick();
  });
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
