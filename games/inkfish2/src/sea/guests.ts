/** Fish that come and go: the rare one of each place, those of the night, and the golden shoal. They come from beyond the edge of the screen and leave there. */
import { dyed } from '../engine/assets';
import { makeFish } from '../engine/fish';
import type { Place } from '../engine/place';
import { IN_PLACE } from '../logic/aside';
import { CALM } from '../logic/flee';
import { placeAtSea } from '../play/food';
import { freeWater, inSight, setLamp, type Prey, type World } from '../play/world';
import { AREAS, areaAt } from './openSea';
import { NIGHT_FISH, RARE } from './sights';

/** You look around this long before the rare fish of a place shows itself, in seconds, and longer once you know it. */
const FIRST_LOOK = 14;
const KNOWN = 80;
const AT_NIGHT = 3;
const GOLDEN = 9;
const GOLD = '#ffd23a';
const TIMES = { rare: 5, night: 2, gold: 4 } as const;
/** Wide enough for the biggest of them on a phone or a laptop, and quick to colour. */
const SKIN = 512;

export interface Guests {
  readonly fish: readonly Prey[];
  /** A shoal of gold passes by for this long. */
  golden(seconds: number): void;
  step(dt: number, night: boolean, known: (page: string) => boolean): void;
  /** You are in another region now: whoever is out of sight goes. */
  part(): void;
}
export const rarePage = (area: number): string => `rare-${area}`;

export function makeGuests(w: World, view: Place): Guests {
  const pool = new Map<string, Prey[]>();
  const waited = new Map<number, number>();
  let here: { readonly f: Prey; readonly kind: 'rare' | 'night' | 'gold'; readonly area: number }[] = [];
  let told = -1;
  let gold = 0;
  let glint = 0;

  function make(page: string, color: string, size: number, times: number): Prey {
    const { shape, skins } = view.biome.prey;
    const idle = pool.get(page)?.find((f) => !f.root.visible);
    const treat = { size, times };
    if (idle) return Object.assign(idle, { treat, size, gone: false });
    const f = makeFish(view.group, shape, dyed(skins[0], color, SKIN), size, color);
    f.lamp = view.lamp(0, 0, 0, color, 0, 0, { shine: 0.9, behind: 1.5 });
    f.dim = 0.5;
    f.base *= 1.6;
    const made: Prey = Object.assign(f, { skin: page, nerve: CALM, aside: IN_PLACE, page, treat });
    pool.set(page, [...(pool.get(page) ?? []), made]);
    return made;
  }
  function light(f: Prey, on: boolean): void {
    f.root.visible = on;
    if (f.lamp) setLamp(f.lamp, on ? 1.6 : 0, on ? 1.2 + f.size : 0);
  }
  function enter(f: Prey, kind: 'rare' | 'night' | 'gold', area: number): void {
    if (!placeAtSea(w, f)) return;
    light(f, true);
    here = [...here, { f, kind, area }];
  }
  function leave(gone: (g: (typeof here)[number]) => boolean): void {
    for (const g of here) if (gone(g)) light(g.f, false);
    here = here.filter((g) => !gone(g));
  }

  return {
    get fish() {
      return here.map((g) => g.f);
    },
    golden(seconds) {
      const p = w.you.root.position;
      const [least, most] = areaAt(p.x, p.y).sizes;
      gold = seconds;
      let first: Prey | undefined;
      for (let i = 0; i < GOLDEN; i++) {
        const f = make('gold', GOLD, least + (most - least) * (0.2 + (i % 3) * 0.2), TIMES.gold);
        enter(f, 'gold', -1);
        first ??= f;
        const [x, y] = [first.root.position.x + ((i % 3) - 1) * 1.7, first.root.position.y + (Math.floor(i / 3) - 1) * 1.2];
        if (freeWater(w, x, y, 0.4 + f.size) && !inSight(w, x, y, f.size)) f.root.position.set(x, y, 0);
        // They swim towards you, so you get to see them.
        f.dir = Math.sign(p.x - f.root.position.x) || 1;
        f.speed = 2;
        f.turned = 6;
      }
    },
    step(dt, night, known) {
      const p = w.you.root.position;
      const place = areaAt(p.x, p.y);
      const area = AREAS.indexOf(place);
      gold -= dt;
      const out = (g: (typeof here)[number]): boolean => !inSight(w, g.f.root.position.x, g.f.root.position.y, g.f.size);
      const over = (g: (typeof here)[number]): boolean => (g.kind === 'gold' ? gold <= 0 : g.kind === 'night' ? !night : g.area !== area);
      leave((g) => g.f.gone === true || (g.f.caught === null && over(g) && out(g)));
      const rare = RARE[area]!;
      if (rare.night && !night) waited.set(area, Math.min(waited.get(area) ?? 0, FIRST_LOOK));
      else if (!here.some((g) => g.kind === 'rare')) {
        const [page, before] = [rarePage(area), waited.get(area) ?? 0];
        waited.set(area, before + dt);
        if (before + dt > (known(page) ? KNOWN : FIRST_LOOK)) {
          waited.set(area, 0);
          enter(make(page, rare.color, place.sizes[0], TIMES.rare), 'rare', area);
        }
      }
      if (night && here.filter((g) => g.kind === 'night').length < AT_NIGHT) {
        const { color } = NIGHT_FISH[['reef', 'forest', 'ice', 'city', 'heart'].indexOf(view.biome.name)]!;
        enter(make(`night-${view.biome.name}`, color, (place.sizes[0] + place.sizes[1]) / 2, TIMES.night), 'night', -1);
      }
      glint -= dt;
      for (const g of here) {
        if (g.kind === 'night' || out(g)) continue;
        const q = g.f.root.position;
        if (glint <= 0) w.place.spark(q.x + (Math.random() - 0.5) * g.f.size * 2, q.y + (Math.random() - 0.5) * g.f.size, 0.4, 0, 0.4, Math.random() < 0.5 ? GOLD : '#fff6d0', 0.1 + g.f.size * 0.08, 0.8);
        if (g.kind !== 'rare' || told === area || known(rarePage(area)) || Math.abs(q.x - p.x) > w.sight!.across * 0.8) continue;
        told = area;
        w.say(`Look! A ${rare.name}, a rare fish!`, 4);
      }
      if (glint <= 0) glint = 0.09;
    },
    part() {
      leave((g) => g.f.gone === true || !inSight(w, g.f.root.position.x, g.f.root.position.y, g.f.size));
    },
  };
}
