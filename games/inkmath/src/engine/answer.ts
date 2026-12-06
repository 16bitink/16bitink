import { int, pick, type Rng } from '../core/rng';
import type { Answer, Given } from '../core/types';

/** Whether what the child gave is right. A position is right within its tolerance. */
export function isRight(answer: Answer, given: Given): boolean {
  switch (answer.kind) {
    case 'number':
    case 'words':
      return typeof given === 'number' && given === answer.value;
    case 'position':
      return typeof given === 'number' && Math.abs(given - answer.value) <= answer.tolerance;
    case 'choice':
      return given === answer.value;
    case 'ordering':
      return Array.isArray(given) && given.length === answer.value.length && given.every((g, i) => g === answer.value[i]);
  }
}

/** The right answer, as a play would give it. */
export function rightGiven(answer: Answer): Given {
  return answer.value;
}

/** A plausible wrong answer (the learner bot and tests use it). */
export function wrongGiven(answer: Answer, rng: Rng): Given {
  switch (answer.kind) {
    case 'number':
    case 'words': {
      const d = pick(rng, [1, 10, 100, -1, -10, -100]);
      return answer.value + d >= 0 ? answer.value + d : answer.value + Math.abs(d);
    }
    case 'position': {
      const off = answer.tolerance + int(rng, 1, 60);
      return answer.value - off >= 0 ? answer.value - off : answer.value + off;
    }
    case 'choice':
      return pick(rng, answer.options.filter((o) => o !== answer.value));
    case 'ordering': {
      const out = [...answer.value];
      [out[0], out[out.length - 1]] = [out[out.length - 1]!, out[0]!];
      return out;
    }
  }
}
