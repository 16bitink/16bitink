import { CAPTION_FONT, PAPER_ON_DARK } from './captions';
import { withCredit } from './credit';
import { bakeSprite, bakeStrip, boilAt, drawBody, drawBodyShadow, drawSprite, taper, type Pt } from './sprites';
import { VIDEO, type Short } from './short';
import { CONGER_ART } from '../../src/art/chapters/reefCrittersConger';
import { GOBY_ART } from '../../src/art/chapters/reefCrittersGoby';
import { MORAY_ART } from '../../src/art/chapters/reefCrittersMoray';
import { KRAIT_ART } from '../../src/art/chapters/reefSnake';
import { PAPER } from '../../src/art/palette';
import { createKrait } from './krait/render';
import { createEggeater } from './eggeater/render';
import { createPython } from './python/render';
import { createSpidertail } from './spidertail/render';
import { createGulpHen } from './gulphen/render';
import { createHeartbeat } from './heartbeat/render';
import { createPythonBear } from './pythonbear/render';
import { createEagleSnatch } from './eaglesnatch/render';
import { createCobra } from './cobra/render';
import { createDeer } from './deer/render';
import { createBoaBats } from './boabats/render';
import { CREDIT as PYTHON_BEAR_CREDIT } from './pythonbear/story';
import { CREDIT as HEARTBEAT_CREDIT } from './heartbeat/story';
import { CREDIT as COBRA_CREDIT } from './cobra/story';
import { CREDIT as DEER_CREDIT } from './deer/story';
import { CREDIT as BOA_BATS_CREDIT } from './boabats/story';

/**
 * Dev-only promo video page for InkSnake, 1080x1920. Every short is a
 * seamless loop, narrated (an ElevenLabs voice with word-by-word captions)
 * with a quiet "InkSnake · 16bit.ink" credit after the payoff (credit.ts),
 * drawn with the game's own art. ?short= picks krait (the banded sea krait
 * swallows eels whole, chapter 6's reef) or python (the olive python and the
 * freshwater crocodile, Lake Moondarra) or eggeater (the common egg-eater
 * swallowing an egg wider than its head, savanna) or spidertail (the
 * spider-tailed horned viper's fake spider, chapter 7's mountains) or gulphen
 * (gameplay, no voice: the corn snake swallows a hen) or heartbeat (the boa
 * feels a heart through its coils, and the fake-heart experiment, then the game)
 * or cobra (a king cobra swallows a reticulated python, Singapore 2021) or deer
 * (a Burmese python swallows a fawn heavier than itself, Florida 2015) or boabats
 * (Cuban boas hang together from a cave ceiling to catch bats, Cuba). ?short=kit
 * shows the shared sprites. Plays live; ?t=4.2 freezes one moment. `pnpm promo`
 * (dev/promo/record.mjs) drives window.promo frame by frame to make the
 * video files.
 */
const canvas = document.getElementById('promo') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingQuality = 'high';
const params = new URLSearchParams(location.search);

async function loadCaptionFont(): Promise<void> {
  await Promise.all([700, 500].map((w) => document.fonts.load(`${w} 92px ${CAPTION_FONT}`)));
  // Without the font the captions would quietly fall back to a system face.
  if (![700, 500].every((w) => document.fonts.check(`${w} 92px ${CAPTION_FONT}`))) throw new Error(`${CAPTION_FONT} font did not load`);
}

/** A test card of the game's drawings at video size: the krait (body strip and head), the moray, the conger and a goby. */
function createKit(): Short {
  const art = KRAIT_ART!;
  const strip = bakeStrip(art, 6);
  const head = bakeSprite(art.head, 'shut', 6, 300);
  const open = bakeSprite(art.head, 'open', 6, 310);
  const moray = bakeSprite(MORAY_ART, 'swim0', 6, 900);
  const out = bakeSprite(MORAY_ART, 'out0', 6, 900);
  const conger = bakeSprite(CONGER_ART, 'swim1', 6, 910);
  const goby = bakeSprite(GOBY_ART, 'idle', 8, 920);
  const scale = 7;
  const width = 15 * scale;
  const spine: Pt[] = Array.from({ length: 160 }, (_, i) => ({ x: 900 - i * 5, y: 520 + Math.sin(i * 0.05) * 110 }));
  const body = { spine, widths: spine.map((_, i) => width * taper(i / (spine.length - 1))), along: width / 24 };
  return {
    loopSeconds: 3,
    draw(t: number): void {
      const b = boilAt(t);
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
      drawBodyShadow(ctx, body, width);
      drawBody(ctx, strip, b, body);
      const k = width / 24;
      const a = spine[0]!;
      const c = spine[6]!;
      drawSprite(ctx, head, b, { x: a.x, y: a.y, scale: k, rotation: Math.atan2(a.y - c.y, a.x - c.x) });
      drawSprite(ctx, open, b, { x: 300, y: 900, scale: k * 1.4 });
      drawSprite(ctx, moray, b, { x: 760, y: 950, scale: 6 });
      drawSprite(ctx, out, b, { x: 300, y: 1300, scale: 6 });
      drawSprite(ctx, conger, b, { x: 760, y: 1320, scale: 7 });
      drawSprite(ctx, goby, b, { x: 540, y: 1650, scale: 8 });
    },
    audio: async () => new Blob(),
  };
}

