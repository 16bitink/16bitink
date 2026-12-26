import { createGameCard } from '../../bitecomp/gameCard';
import { lerp, ramp } from '../../short';
import { W, H, type DrawScene, type SceneClock, type SceneSound } from '../contract';

/** The breath of fresh air: InkFish as it looks in the game, the smallest fish eating its way up. Then back inside. */

const card = createGameCard();

export const draw: DrawScene = (ctx, c) => {
  const { t } = c;
  // Close on the little fish while he talks of being the one who swallows; out to the whole sea on the game's name.
  const z = lerp(1.95 + 0.05 * t, 1, ramp(t, c.at('inkfish') - 0.45, c.at('inkfish') + 0.35));
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2 - (z - 1) * 20, -H / 2);
  card.draw(ctx, t, 0, c.at('and you eat') + 0.6, c.at('no ads') + 0.1, 1);
  ctx.restore();
  // "Back inside": a mouth closes over the picture, from its edges in.
  const shut = ramp(t, c.at('back inside') + 0.05, c.dur - 0.12);
  if (shut <= 0) return;
  const r = Math.hypot(W, H) * 0.52 * (1 - shut);
  ctx.save();
  ctx.fillStyle = '#5a1a20';
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.ellipse(W / 2, H * 0.52, r * 1.15, r, 0, 0, Math.PI * 2, true);
  ctx.fill();
  ctx.lineWidth = 26;
  ctx.strokeStyle = '#e8788c';
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 0.52, r * 1.15, r, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
};

export const sounds = (c: SceneClock): readonly SceneSound[] => {
  const eat = c.at('and you eat') + 0.6;
  return [
    { sfx: 'splash', at: 0.3, gain: 0.16 }, { sfx: 'eat', at: eat - 0.4, gain: 0.2 }, { sfx: 'eat', at: eat + 0.5, gain: 0.2 }, { sfx: 'grow', at: eat + 1.3, gain: 0.18 }, { sfx: 'click', at: c.at('no ads'), gain: 0.12 },
    { sfx: 'eatBig', at: c.dur - 0.4, gain: 0.2 },
  ];
};
