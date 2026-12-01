import { faceAt } from '../devstory/lipsync';
import type { Short } from '../short';
import { renderBearFishAudio } from '../bearfish/audio';
import { drawBubble, drawCredit } from '../bearfish/bubble';
import { drawGlints, drawPoofs, drawRipples, drawSplashes, drawThoughtCloud } from '../bearfish/fx';
import { speakerEnvelope, speakerWords } from '../bearfish/lines';
import { bearAt, bubbleAt, creditAt, fishAt, LOOP_S, salmonAt, WATERLINE, wrap, type BearState, type FishState } from '../bearfish/story';
import { drawBear, drawFish, drawGrabPaws, drawSalmon, drawScenery, drawWaterFront, loadArt, type Art, type BearSpeech } from './art';
import { BEAR_MOUTH } from './hold';
import { createBearInkKit } from './kit';
import { drawClouds, drawRiverLines } from './scenery';

/**
 * "The bear and the golden fish" in the InkFish pen-and-ink look: #173 (bearfish/) with new art.
 * The story, timing, voices, audio, bubbles, poofs and effects are #173's own modules, imported unchanged;
 * only the pictures differ: the restyled ink cut-outs (art.ts) and the river drawn in code (scenery.ts).
 * `?short=bearink&kit` shows the character kit instead.
 */

const BEAR: BearSpeech = { words: speakerWords('bear'), envelope: speakerEnvelope('bear', LOOP_S) };
const FISH: BearSpeech = { words: speakerWords('fish'), envelope: speakerEnvelope('fish', LOOP_S) };

const fishTalking = (t: number): boolean => faceAt(FISH.words, FISH.envelope, t).mouth !== 'A';

/** The fish goes in front of the bear, except while it dives in: then the water covers it. */
function drawScene(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  const bear: BearState = bearAt(t);
  const fish: FishState = fishAt(t, fishTalking(t));
  const salmon = salmonAt(t);
  drawScenery(ctx, art);
  drawClouds(ctx, t);
  drawRiverLines(ctx, t);
  drawGlints(ctx, t);
  drawBear(ctx, art, bear, t, BEAR);
  const underwater = fish.y > WATERLINE - 40 && !fish.held;
  const salmonIn = salmon !== null && salmon.y > WATERLINE - 60;
  if (underwater) drawFish(ctx, art, fish);
  if (salmonIn) drawSalmon(ctx, art, salmon);
  drawWaterFront(ctx, art);
  drawRipples(ctx, t);
  if (!salmonIn) drawSalmon(ctx, art, salmon);
  if (!underwater) drawFish(ctx, art, fish);
  if (fish.held) drawGrabPaws(ctx, art, bear, bear.to === 'grab' ? bear.mix : bear.from === 'grab' ? 1 - bear.mix : 0);
  drawSplashes(ctx, t);
  drawThoughtCloud(ctx, t);
  drawPoofs(ctx, t);
  const now = bubbleAt(t);
  drawBubble(ctx, now, now?.speaker === 'fish' ? { x: fish.x - fish.width * 0.25, y: fish.y - 40 } : BEAR_MOUTH);
  drawCredit(ctx, creditAt(t));
}

export async function createBearInk(ctx: CanvasRenderingContext2D): Promise<Short> {
  const art = await loadArt();
  if (new URLSearchParams(location.search).has('kit')) return createBearInkKit(ctx, art);
  return {
    loopSeconds: LOOP_S,
    draw: (seconds: number) => drawScene(ctx, art, wrap(seconds)),
    audio: (start: number) => renderBearFishAudio(start),
  };
}
