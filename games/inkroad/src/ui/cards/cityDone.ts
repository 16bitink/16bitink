import { pic } from '../pics';
import type { UiEnv } from '../types';
import { buyBlock } from '../buyWall';
import { cardHtml } from './shell';

/** City done: ten years in office, and the offer for the next city. */
export function cityDoneCard(env: UiEnv, nextName: string | null): string {
  const { city } = env;
  const offer = !env.owned && nextName ? buyBlock(nextName, env.price) : '';
  return cardHtml({
    title: `${city.def.name} is done`, sub: 'Ten years in office', cls: 'done',
    stamp: '<span class="stamp red big slam">Re-elected</span>',
    body: `${pic('end-done', 'endimg')}${offer}`,
    foot: '<button class="btn go big" data-act="desk">Back to the desk</button>',
  });
}
