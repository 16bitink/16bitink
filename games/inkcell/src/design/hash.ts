import type { CellDesign } from './types';

/** Decimal places kept when hashing numbers (angles, body shape). */
const PRECISION = 4;

const round = (n: number): number => Number(n.toFixed(PRECISION));

/** FNV-1a 32-bit, as 8 hex digits. */
export function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Stable key of what the body texture depends on (shape, ink, pattern). */
export function bodyHash(design: Pick<CellDesign, 'body' | 'ink' | 'pattern'>): string {
  return fnv1a(`${round(design.body.aspect)}|${round(design.body.bulge)}|${design.ink}|${design.pattern}`);
}

/** Stable key of the whole design (same design, same key). */
export function designHash(design: CellDesign): string {
  const parts = design.parts.map((p) => `${p.kind}:${p.tier}:${round(p.angle)}:${p.mirror ? 1 : 0}`).join(',');
  return fnv1a(`${bodyHash(design)}|${design.eyes ?? 'bright'}|${parts}${design.size && design.size > 1 ? `|s${design.size}` : ''}`);
}
