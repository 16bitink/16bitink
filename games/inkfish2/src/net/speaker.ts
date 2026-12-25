import { closeDesk, wakeDesk } from './desk';
import { onGesture } from './gesture';

export interface Speaker { play(voices: MediaStream): void; listen(on: boolean): void; close(): void }

/** Plays the voices a friend gets from the host. */
export function makeSpeaker(desk: AudioContext | undefined): Speaker {
  const player = new Audio();
  // Without this an iPhone would open its own player over the game.
  player.setAttribute('playsinline', '');
  let through: MediaStreamAudioSourceNode | undefined;
  let hearing = false;
  const tune = (): void => {
    player.muted = !hearing || through !== undefined;
    if (!desk || !through) return;
    through.disconnect();
    if (hearing) through.connect(desk.destination);
  };
  const start = (): void => {
    // A player that runs without need can silence the game on an iPhone.
    if (!hearing || !(player.srcObject instanceof MediaStream) || through || !player.paused) return;
    const voices = player.srcObject;
    player.play().catch((err: unknown) => {
      // Safari wants a touch first. The desk was made in one, so the voices go that way.
      if (!desk || through || !(err instanceof Error) || err.name !== 'NotAllowedError' || player.srcObject !== voices) return;
      through = desk.createMediaStreamSource(voices);
      tune();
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
      start();
    },
    listen(on) {
      if (hearing === on) return;
      hearing = on;
      tune();
      if (on) start();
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
