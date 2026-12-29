/** What you hear: a slider for each kind of sound, and one switch for all of it. The microphone is something else and has its own button. */
import { sound } from '../audio/sound';
import type { Channel } from '../logic/volumes';
import { button, el } from './dom';

const NAMES: Readonly<Record<Channel, string>> = { music: 'Music', effects: 'Effects', story: 'Story voices', friends: 'Friends’ voices' };
const STEPS = 20;
export interface SoundOptions {
  /** Somebody speaks here, so their volume can be set. */
  readonly story?: boolean;
  /** One button for each friend you may want to mute alone. */
  readonly mutes?: HTMLElement;
}

function slider(channel: Channel): { row: HTMLElement; paint(): void } {
  const row = el('label', 'volume');
  const range = el('input');
  Object.assign(range, { type: 'range', min: '0', max: String(STEPS), step: '1' });
  range.addEventListener('input', () => sound.set(channel, Number(range.value) / STEPS));
  range.addEventListener('change', () => channel === 'effects' && sound.play('bite2'));
  // After a touch or a click the arrow keys must swim again, not move this.
  range.addEventListener('pointerup', () => range.blur());
  row.append(el('span', '', NAMES[channel]), range);
  return {
    row,
    paint() {
      const { muted, [channel]: at } = sound.volumes;
      // While all is muted the sliders keep their places, only paler.
      row.classList.toggle('off', muted || at === 0);
      if (Number(range.value) !== Math.round(at * STEPS)) range.value = String(Math.round(at * STEPS));
      range.style.setProperty('--at', `${at * 100}%`);
      range.setAttribute('aria-valuetext', muted ? 'Muted' : at ? `${Math.round(at * 100)}%` : 'Off');
    },
  };
}

export function soundRows({ story = false, mutes }: SoundOptions = {}): HTMLElement {
  const root = el('div', 'soundrows');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'What you hear');
  const sliders = { music: slider('music'), effects: slider('effects'), ...(story ? { story: slider('story') } : {}), friends: slider('friends') };
  const all = button('muteall', '', () => sound.toggleAll());
  root.append(...Object.values(sliders).map((s) => s.row), ...(mutes ? [mutes] : []), all);
  const paint = (): void => {
    for (const s of Object.values(sliders)) s.paint();
    sliders.friends.row.hidden = !sound.inRoom;
    if (mutes) mutes.hidden = !sound.inRoom;
    all.textContent = sound.silent ? 'Turn sound back on' : 'Mute all';
  };
  sound.watch(root, paint);
  paint();
  return root;
}

/** The round loudspeaker. It opens the sliders right beside it, and a touch anywhere else closes them. */
export function soundKey(options: SoundOptions = {}): HTMLButtonElement {
  let close: (() => void) | undefined;
  const key = button('round speaker', '', () => (close ? close() : open()));
  key.setAttribute('aria-label', 'Sound');
  key.setAttribute('aria-expanded', 'false');
  key.title = 'Sound (M mutes all)';
  // The space bar must dash again, not press this.
  key.addEventListener('pointerup', () => key.blur());
  function open(): void {
    const root = key.closest('.inkfish2');
    if (!root) return;
    const box = el('div', 'soundbox');
    box.append(soundRows(options));
    root.append(box);
    const place = (): void => {
      const at = key.getBoundingClientRect();
      box.style.top = `${at.bottom + 10}px`;
      box.style.right = `${Math.max(12, Math.min(window.innerWidth - box.offsetWidth - 12, window.innerWidth - at.right))}px`;
      box.style.maxHeight = `${window.innerHeight - at.bottom - 22}px`;
    };
    const outside = (e: Event): void => {
      if (e.target instanceof Node && !box.contains(e.target) && !key.contains(e.target)) close?.();
    };
    const escape = (e: KeyboardEvent): void => {
      if (e.code !== 'Escape') return;
      // Only the sliders close, not the game under them.
      e.stopPropagation();
      close?.();
      key.focus({ focusVisible: false } as FocusOptions);
    };
    // The screen under it may go: a round starts, or a menu opens.
    const gone = new MutationObserver(() => key.isConnected || close?.());
    gone.observe(root, { childList: true, subtree: true });
    window.addEventListener('pointerdown', outside, true);
    window.addEventListener('keydown', escape, true);
    window.addEventListener('resize', place);
    place();
    key.setAttribute('aria-expanded', 'true');
    close = () => {
      close = undefined;
      gone.disconnect();
      window.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('keydown', escape, true);
      window.removeEventListener('resize', place);
      box.remove();
      key.setAttribute('aria-expanded', 'false');
    };
  }
  const paint = (): void => void key.classList.toggle('silent', sound.silent);
  sound.watch(key, paint);
  paint();
  return key;
}

const SHOWN_MS = 1400;
/** M mutes all and V turns your microphone on or off, wherever you are. Returns what ends that. */
export function soundShortcuts(root: HTMLElement, microphone: () => void): () => void {
  let note: HTMLElement | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const say = (text: string): void => {
    note?.remove();
    clearTimeout(timer);
    note = el('div', 'soundnote', text);
    note.setAttribute('role', 'status');
    root.append(note);
    timer = setTimeout(() => note?.remove(), SHOWN_MS);
  };
  const press = (e: KeyboardEvent): void => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    // Somebody writes a name or a code.
    if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return;
    if (e.code === 'KeyV') return microphone();
    if (e.code !== 'KeyM') return;
    sound.toggleAll();
    say(sound.silent ? 'All sound is off' : 'Sound is on');
  };
  window.addEventListener('keydown', press);
  return () => {
    clearTimeout(timer);
    window.removeEventListener('keydown', press);
  };
}
