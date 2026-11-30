
/**
 * Every sound effect, synthesized with the Web Audio API: short tones with
 * pitch slides and bursts of filtered noise, kept soft and toy-like to suit
 * the sketchbook look.
 */
export interface Voice {
  readonly ctx: AudioContext;
  /** Where this sound plays into (its own pan and level). */
  readonly out: AudioNode;
  /** Start time, seconds on the context clock. */
  readonly t: number;
  /** Pitch multiplier. */
  readonly pitch: number;
}

interface ToneOpts {
  readonly type?: OscillatorType;
  readonly from: number;
  readonly to?: number;
  readonly dur: number;
  readonly gain: number;
  readonly delay?: number;
  readonly attack?: number;
  /** Wobble depth in Hz and rate. */
  readonly vibrato?: { readonly depth: number; readonly rate: number };
}

function envelope(v: Voice, start: number, dur: number, peak: number, attack: number): GainNode {
  const g = v.ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  g.connect(v.out);
  return g;
}

function tone(v: Voice, o: ToneOpts): void {
  const start = v.t + (o.delay ?? 0);
  const osc = v.ctx.createOscillator();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.from * v.pitch, start);
  if (o.to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to * v.pitch), start + o.dur);
  if (o.vibrato) {
    const lfo = v.ctx.createOscillator();
    const depth = v.ctx.createGain();
    lfo.frequency.value = o.vibrato.rate;
    depth.gain.value = o.vibrato.depth;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(start);
    lfo.stop(start + o.dur + 0.05);
  }
  osc.connect(envelope(v, start, o.dur, o.gain, o.attack ?? 0.006));
  osc.start(start);
  osc.stop(start + o.dur + 0.05);
}

interface NoiseOpts {
  readonly dur: number;
  readonly gain: number;
  readonly filter: BiquadFilterType;
  readonly from: number;
  readonly to?: number;
  readonly q?: number;
  readonly delay?: number;
  readonly attack?: number;
}

const noiseBuffers = new WeakMap<AudioContext, AudioBuffer>();

function noiseBuffer(ctx: AudioContext): AudioBuffer {
  const cached = noiseBuffers.get(ctx);
  if (cached) return cached;
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noiseBuffers.set(ctx, buf);
  return buf;
}

function noise(v: Voice, o: NoiseOpts): void {
  const start = v.t + (o.delay ?? 0);
  const src = v.ctx.createBufferSource();
  src.buffer = noiseBuffer(v.ctx);
  const filter = v.ctx.createBiquadFilter();
  filter.type = o.filter;
  filter.Q.value = o.q ?? 1;
  filter.frequency.setValueAtTime(o.from * v.pitch, start);
  if (o.to !== undefined) filter.frequency.exponentialRampToValueAtTime(o.to * v.pitch, start + o.dur);
  src.connect(filter).connect(envelope(v, start, o.dur, o.gain, o.attack ?? 0.004));
  src.start(start, Math.random() * 0.5);
  src.stop(start + o.dur + 0.05);
}

/** A run of notes (Hz), one after another. */
/** A run of notes (Hz), one after another. */
function notes(v: Voice, freqs: readonly number[], step: number, o: Omit<ToneOpts, 'from' | 'delay'> & { readonly delay?: number }): void {
  freqs.forEach((f, i) => tone(v, { ...o, from: f, delay: (o.delay ?? 0) + i * step }));
}

export type SfxId = 'eat' | 'eatBig' | 'bite' | 'pop' | 'ring' | 'hurt' | 'grow' | 'divide' | 'dash' | 'zap' | 'toxin' | 'win' | 'lose' | 'click' | 'place' | 'remove' | 'deny' | 'heart' | 'lifeGained' | 'rumble' | 'wave' | 'pollen'
  | 'crack' | 'marker' | 'ride' | 'vent' | 'burst' | 'glow' | 'tide' | 'charge' | 'dizzy' | 'slurp' | 'cough' | 'tun'
  | 'snow' | 'catch' | 'poisoned' | 'escort' | 'saved' | 'allyJoin' | 'allyLost' | 'herd' | 'hydraSweep' | 'curl' | 'daffSweep' | 'daffJump' | 'ending';

