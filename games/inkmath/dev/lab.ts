import { createRng } from '../src/core/rng';
import { t } from '../src/core/text';
import type { Answer, Item, ModelSpec } from '../src/core/types';
import { CONVENTIONS } from '../src/curricula/england-2014/curriculum';
import { Y3_LIMITS } from '../src/curricula/england-2014/year3';
import { LOCALES } from '../src/locales';
import { SKILLS } from '../src/skills';

/** Skill lab: prints items for every skill (or one) at every level, as the child reads them (band r3). */
function answerText(a: Answer): string {
  switch (a.kind) {
    case 'number':
      return `${a.value} (${a.input})`;
    case 'position':
      return `${a.value} ±${a.tolerance} on the line`;
    case 'choice':
      return `${a.value} of [${a.options.join(' ')}]`;
    case 'ordering':
      return a.value.join(', ');
    case 'words':
      return `"${LOCALES['en-GB'].numberWords(a.value)}"`;
  }
}

function modelText(m: ModelSpec): string {
  const show = m.show ? 'model' : 'no model';
  switch (m.kind) {
    case 'line':
      return `${show}: line ${m.from}-${m.to} ticks ${m.tick}${m.terms ? ` terms ${m.terms.map((x) => x ?? '?').join(',')}` : ''}${m.start !== undefined ? ` start ${m.start}` : ''}${m.hops ? ` hops ${m.hops.join(',')}` : ''}`;
    case 'pearls':
      return `${show}: pearls start ${m.start}${m.counter ? ' +counter' : ''}${m.parts ? ` parts ${m.parts.map((x) => x ?? '?').join(' + ')}` : ''}`;
    case 'shells':
      return `${show}: shells ${m.numbers.join(' ')}`;
    case 'balance':
      return `${show}: ${m.left.map((x) => x ?? '?').join(` ${m.op} `)} = ${m.right.join(' ')}`;
    case 'column':
      return `${show}: ${m.top} ${m.op} ${m.bottom}${m.claim ? ` (Otto: ${m.claim.a} ${m.claim.op} ${m.claim.b} = ${m.claim.result})` : ''}`;
  }
}

const line = (it: Item): string => `    ${t(it.prompt, 'r3')}  →  ${answerText(it.answer)}   [${modelText(it.model)}; ${it.play}]\n      miss: ${t(it.explain, 'r3')}`;

export function main(args: readonly string[]): string {
  const opt = (name: string, def: number): number => {
    const i = args.indexOf(name);
    return i >= 0 ? Number(args[i + 1]) : def;
  };
  const n = opt('--n', 3);
  const seed = opt('--seed', 1);
  const only = args.find((a) => !a.startsWith('--') && Number.isNaN(Number(a)));
  const out: string[] = [`Skill lab: Year 3 limits 0-${Y3_LIMITS.max}, steps ${Y3_LIMITS.countSteps?.join('/')}, ${n} items per level`];
  for (const skill of Object.values(SKILLS)) {
    if (only && skill.id !== only) continue;
    out.push('', `${skill.id}  (${skill.levels} levels, secure from ${skill.secureLevel}; plays ${skill.plays.join(', ')})`);
    for (let level = 0; level < skill.levels; level++) {
      out.push(`  level ${level}`);
      for (let k = 0; k < n; k++) out.push(line(skill.generate(level, createRng(seed * 1000 + level * 31 + k), { limits: Y3_LIMITS, conventions: CONVENTIONS, locale: 'en-GB' })));
    }
  }
  return out.join('\n');
}
