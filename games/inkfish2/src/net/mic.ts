export type MicTrouble = 'blocked' | 'none' | 'busy';
export class MicError extends Error {
  constructor(readonly trouble: MicTrouble) {
    super(trouble);
  }
}

/** The phone apps cannot ask for the microphone yet. There you only listen. */
export const canSpeak = (): boolean => typeof navigator.mediaDevices?.getUserMedia === 'function' && (window as { InkApp?: { isApp?: boolean } }).InkApp?.isApp !== true;

/** Asks the player for the microphone. Only call it when they press the button. */
export async function openMic(): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    throw new MicError(name === 'NotAllowedError' || name === 'SecurityError' ? 'blocked' : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'none' : 'busy');
  }
}
/** Lets go of the microphone, so the browser's red light goes out. */
export const closeMic = (mic: MediaStream | undefined): void => mic?.getTracks().forEach((t) => t.stop());
