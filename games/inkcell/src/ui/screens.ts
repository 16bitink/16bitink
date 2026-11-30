import { CATALOGUE } from '../design/catalogue';
import { SPECIES, type SpeciesId } from '../design/species';
import type { CellDesign, PartKind } from '../design/types';
import { CHAPTER_BLURBS, CHAPTER_NAMES, LEVELS_PER_CHAPTER, type LevelMeta } from '../app/levels';
import type { NewItems } from '../app/unlocks';
import { drawCell } from '../art/compose';
import { cellThumb, esc, hiCanvas, ICON, partThumb, render } from './dom';
import { CHAPTER_ART } from './chapterArt';
import { COLONY_PARTS_LABEL, EYE_LABEL, INKS_LABEL, PATTERN_LABEL, TRIM_LABEL } from './labels';

/**
 * The DOM screens: title menu, chapter plate of levels, level card, pause,
 * win and lose cards, the full-game offer, boot, toasts. Each draws a plate
 * and wires its buttons; the app decides what the buttons do.
 */
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export function showBoot(root: HTMLElement): (f: number) => void {
  render(root, 'paper', '<div class="col center"><p class="plate-no">Plate I</p><h1 class="wordmark">Ink<b>Cell</b></h1><p class="tagline">Focusing the microscope…</p><div class="boot-bar"><i></i></div></div>', {});
  const bar = root.querySelector<HTMLElement>('.boot-bar i');
  return (f) => {
    if (bar) bar.style.width = `${Math.round(Math.max(0, Math.min(1, f)) * 100)}%`;
  };
}

export interface MenuInfo {
  readonly menuUrl: string;
  readonly sound: boolean;
  readonly started: boolean;
  readonly note: string | null;
}

export function showMenu(root: HTMLElement, info: MenuInfo, acts: { play(): void; sound(): void; exit(): void }): void {
  render(root, 'menu-screen', `
    <div class="menu" style="background-image:url('${info.menuUrl}')">
      <div class="menu-box">
        <p class="plate-no">Kunstformen of a puddle · Plate I</p>
        <h1 class="wordmark">Ink<b>Cell</b></h1>
        <p class="tagline">Start as a speck. Eat, grow, divide, and redraw yourself.</p>
        <div class="menu-actions"><button class="btn go big" data-act="play">${info.started ? 'Continue' : 'Play'}</button></div>
        ${info.note ? `<p class="note">${esc(info.note)}</p>` : ''}
      </div>
      <div class="corner"><button class="btn icon-btn" data-act="sound" aria-label="Sound">${ICON.sound(info.sound)}</button></div>
    </div>`, { play: acts.play, sound: acts.sound, exit: acts.exit });
}

/** How a chapter's chip behaves on the map. */
export type ChapterChip = 'here' | 'open' | 'offer' | 'soon';

/** The levels of a chapter as plates; `thumb` gives each level's specimen. */
export interface ChapterInfo {
  readonly chapter: number;
  readonly levels: readonly LevelMeta[];
  readonly done: (n: number) => boolean;
  readonly open: (n: number) => boolean;
  /** One chip per chapter: this one, one to go to, the full-game offer (not owned), or coming soon. */
  readonly chips: readonly ChapterChip[];
  readonly price?: string;
  readonly sound: boolean;
}

const LEVEL_SPECIES: readonly SpeciesId[] = ['speck', 'nipper', 'puffball', 'speck', 'grazer', 'puffball', 'blob', 'nipper', 'grazer', 'speck'];

