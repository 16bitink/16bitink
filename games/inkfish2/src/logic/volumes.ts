/** How loud each kind of sound is. No audio here, so it can be tested without a browser. */
export const CHANNELS = ['music', 'effects', 'story', 'friends'] as const;
export type Channel = (typeof CHANNELS)[number];
/** Where each slider stands, 0 to 1, and whether everything is muted on top of that. */
export type Volumes = Readonly<Record<Channel, number>> & { readonly muted: boolean };

export const VOLUMES_KEY = 'inkfish2:volumes';
/** Before there were sliders, one switch turned off the game but not the friends. */
export const OLD_KEY = 'inkfish2:sound';
export const FULL_SOUND: Volumes = { music: 1, effects: 1, story: 1, friends: 1, muted: false };
const GAME_OFF: Volumes = { ...FULL_SOUND, music: 0, effects: 0, story: 0 };

const within = (n: number): number => Math.max(0, Math.min(1, n));

/** Reads untrusted storage; anything malformed is full. */
export function readVolumes(raw: string | null | undefined, old: string | null | undefined): Volumes {
  if (!raw) return old === 'off' ? GAME_OFF : FULL_SOUND;
  try {
    const kept = JSON.parse(raw) as Partial<Record<keyof Volumes, unknown>> | null;
    const of = (c: Channel): number => {
      const n = kept?.[c];
      return typeof n === 'number' && Number.isFinite(n) ? within(n) : 1;
    };
    return { music: of('music'), effects: of('effects'), story: of('story'), friends: of('friends'), muted: kept?.muted === true };
  } catch {
    return FULL_SOUND;
  }
}
/** Pulling a slider up ends the mute: you want to hear it. */
export const setVolume = (v: Volumes, channel: Channel, to: number): Volumes => ({ ...v, [channel]: within(to), muted: v.muted && to <= 0 });

/** Alone there are no friends to hear, so their slider does not count. */
const nothingUp = (v: Volumes, inRoom: boolean): boolean => CHANNELS.every((c) => (c === 'friends' && !inRoom) || v[c] === 0);
export const isSilent = (v: Volumes, inRoom: boolean): boolean => v.muted || nothingUp(v, inRoom);
/** Mutes everything, or brings it back. With every slider at nothing, "back" would still be silence, so then all go up. */
export function switchAll(v: Volumes, inRoom: boolean): Volumes {
  if (!isSilent(v, inRoom)) return { ...v, muted: true };
  return nothingUp(v, inRoom) ? { ...FULL_SOUND, friends: v.friends || 1 } : { ...v, muted: false };
}
/** What to multiply the loudness with. Ears hear in steps, so half a slider is a quarter of the power. */
export const levelOf = (v: Volumes, channel: Channel): number => (v.muted ? 0 : v[channel] ** 2);
