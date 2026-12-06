import { artNode } from '../art/manifest';
import { newProfile, nextProfileId, RESIDENTS } from '../core/save';
import type { ResidentId } from '../core/types';
import { ENGLAND_2014, playableYears } from '../curricula/england-2014/curriculum';
import { button, el } from '../ui/dom';
import type { AppCtx } from './context';

/** Who is playing: pick a profile, or make one (an animal, a nickname if you like, the school year). */
export function renderProfiles(ctx: AppCtx): () => void {
  const { ui, save, root } = ctx;
  const screen = el('div', 'screen');
  const col = el('div', 'col');
  screen.append(col);
  root.append(screen);

  const create = (): void => {
    col.replaceChildren();
    let animal: ResidentId = 'pearl';
    let year = 3;
    const animals = el('div', 'cards');
    const drawAnimals = (): void => {
      animals.replaceChildren(
        ...RESIDENTS.map((r) => {
          const c = el('button', `card${r === animal ? ' sel' : ''}`, [artNode(`resident-${r}`), ui.tx(`res.${r}`)]);
          c.addEventListener('click', () => {
            animal = r;
            drawAnimals();
          });
          return c;
        }),
      );
    };
    drawAnimals();
    const nick = el('input', 'nick');
    nick.maxLength = 16;
    nick.autocomplete = 'off';
    nick.placeholder = ui.tx('profile.nickname');
    const years = el('div', 'years');
    const drawYears = (): void => {
      years.replaceChildren(
        ...ENGLAND_2014.years.map((y) => {
          const playable = playableYears().includes(y.year);
          const b = button(y.year === year ? 'on' : '', [ui.tx(y.label), el('span', '', [playable ? ui.tx({ key: 'profile.age', vars: { a: y.ageAtStart, b: y.ageAtStart + 1 } }) : ui.tx('profile.soon')])], () => {
            year = y.year;
            drawYears();
          }, { disabled: !playable });
          return b;
        }),
      );
    };
    drawYears();
    const start = button('primary', ui.tx('profile.start'), () => {
      const now = ctx.now();
      // Only plain letters, digits and spaces in a nickname; never a real name required.
      const nickname = nick.value.replace(/[^A-Za-z0-9 ]/g, '').trim().slice(0, 16);
      ctx.setProfile(newProfile({ id: nextProfileId(ctx.save), nickname, animal, year, now }));
      ctx.go('town');
    });
    col.append(el('h1', '', [ui.tx('profile.new')]), el('p', '', [ui.tx('profile.animal')]), animals, nick, el('p', '', [ui.tx('profile.year')]), years, start);
  };

  if (save.profiles.length === 0) create();
  else {
    const cards = save.profiles.map((p) => {
      const c = el('button', 'card', [artNode(`resident-${p.animal}`), p.nickname || ui.tx('profile.player'), el('span', 'small', [ui.tx(`year.${p.year}`)])]);
      c.addEventListener('click', () => {
        ctx.setProfile(p);
        ctx.go('town');
      });
      return c;
    });
    col.append(el('h1', '', [ui.tx('profile.title')]), el('div', 'cards', [...cards]), button('', ui.tx('profile.new'), create));
  }
  return () => undefined;
}
