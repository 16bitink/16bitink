import { speak } from '../core/speech';
import { t } from '../core/text';
import type { Band, LocaleId, TextKey, TextRef } from '../core/types';
import { LOCALES } from '../locales';

/** The current reader: band and language for t(), and narration. */
export interface Ui {
  readonly band: Band;
  readonly locale: LocaleId;
  readonly readToMe: boolean;
  tx(ref: TextRef | TextKey): string;
  /** Reads a text aloud (the speaker button always does; auto-reading follows `readToMe`). */
  say(ref: TextRef | TextKey | string, auto?: boolean): void;
}

export function makeUi(band: Band, locale: LocaleId, readToMe: boolean): Ui {
  const tx = (ref: TextRef | TextKey): string => t(ref, band, locale);
  return {
    band,
    locale,
    readToMe,
    tx,
    say(ref, auto = false) {
      if (auto && !readToMe) return;
      const s = typeof ref === 'string' && !LOCALES[locale].strings[ref] ? ref : tx(ref);
      speak(s, LOCALES[locale].tag);
    },
  };
}

type Child = Node | string | null | undefined | false;

/** A DOM element with classes and children (strings become text nodes: pass only t() output). */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', children: readonly Child[] = []): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c) e.append(c);
  return e;
}

/** A button; `label` is translated text or a node. */
export function button(cls: string, label: Child | readonly Child[], onClick: (e: MouseEvent) => void, opts: { aria?: string; disabled?: boolean } = {}): HTMLButtonElement {
  const b = el('button', `btn ${cls}`, Array.isArray(label) ? label : [label as Child]);
  b.type = 'button';
  if (opts.aria) b.setAttribute('aria-label', opts.aria);
  if (opts.disabled) b.disabled = true;
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick(e);
  });
  return b;
}

const SPEAKER_SVG =
  '<svg width="30" height="26" viewBox="0 0 30 26" fill="none" stroke="#1b1a1f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h5l7-6v20l-7-6H3z" fill="#1b1a1f"/><path d="M19 8c2 2.6 2 7.4 0 10M23 4.5c4 4.6 4 12.4 0 17"/></svg>';

/** A speaker button that reads `ref` aloud. */
export function speaker(ui: Ui, ref: () => TextRef | TextKey | string): HTMLButtonElement {
  const icon = el('span', 'ico');
  icon.innerHTML = SPEAKER_SVG;
  return button('icon speaker', icon, () => ui.say(ref()), { aria: ui.tx('ui.read') });
}

/** Removes every child. */
export function clear(node: HTMLElement): void {
  while (node.firstChild) node.firstChild.remove();
}

/** A canvas filling `box`, drawn at the device's pixel ratio; `draw` gets CSS-pixel sizes. Redraws on resize. */
export function canvasIn(box: HTMLElement, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): { redraw(): void; canvas: HTMLCanvasElement; destroy(): void } {
  const canvas = el('canvas', 'play-canvas');
  box.append(canvas);
  const redraw = (): void => {
    const w = Math.max(1, box.clientWidth);
    const h = Math.max(1, box.clientHeight);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h);
  };
  const ro = new ResizeObserver(() => redraw());
  ro.observe(box);
  requestAnimationFrame(redraw);
  return { redraw, canvas, destroy: () => ro.disconnect() };
}
