import { describe, expect, it } from 'vitest';
import { INKCELL_PAID_LEVELS } from '../content/paid';
import { ALL_UNLOCKED, BODY_SIZE, partSpan, roomUsed, SPECK, stats, tierSpec, validate, type CellDesign } from '../src/design';
import { hitAreas } from '../src/design/geometry';
import { validateLevel, type LevelDef } from '../src/level';
import { clearedGives, mergeSave, newSave, parseSave, recordRing, replayRewards, serializeSave } from '../src/app/save';
import { openEditor, setBodySize } from '../src/ui/editor/model';
import { defeat } from '../src/sim/boss';
import { takeRing } from '../src/sim/combat';
import { goalDone } from '../src/sim/goal';
import { chapterStart } from '../src/sim/presets';
import { createSim } from '../src/sim/sim';
import type { World } from '../src/sim/state';

const at = (n: number): LevelDef => INKCELL_PAID_LEVELS.find((l) => l.number === n) as LevelDef;
/** Two tier III filter mouths 0.8 rad apart: they overlap at size I (spans 0.44 + 0.44) but fit at size II. */
const TIGHT: CellDesign = { ...SPECK, parts: [{ kind: 'filter', tier: 3, angle: -0.4 }, { kind: 'filter', tier: 3, angle: 0.4 }] };

describe('body size: footprints', () => {
  it('membrane and shell footprints shrink ×0.8 per size, eyespots do not', () => {
    expect(partSpan('jaws', 3, 2)).toBeCloseTo(tierSpec('jaws', 3).span * 0.8);
    expect(partSpan('plates', 2, 3)).toBeCloseTo(tierSpec('plates', 2).span * 0.64);
    expect(partSpan('eyespot', 3, 3)).toBe(tierSpec('eyespot', 3).span);
  });

  it('a bigger body only frees room: a mouth keeps its full bite arc and reach (L24 drains broke when it shrank)', () => {
    const big = { ...TIGHT, size: 3 as const };
    const [a1] = hitAreas({ ...TIGHT, parts: [TIGHT.parts[0]!] });
    const [a3] = hitAreas({ ...big, parts: [TIGHT.parts[0]!] });
    expect(a1!.shape.kind === 'arc' && a3!.shape.kind === 'arc').toBe(true);
    if (a1!.shape.kind === 'arc' && a3!.shape.kind === 'arc') {
      expect(a3!.shape.span).toBeCloseTo(a1!.shape.span);
      expect(a3!.shape.outer).toBe(a1!.shape.outer);
    }
  });

  it('room used falls with size', () => {
    const d = chapterStart(5);
    const r1 = roomUsed({ ...d, size: 1 });
    expect(roomUsed({ ...d, size: 2 })).toBeCloseTo(r1 * 0.8);
    expect(roomUsed({ ...d, size: 3 })).toBeCloseTo(r1 * 0.64);
  });
});

describe('body size: validate', () => {
  it('a tight layout fails at size I and fits at size II', () => {
    expect(validate(TIGHT, ALL_UNLOCKED).ok).toBe(false);
    const r = validate({ ...TIGHT, size: 2 }, ALL_UNLOCKED);
    expect(r.ok && r.design.size).toBe(2);
  });

  it('accepts a size only up to the unlocked one; rejects nonsense; drops size 1', () => {
    expect(validate({ ...SPECK, size: 3 }, ALL_UNLOCKED, { bodySize: 2 })).toMatchObject({ ok: false });
    expect(validate({ ...SPECK, size: 2 }, ALL_UNLOCKED, { bodySize: 2 }).ok).toBe(true);
    expect(validate({ ...SPECK, size: 4 }, ALL_UNLOCKED).ok).toBe(false);
    const one = validate({ ...SPECK, size: 1 }, ALL_UNLOCKED);
    expect(one.ok && 'size' in one.design).toBe(false);
  });
});

describe('body size: stats', () => {
  it('each size adds a heart and turns and swims slower', () => {
    const s1 = stats(CH(1));
    const s3 = stats(CH(3));
    expect(s3.hearts).toBe(s1.hearts + 2 * BODY_SIZE.hearts);
    expect(s3.topSpeed).toBeCloseTo(s1.topSpeed * BODY_SIZE.speed ** 2);
    expect(s3.turnRate).toBeCloseTo(s1.turnRate * BODY_SIZE.turn ** 2);
    expect(s3.room).toBeLessThan(s1.room);
  });
});
function CH(size: 1 | 2 | 3): CellDesign {
  return { ...chapterStart(3), size };
}

