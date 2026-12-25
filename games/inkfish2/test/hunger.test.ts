import { describe, expect, it } from 'vitest';
import { apart, bodyOf, JAWS } from '../src/logic/bodies';
import { lean } from '../src/party/crowd';
import { makeKeeper } from '../src/party/keeper';
import { MAPS } from '../src/party/maps';
import { readToHost, readToPlayer, writeToHost, writeToPlayer, type ToPlayer } from '../src/party/messages';
import { canBite, CLOSES_BY, CLOSES_FROM, FREEZES, fromBehind, modeOf, warmAt } from '../src/party/modes';
import { GROW_AT, HUNTER_SIZE, partySize, ROUND, SAFE, VERSION } from '../src/party/rules';
import { makeSea, preySizes, type Sea } from '../src/party/sea';

const MAP = MAPS[0]!;
const PREY_SIZES = preySizes(MAP.size);
const hunger = modeOf('hunger');
const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const swimmer = (sea: Sea, id: number) => sea.view(0).swimmers.find((s) => s.id === id)!;

/** A sea where the test decides where everybody is. */
function games(ids: readonly number[], mode: 'hunger' | 'feast' = 'hunger') {
  const sea = makeSea(MAP, seeded(11), 0, modeOf(mode));
  const spots = new Map(ids.map((id, i) => [id, { x: -4 + i * 3, y: 4.4, dir: 1 }]));
  let n = 0;
  for (const id of ids) sea.join(id);
  const stay = (): void => {
    for (const [id, s] of spots) sea.moved(id, { n: n++, life: swimmer(sea, id)?.life ?? 0, ...s, vx: 0, vy: 0, seen: 0 });
  };
  const run = (seconds: number): void => {
    for (let i = 0; i < seconds * 20; i++) {
      stay();
      sea.step(0.05);
    }
    stay();
  };
  const put = (id: number, x: number, y: number, dir: number): void => {
    spots.set(id, { x, y, dir });
    stay();
  };
  const give = (id: number, points: number): void => void ((swimmer(sea, id) as { points: number }).points = points);
  const bite = (a: number, b: number): boolean => {
    sea.news();
    sea.claim(a, 'friend', b, swimmer(sea, b).life);
    return sea.news().some((m) => m.k === 'bitten' && m.id === b && m.by === a);
  };
  run(SAFE + 0.1);
  return { sea, run, put, give, bite, spots };
}

describe('who eats whom in the Hunger Games', () => {
  const at = (x: number, dir: number, size = 1) => ({ x, dir, size });
  it('bigger eats smaller from any side', () => {
    for (const dir of [1, -1]) expect(canBite(hunger, at(0, 1, 1), at(1, dir, 0.76))).toBe(true);
    expect(canBite(hunger, at(0, 1, 0.76), at(1, 1, 1))).toBe(false);
  });
  it('the same size only from behind', () => {
    expect(canBite(hunger, at(0, 1), at(2, 1))).toBe(true);
    expect(canBite(hunger, at(0, -1), at(-2, -1))).toBe(true);
    // Face to face, back to back, and from in front.
    expect(canBite(hunger, at(0, 1), at(2, -1))).toBe(false);
    expect(canBite(hunger, at(0, -1), at(2, 1))).toBe(false);
    expect(canBite(hunger, at(2, 1), at(0, 1))).toBe(false);
    expect(canBite(modeOf('feast'), at(0, 1), at(2, 1))).toBe(false);
  });
  it('never lets two fish have each other from behind at once', () => {
    for (let x = -3; x <= 3; x += 0.25) for (const a of [1, -1]) for (const b of [1, -1]) expect(fromBehind(at(0, a), at(x, b)) && fromBehind(at(x, b), at(0, a))).toBe(false);
  });
});

