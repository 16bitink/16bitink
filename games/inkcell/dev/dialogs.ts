import type { Button } from '../src/design/catalogue';
import { CATALOGUE } from '../src/design/catalogue';
import { SPECIES } from '../src/design/species';
import { EYE_LOOKS, INKS, PART_KINDS, PATTERNS, TRIMS, type CellDesign, type PartKind, type Tier } from '../src/design/types';
import { CH1_FALLBACK, CHAPTER_NAMES, chapterOne, installPaidChapters, LEVELS_PER_CHAPTER, type LevelMeta } from '../src/app/levels';
import { newFromReward, noneNew, START_COLONY, START_INKS, START_PATTERNS, START_UNLOCKED, type NewItems } from '../src/app/unlocks';
import type { SimView } from '../src/app/contract';
import { loadWorldImages, MENU_URL } from '../src/art/world/images';
import { DevMeter } from '../src/scenes/perf';
import { endCardHtml, injectCss as injectEndingCss } from '../src/scenes/ending';
import endingUrl from '../src/art/img/ending.webp?url';
import { Hud } from '../src/ui/hud';
import { clear, injectStyles, partThumb } from '../src/ui/dom';
import { Editor } from '../src/ui/editor/editor';
import { fillNewThumbs, newItemsHtml, showBoot, showCard, showChapter, showLevelCard, showMenu, toast, TURN_HTML, type ChapterChip } from '../src/ui/screens';
import { PAID_LEVELS } from '../content/paid';

/**
 * Dialog gallery: every DOM dialog and text plate with the longest strings
 * the game can produce (read from the real level files and catalogue), drawn
 * by the real screen functions, then checked for text escaping its plate.
 * Regression check: open /dialogs.html at 1440x900, or 844x390 with touch
 * (node dev/snap.mjs). ?scale=0.5&cols=2 lays the plates out as a contact
 * sheet; ?only=id shows one; window.__issues lists every overflow found.
 */
const q = new URLSearchParams(location.search);
const W = innerWidth;
const H = innerHeight;
const PHONE = H < 500;
const SCALE = Number(q.get('scale') ?? 1);
const COLS = Number(q.get('cols') ?? 1);
const ONLY = q.get('only');

type Build = (box: HTMLElement) => void | Promise<void>;
const exhibits: { id: string; title: string; build: Build; wait?: boolean }[] = [];
const add = (id: string, title: string, build: Build): void => void exhibits.push({ id, title, build });

// ---- the real data ----
const metas: LevelMeta[] = [...chapterOne().map((e) => e.meta), ...installPaidChapters(PAID_LEVELS).map((e) => e.meta)];
const len = (m: LevelMeta, k: 'name' | 'intro' | 'goal'): number => m[k].length;
const longest = (k: 'name' | 'intro' | 'goal'): LevelMeta => metas.reduce((a, b) => (len(b, k) > len(a, k) ? b : a));
const total = (m: LevelMeta): number => m.name.length + m.intro.length + m.goal.length;
const bigName = longest('name');
const bigIntro = longest('intro');
const bigGoal = longest('goal');
const bigAll = metas.reduce((a, b) => (total(b) > total(a) ? b : a));
const bossMeta = metas.filter((m) => m.boss).reduce((a, b) => (total(b) > total(a) ? b : a));
const partNames = PART_KINDS.map((k) => CATALOGUE[k].name);
const bigPart = PART_KINDS.reduce((a, b) => (CATALOGUE[b].name.length > CATALOGUE[a].name.length ? b : a));
const SPECK = SPECIES.speck.design;

