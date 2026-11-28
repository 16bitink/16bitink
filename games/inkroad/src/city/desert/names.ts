import type { LotKind } from '../../sim/types';
import type { City } from '../state';

/** Names for the blocks that rise beside the streets: the survey's own, in its order, then numbered. Plain A to Z. */
const NAMES: Readonly<Partial<Record<LotKind, readonly string[]>>> = {
  home: ['Palm Row', 'Date Court', 'Fig Lane', 'Cedar Court', 'Dune View', 'Lantern Street', 'Pearl Villas', 'Gull Villas', 'Kite Street', 'Reed Court',
    'Lime Corner', 'Acacia Gardens', 'Saltbush Street', 'Henna Square', 'Mint Row', 'Cumin Court', 'Sandal Street', 'Creek Villas', 'Rosewater Flats',
    'Almond Flats', 'Harbour Flats', 'Ferry Flats', 'Heron Court', 'Egret Court', 'Wader Flats', 'Tide Row', 'Shell Row', 'Breeze Towers', 'Sunbird Flats',
    'Salt Flats', 'Jasmine Flats', 'Coral Towers'],
  shops: ['Ladder Shops', 'Button Shops', 'Thimble Shops', 'Beach Shops', 'Pearl Shops', 'Mangrove Shops'],
  office: ['Stamp Office', 'Blueprint Offices', 'Paperclip Offices', 'Stapler Offices', 'Crate Offices', 'Ink Offices', 'Far Shore Offices', 'Compass Offices'],
};

/** The next free name for a block of this kind. */
export function plotName(c: City, kind: LotKind): string {
  const used = new Set(c.lots.map((l) => l.name));
  const list = NAMES[kind] ?? [];
  const free = list.find((n) => !used.has(n));
  if (free) return free;
  const base = list[0] ?? 'Block';
  for (let i = 2; ; i++) if (!used.has(`${base} ${i}`)) return `${base} ${i}`;
}
