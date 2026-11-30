import { drawCell } from '../../art/compose';
import { CATALOGUE } from '../../design/catalogue';
import type { CellDesign, InkName, PartKind, Tier } from '../../design/types';
import { esc, hiCanvas, ICON, thumbAngle, wire } from '../dom';
import { canMirror, gradeChanges, proteinShort, upgradeBlocked, upgradeCost, upgradeTarget, type EditorState, type StatChange } from './model';

/**
 * The part card: what a selected part is, what its next grade looks like and
 * does, and one big Upgrade button; then the grade chips and the quiet tools
 * (Pair, Remove). Desktop shows it in the right-hand panel, phones as a
 * bottom sheet. Pure rendering: the editor owns the state and the actions.
 */
export const ROMAN = ['I', 'II', 'III'] as const;

/** The gold upgrade arrow (badges, buttons). */
export const ARROW = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4.5c3.2 3.4 7.4 7.6 10.2 11-2.6-.6-4.8-.7-6.7-.5.2 4.2.1 8.3-.4 11.9-2.1.3-4.4.2-6.6-.1-.5-3.6-.5-7.8-.3-11.7-2-.1-4.2.2-6.5.6C9 11.9 12.8 8 16 4.5z" fill="#e2b23a" stroke="#1b1a1f" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';

/** A pen arrow between the two grade pictures. */
const INK_ARROW = '<svg class="pc-arrow" viewBox="0 0 44 28" aria-hidden="true"><path d="M3 15.5 C 11 12.5, 21 12, 34 14.2" fill="none" stroke="#1b1a1f" stroke-width="2.2" stroke-linecap="round"/><path d="M27.5 7.5 C 31 10, 34 12.4, 38.5 14.4 C 34.2 16.6, 31.2 19, 28 22" fill="none" stroke="#1b1a1f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 19 C 13 17, 20 16.6, 27 17.6" fill="none" stroke="#1b1a1f" stroke-width="0.8" opacity="0.45" stroke-linecap="round"/></svg>';

const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.2 C 10 9.6, 14 13.8, 17.6 17.6 M17.4 6.4 C 13.8 9.8, 10.2 13.6, 6.4 17.4" fill="none" stroke="#1b1a1f" stroke-width="2.2" stroke-linecap="round"/></svg>';

export interface CardActs {
  readonly close: () => void;
  readonly upgrade: () => void;
  readonly tier: (t: Tier) => void;
  readonly pair: () => void;
  readonly remove: () => void;
}

const SLOT_WORD = { front: 'Front part', back: 'Back part', anywhere: 'Part' } as const;

/**
 * A grade picture: the part on a sliver of membrane, drawn at the scale of
 * `scaleTier` so a bigger grade really looks bigger beside the smaller one.
 */
function gradePicture(kind: PartKind, tier: Tier, scaleTier: Tier, ink: InkName, size: number): HTMLCanvasElement {
  const angle = thumbAngle(kind);
  const design: CellDesign = { body: { aspect: 1, bulge: 0 }, ink, pattern: 'plain', parts: [{ kind, tier, angle }] };
  const reach = Math.max(0.3, CATALOGUE[kind].tiers[scaleTier].size);
  // Small parts get a closer look (a gentle arc of membrane), long ones the whole half-cell.
  const r = Math.min(size * 1.1, (size * 0.56) / reach);
  const membrane = Math.min(size * 0.66, size * 0.1 + reach * r);
  return hiCanvas(size, size, (ctx) => {
    drawCell(ctx, design, { x: size / 2, y: membrane + r, radius: r, facing: -Math.PI / 2 - angle, time: 0.2 });
    const g = ctx.createLinearGradient(0, size * 0.7, 0, size);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'source-over';
  });
}

const statsHtml = (lines: readonly StatChange[], dim: boolean): string =>
  lines.length
    ? `<ul class="pc-stats${dim ? ' dim' : ''}">${lines.map((l) => `<li><span>${esc(l.label)}</span><b class="${l.good ? 'good' : 'bad'}">${esc(l.text)}</b></li>`).join('')}</ul>`
    : '';

interface Figure {
  readonly tier: Tier;
  readonly caption: string;
  readonly found: boolean;
}

