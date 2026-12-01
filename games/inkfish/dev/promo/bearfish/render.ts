import { faceAt } from '../devstory/lipsync';
import type { Short } from '../short';
import { drawBear, drawFish, drawGrabPaws, drawRiver, drawSalmon, drawWaterFront, loadArt, type Art, type BearSpeech } from './art';
import { renderBearFishAudio } from './audio';
import { drawBubble, drawCredit } from './bubble';
import { drawGlints, drawPoofs, drawRipples, drawSplashes, drawThoughtCloud } from './fx';
import { createBearFishKit } from './kit';
import { speakerEnvelope, speakerWords } from './lines';
import { bearAt, bubbleAt, creditAt, fishAt, LOOP_S, salmonAt, WATERLINE, wrap, type BearState, type FishState } from './story';

/**
 * "The bear and the golden fish": a joke short with animals as the heroes (owner-approved script, 2026-12-01).
 * No narrator: the fish and the bear speak, every line is also a speech bubble, each wish is a poof.
 * story.ts has the choreography, lines.ts the voices, art.ts the painted cut-outs, fx.ts the effects.
 * `?short=bearfish&kit` shows the character kit instead.
 */

const BEAR: BearSpeech = { words: speakerWords('bear'), envelope: speakerEnvelope('bear', LOOP_S) };
const FISH: BearSpeech = { words: speakerWords('fish'), envelope: speakerEnvelope('fish', LOOP_S) };
/** Where the bear's mouth is, roughly, for the bubble's tail. */
const BEAR_MOUTH = { x: 566, y: 1040 } as const;

const fishTalking = (t: number): boolean => faceAt(FISH.words, FISH.envelope, t).mouth !== 'A';

/** The fish goes in front of the bear, except while it dives in: then the water covers it. */
function drawScene(ctx: CanvasRenderingContext2D, art: Art, t: number): void {
  const bear: BearState = bearAt(t);
  const fish: FishState = fishAt(t, fishTalking(t));
  const salmon = salmonAt(t);
  drawRiver(ctx, art);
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

export async function createBearFish(ctx: CanvasRenderingContext2D): Promise<Short> {
  const art = await loadArt();
  if (new URLSearchParams(location.search).has('kit')) return createBearFishKit(ctx, art);
  return {
    loopSeconds: LOOP_S,
    draw: (seconds: number) => drawScene(ctx, art, wrap(seconds)),
    audio: (start: number) => renderBearFishAudio(start),
  };
}
