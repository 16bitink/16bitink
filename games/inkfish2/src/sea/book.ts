/** The sea book: everyone you can eat, meet or find in the open sea. It only ever fills. Plain data, no graphics. */
import { BIOMES, type BiomeName } from '../engine/biomes';
import { LAIRS } from './lairs';
import { AREAS, REGIONS } from './openSea';
import { TELLERS } from './tale';
import { GATES, NIGHT_FISH, RARE, SIGHTS } from './sights';

export interface Page {
  readonly id: string;
  readonly name: string;
  /** Said while the page is empty: where to look. */
  readonly hint: string;
  readonly picture: string;
  /** Said once it is found. */
  readonly note?: string;
  /** The picture in this colour. */
  readonly color?: string;
}
export interface Chapter { readonly name: string; readonly pages: readonly Page[] }

const PREY = {
  prey: 'Lime Fry', ember: 'Ember Fry', rose: 'Rose Fry', leaflet: 'Pink Leaflet', iris: 'Iris Leaflet', aqua: 'Aqua Leaflet',
  flurry: 'Sun Flurry', mint: 'Mint Flurry', lilac: 'Lilac Flurry', amber: 'Amber Fin', jade: 'Jade Fin', azure: 'Azure Fin', blush: 'Blush Lantern', honey: 'Honey Lantern', plum: 'Plum Lantern',
} as const;
const HUNTERS: Readonly<Record<BiomeName, string>> = { reef: 'Reef Hunter', forest: 'Barkjaw', ice: 'Frostjaw', city: 'Wardjaw', heart: 'Emberjaw' };
const title = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const inside = (name: string): string => name.replace(/^The /, 'the ');
const each = <T>(make: (name: BiomeName, region: string, i: number) => T): T[] => REGIONS.map((r, i) => make(r.biome, inside(r.name), i));

export const CHAPTERS: readonly Chapter[] = [
  { name: 'Sights', pages: SIGHTS.map((s) => ({ id: `sight-${s.key}`, name: s.name, hint: `Somewhere in ${inside(AREAS[s.area]!.name)}`, note: s.line, picture: `sight_${s.key}` })) },
  { name: 'Characters', pages: TELLERS.map((q) => ({ id: `npc-${q.id}`, name: q.name, hint: `Lives ${q.where}`, note: q.says.hello[1]!, picture: `sight_npc_${q.id}` }))
    .concat({ id: 'the-heart', name: 'The Heart', hint: 'Waits where the story ends', note: 'Thump. So it was you all along.', picture: 'fig_heart' }) },
  { name: 'Ancient gates', pages: GATES.map((g, i) => ({ id: g.key, name: g.name, hint: `Stands in ${inside(REGIONS[i]!.name)}`, note: 'Three rune stones wake it.', picture: `sight_${g.key}` })) },
  { name: 'Rare fish', pages: RARE.map((r) => ({ id: `rare-${r.area}`, name: r.name, hint: `${title(inside(AREAS[r.area]!.name))}${r.night ? ', at night' : ''}`, picture: BIOMES[r.area < 6 ? 'reef' : r.area < 10 ? 'forest' : r.area < 15 ? 'ice' : r.area < 18 ? 'city' : 'heart'].prey.shape, color: r.color })) },
  { name: 'Giants', pages: LAIRS.map((l) => ({ id: `boss-${l.id}`, name: l.name, hint: `Sleeps ${l.where}. Size ${l.need}`, note: l.gift.does, picture: BIOMES[REGIONS[l.region]!.biome].giant.shape })) },
  {
    name: 'Fish and friends',
    pages: [
      ...each((b, region) => BIOMES[b].prey.skins.map((s): Page => ({ id: `prey-${s}`, name: PREY[s], hint: `Lives in ${region}`, picture: s }))).flat(),
      ...each((b, region, i): Page => ({ id: `night-${b}`, name: NIGHT_FISH[i]!.name, hint: `${title(region)}, at night`, picture: BIOMES[b].prey.shape, color: NIGHT_FISH[i]!.color })),
      ...each((b, region): Page => ({ id: `hunter-${b}`, name: HUNTERS[b], hint: `Hunts in ${region}`, picture: BIOMES[b].hunter })),
      ...each((b, region): Page => ({ id: `flyer-${b}`, name: title(BIOMES[b].flyer.name), hint: `Flies over ${region}`, picture: BIOMES[b].flyer.picture })).slice(0, REGIONS.filter((r) => !r.roofed).length),
      { id: 'crab', name: 'Lantern Crab', hint: 'Walks the seabed everywhere', picture: 'crab' },
      { id: 'gold', name: 'Golden Fish', hint: 'Swims by in a golden shoal', picture: 'prey', color: '#ffd23a' },
    ],
  },
];
export const PAGES: readonly Page[] = CHAPTERS.flatMap((c) => c.pages);
export const pageOf = (id: string): Page | undefined => PAGES.find((p) => p.id === id);
