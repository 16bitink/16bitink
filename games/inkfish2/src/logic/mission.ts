import { biomeOf, type BiomeName } from '../engine/biomes';
import type { LevelDef } from '../levels/types';

/** Things a level asks you to find, each with a picture in `src/art/finds`. The look differs from sea to sea. */
export type FindKind = 'prey' | 'fry' | 'coral' | 'crystal' | 'marked' | 'flower' | 'ray' | 'spring' | 'golden' | 'giant' | 'knot' | 'icicle' | 'relic' | 'crack' | 'plate';
export type FindPic = `${FindKind}-${BiomeName}`;
export interface MissionPart { readonly pic: FindPic; readonly text: string }

/** The job of a level in pictures. Growing is part of every job until you are full size. */
export function missionOf(level: LevelDef, full: boolean): readonly MissionPart[] {
  const biome = level.biome ?? 'reef';
  const reef = biome === 'reef';
  const { giant: { name: giant }, flower, flyer } = biomeOf(biome);
  const part = (kind: FindKind, text: string): MissionPart => ({ pic: `${kind}-${biome}`, text });
  const grow = full ? [] : [part('prey', `Eat small fish and grow to size ${level.full}`)];
  const g = level.goal;
  switch (g.kind) {
    case 'grow': return grow;
    case 'fry': return [part('fry', g.frozen ? `Dash to free ${g.at.length} little ones from the ice` : `Find ${g.at.length} little ones`), part('coral', 'Bring them to the glowing coral'), ...grow];
    case 'crystals': return [part('crystal', `Break ${level.crystals.length} crystals`), ...grow];
    case 'hunt': return level.icicles ? [part('icicle', 'Lure them under the icicles'), part('marked', 'Eat the marked fish while they are frozen'), ...grow] : [part('marked', 'Eat the marked fish'), ...grow];
    case 'lanterns': return [part('flower', `Touch ${g.at.length} sleeping ${flower.name}`), ...grow];
    case 'relics': return [part('crack', 'Dash through cracked walls'), part('relic', `Find ${g.at.length} golden treasures`), ...grow];
    case 'rays': return [part('ray', `Leap up and catch ${g.count} ${flyer.many}`), part('spring', 'A bubble spring throws you even higher'), ...grow];
    case 'cave': return [part('golden', 'Break the golden crystal and swim in'), ...grow];
    case 'escape': return [part('giant', `Get away from the ${giant}`), part('golden', 'Break the golden crystal and hide'), ...grow];
    case 'giant':
      if (biome === 'city') return [part('plate', 'Touch a plate to loosen a stone block'), part('giant', `Lead the ${giant} under it, ${g.hits} times`), ...grow];
      if (biome === 'ice') return [part('icicle', `Make the ${giant} charge under the icicles`), part('giant', `Dash into it while it is frozen, ${g.hits} times`), ...grow];
      return [part('giant', reef ? 'Let the giant charge at you' : `Let the ${giant} strike at you`), reef ? part('crystal', `Make it ram ${g.hits} crystals`) : part('knot', `Make it bite ${g.hits} of its own root knots`), ...grow];
  }
}

/** A fish that still grows and gets nowhere for this long gets the arrow. At full size it is always there. */
export const STUCK_AFTER = 20;
