import { coral } from '../art/draw';
import { Pen } from '../art/pen';
import { coralStage } from '../engine/mastery';
import { button, canvasIn, el, speaker } from '../ui/dom';
import { openPanel } from '../ui/panel';
import type { AppCtx } from './context';

/**
 * The reef map: each skill of the year is a coral that grows seed → growing →
 * strong → gold. Only growth is shown; tapping one says what you can do and the next step.
 */
export function renderMap(ctx: AppCtx): () => void {
  const { ui, root } = ctx;
  const p = ctx.profile!;
  const screen = el('div', 'screen');
  const col = el('div', 'col');
  const destroyers: (() => void)[] = [];
  col.append(el('div', 'bar', [button('icon', '✕', () => ctx.go('town'), { aria: ui.tx('ui.back') }), el('div', 'title', [ui.tx('map.title')])]), el('p', 'small', [ui.tx('map.tap')]));
  for (const chapter of ctx.year?.chapters ?? []) {
    const skills = [...new Set(chapter.jobs.flatMap((j) => j.skills))];
    const grid = el('div', 'corals');
    for (const id of skills) {
      const stage = coralStage(p.skills[id]);
      const pic = el('div', '');
      pic.style.width = '110px';
      pic.style.height = '110px';
      const card = button('coral', [pic, el('b', '', [ui.tx(`skill.${id}.name`)]), el('span', '', [ui.tx(`map.stage.${stage}`)])], () => {
        const started = (p.skills[id]?.seen ?? 0) > 0;
        const body = el('div', '', [
          el('div', 'row', [speaker(ui, () => (started ? `skill.${id}.can` : 'map.not-yet')), el('b', 'grow', [ui.tx(`map.stage.${stage}`)])]),
          ...(started ? [el('p', 'small', [ui.tx('map.can')]), el('p', '', [ui.tx(`skill.${id}.can`)]), el('p', 'small', [ui.tx('map.next')]), el('p', '', [ui.tx(`skill.${id}.next`)])] : [el('p', '', [ui.tx('map.not-yet')])]),
        ]);
        body.style.display = 'flex';
        body.style.flexDirection = 'column';
        body.style.gap = '8px';
        openPanel(root, ui, ui.tx(`skill.${id}.name`), body);
      });
      grid.append(card);
      const c = canvasIn(pic, (g, w, h) => coral(new Pen(g, id.length * 13 + stage, 0.5), w / 2, h - 8, h * 0.95, stage));
      destroyers.push(c.destroy);
    }
    col.append(el('h2', '', [ui.tx(chapter.title)]), grid);
  }
  screen.append(col);
  root.append(screen);
  return () => destroyers.forEach((d) => d());
}