export function showChapter(root: HTMLElement, info: ChapterInfo, acts: { level(n: number): void; back(): void; sound(): void; locked(ch: number): void; chapter(ch: number): void }): void {
  const tiles = info.levels.map((m, i) => {
    const open = info.open(m.n);
    return `<button class="lvl ${info.done(m.n) ? 'done' : ''}" data-act="lvl" data-n="${m.n}" ${open ? '' : 'disabled'}>
      <span class="num">Level ${m.n}</span>
      ${open ? `<span class="thumb" data-sp="${LEVEL_SPECIES[i % LEVEL_SPECIES.length]}" data-boss="${m.boss ? 1 : 0}"></span>` : ICON.lock}
      <span class="name">${esc(m.name)}</span>${info.done(m.n) ? '<span class="seal">✓</span>' : ''}</button>`;
  }).join('');
  const chips = CHAPTER_NAMES.map((name, i) => {
    const ch = i + 1;
    const state = info.chips[i] ?? 'soon';
    const label = `${ROMAN[i]} · ${esc(name)}`;
    if (state === 'here') return `<button class="chip on" aria-current="true">${label}</button>`;
    if (state === 'open') return `<button class="chip" data-act="chapter" data-ch="${ch}">${label}</button>`;
    if (state === 'offer') return `<button class="chip" data-act="locked" data-ch="${ch}">${ICON.lock}${label} <span class="dim">(full game${info.price ? ` · ${esc(info.price)}` : ''})</span></button>`;
    return `<button class="chip" disabled>${ICON.lock}${label} <span class="dim">(coming soon)</span></button>`;
  }).join('');
  const art = CHAPTER_ART[info.chapter - 1];
  render(root, 'paper', `
    <div class="chapter">
      <div class="chapter-head" ${art ? `style="--art:url('${art}')"` : ''}>
        <div class="row"><button class="btn icon-btn" data-act="back" aria-label="Back">${ICON.back}</button>
          <div><p class="kicker">Chapter ${ROMAN[info.chapter - 1]} · levels ${(info.chapter - 1) * LEVELS_PER_CHAPTER + 1}–${info.chapter * LEVELS_PER_CHAPTER}</p><h2 class="title">${esc(CHAPTER_NAMES[info.chapter - 1] ?? '')}</h2></div></div>
        <div class="row"><p class="dim" style="font-style:italic">${esc(CHAPTER_BLURBS[info.chapter - 1] ?? '')}</p><button class="btn icon-btn" data-act="sound" aria-label="Sound">${ICON.sound(info.sound)}</button></div>
      </div>
      <div class="levels">${tiles}</div>
      <div class="chapters">${chips}</div>
    </div>`, {
    lvl: (el) => acts.level(Number(el.dataset.n)),
    back: acts.back,
    sound: acts.sound,
    locked: (el) => acts.locked(Number(el.dataset.ch)),
    chapter: (el) => acts.chapter(Number(el.dataset.ch)),
  });
  for (const span of root.querySelectorAll<HTMLElement>('.thumb')) {
    const sp = SPECIES[span.dataset.sp as SpeciesId] ?? SPECIES.speck;
    span.replaceWith(cellThumb(sp.design, 76, -Math.PI / 2 + 0.3, 0.4));
  }
}

export interface CardInfo {
  readonly meta: LevelMeta;
  readonly design: CellDesign;
  readonly dna: number;
  readonly canEdit: boolean;
  /** Something earned the player has not seen in the editor yet: Redraw wears a "new" mark. */
  readonly hasNew?: boolean;
  /** A worn part has a higher tier unlocked: Redraw says so. */
  readonly upgradeReady?: boolean;
}

export function showLevelCard(root: HTMLElement, info: CardInfo, acts: { start(): void; edit(): void; back(): void }): void {
  render(root, 'paper', `
    <div class="plate card-plate">
      <div class="col center"><div class="specimen"></div><p class="caption">Your cell, ×400</p></div>
      <div class="col">
        <p class="kicker">Level ${info.meta.n}${info.meta.boss ? ' · the chapter’s boss' : ''}</p>
        <h2 class="title">${esc(info.meta.name)}</h2>
        <div class="rule"></div>
        <p>${esc(info.meta.intro)}</p>
        <p class="goal"><span class="kicker">Goal</span> ${esc(info.meta.goal)}</p>
        <div class="row wrap" style="margin-top:8px">
          <button class="btn plain icon-btn" data-act="back" aria-label="Back">${ICON.back}</button>
          ${info.canEdit ? `<button class="btn ${info.hasNew || info.upgradeReady ? 'fresh' : ''}" data-act="edit">Redraw your cell${info.upgradeReady ? '<span class="newmark">Upgrade ready</span>' : info.hasNew ? '<span class="newmark">new</span>' : ''}</button>` : ''}
          <button class="btn go big" data-act="start">Start</button>
        </div>
        <p class="dim" style="font-size:16px">${ICON.dna.replace('<svg', '<svg style="width:14px;height:19px;vertical-align:-3px"')} ${info.dna} protein in the bank</p>
      </div>
    </div>`, acts);
  const box = root.querySelector('.specimen');
  box?.appendChild(cellThumb(info.design, 230, -0.5, 0.3));
}