// the level giving the most "new" items on the win card
const rewardOf = (m: LevelMeta): NewItems => {
  const def = (PAID_LEVELS.find((l) => l.number === m.n) ?? null) as unknown as { reward?: Parameters<typeof newFromReward>[1] } | null;
  const reward = def?.reward;
  return newFromReward({ unlocked: START_UNLOCKED, inks: START_INKS, patterns: START_PATTERNS, eyes: [], trims: [], colony: START_COLONY, bodySize: 1 }, reward);
};
const count = (n: NewItems): number => n.parts.length + n.inks.length + n.patterns.length + n.eyes.length + n.trims.length + (n.colony ? Number(!!n.colony.size) + Number(!!n.colony.look) + Number(!!n.colony.parts) : 0);
const richest = metas.reduce((a, b) => (count(rewardOf(b)) > count(rewardOf(a)) ? b : a));
// worst case: everything at once (all parts tier 3, every ink, pattern, eye look, trim and the colony)
const EVERYTHING: NewItems = {
  parts: PART_KINDS.map((kind) => ({ kind, tier: 3 as Tier })), inks: [...INKS], patterns: [...PATTERNS], eyes: EYE_LOOKS.slice(4), trims: TRIMS.filter((t) => t !== 'none'),
  colony: { size: 3, look: true, parts: 'full' },
};

const none = (): void => undefined;
const screen = (box: HTMLElement): HTMLElement => box.appendChild(document.createElement('div'));
const cardRoot = screen;
const dummySound = { play: none, click: none } as never;

const hit = (verb: string, who: string): string => `${verb} by ${who}`;
const causes = (['bitten', 'stung', 'zapped'] as const).flatMap((v) => Object.values(SPECIES).map((s) => hit(v, `a ${s.name}`)));
const bigCause = causes.reduce((a, b) => (b.length > a.length ? b : a));

add('boot', 'Boot', (box) => void showBoot(screen(box))(0.6));
add('menu', 'Title menu with the save-problem note', (box) => showMenu(screen(box), { menuUrl: MENU_URL, sound: true, started: true, note: 'Your saved game could not be read, so it starts fresh.' }, { play: none, sound: none, exit: none }));
for (let ch = 1; ch <= 5; ch++) {
  add(`map${ch}`, `Chapter ${ch} map (${CHAPTER_NAMES[ch - 1]}), all levels open, chips: ${ch === 1 ? 'offer + soon' : 'open/offer'}`, (box) => {
    const levels = (ch === 1 ? chapterOne().map((e) => e.meta) : metas.filter((m) => m.chapter === ch)).slice(0, LEVELS_PER_CHAPTER);
    const chips: ChapterChip[] = CHAPTER_NAMES.map((_, i) => (i === ch - 1 ? 'here' : i < ch - 1 ? 'open' : i === ch ? 'offer' : 'soon'));
    showChapter(screen(box), { chapter: ch, levels, done: (n) => n % 3 === 0, open: () => true, chips, price: '$4.99', sound: true }, { level: none, back: none, sound: none, locked: none, chapter: none });
  });
}
const cardOf = (m: LevelMeta, hasNew = true) => (box: HTMLElement): void => showLevelCard(screen(box), { meta: m, design: SPECK, dna: 12345, canEdit: true, hasNew }, { start: none, edit: none, back: none });
add('card-name', `Level card, longest name: ${bigName.name}`, cardOf(bigName));
add('card-intro', `Level card, longest intro (level ${bigIntro.n})`, cardOf(bigIntro));
add('card-goal', `Level card, longest goal (level ${bigGoal.n})`, cardOf(bigGoal));
add('card-all', `Level card, most text (level ${bigAll.n})`, cardOf(bigAll));
add('card-boss', `Level card, boss (level ${bossMeta.n})`, cardOf(bossMeta, false));
add('pause', 'Pause card, longest goal', (box) => showCard(cardRoot(box), `Level ${bigGoal.n}`, 'Paused', `<p>${bigGoal.goal}</p>`, [
  { label: 'Resume', run: none, kind: 'big go' }, { label: 'Restart', run: none }, { label: 'Levels', run: none, kind: 'plain' }, { label: 'Sound off', run: none, kind: 'plain' }]));
