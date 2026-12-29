/** Voices while you play with friends: your microphone, off until you press it, and whom you hear. */
import { sound } from '../audio/sound';
import { canSpeak, closeMic, MicError, openMic, type MicTrouble } from '../net/mic';
import { useAudio } from '../net/desk';
import type { Link } from '../net/room';
import { browserStore } from '../logic/save';
import { levelOf } from '../logic/volumes';
import { button, el, pressButton } from '../ui/dom';
import type { PlayerCard } from './messages';

const TROUBLE: Readonly<Record<MicTrouble, string>> = {
  blocked: 'Your browser blocks the microphone. Allow it for this page, then try again.',
  none: 'No microphone found.',
  busy: 'The microphone did not start. Another app may be using it.',
};

const HINT_KEY = 'inkfish2:michint';
const HINT_MS = 9000;
function seenHint(): boolean {
  try {
    return browserStore()?.getItem(HINT_KEY) === '1';
  } catch {
    return true;
  }
}
function keepHint(): void {
  try {
    browserStore()?.setItem(HINT_KEY, '1');
  } catch (err) {
    console.warn('[inkfish2] could not remember the hint', err);
  }
}

export type Speech = 'off' | 'on' | 'talks';
/** A small microphone beside a name. */
export function speechSign(speech: Speech): HTMLElement {
  const sign = el('i', `speech ${speech}`);
  sign.setAttribute('role', 'img');
  sign.setAttribute('aria-label', speech === 'talks' ? 'Talking' : 'Microphone on');
  return sign;
}
export interface Voice {
  /** For the panels: your microphone, and what is wrong with it. It moves to the panel that is open. */
  readonly row: HTMLElement;
  /** For the sliders: one button for each friend you may want to mute. It moves too. */
  readonly mutes: HTMLElement;
  /** The round button on the maps and while playing. */
  readonly key: HTMLElement;
  /** You are in a room now. */
  enter(link: Link): void;
  /** You are out of it. The microphone goes off. */
  exit(): void;
  seat(you: number, players: readonly PlayerCard[]): void;
  talk(ids: readonly number[]): void;
  of(id: number): Speech;
  toggle(): void;
}

/** `say` shows a line over the sea while a round is on. */
export function makeVoice(say: (text: string) => void): Voice {
  let link: Link | undefined;
  let mic: MediaStream | undefined;
  let asking = false;
  let you = -1;
  let players: readonly PlayerCard[] = [];
  let talking: ReadonlySet<number> = new Set();
  let muted: ReadonlySet<number> = new Set();

  const own = button('micro', '', () => toggle());
  const key = pressButton('round mic', '', () => toggle());
  key.setAttribute('aria-label', 'Microphone');
  key.title = 'Microphone (V)';
  // After a touch or a click the space bar must dash again, not press this. Who came with the keyboard stays here.
  key.addEventListener('pointerup', () => key.blur());
  const hint = el('span', 'michint', 'Friends can’t hear you. Tap to talk.');
  const mutes = el('div', 'actions mutes');
  const muteButtons = new Map<number, HTMLButtonElement>();
  const note = el('p', 'note bad');
  note.setAttribute('role', 'status');
  const row = el('div', 'voices');
  if (canSpeak()) row.append(own);
  row.append(note);
  key.hidden = !canSpeak();

  const of = (id: number): Speech => (!players.some((p) => p.id === id && p.mic) || muted.has(id) ? 'off' : talking.has(id) ? 'talks' : 'on');
  function mute(id: number): void {
    const on = !muted.has(id);
    muted = new Set(on ? [...muted, id] : [...muted].filter((m) => m !== id));
    link?.say({ k: 'mute', id, on });
    paint();
  }
  function paintMutes(): void {
    // Only those whose microphone is on, and those you muted, to undo it.
    const list = players.filter((p) => p.id !== you && (p.mic || muted.has(p.id)));
    for (const [id, b] of [...muteButtons]) {
      if (list.some((p) => p.id === id)) continue;
      b.remove();
      muteButtons.delete(id);
    }
    // The same buttons stay, so the keyboard does not lose its place.
    for (const p of list) {
      const b = muteButtons.get(p.id) ?? button('', '', () => mute(p.id));
      if (!muteButtons.has(p.id)) mutes.append(b);
      muteButtons.set(p.id, b);
      const text = `${muted.has(p.id) ? 'Unmute' : 'Mute'} ${p.name}`;
      if (b.textContent !== text) b.textContent = text;
    }
  }
  function paint(): void {
    const on = mic !== undefined;
    own.textContent = asking ? 'Asking for your microphone…' : on ? 'Friends can hear you' : 'Friends can’t hear you';
    own.setAttribute('aria-pressed', String(on));
    key.setAttribute('aria-pressed', String(on));
    for (const b of [own, key]) {
      b.classList.toggle('lit', on);
      b.classList.toggle('talks', on && talking.has(you));
    }
    paintMutes();
    tune();
  }
  function tune(): void {
    const level = levelOf(sound.volumes, 'friends');
    // Voices play only while somebody could speak.
    link?.listen(players.some((p) => p.id !== you && p.mic) ? level : 0);
    // The game steps back while a friend talks.
    sound.yield(level > 0 && [...talking].some((id) => id !== you && !muted.has(id)));
  }
  function silence(): void {
    closeMic(mic);
    mic = undefined;
    useAudio('playback');
    link?.speak(undefined);
    link?.say({ k: 'mic', on: false });
  }
  async function speak(): Promise<void> {
    const to = link;
    asking = true;
    note.textContent = '';
    paint();
    try {
      useAudio('play-and-record');
      const got = await openMic();
      // You left the room while the browser asked.
      if (link !== to || !to) return closeMic(got);
      mic = got;
      to.speak(got);
      to.say({ k: 'mic', on: true });
      // Pulled out, or taken away in the browser's settings.
      got.getAudioTracks()[0]!.onended = () => {
        if (mic !== got) return;
        silence();
        paint();
      };
    } catch (err) {
      const text = TROUBLE[err instanceof MicError ? err.trouble : 'busy'];
      if (link !== to) return;
      useAudio('playback');
      note.textContent = text;
      say(text);
    } finally {
      asking = false;
      paint();
    }
  }
  let hinted: ReturnType<typeof setTimeout> | undefined;
  /** Once, when the first friend is here: the microphone starts off. */
  function teach(): void {
    if (hinted || mic || !canSpeak() || players.length < 2 || !key.isConnected || seenHint()) return;
    keepHint();
    key.append(hint);
    hinted = setTimeout(() => hint.remove(), HINT_MS);
  }
  function toggle(): void {
    hint.remove();
    if (!link || asking || !canSpeak()) return;
    if (!mic) return void speak();
    silence();
    paint();
  }
  // The button may be off the screen, but whoever makes a voice keeps it as long as the game runs.
  sound.onVolume(tune);
  paint();
  return {
    row, key, mutes, of, toggle,
    enter(next) {
      link = next;
      sound.company(true);
      useAudio('playback');
      paint();
    },
    exit() {
      closeMic(mic);
      useAudio('auto');
      sound.company(false);
      hint.remove();
      link = mic = undefined;
      players = [];
      talking = new Set();
      muted = new Set();
      note.textContent = '';
      paint();
    },
    seat(me, list) {
      you = me;
      players = list;
      muted = new Set([...muted].filter((id) => list.some((p) => p.id === id)));
      talking = new Set([...talking].filter((id) => list.some((p) => p.id === id && p.mic)));
      paint();
      teach();
    },
    talk(ids) {
      talking = new Set(ids);
      paint();
    },
  };
}
