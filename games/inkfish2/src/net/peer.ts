/** One WebRTC connection with two lanes: one where every message arrives, and a quick one where a late message is dropped. */
export interface Peer {
  send(text: string, sure: boolean): void;
  close(): void;
}
export interface PeerEvents { open(): void; hear(raw: unknown): void; /** The connection is over. Called once. */ gone(): void }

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
  const pc = new RTCPeerConnection({ iceServers });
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
  const described = async (make: () => Promise<RTCSessionDescriptionInit>): Promise<string> => {
    await pc.setLocalDescription(await make());
    await gathered(pc);
    return pc.localDescription!.sdp;
  };
  return {
    offer: () => described(() => pc.createOffer()),
    async accept(sdp) {
      await pc.setRemoteDescription({ type: 'offer', sdp });
      return described(() => pc.createAnswer());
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
