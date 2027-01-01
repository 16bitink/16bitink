import { describe, expect, it, vi } from 'vitest';
import { makeField } from '../src/levels/field';
import { makeReach } from '../src/levels/reach';
import { fresh } from '../src/logic/evolve';
import { bodyRadius, sizeOf } from '../src/logic/growth';
import { makeKeeper, type Wire } from '../src/party/keeper';
import { FIRST_MAP, MAPS, mapsFor, SIZES } from '../src/party/maps';
import { mapPictureUrl } from '../src/party/mapPicture';
import { readToHost, readToPlayer, writeToHost, writeToPlayer, type ToPlayer } from '../src/party/messages';
import { modeOf } from '../src/party/modes';
import { BEHIND, makeClock, makeTrack } from '../src/party/motion';
import { toHsl } from '../src/engine/dye';
import { afterBite, bites, cleanName, freePaint, FULL, GROW_AT, HUNTER_SIZE, MAX_PLAYERS, openFishes, PAINTS, paintOf, partySize, ROUND, SAFE, stepFor, teamFishes, VERSION } from '../src/party/rules';
import { makeSea, preySizes, type Sea } from '../src/party/sea';

const MAP = MAPS[0]!;
const PREY_SIZES = preySizes(MAP.size);
const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
type View = ReturnType<Sea['view']>;
const swimmer = (v: View, id: number) => v.swimmers.find((s) => s.id === id)!;

describe('rules with friends', () => {
  it('lets every size bite the size below it, and never its own', () => {
    for (let step = 1; step < FULL; step++) {
      expect(bites(sizeOf(step + 1), sizeOf(step))).toBe(true);
      expect(bites(sizeOf(step), sizeOf(step))).toBe(false);
    }
  });
  it('has food for every size, plenty for the smallest', () => {
    expect(PREY_SIZES.filter((s) => bites(sizeOf(1), s)).length).toBeGreaterThanOrEqual(14);
    for (let step = 2; step <= 3; step++) expect(PREY_SIZES.filter((s) => bites(sizeOf(step), s) && !bites(sizeOf(step - 1), s)).length).toBeGreaterThan(3);
  });
  it('takes one size away after a bite, and never more than there is', () => {
    expect([0, 5, 8, 30, 90].map(afterBite)).toEqual([0, 2, 0, GROW_AT[1], GROW_AT[3]]);
    expect(stepFor(afterBite(90))).toBe(stepFor(90) - 1);
  });
  it('gives everybody the first fish, and the others by playing', () => {
    expect(openFishes(() => false, true)).toEqual(['ribbonfin']);
    expect(openFishes((l) => l === 10, true)).toEqual(['ribbonfin', 'skipper']);
    // With friends it is the same: one for the boss of each chapter.
    expect([0, 9, 10, 19, 20, 30].map((n) => teamFishes(n, ['ribbonfin']).length)).toEqual([1, 1, 2, 2, 3, 4]);
    // What you won alone comes along, also past a boss you have not met with friends.
    expect(teamFishes(0, ['ribbonfin', 'skipper', 'icebreaker'])).toEqual(['ribbonfin', 'skipper', 'icebreaker']);
    expect(teamFishes(10, ['ribbonfin', 'icebreaker'])).toEqual(['ribbonfin', 'skipper', 'icebreaker']);
    expect(mapsFor(false).length).toBeGreaterThan(0);
  });
  it('keeps names short and plain', () => {
    expect(cleanName('  <b>Ana\n\u202eLu  is ')).toBe('bAna Lu is'.slice(0, 14));
    expect(cleanName('Լուսինե')).toBe('Լուսինե');
    expect(cleanName('x'.repeat(50)).length).toBe(14);
  });
  it('never makes a name that the other screens refuse', () => {
    const odd = ['e!\u0301', 'a\u200d\u0301\u0301b', '𠮷'.repeat(20), 'a !! b', '. . .', '\ud800x', 'Abcdefghij k', '\u1112\u1161!\u11ab'];
    for (const n of odd) {
      const keeper = makeKeeper();
      const [a, b] = [guest(keeper, n), guest(keeper, n)];
      expect(cleanName(cleanName(n))).toBe(cleanName(n));
      expect(a.got.every(Boolean), n).toBe(true);
      expect(b.room()!.players.length, n).toBe(2);
    }
  });
});

