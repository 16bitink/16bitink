import { BOIL_FPS, BOIL_FRAMES } from '../../../src/art/textures';
import { faceAt } from '../devstory/lipsync';
import type { Short } from '../short';
import { renderBearFishAudio } from '../bearfish/audio';
import { drawBubble, drawCredit } from '../bearfish/bubble';
import { drawGlints, drawPoofs, drawRipples, drawSplashes, drawThoughtCloud } from '../bearfish/fx';
import { speakerEnvelope, speakerWords } from '../bearfish/lines';
import { BEAR_BASE, BEAR_X, bubbleAt, creditAt, LOOP_S, salmonAt, WATERLINE, wrap } from '../bearfish/story';
import { drawClouds, drawRiverLines, makeScenery, makeWaterFront } from '../bearink/scenery';
import { drawBear, drawHeadOver, drawPaws } from './bear';
import { fishFaceAt, fishToWorld, MOUTH_AT } from './fishFace';
import { drawGoldfish } from './goldfish';
import { createBearAnimKit } from './kit';
import { armJoints, headCentre, levelAt, mouthWorld, poseAt, talkAt, toWorld, type Speech } from './pose';
import { drawSalmonBent, drawSalmonSplashSparkle, salmonBendAt } from './salmon';
import { CATCH_FISH, fishPlaceAt } from './catch';
import { loadParts } from './partsLoad';

/**
 * "The bear and the golden fish", animated the InkFish way (#173's story, voices, audio, bubbles, poofs and credit,
 * imported unchanged from bearfish/): the bear, the golden fish and the salmon are cut-out rigs of painted parts
 * generated in #174's style (parts.ts), laid on skeletons that move continuously; the faces are drawn in code.
 * pose.ts eases the bear's numbers between #173's key poses (arms swing, the head moves), his jaw opens with his
 * voice, he breathes and blinks; the fish's veils ripple and its face changes smoothly; the salmon flops.
 * catch.ts places the fish (nudged in his hold, carried up in his paw in the catch). The river is bearink's.
 * `?short=bearanim&kit` shows the cast instead.
 */

const BEAR: Speech = { words: speakerWords('bear'), envelope: speakerEnvelope('bear', LOOP_S) };
const FISH: Speech = { words: speakerWords('fish'), envelope: speakerEnvelope('fish', LOOP_S) };

const fishTalk = (t: number): number => {
  const m = talkAt(FISH, t);
  return m ? Math.min(1, m[0] * 1.1 + 0.1 * levelAt(FISH.envelope, t)) : 0;
};

interface Stage {
  readonly scenery: HTMLCanvasElement;
  readonly front: HTMLCanvasElement;
}

function drawScene(ctx: CanvasRenderingContext2D, stage: Stage, t: number): void {
  const boil = Math.floor(t * BOIL_FPS) % BOIL_FRAMES;
  const talking = faceAt(FISH.words, FISH.envelope, t).mouth !== 'A';
  const fish = fishPlaceAt(t, talking, BEAR);
  const salmon = salmonAt(t);
  const pose = poseAt(t, BEAR);
  ctx.drawImage(stage.scenery, 0, 0);
  drawClouds(ctx, t);
  drawRiverLines(ctx, t);
  drawGlints(ctx, t);
  ctx.save();
  ctx.translate(BEAR_X, BEAR_BASE);
  drawBear(ctx, pose, boil);
  ctx.restore();
  const underwater = fish.y > WATERLINE - 40 && !fish.held;
  const salmonIn = salmon !== null && salmon.y > WATERLINE - 60;
  const face = fishFaceAt(t, fishTalk(t));
  const bend = salmonBendAt(t);
  if (underwater) drawGoldfish(ctx, fish, face, t, boil);
  if (salmonIn) drawSalmonBent(ctx, salmon, bend, t);
  ctx.drawImage(stage.front, 0, WATERLINE - 16);
  drawRipples(ctx, t);
  if (!salmonIn) drawSalmonBent(ctx, salmon, bend, t);
  if (!underwater) drawGoldfish(ctx, fish, face, t, boil);
  // in the catch, while the fish rides up head-first beside his head it passes behind it (its veils never cross
  // his face); once it swings level over his head it is in front again
  const catching = t >= CATCH_FISH.from && t < CATCH_FISH.to;
  if (catching && fish.rot > 1.1 && fish.y > toWorld(pose, headCentre(pose)).y - 420) {
    ctx.save();
    ctx.translate(BEAR_X, BEAR_BASE);
    drawHeadOver(ctx, pose, boil);
    ctx.restore();
  }
  // his right paw over the fish's tail root (gripping); the left holds it from below, behind its belly.
  // In the catch, only once the paw is out of the water
  if (fish.held || (catching && toWorld(pose, armJoints(pose, 'r').p).y < WATERLINE - 30)) {
    ctx.save();
    ctx.translate(BEAR_X, BEAR_BASE);
    drawPaws(ctx, pose, boil, 1, ['r']);
    ctx.restore();
  }
  drawSplashes(ctx, t);
  drawSalmonSplashSparkle(ctx, t);
  drawThoughtCloud(ctx, t);
  drawPoofs(ctx, t);
  const now = bubbleAt(t);
  const fishMouth = fishToWorld(fish, MOUTH_AT);
  drawBubble(ctx, now, now?.speaker === 'fish' ? { x: fishMouth.x + 20, y: fishMouth.y - 60 } : mouthWorld(pose));
  drawCredit(ctx, creditAt(t));
}

export async function createBearAnim(ctx: CanvasRenderingContext2D): Promise<Short> {
  await loadParts();
  if (new URLSearchParams(location.search).has('kit')) return createBearAnimKit(ctx);
  const scenery = makeScenery();
  const stage: Stage = { scenery, front: makeWaterFront(scenery) };
  return {
    loopSeconds: LOOP_S,
    draw: (seconds: number) => drawScene(ctx, stage, wrap(seconds)),
    audio: (start: number) => renderBearFishAudio(start),
  };
}