describe('a round of Hunger Games', () => {
  it('lets the one behind bite, and the host has the last word', () => {
    const { bite, sea } = games([1, 2]);
    expect(bite(2, 1)).toBe(false);
    expect(bite(1, 2)).toBe(true);
    expect(swimmer(sea, 2)).toMatchObject({ lives: 2, safe: true });
    expect(swimmer(sea, 1).points).toBe(hunger.worth);
  });
  it('forgives a bite at a fish that turned round a moment ago, not one that turned long ago', () => {
    const { bite, put, run } = games([1, 2]);
    put(2, -1, 4.4, -1);
    run(0.1);
    put(1, -4, 4.4, 1);
    const { bite: other, put: turn, run: wait } = games([1, 2]);
    turn(2, -1, 4.4, -1);
    wait(1.5);
    expect(other(1, 2)).toBe(false);
    expect(bite(1, 2)).toBe(true);
  });
  it('puts you out after three bites and ends when one fish is left', () => {
    const { sea, run, give, bite } = games([1, 2, 3]);
    give(1, GROW_AT[4]);
    for (let i = 0; i < 3; i++) {
      expect(swimmer(sea, 2).lives).toBe(3 - i);
      expect(bite(1, 2)).toBe(true);
      run(SAFE + 0.1);
    }
    expect(swimmer(sea, 2).lives).toBe(0);
    expect(bite(1, 2)).toBe(false);
    expect(sea.left).toBeGreaterThan(100);
    // Out is out: it eats nothing any more.
    const f = sea.view(0).prey[0]!;
    const had = swimmer(sea, 2).points;
    sea.claim(2, 'prey', 0, f.turn);
    expect(swimmer(sea, 2).points).toBe(had);
    for (let i = 0; i < 3; i++) {
      expect(bite(1, 3)).toBe(true);
      run(SAFE + 0.1);
    }
    expect(sea.left).toBe(0);
    expect(sea.scores().map(({ id, place }) => [id, place])).toEqual([[1, 1], [3, 2], [2, 3]]);
  });
  it('hunters cost a size, never a life', () => {
    const { sea, put, run, give } = games([1, 2]);
    give(1, GROW_AT[2]);
    let bitten = false;
    for (let i = 0; i < 400 && !bitten; i++) {
      const h = sea.view(0).hunters[0]!;
      put(1, h.x + 2.4 * Math.sign(h.vx || 1), h.y, 1);
      sea.mark(0);
      run(0.05);
      bitten = sea.news().some((m) => m.k === 'bitten' && m.id === 1 && m.by === -1);
    }
    expect(bitten).toBe(true);
    expect(swimmer(sea, 1)).toMatchObject({ lives: 3, points: GROW_AT[1] });
  });
  it('ends when the others leave', () => {
    const { sea, run } = games([1, 2]);
    sea.leave(2);
    run(4);
    expect(sea.left).toBe(0);
    expect(sea.scores()).toMatchObject([{ id: 1, place: 1 }]);
  });
  it('a player who comes late watches, one who comes early plays', () => {
    const { sea, run } = games([1, 2]);
    sea.join(3);
    expect(swimmer(sea, 3).lives).toBe(3);
    run(40);
    sea.join(4);
    expect(swimmer(sea, 4).lives).toBe(0);
  });
  it('does not wait for somebody who walked away', () => {
    const { sea, run, spots } = games([1, 2]);
    spots.delete(2);
    run(20);
    expect(swimmer(sea, 2).lives).toBe(0);
    expect(sea.left).toBe(0);
  });
  it('waits longer for somebody whose pictures still load', () => {
    const { sea, run, spots } = games([1, 2]);
    sea.join(3);
    run(30);
    expect(swimmer(sea, 3).lives).toBe(3);
    run(20);
    expect(swimmer(sea, 3).lives).toBe(0);
    expect(spots.size).toBe(2);
  });
  it('ends when nobody swims any more, also for one alone, and gives a full last look', () => {
    const alone = games([1]);
    alone.run(1);
    alone.spots.delete(1);
    alone.run(22);
    expect(alone.sea.left).toBe(0);
    const { sea, run } = games([1, 2]);
    sea.leave(2);
    run(2);
    sea.join(3);
    run(1);
    sea.leave(3);
    run(2);
    expect(sea.left).toBeGreaterThan(0);
    run(1);
    expect(sea.left).toBe(0);
  });
  it('closes in: cold water costs lives, food and homes stay where it is warm', () => {
    expect(warmAt(hunger, MAP, CLOSES_FROM - 1)).toBeNull();
    expect(warmAt(modeOf('feast'), MAP, 200)).toBeNull();
    const { sea, run, put } = games([1, 2]);
    put(1, 0, 4.4, 1);
    put(2, 26, 2.5, 1);
    run(CLOSES_BY);
    const warm = sea.view(0).warm!;
    expect(warm).toBeCloseTo(11);
    expect(swimmer(sea, 2).lives).toBe(0);
    expect(swimmer(sea, 1).lives).toBe(3);
    expect(sea.view(0).prey.filter((f) => Math.abs(f.x) < warm + 3).length).toBeGreaterThan(PREY_SIZES.length * 0.7);
  });
  it('warns first: a short swim through the cold costs nothing', () => {
    const { sea, run, put } = games([1, 2]);
    put(1, 0, 4.4, 1);
    put(2, 3, 4.4, 1);
    run(CLOSES_BY);
    put(2, 20, 4.4, 1);
    run(FREEZES - 1);
    put(2, 3, 4.4, 1);
    run(3);
    expect(swimmer(sea, 2).lives).toBe(3);
  });
  it('is won on lives, then size, when time runs out', () => {
    const { sea, run, give, put } = games([1, 2, 3]);
    [1, 2, 3].forEach((id) => put(id, -3 + id * 2.8 - 2.8, 4.4, 1));
    give(2, 30);
    run(ROUND);
    expect(sea.left).toBe(0);
    expect(sea.scores()[0]).toMatchObject({ id: 2, place: 1 });
    expect(sea.scores().slice(1).map((s) => s.place)).toEqual([2, 2]);
  });
});