export interface CardButton {
  readonly label: string;
  readonly run: () => void;
  readonly kind?: 'go' | 'plain' | 'big go';
}

/** A modal plate over the game. */
export function showCard(root: HTMLElement, kicker: string, title: string, body: string, buttons: readonly CardButton[]): void {
  const acts: Record<string, () => void> = {};
  const btns = buttons.map((b, i) => {
    acts[`b${i}`] = b.run;
    return `<button class="btn ${b.kind ?? ''}" data-act="b${i}">${esc(b.label)}</button>`;
  }).join('');
  render(root, 'card', `<div class="plate col center"><p class="kicker">${esc(kicker)}</p><h2 class="title">${esc(title)}</h2><div class="rule" style="width:70%"></div>${body}<div class="row wrap center" style="margin-top:10px">${btns}</div></div>`, acts);
}

export function partsHtml(parts: readonly { part: string; tier: number }[]): string {
  if (!parts.length) return '';
  return `<div class="row wrap center">${parts.map((p) => `<span class="col center" data-part="${esc(p.part)}" data-tier="${p.tier}" style="gap:2px"><i></i><span class="kicker">${esc(CATALOGUE[p.part as PartKind]?.name ?? p.part)}</span></span>`).join('')}</div>`;
}

/** The win card's line when the new item is a better tier of a part the player wears. */
export function upgradeNoteHtml(f: { kind: PartKind; tier: number } | undefined): string {
  if (!f) return '';
  const name = CATALOGUE[f.kind].name;
  return `<p class="upnote" style="font-size:19px"><b>${esc(name)} ${ROMAN[f.tier - 1]}</b>: upgrade your ${esc(name.toLowerCase())}</p>`;
}

/** The win card's "New:" list: parts, inks, patterns, eye looks, trims and colony rewards just earned, each with a small drawn picture (filled by fillNewThumbs). */
export function newItemsHtml(n: NewItems): string {
  const cell = (what: string, attrs: string, label: string): string => `<span class="col center" data-new="${what}" ${attrs} style="gap:2px"><i></i><span class="kicker">${esc(label)}</span></span>`;
  const colony = n.colony
    ? [
        ...(n.colony.size ? [cell('colony', `data-size="${n.colony.size}"`, n.colony.size === 1 ? 'A sister stays with you' : `${n.colony.size} sisters stay with you`)] : []),
        ...(n.colony.look ? [cell('colony', `data-size="1" data-look="1"`, 'Sisters copy your colours')] : []),
        ...(n.colony.parts ? [cell('colony', `data-size="2" data-parts="${n.colony.parts}"`, COLONY_PARTS_LABEL[n.colony.parts === 'full' ? 'full' : 'tier1'])] : []),
      ]
    : [];
  const items = [
    ...n.parts.map((p) => cell('part', `data-part="${p.kind}" data-tier="${p.tier}"`, `${CATALOGUE[p.kind].name} ${ROMAN[p.tier - 1]}`)),
    ...n.inks.map((i) => cell('ink', `data-ink="${i}"`, `${INKS_LABEL[i]} ink`)),
    ...n.patterns.map((p) => cell('pattern', `data-pattern="${p}"`, `${PATTERN_LABEL[p]} pattern`)),
    ...n.eyes.map((e) => cell('eyes', `data-eyes="${e}"`, `${EYE_LABEL[e]} eyes`)),
    ...n.trims.map((t) => cell('trim', `data-trim="${t}"`, `${TRIM_LABEL[t]} edge`)),
    ...colony,
  ];
  return items.length ? `<p class="kicker">New for your cell</p><div class="row wrap center">${items.join('')}</div>` : '';
}

