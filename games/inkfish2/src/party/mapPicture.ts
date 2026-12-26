/** The picture of a map: the whole sea, photographed in the game itself by dev/bots/mapPictures.mjs. */
import { ASPECT, mapOf, type PartyMap } from './maps';

const FILES: Readonly<Record<string, string>> = import.meta.glob<string>('../art/maps/*.webp', { eager: true, query: '?url', import: 'default' });
const WIDE = 640;

export const mapPictureUrl = (map: PartyMap): string | undefined => FILES[`../art/maps/${map.id}.webp`];
/** The name of the map always stands next to it, so it says nothing itself. */
export function mapPicture(map: PartyMap): HTMLImageElement {
  const img = document.createElement('img');
  img.alt = '';
  [img.width, img.height] = [WIDE, Math.round(WIDE / ASPECT[map.size])];
  img.draggable = false;
  img.src = mapPictureUrl(map) ?? '';
  return img;
}
export const mapPictureOf = (id: string): HTMLImageElement => mapPicture(mapOf(id)!);