describe('body size: editor', () => {
  it('sizes up when unlocked, says who drops a locked size', () => {
    const s = openEditor(SPECK, 0, ALL_UNLOCKED, { bodySize: 2 });
    const up = setBodySize(s, 2);
    expect(up.ok && up.state.design.size).toBe(2);
    expect(setBodySize(s, 3)).toEqual({ ok: false, reason: 'Beat Mossy for size III' });
  });

  it('downsizing is refused while the parts would not fit, naming a part to remove', () => {
    const s = openEditor({ ...TIGHT, size: 2 }, 0, ALL_UNLOCKED, { bodySize: 3 });
    const down = setBodySize(s, 1);
    expect(down.ok).toBe(false);
    if (!down.ok) expect(down.reason).toBe('No room at size I: remove the Filter mouth');
  });
});

describe('body size: save', () => {
  it('starts at I, rises with the ring, merges to the larger', () => {
    const s = newSave();
    expect(s.bodySize).toBe(1);
    const two = recordRing(s, 'body', 2);
    expect(two.bodySize).toBe(2);
    expect(recordRing(two, 'body', 1).bodySize).toBe(2);
    expect(mergeSave(s, recordRing(s, 'body', 3)).bodySize).toBe(3);
    expect(parseSave(serializeSave(two)).save.bodySize).toBe(2);
  });

  it('a save that cleared levels 20 and 30 before body sizes existed is owed size III', () => {
    const old = JSON.parse(serializeSave({ ...newSave(), done: [20, 30] })) as Record<string, unknown>;
    delete old.bodySize;
    const loaded = parseSave(JSON.stringify(old)).save;
    expect(loaded.bodySize).toBe(1);
    expect(clearedGives(at(20))?.bodySize).toBe(2);
    expect(clearedGives(at(20))?.parts).toContainEqual({ kind: 'plates', tier: 3 });
    const paid = replayRewards(loaded, [20, 30].map((n) => ({ number: n, reward: clearedGives(at(n)) })));
    expect(paid.bodySize).toBe(3);
  });

  it('a saved design at a locked size falls back to the same parts at size I when they fit', () => {
    const raw = JSON.parse(serializeSave({ ...newSave(), design: { ...SPECK, size: 3 } })) as Record<string, unknown>;
    expect(parseSave(JSON.stringify(raw)).save.design.size).toBeUndefined();
  });
});

describe('body size: boss drops', () => {
  it('levels 20 and 30 validate with two drops; a body size I drop does not', () => {
    expect(validateLevel(at(20)).ok).toBe(true);
    expect(validateLevel(at(30)).ok).toBe(true);
    expect(validateLevel({ ...at(20), bossDrop: [{ part: 'body', tier: 1 }] }).ok).toBe(false);
  });

  for (const n of [20, 30]) {
    it(`level ${n}: the beaten boss drops two mutations and the level waits for both`, () => {
      const sim = createSim(at(n), chapterStart(n === 20 ? 3 : 4), 1, { unlocked: {} }) as ReturnType<typeof createSim> & { world: World };
      const w = sim.world;
      expect(w.boss).toBeTruthy();
      defeat(w, w.boss!);
      expect(w.rings.map((r) => r.def.part).sort()).toEqual(['body', n === 20 ? 'plates' : 'shock'].sort());
      const [first, second] = w.rings;
      takeRing(w, first!.def, 0, 0);
      expect(goalDone(at(n).goal, w)).toBe(false);
      takeRing(w, second!.def, 0, 0);
      expect(goalDone(at(n).goal, w)).toBe(true);
    });
  }

  it('an owned size is not dropped again', () => {
    const sim = createSim(at(20), chapterStart(3), 1, { unlocked: { body: 2 } }) as ReturnType<typeof createSim> & { world: World };
    defeat(sim.world, sim.world.boss!);
    expect(sim.world.rings.map((r) => r.def.part)).toEqual(['plates']);
  });
});

describe('body size: presets', () => {
  it('chapter 3 starts at size II, chapter 4 and on at III, and every preset fits', () => {
    expect(chapterStart(2).size ?? 1).toBe(1);
    expect(chapterStart(3).size).toBe(2);
    expect(chapterStart(4).size).toBe(3);
    expect(chapterStart(4, { roomy: true }).size).toBe(3);
    expect(chapterStart(5).size).toBe(3);
    for (const n of [2, 3, 4, 5]) expect(validate(chapterStart(n), ALL_UNLOCKED, { bodySize: chapterStart(n).size ?? 1 }).ok).toBe(true);
  });
});
