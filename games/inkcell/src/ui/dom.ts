import { drawCell } from '../art/compose';
import { CATALOGUE } from '../design/catalogue';
import type { CellDesign, InkName, PartKind, Tier } from '../design/types';
import { CSS } from './css';

/** Small DOM helpers for the screens: escaped text, screens wired by data-act, ink icons and cell thumbnails. */
export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export type Actions = Readonly<Record<string, (el: HTMLElement, e: Event) => void>>;

/** Fills `root` with a screen and wires every [data-act] element to its action. */
export function render(root: HTMLElement, className: string, html: string, acts: Actions): HTMLElement {
  root.className = `screen ${className}`;
  root.innerHTML = html;
  root.hidden = false;
  wire(root, acts);
  return root;
}

export function wire(root: HTMLElement, acts: Actions): void {
  for (const el of root.querySelectorAll<HTMLElement>('[data-act]')) {
    const act = acts[el.dataset.act!];
    if (act) el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!(el as HTMLButtonElement).disabled) act(el, e);
    });
  }
}

export function clear(root: HTMLElement): void {
  root.innerHTML = '';
  root.hidden = true;
}

const STYLE_ID = 'inkcell-style';
export function injectStyles(doc: Document = document): void {
  if (doc.getElementById(STYLE_ID)) return;
  const s = doc.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  doc.head.appendChild(s);
}

const INK = '#1b1a1f';

/** Ink icons, drawn as SVG paths in the plates' hand. */
export const ICON = {
  heart: (on: boolean, cls = ''): string =>
    `<svg class="${on ? '' : 'off'} ${cls}" viewBox="0 0 32 30"><path d="M16 27 C 4 19 2 12 2 8.5 C 2 4.5 5 2 8.5 2 C 12 2 14.5 4.5 16 7 C 17.5 4.5 20 2 23.5 2 C 27 2 30 4.5 30 8.5 C 30 12 28 19 16 27 Z" fill="#d0603f" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 7.5 C 8 5.5 10 5 11.5 5.5" stroke="#fffdf6" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M10 16 L 14 20 M13 13 L 18 18 M17 11 L 22 16 M21 10 L 25 14" stroke="#8c2f1c" stroke-width="0.8" opacity="0.6"/></svg>`,
  life: (on: boolean): string =>
    `<svg viewBox="0 0 24 24" style="opacity:${on ? 1 : 0.25}"><circle cx="12" cy="12" r="9" fill="#86c0b4" stroke="${INK}" stroke-width="1.6"/><circle cx="12" cy="12" r="6.6" fill="none" stroke="${INK}" stroke-width="0.6" opacity="0.6"/><circle cx="10" cy="13" r="3" fill="#9a80bd" stroke="${INK}" stroke-width="0.9"/><circle cx="15.2" cy="9" r="1.1" fill="${INK}"/></svg>`,
  dna: `<svg viewBox="0 0 22 30"><circle cx="11" cy="15" r="9" fill="#e7a943" stroke="${INK}" stroke-width="1.8"/><path d="M11 21.5 C 15.5 21 18 18 18 14.5" fill="none" stroke="#a5621a" stroke-width="1.6"/><ellipse cx="8" cy="11" rx="3" ry="2" fill="#fff6dc" opacity="0.9" transform="rotate(-30 8 11)"/></svg>`,
  pause: `<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="${INK}"/><rect x="14" y="5" width="4" height="14" rx="1" fill="${INK}"/></svg>`,
  sound: (on: boolean): string =>
    `<svg viewBox="0 0 24 24"><path d="M4 9 H8 L13 5 V19 L8 15 H4 Z" fill="#ddb862" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>${on ? `<path d="M16 9 C 17.5 10.5 17.5 13.5 16 15 M18.5 6.5 C 21.5 9.5 21.5 14.5 18.5 17.5" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>` : `<path d="M16 9 L 21 15 M21 9 L 16 15" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`}</svg>`,
  lock: `<svg class="lock" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="#ddb862" stroke="${INK}" stroke-width="1.6"/><path d="M8 10.5 V7.5 C 8 3 16 3 16 7.5 V10.5" fill="none" stroke="${INK}" stroke-width="1.6"/><circle cx="12" cy="15" r="1.5" fill="${INK}"/></svg>`,
  back: `<svg viewBox="0 0 24 24"><path d="M14 5 L 7 12 L 14 19" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
} as const;

/** A canvas at device resolution with `draw` called in CSS px. */
export function hiCanvas(cssW: number, cssH: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const dpr = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  const c = document.createElement('canvas');
  c.width = Math.round(cssW * dpr);
  c.height = Math.round(cssH * dpr);
  c.style.width = `${cssW}px`;
  c.style.height = `${cssH}px`;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.scale(dpr, dpr);
    draw(ctx);
  }
  return c;
}

/** A cell drawn to fit a square of `size` CSS px, facing `facing` (parts' reach included). */
export function cellThumb(design: CellDesign, size: number, facing = -Math.PI / 2, time = 0.2): HTMLCanvasElement {
  const reach = 1 + Math.max(0.2, ...design.parts.map((p) => CATALOGUE[p.kind].tiers[p.tier].size)) * 0.9;
  return hiCanvas(size, size, (ctx) => drawCell(ctx, design, { x: size / 2, y: size / 2, radius: (size / 2 / reach) * 0.92, facing, time }));
}

/** Where a part is shown on its tray thumbnail: front parts at the front, back parts at the back, others on the side. */
export function thumbAngle(kind: PartKind): number {
  const slot = CATALOGUE[kind].slot;
  return slot === 'front' ? 0 : slot === 'back' ? Math.PI : kind === 'eyespot' ? 0.45 : 1.2;
}

/** A small round cell wearing just this part, turned so the part points up. */
export function partThumb(kind: PartKind, tier: Tier, ink: InkName, size: number): HTMLCanvasElement {
  const angle = thumbAngle(kind);
  const design: CellDesign = { body: { aspect: 1, bulge: 0 }, ink, pattern: 'plain', parts: [{ kind, tier, angle }] };
  // A detail plate: the part fills the frame, the membrane curves across its lower third.
  const reach = Math.max(0.3, CATALOGUE[kind].tiers[tier].size);
  const r = Math.min(size * 0.5, (size * 0.56) / reach);
  const membrane = Math.min(size * 0.66, size * 0.1 + reach * r);
  return hiCanvas(size, size, (ctx) => {
    drawCell(ctx, design, { x: size / 2, y: membrane + r, radius: r, facing: -Math.PI / 2 - angle, time: 0.2 });
    // The body fades out at the bottom of the frame instead of being cut by it.
    const g = ctx.createLinearGradient(0, size * 0.72, 0, size);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'source-over';
  });
}