const ROUND: CellDesign['body'] = { aspect: 1, bulge: 0 };
const EYE_PAIR: CellDesign['parts'] = [{ kind: 'eyespot', tier: 3, angle: 0.6, mirror: true }];

/** A small round cell for an ink, pattern, eye look or trim swatch. */
function swatchThumb(el: HTMLElement, design: CellDesign): HTMLCanvasElement {
  const d = el.dataset;
  const eyes = d.eyes as CellDesign['eyes'] | undefined;
  const trim = d.trim as CellDesign['trim'] | undefined;
  const swatch: CellDesign = {
    body: ROUND, ink: (d.ink as CellDesign['ink'] | undefined) ?? design.ink, pattern: (d.pattern as CellDesign['pattern'] | undefined) ?? 'plain',
    parts: eyes ? EYE_PAIR : [], ...(eyes ? { eyes } : {}), ...(trim ? { trim } : {}),
  };
  return cellThumb(swatch, 64, -Math.PI / 2, 0.3);
}

/** The colony icon: the player's cell with `size` little sisters beside it (in its colours when `look`, else plain teal). */
function colonyThumb(design: CellDesign, size: number, look: boolean, parts: boolean): HTMLCanvasElement {
  const sister: CellDesign = look ? { body: ROUND, ink: design.ink, pattern: design.pattern, parts: [] } : { body: ROUND, ink: 'teal', pattern: 'plain', parts: [] };
  const sisterParts: CellDesign = parts ? { ...sister, parts: [{ kind: 'spike', tier: 1, angle: 0 }] } : sister;
  return hiCanvas(64, 64, (ctx) => {
    const spots: readonly [number, number, number][] = [[49, 20, -0.2], [51, 46, 0.5], [22, 51, 0.3]];
    spots.slice(0, Math.max(0, Math.min(3, size))).forEach(([x, y, f]) => drawCell(ctx, parts ? sisterParts : sister, { x, y, radius: 9.5, facing: f, time: 0.3, seed: x }));
    drawCell(ctx, { ...design, parts: design.parts.filter((p) => p.kind === 'eyespot') }, { x: 25, y: 27, radius: 15, facing: -Math.PI / 4, time: 0.3 });
  });
}

/** Fills the [data-new] slots: part thumbnails, round cells showing an ink, pattern, eye look or trim, and the colony icon. */
export function fillNewThumbs(root: HTMLElement, design: CellDesign): void {
  for (const el of root.querySelectorAll<HTMLElement>('[data-new]')) {
    const slot = el.querySelector('i');
    if (el.dataset.new === 'part') slot?.replaceWith(partThumb(el.dataset.part as PartKind, Number(el.dataset.tier) as 1 | 2 | 3, design.ink, 64));
    else if (el.dataset.new === 'colony') slot?.replaceWith(colonyThumb(design, Number(el.dataset.size), el.dataset.look === '1', el.dataset.parts !== undefined));
    else slot?.replaceWith(swatchThumb(el, design));
  }
}

/** Fills the [data-part] slots of a card with part thumbnails. */
export function fillPartThumbs(root: HTMLElement, ink: CellDesign['ink']): void {
  for (const el of root.querySelectorAll<HTMLElement>('[data-part]')) {
    const kind = el.dataset.part as PartKind;
    if (!CATALOGUE[kind]) continue;
    el.querySelector('i')?.replaceWith(partThumb(kind, Number(el.dataset.tier) as 1 | 2 | 3, ink, 64));
  }
}

/** A plate that slides in, holds and fades ("New part: Spike!"). */
export function toast(layer: HTMLElement, title: string, kicker = '', pic?: HTMLCanvasElement): void {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="tx">${kicker ? `<small>${esc(kicker)}</small>` : ''}${esc(title)}</span>`;
  if (pic) el.prepend(pic);
  layer.appendChild(el);
  setTimeout(() => el.remove(), 2500);
}

export const TURN_HTML = '<div class="turn" role="alert"><div class="plate col center"><p class="title">Turn your phone sideways</p><p class="dim">InkCell plays on its side.</p></div></div>';