describe.each(MAPS.map((m) => [m.name, m] as const))('map %s', (_n, map) => {
  const field = makeField(map);
  it('has a roomy home for each player, and every place can be reached at every size', () => {
    expect(map.homes.length).toBeGreaterThanOrEqual(MAX_PLAYERS);
    const reach = makeReach(map);
    for (const h of map.homes) expect(field.solid(...h), `home ${h}`).toBeGreaterThan(1.5);
    for (let step = 1; step <= FULL; step++) {
      const can = reach.flood(map.start, step, fresh(), 1.15);
      for (const p of [...map.homes, ...map.predators.map((q) => [q.x, q.y] as const), ...map.caves.flatMap((c) => c.path)]) expect(can(p), `${p} at size ${step}`).toBe(true);
    }
  });
  it('has a hiding place where small fish fit and big ones do not', () => {
    const [[ax, ay], [bx, by]] = map.cracks![0]!.path as [readonly [number, number], readonly [number, number]];
    const [x, y] = [(ax + bx) / 2, (ay + by) / 2];
    expect(field.solid(x, y)).toBeGreaterThan(bodyRadius(sizeOf(2)));
    expect(field.solid(x, y)).toBeLessThan(bodyRadius(sizeOf(4)));
  });
});

describe.each(MAPS.map((m) => [m.name, m] as const))('a round on %s', (_n, map) => {
  it('keeps small fish and hunters out of the rock', () => {
    const sea = makeSea(map, seeded(3));
    for (let t = 0; t < 120; t += 0.05) sea.step(0.05);
    const { prey, hunters } = sea.view(0);
    for (const [i, f] of prey.entries()) expect(sea.field.solid(f.x, f.y), `fish ${i}`).toBeGreaterThan(0);
    for (const [i, h] of hunters.entries()) expect(sea.field.solid(h.x, h.y), `hunter ${i}`).toBeGreaterThan(0.4);
  });
  it('fits its news in a short message that everybody can read', () => {
    const sea = makeSea(map, seeded(5));
    for (let id = 0; id < MAX_PLAYERS; id++) sea.join(id);
    const text = writeToPlayer(sea.view(1234));
    expect(readToPlayer(text)).toBeTruthy();
    // It travels in halves, each about as long as before.
    const view = sea.view(1234);
    for (const half of [0, 1] as const) expect(writeToPlayer({ ...view, half, prey: view.prey.filter((_, i) => i % 2 === half), flyers: half ? null : view.flyers, crabs: half ? view.crabs : null }).length).toBeLessThan(2400);
  });
});
describe('the maps', () => {
  it('are small for everybody, and medium and large with the full game', () => {
    expect(mapsFor(false).every((m) => m.size === 'small')).toBe(true);
    expect(mapsFor(false).length).toBeGreaterThanOrEqual(3);
    for (const { id } of SIZES) expect(mapsFor(true).filter((m) => m.size === id).length, id).toBeGreaterThanOrEqual(2);
    expect(new Set(MAPS.map((m) => m.id)).size).toBe(MAPS.length);
  });
  it('each have a picture, made by dev/bots/mapPictures.mjs', () => {
    for (const m of MAPS) expect(mapPictureUrl(m), m.name).toBeTruthy();
  });
});

