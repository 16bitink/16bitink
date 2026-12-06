import { BANDS, type Band } from '../core/types';
import { ENGLAND_2014, playableYears } from '../curricula/england-2014/curriculum';
import { button, el } from '../ui/dom';
import type { AppCtx } from './context';

/** Settings: school year, reading level, read to me, fixed path (for grown-ups), change player. */
export function renderSettings(ctx: AppCtx): () => void {
  const { ui, root } = ctx;
  const screen = el('div', 'screen');
  const col = el('div', 'col');
  screen.append(col);
  root.append(screen);

  const draw = (): void => {
    const p = ctx.profile!;
    const set = (patch: Partial<typeof p>): void => {
      ctx.setProfile({ ...p, ...patch, updated: ctx.now() });
      ctx.go('settings');
    };
    const years = ENGLAND_2014.years.map((y) =>
      button(p.year === y.year ? 'on' : '', ui.tx(y.label), () => set({ year: y.year, band: y.band }), { disabled: !playableYears().includes(y.year) }),
    );
    const bands = BANDS.map((b: Band) => button(p.band === b ? 'on' : '', ui.tx(`set.band.${b}`), () => set({ band: b })));
    const toggle = (on: boolean, flip: () => void): HTMLButtonElement => button(on ? 'on' : '', ui.tx(on ? 'ui.on' : 'ui.off'), flip);
    col.replaceChildren(
      el('div', 'bar', [button('icon', '✕', () => ctx.go('town'), { aria: ui.tx('ui.back') }), el('div', 'title', [ui.tx('set.title')])]),
      el('div', 'setting', [el('b', '', [ui.tx('set.year')]), el('div', 'years', years)]),
      el('div', 'setting', [el('b', '', [ui.tx('set.band')]), el('div', 'row', bands)]),
      el('div', 'setting', [el('b', '', [ui.tx('set.read')]), el('p', 'small', [ui.tx('set.read-note')]), el('div', 'row', [toggle(p.readToMe, () => set({ readToMe: !p.readToMe }))])]),
      el('div', 'setting', [el('b', '', [ui.tx('set.fixed')]), el('p', 'small', [ui.tx('set.fixed-note')]), el('div', 'row', [toggle(p.fixedPath, () => set({ fixedPath: !p.fixedPath }))])]),
      button('', ui.tx('set.player'), () => {
        ctx.setSave({ ...ctx.save, active: null });
        ctx.go('profiles');
      }),
    );
  };
  draw();
  return () => undefined;
}
