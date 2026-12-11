import Phaser from 'phaser';

/**
 * Camera colour grade, applied after the scene is lit:
 * 1. bloom: only the bright parts (bright-pass colour matrix), blurred and added back, so flames,
 *    the lantern and the Spark spill coloured light into the dark around them;
 * 2. split tone: a palette ramp (ink-blue shadows -> teal-slate mids -> amber highs -> cream) mapped
 *    from brightness and soft-lit over the frame: deeper cool shadows, warmer lights, more contrast;
 * 3. a lift and saturation pass so the mid tones open up instead of sinking to black.
 * Strengths are exported so the review screenshots can be compared at other settings (?grade=0).
 */
export const GRADE = {
  bloomCut: 0.6, // brightness below this does not bloom
  bloomAmount: 0.5,
  bloomBlur: 2,
  tone: 0.55,
  lift: 1.18,
  saturate: 0.35,
} as const;

const RAMP = [
  { start: 0, end: 0.18, colorStart: 0x04060e, colorEnd: 0x10203a },
  { start: 0.18, end: 0.45, colorStart: 0x10203a, colorEnd: 0x3a6a78 },
  { start: 0.45, end: 0.75, colorStart: 0x3a6a78, colorEnd: 0xe0a060 },
  { start: 0.75, end: 1, colorStart: 0xe0a060, colorEnd: 0xfff2d8 },
];

export function applyGrade(cam: Phaser.Cameras.Scene2D.Camera): void {
  const bloom = cam.filters.external.addParallelFilters();
  const pass = bloom.top.addColorMatrix();
  const k = 1 / (1 - GRADE.bloomCut);
  const o = -GRADE.bloomCut * k * 255;
  pass.colorMatrix.set([k, 0, 0, 0, o, 0, k, 0, 0, o, 0, 0, k, 0, o, 0, 0, 0, 1, 0]);
  bloom.top.addBlur(1, GRADE.bloomBlur, GRADE.bloomBlur, 1, 0xffffff, 6);
  bloom.blend.blendMode = Phaser.BlendModes.ADD;
  bloom.blend.amount = GRADE.bloomAmount;

  const tone = cam.filters.external.addParallelFilters();
  tone.top.addGradientMap({ ramp: RAMP });
  tone.blend.blendMode = Phaser.BlendModes.SOFT_LIGHT;
  tone.blend.amount = GRADE.tone;

  const lift = cam.filters.external.addColorMatrix();
  lift.colorMatrix.saturate(GRADE.saturate);
  lift.colorMatrix.brightness(GRADE.lift, true);
}
