/**
 * The paid levels, 11 to 40. SERVER-ONLY: the site sends them to owners (apps/web/src/games/content.server.ts), and the game checks
 * them in src/levels/paid.ts. Never import this from src/, or they ship to everybody. The dev page, the tests and the bots may.
 */
import type { LevelDef } from '../src/levels/types';
import { CHAPTER_2 } from './chapter2';
import { CHAPTER_3 } from './chapter3';
import { CHAPTER_4 } from './chapter4';

export const INKFISH2_PAID_LEVELS: readonly LevelDef[] = [...CHAPTER_2, ...CHAPTER_3, ...CHAPTER_4];