const RECIPES: Readonly<Record<SfxId, (v: Voice) => void>> = {
  // A bubbly gulp.
  eat: (v) => {
    tone(v, { from: 640, to: 210, dur: 0.1, gain: 0.26 });
    noise(v, { dur: 0.04, gain: 0.1, filter: 'bandpass', from: 2600, q: 2 });
  },
  eatBig: (v) => {
    tone(v, { from: 320, to: 90, dur: 0.22, gain: 0.34 });
    tone(v, { type: 'triangle', from: 880, dur: 0.24, gain: 0.1, delay: 0.1 });
  },
  // Jaws closing: a dry click and a low snap.
  bite: (v) => {
    noise(v, { dur: 0.05, gain: 0.4, filter: 'highpass', from: 2400, attack: 0.002 });
    tone(v, { type: 'square', from: 260, to: 120, dur: 0.07, gain: 0.12 });
  },
  // A membrane popping into beads: a plop and a scatter of little bubbles.
  pop: (v) => {
    tone(v, { from: 180, to: 900, dur: 0.07, gain: 0.3 });
    noise(v, { dur: 0.1, gain: 0.2, filter: 'bandpass', from: 1800, q: 1.5 });
    for (const [f, d] of [[1400, 0.06], [1900, 0.1], [1600, 0.15], [2300, 0.19]] as const) tone(v, { from: f, to: f * 1.4, dur: 0.05, gain: 0.07, delay: d });
  },
  // A gene ring: a bright glassy arpeggio with a shimmer.
  ring: (v) => {
    notes(v, [784, 988, 1175, 1568], 0.06, { type: 'triangle', dur: 0.2, gain: 0.14 });
    tone(v, { from: 2349, dur: 0.6, gain: 0.06, delay: 0.24, vibrato: { depth: 18, rate: 11 } });
    tone(v, { type: 'triangle', from: 1568, dur: 0.7, gain: 0.1, delay: 0.24 });
  },
  hurt: (v) => {
    tone(v, { from: 190, to: 60, dur: 0.22, gain: 0.4 });
    noise(v, { dur: 0.12, gain: 0.18, filter: 'lowpass', from: 900 });
  },
  // A life back: a soft rising two-note chime over a small split pop.
  lifeGained: (v) => {
    tone(v, { from: 180, to: 700, dur: 0.06, gain: 0.14 });
    notes(v, [523, 784], 0.11, { type: 'triangle', dur: 0.26, gain: 0.1, delay: 0.05 });
  },
  heart: (v) => tone(v, { type: 'triangle', from: 660, to: 990, dur: 0.12, gain: 0.12 }),
  // The size step: a soft rising sweep under a slow, airy chord (the zoom-out).
  grow: (v) => {
    tone(v, { from: 110, to: 330, dur: 1.2, gain: 0.16, attack: 0.3 });
    noise(v, { dur: 1.1, gain: 0.16, filter: 'bandpass', from: 300, to: 2600, q: 0.7, attack: 0.4 });
    notes(v, [392, 523, 659, 784], 0.16, { type: 'triangle', dur: 0.9, gain: 0.08, attack: 0.08 });
  },
  // Mitosis: a stretch, a wet pinch, two little notes.
  divide: (v) => {
    tone(v, { from: 300, to: 160, dur: 0.5, gain: 0.18, vibrato: { depth: 12, rate: 7 }, attack: 0.1 });
    noise(v, { dur: 0.08, gain: 0.3, filter: 'bandpass', from: 1200, q: 3, delay: 0.5 });
    tone(v, { type: 'triangle', from: 659, dur: 0.25, gain: 0.14, delay: 0.55 });
    tone(v, { type: 'triangle', from: 880, dur: 0.3, gain: 0.14, delay: 0.67 });
  },
  dash: (v) => noise(v, { dur: 0.22, gain: 0.8, filter: 'bandpass', from: 500, to: 2400, q: 0.8, attack: 0.02 }),
  zap: (v) => {
    tone(v, { type: 'sawtooth', from: 95, dur: 0.28, gain: 0.12, vibrato: { depth: 30, rate: 38 } });
    noise(v, { dur: 0.22, gain: 0.1, filter: 'highpass', from: 3200 });
  },
  toxin: (v) => noise(v, { dur: 0.5, gain: 0.3, filter: 'lowpass', from: 500, to: 1400, attack: 0.1 }),
  win: (v) => {
    notes(v, [523, 659, 784], 0.12, { type: 'triangle', dur: 0.2, gain: 0.2 });
    tone(v, { type: 'triangle', from: 1047, dur: 0.6, gain: 0.22, delay: 0.36 });
  },
  lose: (v) => notes(v, [392, 330, 262], 0.18, { type: 'triangle', dur: 0.3, gain: 0.2, vibrato: { depth: 4, rate: 6 } }),
  click: (v) => noise(v, { dur: 0.03, gain: 0.22, filter: 'bandpass', from: 2800, q: 2 }),
  // Editor: a part snapping onto the membrane, coming off, refused.
  place: (v) => {
    tone(v, { from: 520, to: 780, dur: 0.07, gain: 0.16 });
    noise(v, { dur: 0.03, gain: 0.12, filter: 'bandpass', from: 3000, q: 3 });
  },
  remove: (v) => tone(v, { from: 600, to: 300, dur: 0.1, gain: 0.12 }),
  deny: (v) => tone(v, { type: 'square', from: 200, to: 170, dur: 0.12, gain: 0.08 }),
  // Rain: a raindrop landing somewhere huge and far: a low swelling rumble (the telegraph).
  rumble: (v) => {
    tone(v, { from: 58, to: 42, dur: 1.5, gain: 0.32, attack: 0.9 });
    noise(v, { dur: 1.5, gain: 0.22, filter: 'lowpass', from: 180, to: 420, attack: 1.0 });
  },
  // Its crest arriving: a broad wet whoosh.
  wave: (v) => {
    noise(v, { dur: 1.1, gain: 0.45, filter: 'bandpass', from: 260, to: 1300, q: 0.6, attack: 0.15 });
    tone(v, { from: 90, to: 55, dur: 0.7, gain: 0.18 });
  },
  // A pollen grain: a gulp and a bright little chime (a treat).
  pollen: (v) => {
    tone(v, { from: 420, to: 160, dur: 0.16, gain: 0.3 });
    notes(v, [1047, 1319, 1568], 0.05, { type: 'triangle', dur: 0.22, gain: 0.1, delay: 0.08 });
  },
  // Chapter 2-5 sounds.
  // Jaws cracking a diatom's glass: a bright brittle snap and a tinkle.
  crack: (v) => {
    noise(v, { dur: 0.06, gain: 0.45, filter: 'highpass', from: 3600, attack: 0.001 });
    tone(v, { type: 'triangle', from: 2637, to: 1976, dur: 0.12, gain: 0.08, delay: 0.02 });
    tone(v, { type: 'triangle', from: 3520, dur: 0.1, gain: 0.05, delay: 0.07 });
  },
  // A shell marker reached: two round wooden knocks and a chime.
  marker: (v) => {
    tone(v, { from: 520, to: 480, dur: 0.08, gain: 0.22 });
    tone(v, { from: 780, to: 720, dur: 0.08, gain: 0.2, delay: 0.08 });
    tone(v, { type: 'triangle', from: 1568, dur: 0.45, gain: 0.1, delay: 0.16, vibrato: { depth: 8, rate: 6 } });
  },
  // A bubble column ridden to the top: a rising run of bubbly blips.
  ride: (v) => {
    for (const [f, d] of [[500, 0], [640, 0.05], [800, 0.1], [1000, 0.15], [1300, 0.2]] as const) tone(v, { from: f, to: f * 1.6, dur: 0.07, gain: 0.12, delay: d });
    noise(v, { dur: 0.35, gain: 0.12, filter: 'bandpass', from: 900, to: 2600, q: 1.2 });
  },
  // A vent about to erupt: a short low grumble.
  vent: (v) => {
    tone(v, { type: 'sawtooth', from: 48, to: 62, dur: 1.2, gain: 0.08, attack: 0.5, vibrato: { depth: 6, rate: 11 } });
    noise(v, { dur: 1.2, gain: 0.2, filter: 'lowpass', from: 140, to: 360, attack: 0.6 });
  },
  // The eruption: a hot hiss and a thump.
  burst: (v) => {
    tone(v, { from: 120, to: 45, dur: 0.35, gain: 0.4 });
    noise(v, { dur: 0.9, gain: 0.4, filter: 'bandpass', from: 1800, to: 600, q: 0.7, attack: 0.01 });
  },
  // A Glowbug flashing: a soft glassy shimmer.
  glow: (v) => {
    tone(v, { type: 'triangle', from: 1760, to: 2093, dur: 0.35, gain: 0.07, vibrato: { depth: 20, rate: 9 } });
    tone(v, { type: 'sine', from: 2637, dur: 0.4, gain: 0.04, delay: 0.05 });
  },
  // The tide turning: a long wash of water swelling one way.
  tide: (v) => {
    noise(v, { dur: 1.6, gain: 0.3, filter: 'bandpass', from: 220, to: 900, q: 0.5, attack: 0.7 });
    tone(v, { from: 110, to: 146, dur: 1.2, gain: 0.08, attack: 0.5 });
  },
  // Captain Zoe charging: a bugle-ish rising call over a rush.
  charge: (v) => {
    notes(v, [392, 523, 659], 0.07, { type: 'square', dur: 0.1, gain: 0.05 });
    noise(v, { dur: 0.5, gain: 0.35, filter: 'bandpass', from: 400, to: 1800, q: 0.8, attack: 0.05, delay: 0.15 });
  },
  // A bonk and a wobbling dizzy whistle.
  dizzy: (v) => {
    tone(v, { from: 160, to: 70, dur: 0.15, gain: 0.4 });
    tone(v, { type: 'triangle', from: 990, to: 660, dur: 0.8, gain: 0.08, delay: 0.1, vibrato: { depth: 60, rate: 7 } });
  },
  // Mossy's mouth tube slurping: a long sucking gurgle.
  slurp: (v) => {
    noise(v, { dur: 1.0, gain: 0.32, filter: 'bandpass', from: 1400, to: 300, q: 2.2, attack: 0.15 });
    tone(v, { from: 220, to: 120, dur: 0.9, gain: 0.07, vibrato: { depth: 25, rate: 13 } });
  },
  // Its cough: a low bark and a puff.
  cough: (v) => {
    tone(v, { type: 'sawtooth', from: 150, to: 90, dur: 0.16, gain: 0.16 });
    noise(v, { dur: 0.22, gain: 0.4, filter: 'lowpass', from: 1200, to: 400, attack: 0.005 });
    tone(v, { type: 'sawtooth', from: 130, to: 80, dur: 0.14, gain: 0.12, delay: 0.24 });
    noise(v, { dur: 0.18, gain: 0.3, filter: 'lowpass', from: 1000, to: 400, delay: 0.24 });
  },
  // Curled into its tun: a sleepy falling sigh and a soft chord.
  tun: (v) => {
    tone(v, { from: 330, to: 165, dur: 0.9, gain: 0.12, attack: 0.1 });
    notes(v, [523, 440, 349], 0.22, { type: 'triangle', dur: 0.7, gain: 0.08, delay: 0.5 });
  },
  // Into the light: a warm two-note chime (pitch < 1: out into the cold, a thin glassy tick).
  snow: (v) => {
    if (v.pitch >= 1) notes(v, [659, 988], 0.08, { type: 'sine', dur: 0.4, gain: 0.07 });
    else tone(v, { type: 'triangle', from: 2400, to: 1900, dur: 0.16, gain: 0.05 });
  },
  // A Sun-animalcule's arm catching: a sticky twang.
  catch: (v) => {
    tone(v, { type: 'triangle', from: 520, to: 180, dur: 0.18, gain: 0.16, vibrato: { depth: 30, rate: 30 } });
    noise(v, { dur: 0.08, gain: 0.2, filter: 'bandpass', from: 1600, q: 3 });
  },
  // A full toxin dose: a queasy downward wobble.
  poisoned: (v) => {
    tone(v, { type: 'sine', from: 330, to: 196, dur: 0.6, gain: 0.12, vibrato: { depth: 18, rate: 5 } });
    noise(v, { dur: 0.4, gain: 0.15, filter: 'lowpass', from: 700, to: 300, attack: 0.05 });
  },
  // A Euglena tags along: a little questioning chirp.
  escort: (v) => notes(v, [784, 1047], 0.07, { type: 'triangle', dur: 0.12, gain: 0.08 }),
  // A Euglena reaches the light: a bright happy arpeggio.
  saved: (v) => notes(v, [523, 659, 784, 1047], 0.07, { type: 'triangle', dur: 0.22, gain: 0.1 }),
  // A sister joins: two cells' soft harmony.
  allyJoin: (v) => {
    notes(v, [440, 554, 659], 0.09, { type: 'sine', dur: 0.35, gain: 0.1 });
    tone(v, { type: 'triangle', from: 880, dur: 0.5, gain: 0.05, delay: 0.2 });
  },
  // A sister popped: a pop and a sad falling pair.
  allyLost: (v) => {
    tone(v, { from: 900, to: 300, dur: 0.08, gain: 0.25 });
    notes(v, [440, 349], 0.2, { type: 'triangle', dur: 0.4, gain: 0.1, delay: 0.1, vibrato: { depth: 5, rate: 6 } });
  },
  // A Volvox rolls home: a round, rolling triad.
  herd: (v) => {
    tone(v, { from: 180, to: 260, dur: 0.3, gain: 0.18 });
    notes(v, [392, 494, 587], 0.08, { type: 'sine', dur: 0.3, gain: 0.08, delay: 0.1 });
  },
  // The Hydra's arm sweeping: a long soft swish.
  hydraSweep: (v) => noise(v, { dur: 0.9, gain: 0.3, filter: 'bandpass', from: 300, to: 1400, q: 1.2, attack: 0.3 }),
  // An arm curling up: a quick spiralling whistle down.
  curl: (v) => tone(v, { type: 'triangle', from: 1400, to: 500, dur: 0.35, gain: 0.08, vibrato: { depth: 80, rate: 18 } }),
  // Big Daff's legs beating a current: a deep pulsing whoosh.
  daffSweep: (v) => {
    noise(v, { dur: 1.6, gain: 0.4, filter: 'lowpass', from: 220, to: 600, attack: 0.4 });
    tone(v, { type: 'sawtooth', from: 55, to: 70, dur: 1.4, gain: 0.07, attack: 0.3, vibrato: { depth: 8, rate: 7 } });
  },
  // Big Daff leaps: a spring and a rush.
  daffJump: (v) => {
    tone(v, { type: 'square', from: 120, to: 420, dur: 0.22, gain: 0.08 });
    noise(v, { dur: 0.5, gain: 0.35, filter: 'bandpass', from: 600, to: 2200, q: 0.8, attack: 0.03 });
  },
  // The ending: a slow, warm rising theme.
  ending: (v) => {
    notes(v, [262, 330, 392, 523, 659, 784], 0.32, { type: 'triangle', dur: 1.2, gain: 0.08 });
    notes(v, [131, 196, 262], 0.64, { type: 'sine', dur: 1.8, gain: 0.07 });
  },
};

export function synthesize(id: SfxId, v: Voice): void {
  RECIPES[id](v);
}
