/** One WebRTC connection with two lanes: one where every message arrives, and a quick one where a late message is dropped. It also has a line for voices both ways, open from the start but silent, so a microphone can go on and off without a new connection. */
export interface Peer {
  send(text: string, sure: boolean): void;
  close(): void;
}
export interface PeerEvents { open(): void; hear(raw: unknown): void; /** The connection is over. Called once. */ gone(): void; /** The voices from the other side. Silent until somebody speaks. */ voice?(from: MediaStream): void }

/** Longest wait for this device to find its own addresses. */
const GATHER = 2500;
/** A connection may pause this long, for instance while a phone changes networks. */
const PATIENCE = 9000;
/** Quick messages are left out while this many bytes are still waiting. */
const JAM = 40_000;

export interface Line extends Peer {
  readonly offer: () => Promise<string>;
  readonly accept: (offer: string) => Promise<string>;
  readonly settle: (answer: string) => Promise<void>;
  /** What the other side hears. Null: nothing. */
  speak(track: MediaStreamTrack | null): void;
}

function gathered(pc: RTCPeerConnection): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((done) => {
    const timer = setTimeout(done, GATHER);
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState !== 'complete') return;
      clearTimeout(timer);
      done();
    });
  });
}

export function makeLine(iceServers: RTCIceServer[], on: PeerEvents): Line {
  const pc = new RTCPeerConnection({ iceServers, bundlePolicy: 'max-bundle' });
  const sure = pc.createDataChannel('sure', { negotiated: true, id: 0 });
  const quick = pc.createDataChannel('quick', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
  let over = false;
  let patience: ReturnType<typeof setTimeout> | undefined;
  const end = (): void => {
    if (over) return;
    over = true;
    clearTimeout(patience);
    pc.close();
    on.gone();
  };
  sure.onopen = () => on.open();
  sure.onclose = end;
  sure.onmessage = quick.onmessage = (e) => !over && on.hear(e.data);
  pc.onconnectionstatechange = () => {
    clearTimeout(patience);
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed') end();
    else if (pc.connectionState === 'disconnected') patience = setTimeout(end, PATIENCE);
  };
  let speaker: RTCRtpSender | undefined;
  let voice: MediaStreamTrack | null = null;
  const tell = (): void => {
    speaker?.replaceTrack(voice).catch((err: unknown) => !over && console.warn('[inkfish2] the voice did not go out', err));
  };
  /** Both ways, and in one format only: that keeps the note to the other side short. */
  const voices = (t: RTCRtpTransceiver): void => {
    const opus = RTCRtpReceiver.getCapabilities?.('audio')?.codecs.filter((c) => /opus/i.test(c.mimeType)) ?? [];
    if (opus.length) t.setCodecPreferences?.(opus);
    t.direction = 'sendrecv';
    speaker = t.sender;
    tell();
  };
  pc.ontrack = (e) => on.voice?.(new MediaStream([e.track]));
  const described = async (make: () => Promise<RTCSessionDescriptionInit>): Promise<string> => {
    await pc.setLocalDescription(await make());
    await gathered(pc);
    return pc.localDescription!.sdp;
  };
  return {
    offer() {
      voices(pc.addTransceiver('audio', { direction: 'sendrecv' }));
      return described(() => pc.createOffer());
    },
    async accept(sdp) {
      await pc.setRemoteDescription({ type: 'offer', sdp });
      const line = pc.getTransceivers().find((t) => t.receiver.track.kind === 'audio');
      if (line) voices(line);
      return described(() => pc.createAnswer());
    },
    speak(track) {
      if (track === voice) return;
      voice = track;
      tell();
    },
    settle: (sdp) => pc.setRemoteDescription({ type: 'answer', sdp }),
    send(text, must) {
      const lane = must ? sure : quick;
      if (over || lane.readyState !== 'open' || (!must && lane.bufferedAmount > JAM)) return;
      try {
        lane.send(text);
      } catch (err) {
        console.warn('[inkfish2] a message did not go out', err);
      }
    },
    close: end,
  };
}
