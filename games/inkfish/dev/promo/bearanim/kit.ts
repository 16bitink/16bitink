import type { Short } from '../short';
import { drawTextLine } from '../captions';
import { BOIL_FPS, BOIL_FRAMES } from '../../../src/art/textures';
import type { SpeechWord } from '../devstory/lipsync';
import type { BearKey } from '../bearfish/story';
import { drawBear, drawBearRig } from './bear';
import { deg, LIMITS, type PoseKey } from './channels';
import { drawGoldfish, type FishFaceKey } from './goldfish';
import { fishFaceOf } from './fishFace';
import { blinkAt, blinkTimes, KEY_POSES, talkAt, type BearPose } from './pose';
import { drawSalmonBent } from './salmon';
import { makeScenery } from '../bearink/scenery';

/**
 * Kit view (`?short=bearanim&kit`): every key pose of the bear, the golden fish's faces and the salmon, each alive
 * (talking a fake line, blinking, breathing, fins rippling), on the river, for review. Not recorded.
 * `&pose=<key>` shows one bear pose big; `&fish` shows the fish faces big. `&bones` lays the rig's debug overlay
 * (meshes, bones, joint limits) over the bears; `&range` sweeps each joint through its limits (lo at t = 0, hi at
 * t = 3), one joint group per bear, to check the skinning at the extremes.
 */

const LOOP_S = 6;
const FAKE = 'Mama boo oh well bad tea we too moo hello big eat pop bee oops'.split(' ');
const WORDS: readonly SpeechWord[] = FAKE.map((text, i) => ({ text, start: 0.3 + i * 0.37, end: 0.6 + i * 0.37 }));
const ENVELOPE: readonly number[] = Array.from({ length: LOOP_S * 30 + 1 }, (_, f) => (WORDS.some((w) => f / 30 >= w.start && f / 30 < w.end) ? 0.55 + 0.3 * Math.sin(f) : 0));
const FAKE_SPEECH = { words: WORDS, envelope: ENVELOPE };
const BEARS: readonly BearKey[] = ['grab', 'think', 'smart', 'amazed', 'shocked', 'dopey', 'swipe'];
const TALKING: ReadonlySet<BearKey> = new Set(['think', 'amazed', 'shocked', 'dopey']);
const FACES: readonly FishFaceKey[] = ['fish-open', 'fish-shut', 'fish-worried', 'fish-horrified', 'fish-grant', 'fish-sly'];

/** A key pose alive: breathing, blinking, talking the fake line (shifted per pose so they differ). */
function alive(k: BearKey, t: number, i: number): BearPose {
  const p = KEY_POSES[k];
  const tt = (t + i * 0.7) % LOOP_S;
  const talk = TALKING.has(k) ? talkAt(FAKE_SPEECH, tt) : null;
  const breath = Math.sin((2 * Math.PI * 2 * t) / LOOP_S + i);
  return {
    ...p,
    breath,
    neckPitch: p.neckPitch + deg(1.5) * Math.sin((2 * Math.PI * t) / LOOP_S * 3 + i),
    gape: talk ? Math.max(p.gape, talk[0]) : p.gape,
    wide: talk ? talk[1] : p.wide,
    blink: blinkAt(t, blinkTimes(i + 1, LOOP_S)),
  };
}

/** The range view's bears: which channels each sweeps (lo..hi of its limits), on top of a few fixed numbers. */
const RANGES: readonly { readonly label: string; readonly sweep: readonly PoseKey[]; readonly set?: Partial<Record<PoseKey, number>> }[] = [
  { label: 'raise L (rhythm)', sweep: ['lRaise'], set: { lElbow: deg(10), lPlane: 0 } },
  { label: 'raise R + fwd', sweep: ['rRaise', 'rFwd'], set: { rElbow: deg(20), rPlane: 0 } },
  { label: 'elbow L overhead', sweep: ['lElbow'], set: { lRaise: deg(160), lPlane: 0, lFront: 1 } },
  { label: 'elbow R hanging', sweep: ['rElbow'], set: { rRaise: deg(10), rPlane: Math.PI, rFront: 1 } },
  { label: 'humerus turn L', sweep: ['lPlane'], set: { lRaise: deg(50), lElbow: deg(140), lFront: 1 } },
  { label: 'wrists (palms)', sweep: ['lWrist', 'rWrist'], set: { lRaise: deg(120), rRaise: deg(120), lElbow: deg(80), rElbow: deg(80), lPalm: 1, rPalm: 1, lPlane: 0, rPlane: 0 } },
  { label: 'neck flex/tilt', sweep: ['neckPitch', 'neckTilt'] },
  { label: 'spine bend/flex', sweep: ['spineBend', 'spinePitch'], set: { rRaise: deg(60), rElbow: deg(40) } },
  { label: 'ears + head roll', sweep: ['earL', 'earR', 'headRoll'] },
];

