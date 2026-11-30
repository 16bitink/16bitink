/// <reference types="vite/client" />
import wTidepool from '../img/water-tidepool.png?url';
import wTidepoolNight from '../img/water-tidepool-night.png?url';
import wHotspring from '../img/water-hotspring.png?url';
import wWinterpond from '../img/water-winterpond.png?url';
import wOldlake from '../img/water-oldlake.png?url';
import dTpZoea from '../img/depth-tidepool-zoea.png?url';
import dTpNauplius from '../img/depth-tidepool-nauplius.png?url';
import dTpComb from '../img/depth-tidepool-combjelly.png?url';
import dTpDiatoms from '../img/depth-tidepool-diatoms.png?url';
import dHsTardigrade from '../img/depth-hotspring-tardigrade.png?url';
import dHsVorticella from '../img/depth-hotspring-vorticella.png?url';
import dHsSulfur from '../img/depth-hotspring-sulfur.png?url';
import dHsStentor from '../img/depth-hotspring-stentor.png?url';
import dWpEuglena from '../img/depth-winterpond-euglena.png?url';
import dWpHeliozoa from '../img/depth-winterpond-heliozoa.png?url';
import dWpHydra from '../img/depth-winterpond-hydra.png?url';
import dWpIce from '../img/depth-winterpond-ice.png?url';
import dOlCopepod from '../img/depth-oldlake-copepod.png?url';
import dOlDaphnia from '../img/depth-oldlake-daphnia.png?url';
import dOlFry from '../img/depth-oldlake-fry.png?url';
import dOlVolvox from '../img/depth-oldlake-volvox.png?url';
import zoeIdle from '../img/zoe-idle.png?url';
import zoeCharging from '../img/zoe-charging.png?url';
import zoeDizzy from '../img/zoe-dizzy.png?url';
import zoeDefeated from '../img/zoe-defeated.png?url';
import mossyWalking from '../img/mossy-walking.png?url';
import mossySlurping from '../img/mossy-slurping.png?url';
import mossyCoughing from '../img/mossy-coughing.png?url';
import mossyTun from '../img/mossy-tun.png?url';
import hydraIdle from '../img/hydra-idle.png?url';
import hydraSweeping from '../img/hydra-sweeping.png?url';
import hydraCurled from '../img/hydra-curled.png?url';
import hydraDefeated from '../img/hydra-defeated.png?url';
import daffIdle from '../img/daff-idle.png?url';
import daffSweeping from '../img/daff-sweeping.png?url';
import daffJumping from '../img/daff-jumping.png?url';
import daffDefeated from '../img/daff-defeated.png?url';

/**
 * The paid chapters' generated pictures, as URLs only: the play scene loads
 * the ones a level needs (its look and its boss) through Phaser's loader
 * before it starts, so chapter 1 players never download them.
 */
export interface LookStyle {
  /** Depth silhouettes' tint. */
  readonly tint: string;
  /** Multiplied over the water so the drop reads against the dry glass. */
  readonly glaze: string;
}

const WATER_URLS: Readonly<Record<string, string>> = {
  tidepool: wTidepool, 'tidepool-night': wTidepoolNight, hotspring: wHotspring, winterpond: wWinterpond, oldlake: wOldlake,
};
const DEPTH_URLS: Readonly<Record<string, readonly string[]>> = {
  tidepool: [dTpZoea, dTpNauplius, dTpComb, dTpDiatoms],
  hotspring: [dHsTardigrade, dHsVorticella, dHsSulfur, dHsStentor],
  winterpond: [dWpEuglena, dWpHeliozoa, dWpHydra, dWpIce],
  oldlake: [dOlCopepod, dOlDaphnia, dOlFry, dOlVolvox],
};
const STYLES: Readonly<Record<string, LookStyle>> = {
  tidepool: { tint: '#2c5f6e', glaze: '#dcefec' },
  'tidepool-night': { tint: '#0d1d36', glaze: '#c9d6ea' },
  hotspring: { tint: '#7a4a1c', glaze: '#f6e6c4' },
  winterpond: { tint: '#3d5878', glaze: '#e4eef6' },
  oldlake: { tint: '#3e5a3a', glaze: '#e2ead6' },
};

export const BOSS_POSES: Readonly<Record<string, readonly string[]>> = {
  zoe: ['idle', 'charging', 'dizzy', 'defeated'],
  mossy: ['walking', 'slurping', 'coughing', 'tun'],
  hydra: ['idle', 'sweeping', 'curled', 'defeated'],
  daff: ['idle', 'sweeping', 'jumping', 'defeated'],
};
const BOSS_URLS: Readonly<Record<string, string>> = {
  'zoe-idle': zoeIdle, 'zoe-charging': zoeCharging, 'zoe-dizzy': zoeDizzy, 'zoe-defeated': zoeDefeated,
  'mossy-walking': mossyWalking, 'mossy-slurping': mossySlurping, 'mossy-coughing': mossyCoughing, 'mossy-tun': mossyTun,
  'hydra-idle': hydraIdle, 'hydra-sweeping': hydraSweeping, 'hydra-curled': hydraCurled, 'hydra-defeated': hydraDefeated,
  'daff-idle': daffIdle, 'daff-sweeping': daffSweeping, 'daff-jumping': daffJumping, 'daff-defeated': daffDefeated,
};

/** Texture keys (Phaser's cache). */
export const waterKey = (water: string): string => `look-water-${water}`;
export const depthKey = (depth: string, i: number): string => `look-depth-${depth}-${i}`;
export const bossPoseKey = (kind: string, pose: string): string => {
  const poses = BOSS_POSES[kind] ?? [];
  return `boss-${kind}-${poses.includes(pose) ? pose : poses[0] ?? pose}`;
};

/** The images a look and a boss need, as [texture key, url]; the chapter 1 look ('tile', 'puddle') needs none. */
export function lookFiles(look: { readonly water: string; readonly depth: string } | null | undefined, boss: string | null): readonly (readonly [string, string])[] {
  const out: (readonly [string, string])[] = [];
  const w = look ? WATER_URLS[look.water] : undefined;
  if (look && w) out.push([waterKey(look.water), w]);
  if (look) (DEPTH_URLS[look.depth] ?? []).forEach((u, i) => out.push([depthKey(look.depth, i), u]));
  for (const pose of (boss && BOSS_POSES[boss]) || []) out.push([bossPoseKey(boss!, pose), BOSS_URLS[`${boss}-${pose}`]!]);
  return out;
}

export const lookStyle = (water: string): LookStyle | null => STYLES[water] ?? null;
export const depthCount = (depth: string): number => DEPTH_URLS[depth]?.length ?? 0;

/** Bosses drawn from these generated poses (Whirly has its own loader in images.ts). */
export const hasBossArt = (kind: string): boolean => kind in BOSS_POSES;
