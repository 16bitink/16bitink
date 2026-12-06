import { artNode } from '../art/manifest';
import { hasText } from '../core/text';
import type { Profile } from '../core/save';
import type { ResidentId } from '../core/types';
import { jobBoard, residentAsks } from '../engine/world';
import { canStartJob } from '../engine/scheduler';
import { buildCatalog, thingKey, type BuildItem } from '../town/catalog';
import { FREE_PLOTS, PARTS_OF, REWARD_PLOTS, RESIDENT_SPOTS, placedSpot, spotHeight, type Spot } from '../town/plots';

type Plot = (typeof FREE_PLOTS)[number];
import { button, el, speaker } from '../ui/dom';
import { openPanel } from '../ui/panel';
import type { AppCtx } from './context';

/**
 * The town: the Coral Reef with everything the child has built, residents to
 * tap for fact cards, a bottle after a break, and the dock: Jobs, Map, Build, Settings.
 */
export function renderTown(ctx: AppCtx): () => void {
  const { ui, root } = ctx;
  const profile = ctx.profile;
  if (!profile || !ctx.year) {
    ctx.go('profiles');
    return () => undefined;
  }
  const year = ctx.year;
  const screen = el('div', 'screen');
  const col = el('div', 'col');
  col.style.maxWidth = '1100px';
  col.style.padding = '8px 12px';
  const shells = el('span', 'shells', [el('i'), ui.tx({ key: 'ui.shells', vars: { n: profile.town.shells } })]);
  const bar = el('div', 'bar', [el('div', 'title', [ui.tx('town.title')]), shells]);
  const view = el('div', 'town-view');
  const scene = el('div', 'town-scene');
  view.append(scene);
  // Edge arrows: on a phone the scene is a crop that scrolls sideways.
  const arrow = (dir: -1 | 1): HTMLButtonElement => {
    const b = button(`edge ${dir < 0 ? 'left' : 'right'}`, dir < 0 ? '‹' : '›', () => view.scrollBy({ left: dir * view.clientWidth * 0.7, behavior: 'smooth' }), { aria: ui.tx(dir < 0 ? 'ui.back' : 'ui.next') });
    b.hidden = true;
    return b;
  };
  const edgeL = arrow(-1);
  const edgeR = arrow(1);
  const wrap = el('div', 'town-wrap', [view, edgeL, edgeR]);
  const edges = (): void => {
    const room = view.scrollWidth - view.clientWidth;
    edgeL.hidden = room < 80 || view.scrollLeft < 24;
    edgeR.hidden = room < 80 || view.scrollLeft > room - 24;
  };
  view.addEventListener('scroll', edges, { passive: true });
  let placing: BuildItem | null = null;
  let free = false;

  const freePlots = (p: Profile): Plot[] => FREE_PLOTS.filter((f) => !p.town.placed.some((x) => x.plot === f.id));

  /** Stand a piece on the sand: bottom-anchored, sized for its kind and depth, nearer pieces in front. */
  const place_ = (node: HTMLElement, spot: Spot, cls = '', tag: 'div' | 'button' = 'div'): HTMLElement => {
    const w = el(tag, `plot ${cls}`, [node]);
    w.dataset.id = spot.id;
    w.style.left = `${spot.x * 100}%`;
    w.style.top = `${spot.y * 100}%`;
    w.style.height = `${spotHeight(spot) * 100}%`;
    w.style.zIndex = String(Math.round(spot.y * 1000) + (spot.z ?? 0));
    scene.append(w);
    return w;
  };
  const put = place_;

  const drawScene = (): void => {
    const p = ctx.profile!;
    scene.replaceChildren(artNode('bg-coral-reef', 'bg'));
    const built = new Set(p.town.built);
    // Rewards: built pieces in place; the next pieces as faint ghosts to look forward to.
    for (const [id, plot] of Object.entries(REWARD_PLOTS)) {
      const whole = Object.entries(PARTS_OF).find(([, parts]) => parts.includes(id))?.[0];
      if (whole && built.has(whole)) continue;
      if (PARTS_OF[id] && !built.has(id)) continue;
      const isBuilt = built.has(id);
      if (!isBuilt && !year.chapters.some((c) => [...c.jobs, c.finale].some((j) => j.reward.build === id))) continue;
      put(artNode(id), plot, isBuilt ? (ctx.session.justBuilt === id ? 'new' : '') : 'ghost');
    }
    for (const x of p.town.placed) {
      const plot = FREE_PLOTS.find((f) => f.id === x.plot);
      if (plot) put(artNode(x.item), placedSpot(x.item, plot, plot.id), ctx.session.justBuilt === x.item ? 'new' : '');
    }
    // Placing a build: the free spots glow
    if (placing) {
      for (const plot of freePlots(p)) {
        const spot = put(el('div'), { id: plot.id, x: plot.x, y: plot.y, kind: 'deco' }, 'spot');
        spot.addEventListener('click', () => place(plot));
      }
    }
    // Residents (and Otto); a resident with a due review has a question
    const asks = residentAsks(year, p, ctx.now());
    const who = (id: ResidentId | 'otto', onTap: () => void, ask = false): void => {
      const spot = RESIDENT_SPOTS[id]!;
      const art = id === 'otto' ? (ctx.session.justBuilt ? 'otto-happy' : 'otto-idle') : `resident-${id}`;
      const b = button(`who${ask ? ' ask' : ''}`, artNode(art), onTap, { aria: ui.tx(id === 'otto' ? 'otto.name' : `res.${id}`) });
      b.style.left = `${spot.x * 100}%`;
      b.style.top = `${spot.y * 100}%`;
      b.style.height = `${spotHeight(spot) * 100}%`;
      b.dataset.id = id;
      b.style.zIndex = String(Math.round(spot.y * 1000) + 1);
      scene.append(b);
    };
    who('otto', () => ui.say('otto.hello'));
    for (const r of p.residents) {
      const a = asks.find((x) => x.resident === r);
      who(r, () => (a ? askReview(r) : factCard(r)), a !== undefined);
    }
    if (ctx.session.gift) {
      const b = button('bottle', artNode('bottle'), openBottle, { aria: ui.tx('town.open') });
      b.style.left = '45%';
      b.style.top = '97%';
      b.style.height = `${spotHeight({ kind: 'deco', y: 0.97, h: 0.55 }) * 100}%`;
      b.style.zIndex = '2000';
      scene.append(b);
    }
  };

  const save = (p: Profile): void => {
    ctx.setProfile(p);
    shells.replaceChildren(el('i'), ui.tx({ key: 'ui.shells', vars: { n: p.town.shells } }));
  };

  const place = (plot: Plot): void => {
    const p = ctx.profile!;
    if (!placing) return;
    const cost = free ? 0 : placing.cost;
    if (p.town.shells < cost) return;
    save({
      ...p,
      updated: ctx.now(),
      town: { ...p.town, shells: p.town.shells - cost, freeBuilds: free ? p.town.freeBuilds - 1 : p.town.freeBuilds, placed: [...p.town.placed, { item: placing.id, plot: plot.id }] },
    });
    ctx.session.justBuilt = placing.id;
    placing = null;
    free = false;
    drawScene();
  };

  const factCard = (r: ResidentId): void => {
    const body = el('div', 'fact', [artNode(`resident-${r}`), el('h2', '', [`${ui.tx(`res.${r}`)}, ${ui.tx(`res.${r}.kind`)}`]), el('div', 'row', [speaker(ui, () => `res.${r}.fact`), el('p', 'grow', [ui.tx(`res.${r}.fact`)])])]);
    openPanel(root, ui, ui.tx('res.card'), body);
    ui.say(`res.${r}.fact`, true);
  };

  const askReview = (r: ResidentId): void => {
    const a = residentAsks(year, ctx.profile!, ctx.now()).find((x) => x.resident === r);
    if (a) ctx.startJob(a.job, a.chapter);
  };

  const openBottle = (): void => {
    const p = ctx.profile!;
    ctx.session.gift = false;
    const owned = new Set(p.town.placed.map((x) => x.item));
    const gift = buildCatalog().find((b) => b.kind === 'deco' && !owned.has(b.id));
    const plot = freePlots(p)[0];
    if (gift && plot) {
      save({ ...p, updated: ctx.now(), town: { ...p.town, gifts: p.town.gifts + 1, placed: [...p.town.placed, { item: gift.id, plot: plot.id }] } });
      ctx.session.justBuilt = gift.id;
      const line = ui.tx({ key: 'town.gift', vars: { item: { key: thingKey(gift.id, hasText) } } });
      openPanel(root, ui, ui.tx('town.bottle'), el('div', 'fact', [artNode(gift.id), el('p', 'center', [line])]));
      ui.say(line, true);
    }
    drawScene();
  };

  const jobsPanel = (): void => {
    const p = ctx.profile!;
    const body = el('div', '');
    body.style.display = 'flex';
    body.style.flexDirection = 'column';
    body.style.gap = '10px';
    for (const a of residentAsks(year, p, ctx.now())) {
      const card = button('job finale', [artNode(`resident-${a.resident}`), el('b', '', [ui.tx(a.job.title)]), el('span', '', [ui.tx({ key: 'jobs.review', vars: { name: { key: `res.${a.resident}` } } })])], () => ctx.startJob(a.job, a.chapter));
      body.append(card);
    }
    for (const ch of jobBoard(year, p, ctx.allOpen)) {
      if (!ch.open) continue;
      body.append(el('h2', '', [ui.tx(ch.chapter.title)]));
      for (const j of ch.jobs) {
        const portrait = j.job.resident === 'all' ? artNode('otto-cheer') : artNode(`resident-${j.job.resident}`);
        const fits = canStartJob(j.job, p.skills, ctx.session.newToday);
        const sub = j.state === 'done' ? 'jobs.done' : j.state === 'later' ? (j.finale ? 'jobs.locked' : 'jobs.pick') : fits ? j.job.story : 'jobs.next-time';
        const card = button(`job${j.state === 'done' ? ' done' : ''}${j.finale ? ' finale' : ''}`, [portrait, el('b', '', [ui.tx(j.job.title)]), el('span', '', [ui.tx(sub)])], () => ctx.startJob(j.job, j.chapter), {
          disabled: j.state === 'later' || (j.state === 'open' && !fits),
        });
        if (j.state === 'later' && !j.finale) continue;
        body.append(card);
      }
    }
    openPanel(root, ui, ui.tx('jobs.title'), body);
  };

  const buildPanel = (): void => {
    const p = ctx.profile!;
    const isFree = p.town.freeBuilds > 0;
    const items = buildCatalog();
    const full = freePlots(p).length === 0;
    const cards = items.map((it) => {
      const cost = isFree ? 0 : it.cost;
      const enough = p.town.shells >= cost;
      const placed = p.town.placed.some((x) => x.item === it.id);
      const c = el('button', 'card', [artNode(it.id), ui.tx(thingKey(it.id, hasText)), el('span', 'small', [isFree ? '' : ui.tx({ key: enough ? 'build.cost' : 'build.need', vars: { n: enough ? it.cost : it.cost - p.town.shells } })])]);
      c.disabled = !enough || full || placed;
      c.addEventListener('click', () => {
        placing = it;
        free = isFree;
        panel.close();
        drawScene();
        ui.say('build.place', true);
      });
      return c;
    });
    const body = el('div', '', [el('p', '', [ui.tx(full ? 'build.full' : isFree ? 'build.free' : 'build.place')]), el('div', 'shop', cards)]);
    body.style.display = 'flex';
    body.style.flexDirection = 'column';
    body.style.gap = '10px';
    const panel = openPanel(root, ui, ui.tx('build.title'), body, { wide: true });
  };

  const dock = el('div', 'dock', [
    button('primary', ui.tx('ui.jobs'), jobsPanel),
    button('', ui.tx('ui.map'), () => ctx.go('map')),
    button(profile.town.freeBuilds > 0 ? 'on' : '', ui.tx('ui.build'), buildPanel),
    button('', ui.tx('ui.settings'), () => ctx.go('settings')),
  ]);
  col.append(bar, wrap, dock);
  screen.append(col);
  root.append(screen);
  drawScene();
  // On a narrow phone the scene scrolls sideways: start with the newest piece (or Otto) in view.
  requestAnimationFrame(() => {
    const p = ctx.profile!;
    const newestId = ctx.session.justBuilt ?? p.town.placed[p.town.placed.length - 1]?.item ?? p.town.built[p.town.built.length - 1];
    const plotId = p.town.placed.find((x) => x.item === newestId)?.plot ?? newestId;
    const target = (plotId && scene.querySelector<HTMLElement>(`[data-id="${CSS.escape(plotId)}"]`)) || scene.querySelector<HTMLElement>('[data-id="otto"]');
    view.scrollLeft = Math.max(0, (target?.offsetLeft ?? scene.clientWidth / 2) - view.clientWidth / 2);
    edges();
  });

  // First visit: Otto says hello.
  if (!ctx.session.greeted) {
    ctx.session.greeted = true;
    if (Object.keys(profile.jobs).length === 0) {
      const body = el('div', 'fact', [artNode('otto-happy'), el('p', 'center', [ui.tx('otto.hello')]), el('p', 'center', [ui.tx('otto.intro')]), button('primary', ui.tx('ui.jobs'), () => {
        intro.close();
        jobsPanel();
      })]);
      const intro = openPanel(root, ui, ui.tx('town.title'), body);
      ui.say(`${ui.tx('otto.hello')} ${ui.tx('otto.intro')}`, true);
    }
  }
  return () => {
    ctx.session.justBuilt = null;
  };
}