/** A sea with two players side by side, past the first safe seconds. */
function pair(points: [number, number] = [0, 0]) {
  const sea = makeSea(MAP, seeded(7));
  sea.join(1);
  sea.join(2);
  let n = 0;
  const stay = (): void => {
    for (const [id, x] of [[1, 0], [2, 1.5]] as const) sea.moved(id, { n: n++, life: swimmer(sea.view(0), id).life, x, y: 4, vx: 0, vy: 0, dir: 1, seen: 0 });
  };
  for (let i = 0; i < (SAFE + 0.2) * 20; i++) {
    stay();
    sea.step(0.05);
  }
  stay();
  sea.news();
  const give = (id: number, p: number): void => void ((swimmer(sea.view(0), id) as { points: number }).points = p);
  give(1, points[0]);
  give(2, points[1]);
  return { sea, stay, give };
}

describe('the shared sea', () => {
  it('keeps every small fish in open water for a whole round', () => {
    const sea = makeSea(MAP, seeded(3));
    for (let t = 0; t < ROUND; t += 0.05) sea.step(0.05);
    for (const [i, f] of sea.view(0).prey.entries()) expect(sea.field.solid(f.x, f.y), `fish ${i}`).toBeGreaterThan(0);
    expect(sea.left).toBeCloseTo(0);
  });
  it('gives a small fish to the first who bites it', () => {
    const { sea } = pair();
    const f = sea.view(0).prey[0]!;
    const { x, y, turn } = f;
    sea.moved(1, { n: 1e6, life: 0, x, y, vx: 0, vy: 0, dir: 1, seen: 0 });
    sea.moved(2, { n: 1e6, life: 0, x, y, vx: 0, vy: 0, dir: 1, seen: 0 });
    sea.claim(1, 'prey', 0, turn);
    sea.claim(2, 'prey', 0, turn);
    expect([1, 2].map((id) => swimmer(sea.view(0), id).points)).toEqual([1, 0]);
    expect(sea.news()).toEqual([{ k: 'ate', by: 1, what: 'prey', i: 0, turn }]);
    expect(sea.view(0).prey[0]!.turn).toBe(turn + 1);
  });
  it('refuses bites that are too far, too big or of nothing', () => {
    const { sea } = pair();
    const far = sea.view(0).prey.findIndex((f) => Math.hypot(f.x, f.y - 4) > 8);
    sea.claim(1, 'prey', far, sea.view(0).prey[far]!.turn);
    const big = PREY_SIZES.length - 1;
    const { x, y, turn } = sea.view(0).prey[big]!;
    sea.moved(1, { n: 1e6, life: 0, x, y, vx: 0, vy: 0, dir: 1, seen: 0 });
    sea.claim(1, 'prey', big, turn);
    sea.claim(1, 'prey', 999, 0);
    sea.claim(1, 'friend', 1, 0);
    sea.claim(9, 'friend', 1, 0);
    expect(swimmer(sea.view(0), 1).points).toBe(0);
    expect(sea.news()).toEqual([]);
  });
  it('sends a bitten friend home one size smaller, safe for a while', () => {
    const { sea } = pair([50, 25]);
    sea.claim(1, 'friend', 2, 0);
    const [news] = sea.news();
    expect(news).toMatchObject({ k: 'bitten', id: 2, by: 1, life: 1 });
    expect(swimmer(sea.view(0), 1).points).toBe(50 + modeOf('feast').worth);
    expect(swimmer(sea.view(0), 2).points).toBe(GROW_AT[1]);
    sea.claim(1, 'friend', 2, 1);
    expect(sea.news()).toEqual([]);
    // Its old place, sent before it heard, does not count.
    const { x } = swimmer(sea.view(0), 2);
    sea.moved(2, { n: 1e6, life: 0, x: 1.5, y: 4, vx: 0, vy: 0, dir: 1, seen: 0 });
    expect(swimmer(sea.view(0), 2).x).toBe(x);
  });
  it('never lets a friend of the same size bite, nor anyone bite a sleeper', () => {
    const { sea, stay, give } = pair([10, 10]);
    sea.claim(1, 'friend', 2, 0);
    give(1, 60);
    for (let i = 0; i < 80; i++) {
      stay();
      sea.moved(1, { n: 1e6 + i, life: 0, x: 0, y: 4, vx: 0, vy: 0, dir: 1, seen: 0 });
      sea.step(0.05);
    }
    sea.news();
    // Player 2 says nothing any more.
    for (let i = 0; i < 80; i++) {
      sea.moved(1, { n: 2e6 + i, life: 0, x: 0, y: 4, vx: 0, vy: 0, dir: 1, seen: 0 });
      sea.step(0.05);
    }
    expect(swimmer(sea.view(0), 2).safe).toBe(true);
    sea.claim(1, 'friend', 2, 0);
    expect(sea.news().filter((m) => m.k === 'bitten')).toEqual([]);
  });
  it('has hunters that bite small fish, and that a full-grown fish can eat', () => {
    const { sea, give } = pair();
    const near = (k: number): void => {
      const h = sea.view(0).hunters[0]!;
      sea.mark(k * 50);
      sea.moved(1, { n: 1e6 + k, life: swimmer(sea.view(0), 1).life, x: h.x + 2.4 * Math.sign(h.vx || 1), y: h.y, vx: 0, vy: 0, dir: 1, seen: k * 50 });
    };
    let bitten = false;
    for (let i = 0; i < 200 && !bitten; i++) {
      near(i);
      sea.step(0.05);
      bitten = sea.news().some((m) => m.k === 'bitten' && m.id === 1 && m.by === -1);
    }
    expect(bitten).toBe(true);
    give(1, GROW_AT[4]);
    expect(bites(partySize(GROW_AT[4]), HUNTER_SIZE)).toBe(true);
    near(5000);
    sea.claim(1, 'hunter', 0, sea.view(0).hunters[0]!.turn);
    expect(sea.view(0).hunters[0]!.away).toBe(true);
  });
  it('lets a hunter bite only what it reached on the screen of the one it bites', () => {
    /** Where a small fish is, seen from the middle of the hunter, and which moment it saw. */
    const met = (ahead: number, up: number, seen: number, wait = 0): boolean => {
      const { sea } = pair();
      const h = sea.view(0).hunters[0]!;
      const [x, y, dir] = [h.x, h.y, Math.sign(h.vx)];
      sea.mark(1000);
      for (let i = 0; i < wait; i++) sea.step(0.05);
      sea.mark(1000 + wait * 50);
      sea.moved(1, { n: 1e6, life: 0, x: x + dir * ahead, y: y + up, vx: 0, vy: 0, dir: 1, seen });
      return sea.news().some((m) => m.k === 'bitten' && m.by === -1);
    };
    expect(met(1.9, -0.2, 1000)).toBe(true);
    // It used to count from this far away.
    expect(met(1.75, 0.6, 1000)).toBe(false);
    expect(met(2.9, -0.2, 1000)).toBe(false);
    // The hunter has swum on since, but this is where the player still saw it.
    expect(met(1.1, -0.2, 1000, 6)).toBe(true);
    expect(met(1.1, -0.2, 1300, 6)).toBe(false);
  });
  it('puts out a pearl that anyone can take', () => {
    const { sea } = pair();
    for (let i = 0; i < 400 && !sea.view(0).pearls.length; i++) sea.step(0.05);
    const p = sea.view(0).pearls[0]!;
    sea.news();
    sea.moved(2, { n: 1e6, life: swimmer(sea.view(0), 2).life, x: p.x, y: p.y, vx: 0, vy: 0, dir: 1, seen: 0 });
    sea.step(0.01);
    expect(sea.news()).toContainEqual({ k: 'ate', by: 2, what: 'pearl', i: 0, turn: 0 });
    expect(sea.view(0).pearls).toEqual([]);
  });
});

