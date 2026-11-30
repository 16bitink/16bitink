import { SPECIES, type SpeciesId } from '../design/species';
import type { CellDesign } from '../design/types';
import type { LevelMeta } from '../app/levels';
import { cellThumb, esc, ICON } from './dom';
import { CHAPTER_ART } from './chapterArt';
import type { LevelFace } from '../app/levelFace';
import { bossThumb } from './bossStill';

/**
 * The chapter's water as a trail: ten specimen slides hand-placed on a
 * gentle S, joined by an inked path (solid behind the player, dashed ahead).
 * Plain DOM + SVG; the only motion is a CSS glow on the current stop.
 */
export interface TrailInfo {
  readonly chapter: number;
  readonly levels: readonly LevelMeta[];
  readonly done: (n: number) => boolean;
  readonly open: (n: number) => boolean;
  /** The player's own cell, sitting on the current stop. */
  readonly design?: CellDesign;
  /** What each stop shows (index = stop); a missing one shows a speck. */
  readonly faces?: readonly LevelFace[];
}

type Pt = readonly [number, number];

/** Stop centres in % of the map; hand-placed, two layouts so chapters do not all wiggle alike. */
const LAYOUTS: readonly (readonly Pt[])[] = [
  [[12, 25], [30, 19], [49, 27], [68, 20], [86, 28], [86, 74], [68, 80], [49, 72], [30, 79], [13, 72]],
  [[12, 22], [30, 29], [49, 20], [68, 28], [86, 21], [86, 72], [68, 77], [49, 82], [30, 73], [13, 79]],
];
/** Waypoints between stop 5 and 6 so the trail turns round the right-hand side instead of cutting straight down. */
const TURN: Pt = [96, 50];

const f = (n: number): string => n.toFixed(2);

/** Smooth path through the points (Catmull-Rom turned into cubic Beziers), in 0..100 map units. */
export function smoothPath(pts: readonly Pt[]): string {
  if (pts.length === 0) return '';
  let d = `M${f(pts[0]![0])} ${f(pts[0]![1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/** The first open level not yet done, or 0 when there is none. */
export function currentStop(info: TrailInfo): number {
  return info.levels.find((m) => info.open(m.n) && !info.done(m.n))?.n ?? 0;
}

const CHECK = '<svg class="seal" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#86c0b4" stroke="#1b1a1f" stroke-width="1.6"/><path d="M6.5 12.5 L10.5 16.5 L17.5 8" fill="none" stroke="#1b1a1f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CROWN = '<svg class="crown" viewBox="0 0 32 22" aria-hidden="true"><path d="M3 19 L2 6 L10 12 L16 3 L22 12 L30 6 L29 19 Z" fill="#ddb862" stroke="#1b1a1f" stroke-width="1.8" stroke-linejoin="round"/><circle cx="16" cy="3.5" r="1.8" fill="#dc8a70" stroke="#1b1a1f" stroke-width="1"/></svg>';

export function trailHtml(info: TrailInfo): string {
  const layout = LAYOUTS[(info.chapter - 1) % LAYOUTS.length]!;
  const cur = currentStop(info);
  const pts = info.levels.map((_, i) => layout[i % layout.length]!);
  const withTurn = (list: readonly Pt[]): Pt[] => list.flatMap((p, i) => (i === 5 ? [TURN, p] : [p]));
  // The solid part runs from the first stop to the current one (or the last done).
  const reach = cur ? info.levels.findIndex((m) => m.n === cur) : info.levels.length - 1;
  const walked = withTurn(pts.slice(0, Math.max(1, reach + 1)));
  const full = withTurn(pts);
  const stops = info.levels.map((m, i) => {
    const [x, y] = pts[i]!;
    const open = info.open(m.n);
    const done = info.done(m.n);
    const state = done ? 'done' : m.n === cur ? 'cur' : open ? 'open' : 'lock';
    const status = done ? 'done' : m.n === cur ? 'play next' : open ? 'open' : 'locked';
    const face = info.faces?.[i];
    const data = face?.kind === 'boss' ? `data-boss="${face.boss}"` : `data-sp="${face?.species ?? 'speck'}"`;
    return `<button class="stop ${state}${m.boss ? ' boss' : ''}" data-act="lvl" data-n="${m.n}" ${open ? '' : 'disabled'} style="left:${x}%;top:${y}%;--y:${y}" aria-label="Level ${m.n}, ${esc(m.name)}, ${status}">
      <span class="slide">${open ? `<i class="thumb" ${data}></i>` : ICON.lock}${m.boss ? CROWN : ''}${done ? CHECK : ''}${m.n === cur ? '<i class="me"></i>' : ''}</span>
      ${m.n === cur ? '<span class="go-pill">Play</span>' : ''}
      <span class="lab"><span class="num">Level ${m.n}</span><span class="nm">${open ? esc(m.name) : '?'}</span></span></button>`;
  }).join('');
  const art = CHAPTER_ART[info.chapter - 1];
  return `<div class="trail" ${art ? `style="--art:url('${art}')"` : ''}>
    <svg class="trail-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs><filter id="inkwob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.03 0.05" numOctaves="2" seed="${info.chapter + 3}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6"/></filter></defs>
      <g filter="url(#inkwob)" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke">
        <path class="ahead" d="${smoothPath(full)}"/>
        <path class="walked-shadow" d="${smoothPath(walked)}"/>
        <path class="walked" d="${smoothPath(walked)}"/>
      </g>
    </svg>${stops}</div>`;
}

/** Draws the cell thumbnails; call after the trail's HTML is in the page. */
export function fillTrail(root: HTMLElement, info: TrailInfo): void {
  for (const span of root.querySelectorAll<HTMLElement>('.trail .thumb')) {
    if (span.dataset.boss) { span.replaceWith(bossThumb(span.dataset.boss, 192)); continue; }
    const sp = SPECIES[span.dataset.sp as SpeciesId] ?? SPECIES.speck;
    span.replaceWith(cellThumb(sp.design, 96, -Math.PI / 2 + 0.3, 0.4));
  }
  const me = root.querySelector<HTMLElement>('.trail .me');
  me?.appendChild(cellThumb(info.design ?? SPECIES.speck.design, 56, -Math.PI / 2 + 0.3, 0.4));
}
