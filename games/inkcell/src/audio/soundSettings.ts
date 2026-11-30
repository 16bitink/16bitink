/** What the player can switch off on its own: the music (with the ambient water) and the effects. */
export type SoundKind = 'music' | 'effects';
export type SoundSettings = Readonly<Record<SoundKind, boolean>>;

export const ALL_ON: SoundSettings = { music: true, effects: true };

/**
 * The settings of a save. `music` is new: a save from when one switch (`sound`) muted everything has
 * no `music`, so both follow that old switch; a save with `music` keeps `sound` for the effects.
 */
export function settingsOf(raw: { readonly sound?: unknown; readonly music?: unknown } | null | undefined): SoundSettings {
  const effects = raw?.sound !== false;
  return { effects, music: typeof raw?.music === 'boolean' ? raw.music : effects };
}

/** `s` with `kind` switched `on`. */
export const settingsWith = (s: SoundSettings, kind: SoundKind, on: boolean): SoundSettings => ({ ...s, [kind]: on });

/** The quick mute (key M): anything on turns all off, all off turns all on. */
export const quickMute = (s: SoundSettings): SoundSettings => (s.music || s.effects ? { music: false, effects: false } : ALL_ON);