/** Each narrated short, built after the font loads, with the credit drawn over it (paper on dark for underwater scenes). */
const narrated = (create: (c: CanvasRenderingContext2D) => Short, dark = false) => async (): Promise<Short> => {
  await loadCaptionFont();
  return withCredit(create(ctx), ctx, dark ? PAPER_ON_DARK : undefined);
};

const SHORTS: Readonly<Record<string, () => Promise<Short>>> = {
  kit: async () => createKit(),
  krait: narrated(createKrait, true),
  python: narrated(createPython, true),
  eggeater: narrated(createEggeater),
  spidertail: narrated(createSpidertail),
  gulphen: async () => {
    await loadCaptionFont();
    return createGulpHen(ctx);
  },
  heartbeat: async () => {
    await loadCaptionFont();
    return withCredit(createHeartbeat(ctx), ctx, undefined, HEARTBEAT_CREDIT);
  },
  pythonbear: async () => {
    await loadCaptionFont();
    return withCredit(createPythonBear(ctx), ctx, PAPER_ON_DARK, PYTHON_BEAR_CREDIT);
  },
  eaglesnatch: async () => {
    await loadCaptionFont();
    return createEagleSnatch(ctx);
  },
  cobra: async () => {
    await loadCaptionFont();
    return withCredit(createCobra(ctx), ctx, PAPER_ON_DARK, COBRA_CREDIT);
  },
  deer: async () => {
    await loadCaptionFont();
    return withCredit(createDeer(ctx), ctx, PAPER_ON_DARK, DEER_CREDIT);
  },
  boabats: async () => {
    await loadCaptionFont();
    return withCredit(createBoaBats(ctx), ctx, PAPER_ON_DARK, BOA_BATS_CREDIT);
  },
  hognose: async () => {
    await loadCaptionFont();
    const { createHognose, HOGNOSE_CREDIT } = await import('./hognose/render');
    return withCredit(createHognose(ctx), ctx, PAPER_ON_DARK, HOGNOSE_CREDIT);
  },
  badger: async () => {
    await loadCaptionFont();
    const { createBadger, BADGER_CREDIT } = await import('./badger/render');
    return withCredit(createBadger(ctx), ctx, PAPER_ON_DARK, BADGER_CREDIT);
  },
  gulpcapy: async () => {
    await loadCaptionFont();
    const { createGulpCapy } = await import('./gulpcapy/render');
    return createGulpCapy(ctx);
  },
  gulpcaiman: async () => {
    await loadCaptionFont();
    const { createGulpCaiman } = await import('./gulpcaiman/render');
    return createGulpCaiman(ctx);
  },
  gulppython: async () => {
    await loadCaptionFont();
    const { createGulpPython } = await import('./gulppython/render');
    return createGulpPython(ctx);
  },
  gulpmoray: async () => {
    await loadCaptionFont();
    const { createGulpMoray } = await import('./gulpmoray/render');
    return createGulpMoray(ctx);
  },
  secretary: async () => {
    await loadCaptionFont();
    const { createSecretary } = await import('./secretary/render');
    return createSecretary(ctx);
  },
  gulpturtle: async () => {
    await loadCaptionFont();
    const { createGulpTurtle } = await import('./gulpturtle/render');
    return createGulpTurtle(ctx);
  },
  gulptoad: async () => {
    await loadCaptionFont();
    const { createGulpToad } = await import('./gulptoad/render');
    return createGulpToad(ctx);
  },
  roadrunner: async () => {
    await loadCaptionFont();
    const { createRoadrunner } = await import('./roadrunner/render');
    return createRoadrunner(ctx);
  },
  titanoboa: async () => {
    await loadCaptionFont();
    const { createTitanoboa } = await import('./titanoboa/render');
    return createTitanoboa(ctx);
  },
  gulppiranha: async () => {
    await loadCaptionFont();
    const { createGulpPiranha } = await import('./gulppiranha/render');
    return createGulpPiranha(ctx);
  },
  gulpegret: async () => {
    await loadCaptionFont();
    const { createGulpEgret } = await import('./gulpegret/render');
    return createGulpEgret(ctx);
  },
  gulprat: async () => {
    await loadCaptionFont();
    const { createGulpRat } = await import('./gulprat/render');
    return createGulpRat(ctx);
  },
  meerkat: async () => {
    await loadCaptionFont();
    const { createMeerkat } = await import('./meerkat/render');
    return createMeerkat(ctx);
  },
  mongoose: async () => {
    await loadCaptionFont();
    const { createMongoose } = await import('./mongoose/render');
    return createMongoose(ctx);
  },
  gulpbat: async () => {
    await loadCaptionFont();
    const { createGulpBat } = await import('./gulpbat/render');
    return createGulpBat(ctx);
  },
  gulpegg: async () => {
    await loadCaptionFont();
    const { createGulpEgg } = await import('./gulpegg/render');
    return createGulpEgg(ctx);
  },
  gulpgecko: async () => {
    await loadCaptionFont();
    const { createGulpGecko } = await import('./gulpgecko/render');
    return createGulpGecko(ctx);
  },
  timon: async () => {
    await loadCaptionFont();
    const { createTimon } = await import('./timon/render');
    return createTimon(ctx);
  },
  powerline: async () => {
    await loadCaptionFont();
    const { createPowerline } = await import('./powerline/render');
    return createPowerline(ctx);
  },
  gulprattle: async () => {
    await loadCaptionFont();
    const { createGulpRattle } = await import('./gulprattle/render');
    return createGulpRattle(ctx);
  },
  flyingsnake: async () => {
    await loadCaptionFont();
    const { createFlyingSnake } = await import('./flyingsnake/render');
    return withCredit(await createFlyingSnake(ctx), ctx, PAPER_ON_DARK);
  },
  snakecaterpillar: async () => {
    await loadCaptionFont();
    const { createSnakeCaterpillar } = await import('./snakecaterpillar/render');
    return withCredit(createSnakeCaterpillar(ctx), ctx, PAPER_ON_DARK);
  },
  golfballs: async () => {
    await loadCaptionFont();
    const { createGolfBalls } = await import('./golfballs/render');
    return createGolfBalls(ctx);
  },
  gulpfrog: async () => {
    await loadCaptionFont();
    const { createGulpFrog } = await import('./gulpfrog/render');
    return createGulpFrog(ctx);
  },
  gulpkrat: async () => {
    await loadCaptionFont();
    const { createGulpKrat } = await import('./gulpkrat/render');
    return createGulpKrat(ctx);
  },
  gulpraccoon: async () => {
    await loadCaptionFont();
    const { createGulpRaccoon } = await import('./gulpraccoon/render');
    return createGulpRaccoon(ctx);
  },
  gulpfox: async () => {
    await loadCaptionFont();
    const { createGulpFox } = await import('./gulpfox/render');
    return createGulpFox(ctx);
  },
  gulpcoyote: async () => {
    await loadCaptionFont();
    const { createGulpCoyote } = await import('./gulpcoyote/render');
    return createGulpCoyote(ctx);
  },
  gulpopossum: async () => {
    await loadCaptionFont();
    const { createGulpOpossum } = await import('./gulpopossum/render');
    return createGulpOpossum(ctx);
  },
  gulpbadger: async () => {
    await loadCaptionFont();
    const { createGulpBadger } = await import('./gulpbadger/render');
    return createGulpBadger(ctx);
  },
  gulphedgehog: async () => {
    await loadCaptionFont();
    const { createGulpHedgehog } = await import('./gulphedgehog/render');
    return createGulpHedgehog(ctx);
  },
  gulpmonitor: async () => {
    await loadCaptionFont();
    const { createGulpMonitor } = await import('./gulpmonitor/render');
    return createGulpMonitor(ctx);
  },
  gulppeacock: async () => {
    await loadCaptionFont();
    const { createGulpPeacock } = await import('./gulppeacock/render');
    return withCredit(createGulpPeacock(ctx), ctx);
  },
  gulphornbill: async () => {
    await loadCaptionFont();
    const { createGulpHornbill } = await import('./gulphornbill/render');
    return createGulpHornbill(ctx);
  },
  gulparmadillo: async () => {
    await loadCaptionFont();
    const { createGulpArmadillo } = await import('./gulparmadillo/render');
    return createGulpArmadillo(ctx);
  },
};

const name = params.get('short') ?? 'kit';
const make = SHORTS[name];
if (!make) throw new Error(`Unknown short "${name}": use one of ${Object.keys(SHORTS).join(', ')}`);
const short = await make();

/** The soundtrack as base64 WAV, for the recorder, starting `start` seconds into the loop. */
async function audioBase64(start = 0): Promise<string> {
  const bytes = new Uint8Array(await (await short.audio(start)).arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

declare global {
  interface Window {
    promo: {
      readonly loopSeconds: number;
      draw(seconds: number): void;
      audioBase64(start?: number): Promise<string>;
    };
  }
}
window.promo = { loopSeconds: short.loopSeconds, draw: (s) => short.draw(s), audioBase64 };

const frozen = params.get('t');
if (frozen !== null) short.draw(Number(frozen));
else if (!params.has('record')) {
  const start = performance.now();
  const tick = (now: number): void => {
    short.draw(((now - start) / 1000) % short.loopSeconds);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