describe('messages', () => {
  it('come out as they went in', () => {
    const sea = makeSea(MAP, seeded(5));
    sea.join(4);
    const view = sea.view(1234);
    const text = writeToPlayer(view);
    const back = readToPlayer(text) as View;
    expect(back.t).toBe(1234);
    expect(back.prey.length).toBe(PREY_SIZES.length);
    expect(back.swimmers[0]!.x).toBeCloseTo(view.swimmers[0]!.x, 1);
    const me = { k: 'me', n: 3, life: 1, x: 1.25, y: -2.5, vx: 0.5, vy: 0, dir: -1, seen: 0 } as const;
    expect(readToHost(writeToHost(me))).toEqual(me);
    const room: ToPlayer = { k: 'room', next: MAP.id, you: 0, phase: 'lobby', map: MAP.id, mode: 'hunger', players: [{ id: 0, name: 'Coral', fish: 'skipper', color: 6, mic: true, full: true, coop: 0 }], round: 0, result: [], end: null };
    expect(readToPlayer(writeToPlayer(room))).toEqual(room);
  });
  it('are dropped when anything in them is wrong', () => {
    const bad = [undefined, 5, '', '{', 'null', '[]', '{"k":"me"}', '{"k":"me","m":[1,2,3]}', '{"k":"me","m":[0,0,1e8,0,0,0,1]}', '{"k":"me","m":[0,0,null,0,0,0,1]}', '{"k":"bite","what":"all","i":0,"turn":0}', '{"k":"bite","what":"prey","i":-1,"turn":0}', '{"k":"hello","v":1,"name":"A","fish":"shark"}', '{"k":"fish","fish":"__proto__"}', `{"k":"hello","v":1,"fish":"ribbonfin","name":"${'x'.repeat(500)}"}`];
    for (const m of bad) expect(readToHost(m), String(m)).toBeUndefined();
    const sea = '{"k":"sea","t":1,"l":1,"s":[],"o":null,"f":[],"a":[],"g":null,"h":[],"p":[],"b":[],"c":null,"e":null,"w":null}';
    expect(readToPlayer(sea)).toBeTruthy();
    for (const m of [sea.replace('"f":[]', '"f":[[1]]'), sea.replace('"f":[]', '"f":null'), sea.replace('"o":null', '"o":3'), sea.replace('"a":[]', '"a":[[0,0,9,0,0]]'), sea.replace('"g":null', '"g":[[0,0,0]]'), sea.replace(',"g":null', ''), '{"k":"pinch","id":1}', sea.replace('"t":1', '"t":"1"'), sea.replace('"p":[]', '"p":[[0,1e9,0]]'), sea.replace('"p":[]', `"p":[${Array(9).fill('[0,0,0]')}]`), sea.replace('"b":[]', '"b":[[0,0,99]]'), sea.replace('"b":[]', '"b":null'), sea.replace('"c":null', '"c":-1'), sea.replace('"e":null', '"e":[9,5]'), sea.replace('"e":null', '"e":[0,999]'), sea.replace(',"e":null', ''), '{"k":"boost","id":1,"boost":"hook","x":0,"y":0}', '{"k":"zap","by":1,"boost":"speed","x":0,"y":0,"hit":[]}', '{"k":"zap","by":1,"boost":"freeze","x":0,"y":0,"hit":["a"]}', '{"k":"nip","id":1,"by":2}', sea.replace('"s":[]', `"s":[${Array(7).fill('[0,0,0,0,0,1,0,0,0,1,0,0,0]')}]`), '{"k":"room","you":0,"phase":"play","map":"nowhere","mode":"feast","players":[],"round":0,"result":[]}', `{"k":"room","you":0,"phase":"play","map":"${MAP.id}","mode":"feast","players":[{"id":0,"name":"<img>","fish":"ribbonfin","color":0}],"round":0,"result":[]}`]) expect(readToPlayer(m), m).toBeUndefined();
  });
});

