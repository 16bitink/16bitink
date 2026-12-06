import { artNames } from '../art/manifest';

/**
 * The build menu: 2 homes and the decorations. When the art agent's decorations
 * exist (deco-*.png in the manifest), those are the menu; until then a fallback
 * list of names (shown as placeholders).
 */
export interface BuildItem {
  readonly id: string;
  readonly kind: 'home' | 'deco';
  readonly cost: number;
}

const FALLBACK_DECOS = ['deco-anemone', 'deco-starfish', 'deco-kelp', 'deco-lantern', 'deco-bench', 'deco-arch', 'deco-chest', 'deco-glass'];

/** Prices are fixed and known (no random packs): a decoration 8-15 shells, a home 30. */
export function buildCatalog(): BuildItem[] {
  const found = artNames('deco-');
  const decos = (found.length >= 4 ? found : FALLBACK_DECOS).slice(0, 10);
  return [
    { id: 'home-shell', kind: 'home', cost: 30 },
    { id: 'home-coral', kind: 'home', cost: 30 },
    ...decos.map((id, i) => ({ id, kind: 'deco' as const, cost: 8 + ((i * 3) % 8) })),
  ];
}

/** The thing's name for the menu, falling back to "decoration" for new art. */
export const thingKey = (id: string, known: (key: string) => boolean): string => (known(`thing.${id}`) ? `thing.${id}` : 'thing.deco');