const win = (m: LevelMeta, fresh: NewItems, title: string) => (box: HTMLElement): void => {
  const body = `<p style="font-size:22px">+ 480 protein <span class="dim">· 12345 in the bank</span></p>${newItemsHtml(fresh)}`;
  const buttons = [{ label: 'Redraw your cell', run: none, kind: noneNew(fresh) ? undefined : 'big go' as const }, { label: `Level ${m.n + 1}`, run: none }, { label: 'Levels', run: none, kind: 'plain' as const }];
  const root = cardRoot(box);
  showCard(root, `Level ${m.n} · ${m.name}`, title, body, buttons);
  fillNewThumbs(root, SPECK);
};
add('win-rich', `Win card, richest real reward (level ${richest.n}: ${count(rewardOf(richest))} items)`, win(richest, rewardOf(richest), 'Well swum!'));
add('win-all', 'Win card, worst case: every reward at once, longest level name', win(bigName, EVERYTHING, 'Well swum!'));
add('win-boss', 'Win card, boss', win(bossMeta, rewardOf(bossMeta), 'The boss is beaten!'));
add('lose', `Lose card, longest cause: ${bigCause}`, (box) => showCard(cardRoot(box), `Level ${bigName.n} · ${bigName.name}`, 'Back to a spore', `<p>You were ${bigCause}. Your design and protein are kept.</p><p class="dim">+ 12345 protein banked</p>`, [
  { label: 'Try again', run: none, kind: 'big go' }, { label: 'Redraw your cell', run: none }, { label: 'Levels', run: none, kind: 'plain' }]));
const parts = (['jet', 'plates', 'shock', 'sucker', 'toxin', 'feelers'] as PartKind[]).map((k) => CATALOGUE[k].name).join(', ');
for (const price of ['$4.99', '']) {
  add(`offer${price ? '-price' : ''}`, `Offer card ${price ? 'with' : 'without'} price`, (box) => showCard(cardRoot(box), 'The full game', 'Four more drops of water',
    `<p>40 more levels: the Tide Pool, the Hot Spring, the Winter Pond and the Old Lake, with ${parts}, every tier 3 and four more bosses.</p>${price ? `<p class="offer-price">${price}</p><p class="dim">one-time, no ads, no sign-up to play</p>` : ''}`,
    [{ label: 'Get the full game', run: none, kind: 'big go' }, { label: 'Not now', run: none, kind: 'plain' }]));
}
add('chapter-end', 'Chapter end card (coming soon)', (box) => showCard(cardRoot(box), 'Chapter I · Puddle', 'The puddle is yours', '<p>Next: the Tide Pool, the Hot Spring, the Winter Pond and the Old Lake. These chapters are coming soon.</p>', [{ label: 'Levels', run: none, kind: 'big go' }]));
add('error', 'Error cards', (box) => showCard(cardRoot(box), 'InkCell', 'The microscope won’t focus', '<p>This browser could not load the game’s pictures or start its graphics (WebGL). Try another browser, or turn on hardware acceleration.</p>', [{ label: 'Back', run: none }]));
add('turn', 'Turn your phone sideways', (box) => {
  box.insertAdjacentHTML('beforeend', TURN_HTML);
  (box.lastElementChild as HTMLElement).style.display = 'flex';
});
add('ending', 'Ending card', (box) => {
  injectEndingCss();
  const el = box.appendChild(document.createElement('div'));
  el.className = 'ikc-end-card';
  el.style.animation = 'none';
  el.innerHTML = endCardHtml(endingUrl);
});

