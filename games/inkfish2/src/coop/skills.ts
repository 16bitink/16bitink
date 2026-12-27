/** Skills for a team. They float in bubbles in the levels where they unlock something, and the friends settle there who takes which. */
import type { Point } from '../levels/types';
import { fresh, type AbilityId, type Owned } from '../logic/evolve';

export type SkillId = 'lure' | 'mirror' | 'ram' | 'leap' | 'lantern';
export interface Skill { readonly id: SkillId; /** Its picture. */ readonly icon: AbilityId; readonly name: string; /** Said when you take it. */ readonly text: string; readonly color: string }
/** They travel as their place in this list, so new ones go last. */
export const SKILLS: readonly Skill[] = [
  { id: 'lure', icon: 'appetite', name: 'Sweet scent', text: 'Sweet scent! Every hunter comes after you now, and leaves your friends alone.', color: '#ff7fb0' },
  { id: 'mirror', icon: 'mirror', name: 'Mirror scales', text: 'Mirror scales! Light springs almost twice as far to you and from you.', color: '#dff4ff' },
  { id: 'ram', icon: 'ram', name: 'Stone breaker', text: 'Stone breaker! Only you can break the glowing crystals.', color: '#ff9a4a' },
  { id: 'leap', icon: 'leap', name: 'High leap', text: 'High leap! Only you can leap over the tallest roots. Swim up fast, and dash.', color: '#9dff7a' },
  { id: 'lantern', icon: 'glow', name: 'Lantern glow', text: 'Lantern glow! Night buds open in your light, but a friend has to touch them.', color: '#ffd76a' },
];
export const skillOf = (id: SkillId): Skill => SKILLS.find((s) => s.id === id)!;
/** So many High leap cards of the levels alone is it worth: over a tall root with room to spare, at any size. */
const LEAPS = 3;
/** Where a skill floats in a level. */
export interface Gift { readonly id: SkillId; readonly at: Point }
/** What the skill changes about your own fish. */
export const ownOf = (id: SkillId | null): Owned => (id === 'ram' ? { ...fresh(), ram: 1 } : id === 'leap' ? { ...fresh(), leap: LEAPS } : fresh());

/** So many friends can have the same skill at once: with five or six, two of them. */
export const sharesOf = (players: number): number => (players > 4 ? 2 : 1);
/** You have one at a time. To change it you stay at another for this many seconds, so nobody swaps by swimming past. */
export const SWAP = 1.2;
