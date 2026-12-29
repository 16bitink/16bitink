import { closeDesk, wakeDesk } from './desk';
import { onGesture } from './gesture';

export interface Speaker { play(voices: MediaStream): void; /** How loud, 0 to 1. */ listen(level: number): void; close(): void }

/** On an iPhone a player is always at full volume. */
function takesVolume(player: HTMLAudioElement): boolean {
  player.volume = 0.5;
  const takes = player.volume === 0.5;
  player.volume = 1;
  return takes;
}

/** Plays the voices a friend gets from the host. */
export function makeSpeaker(desk: AudioContext | undefined): Speaker {
  const player = new Audio();
  // Without this an iPhone would open its own player over the game.
  player.setAttribute('playsinline', '');
  let through: MediaStreamAudioSourceNode | undefined;
  const loud = desk?.createGain();
  if (desk) loud?.connect(desk.destination);
  const adjustable = takesVolume(player);
  let level = 0;
  const hearing = (): boolean => level > 0;
  const tune = (): void => {
    player.muted = !hearing() || through !== undefined;
    if (adjustable) player.volume = level;
    if (!desk || !loud || !through) return;
    loud.gain.setTargetAtTime(level, desk.currentTime, 0.03);
    through.disconnect();
    if (hearing()) through.connect(loud);
  };
  /** Sends the voices through the desk instead of the player. */
  const reroute = (voices: MediaStream): void => {
    if (!desk) return;
    through = desk.createMediaStreamSource(voices);
    tune();
  };
  /** Where the player has no volume, only the desk can make voices quieter. */
  const quieten = (): void => {
    if (adjustable || through || level === 0 || level === 1 || !(player.srcObject instanceof MediaStream)) return;
    try {
      reroute(player.srcObject);
    } catch (err) {
      // Then they stay at full volume, and the slider still turns them off.
      console.warn('[inkfish2] voices cannot be made quieter', err);
    }
  };
  const start = (): void => {
    // A player that runs without need can silence the game on an iPhone.
    if (!hearing() || !(player.srcObject instanceof MediaStream) || through || !player.paused) return;
    const voices = player.srcObject;
    player.play().catch((err: unknown) => {
      // Safari wants a touch first. The desk was made in one, so the voices go that way.
      if (!desk || through || !(err instanceof Error) || err.name !== 'NotAllowedError' || player.srcObject !== voices) return;
      reroute(voices);
    });
  };
  const stop = onGesture(() => {
    wakeDesk(desk);
    start();
  });
  return {
    play(voices) {
      through?.disconnect();
      through = undefined;
      player.srcObject = voices;
      tune();
      quieten();
      start();
    },
    listen(to) {
      if (level === to) return;
      level = to;
      tune();
      quieten();
      if (hearing()) start();
      else player.pause();
    },
    close() {
      stop();
      through?.disconnect();
      player.pause();
      player.srcObject = null;
      closeDesk(desk);
    },
  };
}
