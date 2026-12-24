import type { FindPic } from '../logic/mission';

const PICS = Object.fromEntries(Object.entries(import.meta.glob('../art/finds/*.webp', { eager: true, query: '?url', import: 'default' })).map(([path, url]) => [path.split('/').pop()!.split('.')[0]!, url as string]));
/** Round close-ups taken from the game itself by dev/bots/finds.mjs, so they show just what to look for. */
export const picOf = (pic: FindPic): string => PICS[pic] ?? '';
