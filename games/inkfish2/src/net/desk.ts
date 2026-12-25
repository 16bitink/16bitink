/**
 * Tells an iPhone what the page plays. Left to itself it treats games as decoration: the silent switch mutes them, and a voice may take their place.
 * Only Safari knows this; elsewhere nothing happens.
 */
export function useAudio(as: 'auto' | 'playback' | 'play-and-record'): void {
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (!session || session.type === as) return;
  try {
    session.type = as;
  } catch (err) {
    console.warn('[inkfish2] audio session', err);
  }
}
/** Where voices are mixed or played. Safari lets it sound only if it was made while the player pressed a button, so make it there, before waiting for anything. */
export function openDesk(): AudioContext | undefined {
  try {
    const desk = new AudioContext();
    wakeDesk(desk);
    return desk;
  } catch (err) {
    // No audio on this device: the game goes on without voices.
    console.warn('[inkfish2] no voices', err);
    return undefined;
  }
}
export function wakeDesk(desk: AudioContext | undefined): void {
  if (desk && desk.state !== 'running' && desk.state !== 'closed') desk.resume().catch((err: unknown) => console.warn('[inkfish2] voices', err));
}
export function closeDesk(desk: AudioContext | undefined): void {
  if (desk && desk.state !== 'closed') desk.close().catch(() => undefined);
}