describe('smooth swimming', () => {
  it('goes between two spots, then on for a moment, then stops', () => {
    const track = makeTrack();
    expect(track.at(0)).toBeUndefined();
    track.push(100, { x: 0, y: 0, vx: 10, vy: 0 });
    track.push(200, { x: 1, y: 0, vx: 10, vy: 0 });
    track.push(150, { x: 99, y: 0, vx: 0, vy: 0 });
    expect(track.at(150)!.x).toBeCloseTo(0.5);
    expect(track.at(300)!.x).toBeCloseTo(2);
    expect(track.at(5000)!.x).toBeCloseTo(3.5);
  });
  it('does not slide across the map when a fish starts again elsewhere', () => {
    const track = makeTrack();
    track.push(100, { x: 0, y: 0, vx: 0, vy: 0 });
    track.push(200, { x: 20, y: 0, vx: 0, vy: 0 });
    expect(track.at(150)!.x).toBe(20);
  });
  it('is not thrown off by one late message', () => {
    const clock = makeClock();
    clock.hear(1000, 5000);
    const before = clock.show(5000);
    clock.hear(1066, 5400);
    expect(before).toBe(1000 - BEHIND);
    expect(Math.abs(clock.show(5400) - 1400 + BEHIND)).toBeLessThan(5);
  });
});