// ---- HUD and toasts ----
const FAKE_VIEW = (goalText: string): SimView => ({
  hearts: 2, maxHearts: 8, lives: 2, dna: 123456, goal: { text: goalText, progress: 12, target: 12 }, sizeStep: 2, steps: 5, growth: 0.7, divideMeter: 1,
  cooldowns: { dash: 0.4, toxin: 0, shock: 0.8 }, current: { x: 1, y: 0.4, strength: 0.7, phase: 0.3, turnIn: 2 }, markers: [{ state: 'done' }, { state: 'open' }, { state: 'open' }],
  lanes: [{}], rides: 12, colony: { size: 3, allies: 2 },
} as unknown as SimView);
const hudBox = (goal: string) => (box: HTMLElement): void => {
  box.classList.add('playing');
  if (PHONE) box.classList.add('phone');
  const stage = box.appendChild(document.createElement('div'));
  stage.className = 'stage';
  const hudEl = box.appendChild(document.createElement('div'));
  hudEl.className = 'hud';
  hudEl.style.inset = '0';
  const toasts = box.appendChild(document.createElement('div'));
  toasts.className = 'toasts';
  const hud = new Hud(hudEl, { pause: none, sound: () => true, press: none, stick: none }, true, PHONE);
  hud.setDesign(SPECK, ['dash', 'toxin', 'shock'] as Button[]);
  hud.update(FAKE_VIEW(goal));
  showToasts(toasts);
};
function showToasts(layer: HTMLElement): void {
  const real = window.setTimeout;
  window.setTimeout = ((() => 0) as unknown) as typeof window.setTimeout; // keep the toasts on screen
  try {
    toast(layer, `New part: ${CATALOGUE[bigPart].name}!`, 'Mutation found', partThumb(bigPart, 3, 'teal', 56));
    toast(layer, 'Full size!', 'Size 10');
    toast(layer, 'Ready to divide', PHONE ? 'Tap Divide' : 'Press E or click Divide');
  } finally {
    window.setTimeout = real;
  }
}
add('hud', `HUD with the longest goal (level ${bigGoal.n}) and toasts`, hudBox(bigGoal.goal));
add('toasts', `Toast kinds: longest part name (${CATALOGUE[bigPart].name}), full size, ready to divide`, (box) => {
  if (PHONE) box.classList.add('phone', 'playing');
  const layer = box.appendChild(document.createElement('div'));
  layer.className = 'toasts';
  layer.style.cssText = PHONE ? 'left:150px;right:118px' : '';
  showToasts(layer);
});
add('fps', 'FPS meter', (box) => {
  if (PHONE) box.classList.add('phone');
  const m = new DevMeter(box, true);
  m.source = () => ({ sprites: 1234, textures: 56, sim: 12.34, scene: 12.34, backdrop: 12.34, gl: 12.34, draws: 1234 }) as never;
});

// ---- the editor ----
const images = await loadWorldImages(none);
const BIG_DESIGN: CellDesign = { body: { aspect: 1.2, bulge: 0.2 }, ink: 'teal', pattern: 'stipple', eyes: 'bright', parts: [{ kind: bigPart, tier: 2, angle: 0 }, { kind: 'eyespot', tier: 2, angle: 0.8, mirror: true }] };
const editor = (tab: 'parts' | 'look', msg: string) => (box: HTMLElement): void => {
  const unlocked = Object.fromEntries(PART_KINDS.slice(0, 9).map((k) => [k, 3])) as never;
  const ed = new Editor(box, { design: BIG_DESIGN, bank: 123456, unlocked, inks: ['teal', 'moss'], patterns: ['plain', 'stipple'], eyes: [], trims: [], seen: [], images, sound: dummySound, title: 'Your daughter cell', kicker: 'Plate of your cell · spend protein on parts' }, none) as unknown as Record<string, (...a: unknown[]) => void>;
  ed.setTab!(tab);
  ed.say!(msg);
};
add('editor-parts', 'Editor, Parts tab (long part names, locked captions, protein box, gauges, message)', editor('parts', 'That ink is earned in a later level'));
add('editor-look', 'Editor, Look tab (swatches, pattern/eye/edge chips, locked ones)', editor('look', 'A pair needs room on both sides'));

