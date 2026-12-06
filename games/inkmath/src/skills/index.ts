import type { Skill, SkillId } from '../core/types';
import { addSubOnes } from './add-sub/ones';
import { addSubTens } from './add-sub/tensHundreds';
import { estimateCheck } from './add-sub/estimateCheck';
import { missingNumber } from './add-sub/missing';
import { columnAdd } from './column/add';
import { columnSub } from './column/sub';
import { compareOrder } from './compare/order';
import { countSteps } from './count/steps';
import { estimateLine } from './estimate/numberLine';
import { readWrite } from './number-words/readWrite';
import { placeValueBuild } from './place-value/build';
import { moreLess } from './place-value/moreLess';

const ALL: readonly Skill[] = [
  countSteps,
  placeValueBuild,
  moreLess,
  readWrite,
  compareOrder,
  estimateLine,
  addSubOnes,
  addSubTens,
  missingNumber,
  columnAdd,
  columnSub,
  estimateCheck,
];

/** Every skill by id. Curriculum-neutral: a curriculum picks them per year. */
export const SKILLS: Readonly<Record<SkillId, Skill>> = Object.fromEntries(ALL.map((s) => [s.id, s]));

export function getSkill(id: SkillId): Skill {
  const s = SKILLS[id];
  if (!s) throw new Error(`unknown skill ${id}`);
  return s;
}