/** A player at the end of a pretend wire. */
function guest(keeper: ReturnType<typeof makeKeeper>, name = 'Coral', v = VERSION, full = false) {
  const got: ToPlayer[] = [];
  const wire: Wire = { send: (text) => void got.push(readToPlayer(text)!), close: vi.fn() };
  const line = keeper.greet(wire);
  line.hear(writeToHost({ k: 'hello', v, name, fish: 'ribbonfin', ...(full ? { full } : {}) }));
  const room = () => got.filter((m) => m.k === 'room').at(-1);
  return { ...line, got, room, wire, say: (m: Parameters<typeof writeToHost>[0]) => line.hear(writeToHost(m)) };
}
describe('a room', () => {
  it('holds six, turns the seventh away, and has space again when one leaves', () => {
    vi.useFakeTimers();
    const keeper = makeKeeper();
    const all = Array.from({ length: MAX_PLAYERS }, () => guest(keeper));
    expect(new Set(all[0]!.room()!.players.map((p) => p.name)).size).toBe(MAX_PLAYERS);
    const late = guest(keeper);
    expect(late.got).toEqual([{ k: 'bye', why: 'full' }]);
    vi.runAllTimers();
    expect(late.wire.close).toHaveBeenCalled();
    all[3]!.gone();
    expect(keeper.count).toBe(5);
    expect(guest(keeper).room()!.players.length).toBe(6);
    vi.useRealTimers();
  });
  it('gives everybody a colour of their own, by chance unless they ask, and never a taken one', () => {
    const keeper = makeKeeper(MAP.id, seeded(3));
    const all = Array.from({ length: MAX_PLAYERS }, () => guest(keeper));
    const colors = () => all[0]!.room()!.players.map((p) => p.color);
    expect(new Set(colors()).size).toBe(MAX_PLAYERS);
    expect(colors()).not.toEqual([0, 1, 2, 3, 4, 5]);
    const free = PAINTS.findIndex((_, i) => !colors().includes(i));
    const old = colors()[1]!;
    all[1]!.say({ k: 'color', color: free });
    expect(colors()[1]).toBe(free);
    all[2]!.say({ k: 'color', color: free });
    expect(colors().filter((c) => c === free).length).toBe(1);
    expect(freePaint(old, colors(), () => 0)).toBe(old);
    expect(freePaint(free, colors(), () => 0.999)).not.toBe(free);
    keeper.start();
    all[1]!.say({ k: 'color', color: old });
    expect(colors()[1]).toBe(free);
    for (const color of [-1, PAINTS.length, 1.5, '1']) expect(readToHost(JSON.stringify({ k: 'color', color }))).toBeUndefined();
  });
  it('opens the big maps while anybody in the room has the full game', () => {
    const big = MAPS.find((m) => m.paid)!;
    const keeper = makeKeeper();
    const a = guest(keeper);
    keeper.goTo(big.id);
    expect(a.room()!.map).toBe(FIRST_MAP.id);
    const owner = guest(keeper, 'Ben', VERSION, true);
    expect(a.room()!.players.map((p) => p.full)).toEqual([false, true]);
    keeper.goTo(big.id);
    expect(a.room()!.map).toBe(big.id);
    keeper.goTo('nowhere');
    keeper.start();
    keeper.goTo(FIRST_MAP.id);
    // The round goes on where it is; after it the room has only the small maps again.
    owner.gone();
    expect(a.room()).toMatchObject({ phase: 'play', map: big.id });
    keeper.tick(0);
    keeper.hurry(0.01);
    keeper.tick(100);
    expect(a.room()).toMatchObject({ phase: 'end', map: big.id });
    keeper.start();
    expect(a.room()).toMatchObject({ phase: 'play', map: FIRST_MAP.id });
  });
  it('does not mix different versions of the game', () => {
    expect(guest(makeKeeper(), 'A', VERSION + 1).got).toEqual([{ k: 'bye', why: 'version' }]);
  });
  it('plays a round to its end, with a friend who comes late and one who leaves', () => {
    const keeper = makeKeeper(MAP.id, seeded(9));
    const [a, b] = [guest(keeper, 'Ana'), guest(keeper, 'Ben')];
    keeper.start();
    expect(a.room()!.phase).toBe('play');
    let now = 0;
    const run = (s: number): void => {
      for (let i = 0; i < s * 30; i++) keeper.tick((now += 1000 / 30));
    };
    run(5);
    const late = guest(keeper, 'Cy');
    expect(late.room()!.phase).toBe('play');
    run(1);
    const sea = late.got.filter((m) => m.k === 'sea').at(-1)!;
    expect(sea.swimmers.length).toBe(3);
    expect(late.got.some((m) => m.k === 'bitten' && m.id === late.room()!.you)).toBe(true);
    b.say({ k: 'bye' });
    run(ROUND);
    expect(a.room()!.phase).toBe('end');
    expect(a.room()!.result.map((r) => r.name).sort()).toEqual(['Ana', 'Cy']);
    keeper.start();
    expect(a.room()).toMatchObject({ phase: 'play', round: 2 });
  });
  it('keeps the place of somebody in a level of their own, and plays without them until they come back', () => {
    const keeper = makeKeeper(MAP.id, seeded(5));
    const [a, b, c] = [guest(keeper, 'Ana'), guest(keeper, 'Ben'), guest(keeper, 'Cy')];
    const seas = (g: typeof a) => g.got.filter((m) => m.k === 'sea');
    let now = 0;
    const run = (s: number): void => {
      for (let i = 0; i < s * 30; i++) keeper.tick((now += 1000 / 30));
    };
    c.say({ k: 'away', on: true });
    expect(a.room()!.players.map((p) => p.away === true)).toEqual([false, false, true]);
    keeper.start();
    run(1);
    expect(seas(a).at(-1)!.swimmers.length).toBe(2);
    expect(seas(c).length).toBe(0);
    c.say({ k: 'away', on: false });
    run(1);
    expect(seas(c).at(-1)!.swimmers.length).toBe(3);
    b.say({ k: 'away', on: true });
    run(1);
    expect(seas(a).at(-1)!.swimmers.length).toBe(2);
    expect(b.room()!.players.length).toBe(3);
    expect(readToHost('{"k":"away","on":1}')).toBeUndefined();
  });
  it('goes on when the host leaves the round, and ends when nobody is left in it', () => {
    const keeper = makeKeeper();
    const [a, b] = [guest(keeper, 'Ana'), guest(keeper, 'Ben')];
    keeper.start();
    a.say({ k: 'away', on: true });
    expect(b.room()).toMatchObject({ phase: 'play', round: 1 });
    b.say({ k: 'away', on: true });
    expect(b.room()).toMatchObject({ phase: 'lobby', result: [] });
    expect(b.room()!.players.length).toBe(2);
  });
  it('does not start a level for a team when only one is there', () => {
    const keeper = makeKeeper();
    const [a, b] = [guest(keeper, 'Ana'), guest(keeper, 'Ben')];
    keeper.choose('together');
    b.say({ k: 'away', on: true });
    keeper.start();
    expect(a.room()!.phase).toBe('lobby');
    b.say({ k: 'away', on: false });
    keeper.start();
    expect(a.room()!.phase).toBe('play');
  });
  it('is not confused by news from the last round that comes late', () => {
    const keeper = makeKeeper(MAP.id, seeded(4));
    const a = guest(keeper);
    keeper.start();
    const life = () => a.got.filter((m) => m.k === 'bitten').at(-1)!.life;
    keeper.tick(0);
    keeper.tick(40);
    const old = life();
    keeper.tick(1000);
    a.say({ k: 'me', n: 4800, life: old, x: 5, y: 4, vx: 0, vy: 0, dir: 1, seen: 0 });
    // The round ends and starts again; one message is still on its way.
    keeper.hurry(0.01);
    keeper.tick(1100);
    keeper.start();
    a.say({ k: 'me', n: 4801, life: old, x: 5, y: 4, vx: 0, vy: 0, dir: 1, seen: 0 });
    keeper.tick(1200);
    expect(life()).not.toBe(old);
    a.say({ k: 'me', n: 0, life: life(), x: -9, y: 4, vx: 0, vy: 0, dir: 1, seen: 0 });
    keeper.tick(1300);
    expect(a.got.filter((m) => m.k === 'sea').at(-1)!.swimmers[0]!.x).toBe(-9);
  });
  it('sends news about thirty times a second, half of the small fish in each, and ignores a player who floods it', () => {
    const keeper = makeKeeper();
    const a = guest(keeper);
    keeper.start();
    for (let i = 0; i < 300; i++) keeper.tick(i * (1000 / 30));
    const seas = a.got.filter((m) => m.k === 'sea').length;
    expect(seas).toBeGreaterThan(270);
    const [one, two] = a.got.filter((m) => m.k === 'sea').slice(0, 2);
    expect([one!.half, two!.half]).toEqual([0, 1]);
    expect(one!.prey.length + two!.prey.length).toBe(PREY_SIZES.length);
    expect(one!.flyers!.length).toBeGreaterThan(3);
    expect(two!.crabs!.length).toBe(MAP.crabs!.length);
    for (let i = 0; i < 500; i++) a.say({ k: 'fish', fish: 'ribbonfin' });
    a.say({ k: 'bye' });
    expect(keeper.count).toBe(1);
  });
  it('says goodbye when the host closes it', () => {
    vi.useFakeTimers();
    const keeper = makeKeeper();
    const a = guest(keeper);
    keeper.close();
    vi.runAllTimers();
    expect(a.got.at(-1)).toEqual({ k: 'bye', why: 'left' });
    expect(a.wire.close).toHaveBeenCalled();
    vi.useRealTimers();
  });
});

describe('the paints', () => {
  const light = (c: string): number => toHsl(parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5), 16))[2];
  it('are all different, with a deep blue among them', () => {
    expect(new Set(PAINTS.map((p) => p.color)).size).toBe(PAINTS.length);
    expect(new Set(PAINTS.map((p) => p.name)).size).toBe(PAINTS.length);
    expect(light(PAINTS.find((p) => p.name === 'Blue')!.color)).toBeLessThan(0.45);
  });
  it('give names and dots a shade light enough to read', () => {
    PAINTS.forEach((_, i) => expect(light(paintOf(i))).toBeGreaterThan(0.45));
  });
});
