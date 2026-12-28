/** The end of the story: your own map grows small, and it lies on somebody's back. */
import { sound } from '../audio/sound';
import { pictureUrl } from '../engine/assets';
import { button, el } from './dom';

/** Where things are on the picture of the sleeper, in its own pixels: the whole map on its back, and its closed eye. */
const WIDE = 1440;
const TALL = 480;
const BACK = { left: 200, right: 1290, top: 165, bottom: 255 } as const;
const EYE = { x: 1325, y: 232, wide: 98 } as const;
/** Seconds. */
const ZOOMS = 8;
const APPEARS = [5, 9.5] as const;
const OPENS = 13;
const OPENING = 1.6;
const TALKS = 15.4;
const FADE = 0.7;
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Said { readonly text: string; readonly seconds: number; readonly voice?: () => void }
const smooth = (v: number): number => {
  const k = Math.max(0, Math.min(1, v));
  return k * k * (3 - 2 * k);
};
async function picture(name: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = pictureUrl(name);
  await img.decode();
  return img;
}

/** `map` is all you have seen of the sea, `at` where you are on it, from 0 to 1 along it. Returns what takes it away. */
export function showEnding(host: HTMLElement, { map, at, before, lines }: { readonly map: HTMLCanvasElement; readonly at: number; /** While the picture draws back. */ readonly before: readonly { readonly from: number; readonly text: string }[]; /** What it says. */ readonly lines: readonly Said[] }, done: () => void): () => void {
  const root = el('div', 'ending');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'The end of the story');
  const canvas = document.createElement('canvas');
  const text = el('p', 'told');
  text.setAttribute('aria-live', 'polite');
  const last = el('div', 'credits');
  const go = button('main', 'Swim on', () => done());
  last.append(el('h2', '', 'The Sea Is Alive'), el('p', '', 'With Shelly, Moss, Pebble and Tock. And with you.'), el('p', 'thanks', 'Thank you for playing InkFish 2!'), go);
  root.append(canvas, text, last);
  host.append(root);
  const g = canvas.getContext('2d')!;
  let sleeper: HTMLImageElement | undefined;
  let eye: HTMLImageElement | undefined;
  Promise.all([picture('fig_creature'), picture('fig_eye')]).then(([a, b]) => ([sleeper, eye] = [a, b])).catch((err: unknown) => console.warn('[inkfish2] a picture of the ending is missing', err));

  let time = 0;
  let line = -1;
  let until = 0;
  let opened = false;
  let over = false;
  let frame = 0;
  let was = performance.now();
  const say = (words: string): void => {
    if (text.textContent !== words) text.textContent = words;
    text.classList.toggle('on', words !== '');
  };
  function next(): void {
    line++;
    const said = lines[line];
    if (!said) {
      over = true;
      say('');
      root.classList.add('over');
      go.focus();
      return;
    }
    say(said.text);
    said.voice?.();
    until = time + said.seconds;
  }
  function draw(): void {
    const [w, h] = [root.clientWidth, root.clientHeight];
    const dense = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dense)) [canvas.width, canvas.height] = [Math.round(w * dense), Math.round(h * dense)];
    g.setTransform(dense, 0, 0, dense, 0, 0);
    g.fillStyle = '#01020a';
    g.fillRect(0, 0, w, h);
    // The whole sleeper fits into the picture. At first you see only the part of the map around you.
    const fit = Math.min(w / WIDE, (h * 0.8) / TALL);
    const close = (h * 0.62) / (BACK.bottom - BACK.top);
    const k = CALM ? 1 : smooth(time / ZOOMS);
    // Evenly smaller, as when you swim away from it.
    const scale = close * Math.pow(fit / close, k);
    const [fx, fy] = [BACK.left + (BACK.right - BACK.left) * at, (BACK.top + BACK.bottom) / 2];
    // What stays in the middle goes from you to the middle of the sleeper.
    const share = (1 / scale - 1 / close) / (1 / fit - 1 / close || 1);
    const [cx, cy] = [fx + (WIDE / 2 - fx) * share, fy + (TALL * 0.55 - fy) * share];
    g.translate(w / 2, h * 0.46);
    g.scale(scale, scale);
    g.translate(-cx, -cy);
    const shows = smooth((time - APPEARS[0]) / (APPEARS[1] - APPEARS[0]));
    if (sleeper) {
      const breath = CALM ? 0 : Math.sin(time * 0.8) * 1.5;
      g.globalAlpha = shows;
      g.drawImage(sleeper, 0, breath, WIDE, TALL);
    }
    g.globalAlpha = Math.min(1, time / FADE) * (1 - shows * 0.45);
    g.globalCompositeOperation = 'lighter';
    g.imageSmoothingQuality = 'high';
    g.drawImage(map, BACK.left, BACK.top, BACK.right - BACK.left, BACK.bottom - BACK.top);
    g.globalCompositeOperation = 'source-over';
    const open = smooth((time - OPENS) / OPENING);
    if (eye && open > 0) {
      const tall = (EYE.wide * eye.height) / eye.width;
      g.globalAlpha = Math.min(1, open * 1.6);
      const lid = 0.15 + 0.85 * open;
      g.drawImage(eye, EYE.x - EYE.wide / 2, EYE.y - (tall * lid) / 2, EYE.wide, tall * lid);
    }
    g.globalAlpha = 1;
  }
  function tick(now: number): void {
    frame = requestAnimationFrame(tick);
    time += Math.min(0.1, (now - was) / 1000);
    was = now;
    if (!opened && time > OPENS) {
      opened = true;
      sound.play('thump', { gain: 1.2 });
    }
    if (line < 0) {
      if (time > TALKS) next();
      else say([...before].reverse().find((b) => time > b.from)?.text ?? '');
    } else if (!over && time > until) next();
    draw();
  }
  frame = requestAnimationFrame(tick);
  // A touch goes on to the next line, but never past the eye.
  const skip = (): void => {
    if (line >= 0 && !over) next();
  };
  root.addEventListener('click', skip);
  return () => {
    cancelAnimationFrame(frame);
    root.remove();
  };
}