/** Card markup for part `i` (pictures are filled in after, as canvases). */
function cardHtml(s: EditorState, i: number, figs: readonly Figure[]): string {
  const p = s.design.parts[i]!;
  const spec = CATALOGUE[p.kind];
  const top = s.unlocked[p.kind] ?? p.tier;
  const to = upgradeTarget(s, i);
  const next = (p.tier < 3 ? p.tier + 1 : null) as Tier | null;
  const name = `${esc(spec.name)} <i>${ROMAN[p.tier - 1]}</i>`;
  const kicker = `${SLOT_WORD[spec.slot]}${p.mirror ? ' · a pair' : ''}`;
  const pictures = figs
    .map((f, k) => `${k ? INK_ARROW : ''}<figure class="pc-fig${f.found ? '' : ' unfound'}"><i class="pc-pic" data-k="${k}"></i><figcaption>${f.caption}</figcaption></figure>`)
    .join('');
  let body: string;
  if (to) {
    const cost = upgradeCost(s, i, to);
    const short = proteinShort(s, i);
    const blocked = short ? null : upgradeBlocked(s, i);
    // The button keeps a short status; the advice wraps underneath it, so no text leaves the button.
    const line = short ? `${ICON.dna}Need ${short} more protein` : blocked ? 'No room here' : `${ICON.dna}${cost} protein`;
    const note = blocked ? `<p class="pc-note">Drag a neighbouring part away to make room, then upgrade.</p>` : '';
    body = `${statsHtml(gradeChanges(s, i, to), false)}
      <button class="btn pc-up" data-act="upgrade" ${short || blocked ? 'disabled' : ''} aria-keyshortcuts="U">
        <span class="pc-medal">${ARROW}</span>
        <span class="pc-up-tx"><b>Upgrade to ${ROMAN[to - 1]}</b><small>${line}</small></span>
      </button>${note}`;
  } else if (next) {
    body = `<p class="pc-best">${ROMAN[p.tier - 1]} is the best you have. Find its mutation for ${ROMAN[next - 1]}:</p>${statsHtml(gradeChanges(s, i, next), true)}`;
  } else {
    body = '<p class="pc-best">The best grade there is.</p>';
  }
  const chips = ([1, 2, 3] as const)
    .map((t) => {
      const own = t <= top;
      const label = own ? `Grade ${ROMAN[t - 1]}` : `Grade ${ROMAN[t - 1]}: find its mutation`;
      return `<button class="pc-chip${t === p.tier ? ' on' : ''}${own ? '' : ' unfound'}" data-act="tier" data-t="${t}" ${own ? '' : 'disabled'} aria-pressed="${t === p.tier}" aria-label="${label}" title="${label}">${ROMAN[t - 1]}</button>`;
    })
    .join('');
  const pairOk = canMirror(p.angle);
  return `<header class="pc-head"><div class="pc-title"><p class="kicker">${kicker}</p><h3 class="pc-name">${name}</h3></div>
      <button class="pc-close" data-act="close" aria-label="Close" title="Close (Esc)" aria-keyshortcuts="Escape">${CLOSE}</button></header>
    <div class="pc-grades">${pictures}</div>
    <div class="pc-body">${body}</div>
    <div class="pc-grade-row"><span class="kicker">Grade</span><div class="pc-chips">${chips}</div></div>
    <div class="pc-tools"><button class="btn plain pc-tool${p.mirror ? ' on' : ''}" data-act="pair" ${pairOk ? '' : 'disabled'} aria-pressed="${!!p.mirror}">${p.mirror ? 'Split pair' : 'Make a pair'}</button><button class="btn plain pc-tool" data-act="remove" aria-keyshortcuts="Delete">Remove</button></div>`;
}

/** Which pictures the card shows: now → the upgrade, now → an unfound grade, or just now. */
function figuresOf(s: EditorState, i: number): Figure[] {
  const p = s.design.parts[i]!;
  const to = upgradeTarget(s, i);
  if (to) return [{ tier: p.tier, caption: `${ROMAN[p.tier - 1]} · now`, found: true }, { tier: to, caption: `${ROMAN[to - 1]}`, found: true }];
  if (p.tier < 3) {
    const next = (p.tier + 1) as Tier;
    return [{ tier: p.tier, caption: `${ROMAN[p.tier - 1]} · now`, found: true }, { tier: next, caption: `${ROMAN[next - 1]} <em>find its mutation</em>`, found: false }];
  }
  return [{ tier: p.tier, caption: `${ROMAN[p.tier - 1]} · best`, found: true }];
}

/** Fills `el` with the card for part `i`; `picture` is the CSS size of a grade picture. */
export function renderPartCard(el: HTMLElement, s: EditorState, i: number, acts: CardActs, picture: number): void {
  const p = s.design.parts[i];
  if (!p) return;
  const figs = figuresOf(s, i);
  el.innerHTML = cardHtml(s, i, figs);
  el.setAttribute('aria-label', `${CATALOGUE[p.kind].name} ${ROMAN[p.tier - 1]}`);
  const scale = figs.reduce<Tier>((m, f) => (f.tier > m ? f.tier : m), p.tier);
  for (const slot of el.querySelectorAll<HTMLElement>('i.pc-pic')) {
    const f = figs[Number(slot.dataset.k)]!;
    slot.replaceWith(gradePicture(p.kind, f.tier, scale, s.design.ink, picture));
  }
  wire(el, {
    close: acts.close,
    upgrade: acts.upgrade,
    tier: (b) => acts.tier(Number(b.dataset.t) as Tier),
    pair: acts.pair,
    remove: acts.remove,
  });
}