describe('fish in the shared sea', () => {
  it('do not swim through each other or into the rock', () => {
    const { sea, run, put } = games([1, 2], 'feast');
    let worst = 9;
    let inside = 0;
    let frames = 0;
    for (let i = 0; i < 1200; i++) {
      const t = i / 20;
      put(1, Math.cos(t * 0.5) * 20, 3 + Math.sin(t) * 2, 1);
      run(0.05);
      const { prey, hunters } = sea.view(0);
      for (const h of hunters) if (!h.away) for (const at of [1.6, 0, -1.4]) worst = Math.min(worst, sea.field.solid(h.x + (h as unknown as { dir: number }).dir * at * HUNTER_SIZE * Math.cos(lean(h)), h.y + Math.sin(lean(h)) * at * HUNTER_SIZE));
      const all = [...prey.map((f, k) => bodyOf(f, f.vx, lean(f), PREY_SIZES[k]!)), ...hunters.filter((h) => !h.away).map((h) => bodyOf(h, h.vx, lean(h), HUNTER_SIZE, JAWS))];
      for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) {
        frames++;
        const by = apart(all[a]!, all[b]!);
        if (by && Math.hypot(by.x, by.y) > (all[a]!.size + all[b]!.size) * 0.3) inside++;
      }
    }
    expect(worst).toBeGreaterThan(0);
    expect(inside / frames).toBeLessThan(0.001);
  });
});