// the part card: every state, with the longest name (Shock organelle III) and a 3-digit shortfall on "Upgrade all"
const ALL3 = Object.fromEntries(PART_KINDS.map((k) => [k, 3])) as Record<PartKind, Tier>;
const CARD_PARTS = (shock: Tier, whip: Tier): CellDesign['parts'] => [
  { kind: 'shock', tier: shock, angle: 0 }, { kind: 'whip', tier: whip, angle: Math.PI }, { kind: 'eyespot', tier: 1, angle: 0.8, mirror: true },
  { kind: 'spike', tier: 1, angle: 2.2, mirror: true }, { kind: 'jaws', tier: 1, angle: 0.45, mirror: true },
];
const cardEd = (o: { shock: Tier; whip: Tier; bank: number; unlocked?: Partial<Record<PartKind, Tier>>; pick?: number; highlight?: PartKind }) => (box: HTMLElement): void => {
  const design: CellDesign = { body: { aspect: 1.2, bulge: 0.2 }, ink: 'teal', pattern: 'stipple', eyes: 'bright', parts: CARD_PARTS(o.shock, o.whip) };
  const ed = new Editor(box, { design, bank: o.bank, unlocked: { ...ALL3, ...o.unlocked } as never, seen: [], images, sound: dummySound, title: 'Redraw your cell', kicker: 'Plate of your cell · spend protein on parts', highlight: o.highlight }, none) as unknown as Record<string, (...a: unknown[]) => void>;
  if (o.pick !== undefined) ed.select!(o.pick, 'upgrade');
};
add('card-up', 'Part card: front part with an upgrade (Shock organelle I → III), Upgrade focused', cardEd({ shock: 1, whip: 1, bank: 500, highlight: 'shock' }));
add('card-poor', 'Part card: back part, not enough protein (Need … more protein)', cardEd({ shock: 1, whip: 1, bank: 4, pick: 1 }));
add('card-find', 'Part card: best grade found, next one is "find its mutation" (Whip tail II)', cardEd({ shock: 1, whip: 2, bank: 500, unlocked: { whip: 2 }, pick: 1 }));
add('card-max', 'Part card: best grade there is, longest name (Shock organelle III)', cardEd({ shock: 3, whip: 1, bank: 500, pick: 0 }));
add('upall-poor', 'Upgrade all N with a three-digit shortfall', cardEd({ shock: 1, whip: 1, bank: 0 }));

// ---- layout and the overflow check ----
const grid = document.getElementById('grid')!;
grid.style.gridTemplateColumns = `repeat(${COLS}, ${W * SCALE}px)`;
const issues: { id: string; what: string }[] = [];
const BOUNDS = '.plate, .toast, .btn, .chip, .partcard, .pc-chip, .lvl, .pcard, .chapter-head, .goal, .ed-col, .ed-msg, .ikc-end-text, .bank, .gauge, .seltools, .ikc-devmeter, .menu-box, .hud-top, .side, .sw, .tab';

