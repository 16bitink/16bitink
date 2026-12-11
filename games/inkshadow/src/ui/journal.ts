import { RARITY_CSS } from '../scenes/art';
import { SPECIES } from '../sim/foes';
import { GOALS, goalLine } from '../sim/goals';
import type { Profile } from '../sim/profile';
import type { FoeSpecies } from '../sim/state';
import { button, h, overlay } from './dom';

const TABS = ['Goals', 'Signs', 'Foes', 'Shadow Book', 'Prisoners', 'Pages'] as const;
type Tab = (typeof TABS)[number];

const SIGNS: Readonly<Record<string, string>> = {
  'hidden-door': 'Hidden door: a wall that sounds hollow. Glow shows it; a spell breaks it.',
  'dark-room': 'Dark room: the light goes out. Glow lifts the dark for a while.',
};

/** The Journal: Goals, Signs, Foes, Shadow Book, Prisoners, Pages (locked in chapter 1). */
export function showJournal(root: HTMLElement, p: Profile, onClose: () => void): () => void {
  const body = h('div');
  const tabs = h('div', 'is-tabs');
  const pick = (t: Tab): void => {
    for (const b of tabs.children) b.classList.toggle('is-on', b.textContent === t);
    body.replaceChildren(...page(t, p));
  };
  for (const t of TABS) tabs.appendChild(button('is-small', t, () => pick(t)));
  let remove = (): void => undefined;
  const close = (): void => {
    remove();
    removeEventListener('keydown', keys, true);
    onClose();
  };
  const keys = (e: KeyboardEvent): void => {
    if (e.code === 'Escape' || e.code === 'KeyJ') {
      e.stopPropagation();
      close();
    }
  };
  addEventListener('keydown', keys, true);
  remove = overlay(root, 'is-journal', [h('h2', '', 'Journal'), tabs, body, h('div', 'is-row', '', [button('is-primary', 'Close', close)])]);
  pick('Goals');
  return close;
}

function page(t: Tab, p: Profile): Node[] {
  const list = (items: readonly string[], empty: string): Node[] => (items.length ? [h('ul', '', '', items.map((s) => h('li', '', s)))] : [h('p', 'is-sub', empty)]);
  switch (t) {
    case 'Goals':
      return [h('p', '', `Chapter 1, The Same Night: ${goalLine(p)}`), h('ul', '', '', GOALS.map((g) => h('li', '', `${p.goals.ch1[g.id] ? '✓' : '○'} ${g.title}${p.goals.ch1[g.id] ? '' : ` — ${g.hint}`}`)))];
    case 'Signs':
      return list(p.journal.signs.map((s) => SIGNS[s] ?? s), 'Nothing noted yet.');
    case 'Foes':
      return list(Object.entries(p.journal.foes).map(([id, n]) => `${SPECIES[id as FoeSpecies]?.name ?? id}: seen ${n.seen}, beaten ${n.beaten}${n.weakness ? ', weak spot known' : ''}`), 'No foes met yet.');
    case 'Shadow Book':
      return Object.keys(p.shadowBook).length
        ? [h('ul', '', '', Object.entries(p.shadowBook).map(([id, e]) => {
            const li = h('li', '', `${SPECIES[id as FoeSpecies]?.name ?? id}: bound ${e.binds}×, best `);
            li.appendChild(h('span', '', ['grey', 'green', 'blue', 'violet', 'orange'][e.bestRarity] ?? '?')).style.color = RARITY_CSS[e.bestRarity] ?? '';
            return li;
          }))]
        : [h('p', 'is-sub', 'No shadows bound yet.')];
    case 'Prisoners':
      return p.prisoners.moss.met ? [h('p', '', 'Moss, a hedgehog scholar. Tea room in the Cellars. She remembers you every loop.'), ...list(p.prisoners.moss.lessons.map((l) => `Taught: ${l}`), '')] : [h('p', 'is-sub', 'Someone hums in a side room…')];
    default:
      return [h('p', 'is-locked', 'Pages are found deeper down. (Chapter 2)')];
  }
}