function rangePose(i: number, t: number): BearPose {
  const r = RANGES[i]!;
  const u = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / LOOP_S);
  const out = { ...KEY_POSES.dopey, gape: 0.1, tongue: 0, lid: 0.12, smile: 0.4, ...r.set } as Record<PoseKey, number>;
  for (const k of r.sweep) {
    const [lo, hi] = LIMITS[k] ?? [0, 0];
    out[k] = lo + (hi - lo) * u;
  }
  return out;
}

export function createBearAnimKit(ctx: CanvasRenderingContext2D): Short {
  const scenery = makeScenery();
  const params = new URLSearchParams(location.search);
  const one = params.get('pose') as BearKey | null;
  const fishBig = params.has('fish');
  const bones = params.has('bones');
  const range = params.has('range');
  const draw = (t: number): void => {
    const boil = Math.floor(t * BOIL_FPS) % BOIL_FRAMES;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(scenery, 0, 0);
    if (range) {
      ctx.fillStyle = 'rgba(30, 60, 80, 0.25)';
      ctx.fillRect(0, 0, 1080, 1920);
      RANGES.forEach((r, i) => {
        const cx = 180 + (i % 3) * 360;
        const base = 660 + Math.floor(i / 3) * 600;
        ctx.save();
        ctx.translate(cx, base);
        ctx.scale(0.4, 0.4);
        const p = rangePose(i, t);
        drawBear(ctx, p, boil);
        if (bones) drawBearRig(ctx, p, false);
        ctx.restore();
        drawTextLine(ctx, r.label, cx, base + 10, 30, 700, 1);
      });
      ctx.restore();
      return;
    }
    if (one && KEY_POSES[one]) {
      ctx.translate(540, 1850);
      const p = alive(one, t, 0);
      drawBear(ctx, p, boil);
      if (bones) drawBearRig(ctx, p);
      ctx.restore();
      drawTextLine(ctx, one, 540, 200, 60, 700, 1);
      return;
    }
    if (fishBig) {
      FACES.forEach((face, i) => {
        const x = 270 + (i % 2) * 540;
        const y = 330 + Math.floor(i / 2) * 560;
        drawGoldfish(ctx, { x, y, width: 440, rot: 0, alpha: 1, glow: 0.5 }, fishFaceOf(face, t, i, (t + i) % 3 < 1.6 ? 0.6 * Math.abs(Math.sin(t * 9)) : 0), t, boil);
        drawTextLine(ctx, face, x, y + 250, 40, 700, 1);
      });
      ctx.restore();
      return;
    }
    ctx.fillStyle = 'rgba(30, 60, 80, 0.25)';
    ctx.fillRect(0, 0, 1080, 1920);
    BEARS.forEach((k, i) => {
      const cx = 180 + (i % 3) * 360;
      const base = 520 + Math.floor(i / 3) * 520;
      ctx.save();
      ctx.translate(cx, base);
      ctx.scale(0.4, 0.4);
      const p = alive(k, t, i);
      drawBear(ctx, p, boil);
      if (bones) drawBearRig(ctx, p, false);
      ctx.restore();
      drawTextLine(ctx, k, cx, base + 10, 34, 700, 1);
    });
    FACES.forEach((face, i) => {
      const x = 450 + (i % 3) * 220;
      const y = 1430 + Math.floor(i / 3) * 230;
      drawGoldfish(ctx, { x, y, width: 200, rot: 0, alpha: 1, glow: 0.5 }, fishFaceOf(face, t, i, (t + i) % 3 < 1.6 ? 0.6 * Math.abs(Math.sin(t * 9)) : 0), t, boil);
      drawTextLine(ctx, face.replace('fish-', ''), x, y + 105, 26, 700, 1);
    });
    drawSalmonBent(ctx, { key: 'salmon', x: 940, y: 1780, width: 260, rot: 0, alpha: 1 }, Math.sin((2 * Math.PI * 3 * t) / LOOP_S) * 0.9, t);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: async () => new Blob([]) };
}