function check(id: string, box: HTMLElement): string[] {
  const out: string[] = [];
  const br = box.getBoundingClientRect();
  const s = br.width / box.offsetWidth || 1;
  const tol = 1.5 * s;
  const inside = (r: DOMRect, o: DOMRect): boolean => r.left >= o.left - tol && r.right <= o.right + tol && r.top >= o.top - tol && r.bottom <= o.bottom + tol;
  for (const el of box.querySelectorAll<HTMLElement>('*')) {
    if (el.closest('[hidden], canvas, .newmark, .look, .tray, .ikc-devmeter') || !el.getClientRects().length) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const scrolling = el.closest<HTMLElement>('.plate');
    if (scrolling && scrolling !== el && scrolling.scrollHeight > scrolling.clientHeight + 2) continue; // the plate scrolls (reported on the plate)
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent!.trim());
    if (own.length) {
      const rects = own.flatMap((n) => {
        const range = document.createRange();
        range.selectNodeContents(n);
        return Array.from(range.getClientRects());
      });
      const r = rects.reduce<DOMRect | null>((a, c) => (c.width ? (a ? new DOMRect(Math.min(a.left, c.left), Math.min(a.top, c.top), Math.max(a.right, c.right) - Math.min(a.left, c.left), Math.max(a.bottom, c.bottom) - Math.min(a.top, c.top)) : c) : a), null);
      const txt = el.textContent!.trim().slice(0, 40);
      if (r) {
        const holder = el.closest<HTMLElement>(BOUNDS);
        if (holder && !inside(r, holder.getBoundingClientRect())) out.push(`text outside ${holder.getAttribute('class')}: "${txt}"`);
        if (!inside(r, br) && !(PHONE && el.closest('.chapters'))) out.push(`text outside screen: "${txt}"`);
        if (PHONE && parseFloat(cs.fontSize) < 14) out.push(`tiny text ${cs.fontSize}: "${txt}"`);
      }
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'visible' && cs.display !== 'inline') out.push(`clipped text: "${txt}"`);
    }
    if (el.matches('.plate, .chapter, .tray, .look')) {
      if (el.scrollHeight > el.clientHeight + 2 && /auto|scroll|hidden/.test(cs.overflowY)) out.push(`scrolls/clipped vertically: ${el.getAttribute('class')} (${el.scrollHeight}>${el.clientHeight})`);
      if (!el.matches('.tray, .look') && !inside(el.getBoundingClientRect(), br)) out.push(`${el.getAttribute('class')} leaves the screen`);
    }
    if (el.matches('.side') && el.scrollHeight > el.clientHeight + 1) out.push(`side column overflows (${el.scrollHeight}>${el.clientHeight})`);
    if (el.matches('.goalbox .g') && el.scrollHeight > el.clientHeight + 3) out.push(`goal text is cut (${el.textContent!.slice(0, 30)}…)`);
    if (PHONE && el.matches('button, [data-act]') && !el.closest('.pcard, .stick-zone') && !(el as HTMLButtonElement).disabled) {
      const r = el.getBoundingClientRect();
      if (r.width / s < 43.5 || r.height / s < 43.5) out.push(`small target ${Math.round(r.width / s)}x${Math.round(r.height / s)}: ${el.textContent!.trim() || el.getAttribute('aria-label') || el.getAttribute('class')}`);
    }
  }
  return [...new Set(out)].map((w) => `${id}: ${w}`);
}

injectStyles();
for (const ex of exhibits) {
  if (ONLY && ex.id !== ONLY) continue;
  const cell = grid.appendChild(document.createElement('div'));
  cell.className = 'cell';
  const h = cell.appendChild(document.createElement('h3'));
  h.textContent = `${ex.id}: ${ex.title}`;
  const clip = cell.appendChild(document.createElement('div'));
  clip.className = 'clip';
  clip.style.cssText = `width:${W * SCALE}px;height:${H * SCALE}px`;
  const box = clip.appendChild(document.createElement('div'));
  box.className = `box ikc${PHONE ? ' phone' : ''}`;
  box.style.cssText = `width:${W}px;height:${H}px;transform:scale(${SCALE})`;
  await ex.build(box);
  (ex as { box?: HTMLElement; h?: HTMLElement }).box = box;
  (ex as { box?: HTMLElement; h?: HTMLElement }).h = h;
}
clear(document.createElement('div'));
await document.fonts.ready;
await new Promise((r) => setTimeout(r, 900));
for (const ex of exhibits as { id: string; box?: HTMLElement; h?: HTMLElement }[]) {
  if (!ex.box) continue;
  const found = check(ex.id, ex.box);
  if (found.length) {
    ex.h!.classList.add('bad');
    ex.h!.textContent += `  ⚠ ${found.length}`;
    issues.push(...found.map((what) => ({ id: ex.id, what })));
  }
}
(window as unknown as { __issues: unknown }).__issues = issues.map((i) => i.what);
(window as unknown as { __ready: boolean }).__ready = true;