describe('the room and the mode', () => {
  const guest = (keeper: ReturnType<typeof makeKeeper>, name: string) => {
    const got: ToPlayer[] = [];
    const line = keeper.greet({ send: (text) => void got.push(readToPlayer(text)!), close: () => undefined });
    line.hear(writeToHost({ k: 'hello', v: VERSION, name, fish: 'ribbonfin' }));
    return { got, room: () => got.filter((m) => m.k === 'room').at(-1)! };
  };
  it('everybody hears which mode the host picked, and it stays during a round', () => {
    const keeper = makeKeeper(MAP.id, seeded(2));
    const a = guest(keeper, 'Ana');
    guest(keeper, 'Ben');
    expect(a.room().mode).toBe('hunger'); // a new room starts with it
    keeper.choose('feast');
    expect(a.room().mode).toBe('feast');
    keeper.choose('hunger');
    expect(a.room().mode).toBe('hunger');
    keeper.start();
    keeper.choose('feast');
    expect(a.room()).toMatchObject({ mode: 'hunger', phase: 'play' });
    for (let t = 0; t < 1000 * (ROUND + 5) && a.room().phase === 'play'; t += 33) keeper.tick(t);
    expect(a.room().result.length).toBe(2);
    expect(a.got.every(Boolean)).toBe(true);
    expect(a.room().result[0]!.place).toBe(1);
  });
  describe('leaving and coming back in a round', () => {
    const enter = (keeper: ReturnType<typeof makeKeeper>, name: string, who?: string) => {
      const got: ToPlayer[] = [];
      const line = keeper.greet({ send: (text) => void got.push(readToPlayer(text)!), close: () => undefined });
      line.hear(writeToHost({ k: 'hello', v: VERSION, name, fish: 'ribbonfin', ...(who ? { who } : {}) }));
      const you = (): number => got.filter((m) => m.k === 'room').at(-1)!.you;
      const lives = (): number | undefined => got.filter((m) => m.k === 'sea').at(-1)?.swimmers.find((s) => s.id === you())?.lives;
      return { line, lives };
    };
    /** Three play, and Ana has bitten Ben from behind once. */
    const played = () => {
      const keeper = makeKeeper(MAP.id, seeded(2));
      const [ana, ben, cat] = [enter(keeper, 'Ana', 'device-of-ana'), enter(keeper, 'Ben', 'device-of-ben'), enter(keeper, 'Cat')];
      keeper.start();
      let now = 0;
      let n = 0;
      let still = true;
      const run = (seconds: number): void => {
        for (const end = now + seconds * 1000; now < end; now += 33) {
          if (still) [ana, ben, cat].forEach((p, i) => p.line.hear(writeToHost({ k: 'me', n: n++, life: 1000, x: [-1, 0, 8][i]!, y: 4.4, vx: 0, vy: 0, dir: 1, seen: 0 })));
          keeper.tick(now);
        }
      };
      run(SAFE + 0.5);
      expect(ben.lives()).toBe(3);
      ana.line.hear(writeToHost({ k: 'bite', what: 'friend', i: 1, turn: 1000 }));
      still = false;
      run(0.2);
      expect(ben.lives()).toBe(2);
      return { keeper, ana, ben, run };
    };
    it('gives no new lives', () => {
      const { keeper, ben, run } = played();
      ben.line.gone();
      const back = enter(keeper, 'Ben', 'device-of-ben');
      run(0.2);
      expect(back.lives()).toBe(2);
      back.line.gone();
      const again = enter(keeper, 'Another name', 'device-of-ben');
      run(0.2);
      expect(again.lives()).toBe(2);
    });
    it('is forgotten in the next round', () => {
      const { keeper, ben, run } = played();
      ben.line.gone();
      const back = enter(keeper, 'Ben', 'device-of-ben');
      keeper.hurry(0);
      run(0.2);
      expect(keeper.phase).toBe('end');
      keeper.start();
      run(0.2);
      expect(back.lives()).toBe(3);
    });
    it('a second window of the same browser is another player', () => {
      const { keeper, run } = played();
      const window = enter(keeper, 'Ben', 'device-of-ben');
      run(0.2);
      expect(window.lives()).toBe(3);
    });
    it('somebody new gets all lives', () => {
      const { keeper, ben, run } = played();
      ben.line.gone();
      const dan = enter(keeper, 'Ben', 'device-of-dan');
      run(0.2);
      expect(dan.lives()).toBe(3);
    });
    it('reads only a short plain name for the device', () => {
      const hello = { k: 'hello', v: VERSION, name: 'Ana', fish: 'ribbonfin' };
      expect(readToHost(JSON.stringify({ ...hello, who: 'device-of-ana' }))).toMatchObject({ who: 'device-of-ana' });
      for (const who of ['', 'short', 'x'.repeat(65), 'no spaces here', 5, null, {}]) expect(readToHost(JSON.stringify({ ...hello, who }))).not.toHaveProperty('who');
    });
  });
  it('checks what it is told', () => {
    const sea = makeSea(MAP, seeded(5), 0, hunger);
    sea.join(1);
    const view = sea.view(5);
    expect(readToPlayer(writeToPlayer({ ...view, warm: 12.5 }))).toMatchObject({ warm: 12.5, swimmers: [{ lives: 3 }] });
    const text = writeToPlayer(view);
    expect(readToPlayer(text.replace('"w":null', '"w":-4'))).toBeUndefined();
    expect(readToPlayer(text.replace('"w":null', '"w":"x"'))).toBeUndefined();
    const room = '{"k":"room","you":0,"phase":"lobby","map":"p-coral-bowl","mode":"hunger","players":[],"round":0,"result":[]}';
    expect(readToPlayer(room)).toBeTruthy();
    expect(readToPlayer(room.replace('hunger', '__proto__'))).toBeUndefined();
  });
  it('starts every fish small', () => expect(partySize(0)).toBeLessThan(HUNTER_SIZE));
});
