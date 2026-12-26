/** "Who Gets Eaten LAST?": the food chain of the glowing sea, which turns out to be a circle. */
import { PREY_COLORS, type PreySkin } from '../../../src/engine/fish';
import { makeActor } from '../actors';
import { drawLine } from '../lettering';
import { EMBER_MAW, FLESH_MAW, giveMaw, STONE_MAW } from '../maw';
import { createSea3d } from '../sea3d';
import { makeBursts } from '../sparks';
import { ramp, VIDEO, wrap, type Short } from '../timing';
import { audio } from './audio';
import { BEAT, LOOP_S } from './beats';
import { shotAt } from './camera';
import { SEA, SEA_SEED } from './sea';
import { BURSTS, FRIENDS, friendAt, giantAt, hunterAt, lanternAt, playerAt } from './story';
import { makeThroat } from './throat';
import { CREDIT, creditAlpha, LINE_GAP, LINE_Y, lineAlpha, LINES } from './words';

const FRIEND_SKINS: readonly PreySkin[] = ['ember', 'rose', 'ember', 'prey', 'rose'];
/** How dark it is between the jaws, on the way in. */
const gulpDark = (t: number): number => ramp(t, BEAT.engulf - 0.14, BEAT.engulf - 0.02) * (1 - ramp(t, BEAT.engulf, BEAT.engulf + 0.25));

export function createFoodChain3d(host: HTMLElement, ctx: CanvasRenderingContext2D): Short {
  const sea = createSea3d(host, SEA, SEA_SEED);
  const { place, stage } = sea;
  const lantern = makeActor(place, 'prey', 'prey', PREY_COLORS.prey, 2.6);
  const friends = FRIENDS.map((f, i) => ({ f, actor: makeActor(place, 'prey', FRIEND_SKINS[i]!, PREY_COLORS[FRIEND_SKINS[i]!], 2.6) }));
  const player = makeActor(place, 'player', 'player', '#5fd8ff', 1.7);
  const hunter = makeActor(place, 'hunter', 'hunter', '#ff6a1c', 1.3);
  const giant = makeActor(place, 'reefback', 'reefback', '#ff5a1c', 1);
  const pulse = { value: 0 };
  giveMaw(player.fish, 'player', FLESH_MAW, pulse);
  giveMaw(hunter.fish, 'hunter', EMBER_MAW, pulse);
  giveMaw(giant.fish, 'reefback', STONE_MAW, pulse);
  const throat = makeThroat(place.group);
  const bursts = makeBursts(place.group, BURSTS);
  stage.onFit((px) => (bursts.px.value = px));

  const words = (t: number): void => {
    LINES.forEach((line, i) => drawLine(ctx, line.text, LINE_Y + (i === LINES.length - 1 ? LINE_GAP : 0), line.size, lineAlpha(line, t)));
    drawLine(ctx, CREDIT.text, CREDIT.y, CREDIT.size, creditAlpha(t), 700);
  };
  return {
    loopSeconds: LOOP_S,
    audio,
    draw(seconds) {
      const t = wrap(seconds, LOOP_S);
      lantern.set(lanternAt(t));
      friends.forEach(({ f, actor }) => actor.set(friendAt(f, t)));
      player.set(playerAt(t));
      hunter.set(hunterAt(t));
      giant.set(giantAt(t));
      bursts.set(t);
      pulse.value = t;
      const shot = shotAt(t);
      throat.set(t >= BEAT.engulf && t < BEAT.out + 0.3, t);
      ctx.drawImage(sea.draw(shot), 0, 0, VIDEO.width, VIDEO.height);
      const dark = gulpDark(t);
      if (dark > 0) {
        ctx.fillStyle = `rgba(16, 2, 8, ${dark})`;
        ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
      }
      words(t);
    },
  };
}
