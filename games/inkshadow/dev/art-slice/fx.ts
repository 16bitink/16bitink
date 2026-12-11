import Phaser from 'phaser';
import { COLOR } from './config';
import { DEPTH } from './world';

export interface Spark {
  sprite: Phaser.GameObjects.Sprite;
  light: Phaser.GameObjects.Light;
  dir: 1 | -1;
  age: number;
}

/** Pivot of a PixelLab VFX sheet (fraction of its frame), from anims.json. */
export type Pivots = Record<'spark_bolt' | 'spark_hit', [number, number]>;

const SPARK_SPEED = 470;

/** The Spark: the painted bolt sheet (PixelLab VFX, flying +x), mirrored when cast to the left. */
export function spawnSpark(scene: Phaser.Scene, x: number, y: number, dir: 1 | -1, pivots: Pivots): Spark {
  const [px, py] = pivots.spark_bolt;
  const sprite = scene.add.sprite(x, y, 'spark_bolt').setDepth(DEPTH.fx + 2).setOrigin(dir === 1 ? px : 1 - px, py)
    .setFlipX(dir === -1);
  sprite.play('spark_bolt');
  sprite.enableFilters();
  sprite.filters?.internal.addGlow(0xff9a3c, 1.6, 0, 1, false, 10, 4);
  const light = scene.lights.addLight(x, y, 170, COLOR.spell, 2.8, 24);
  muzzle(scene, x, y, dir);
  return { sprite, light, dir, age: 0 };
}

function muzzle(scene: Phaser.Scene, x: number, y: number, dir: 1 | -1): void {
  const flash = scene.add.pointlight(x, y, 0xffd27a, 16, 0.5, 0.12).setDepth(DEPTH.fx + 3);
  scene.tweens.add({ targets: flash, radius: 8, intensity: 0, duration: 160, onComplete: () => flash.destroy() });
  const e = scene.add.particles(x, y, 'px', {
    speedX: { min: 30 * dir, max: 140 * dir }, speedY: { min: -60, max: 60 }, lifespan: 260,
    alpha: { start: 1, end: 0 }, tint: [0xfff2c0, 0xffb050], blendMode: Phaser.BlendModes.ADD, emitting: false,
  }).setDepth(DEPTH.fx + 2);
  e.explode(10);
  scene.time.delayedCall(400, () => e.destroy());
}

/** Moves the spark; returns false once it should be removed. */
export function stepSpark(s: Spark, dt: number, hits: (x: number, y: number) => boolean, solid: (x: number, y: number) => boolean): boolean {
  s.age += dt;
  s.sprite.x += s.dir * SPARK_SPEED * dt;
  const x = Math.round(s.sprite.x);
  s.sprite.setX(x);
  s.light.setPosition(x, s.sprite.y);
  s.light.intensity = 2.4 + Math.sin(s.age * 60) * 0.4;
  return !(hits(x, s.sprite.y) || solid(x, s.sprite.y) || s.age > 1.4);
}

export function killSpark(scene: Phaser.Scene, s: Spark): void {
  s.sprite.destroy();
  scene.lights.removeLight(s.light);
}

/** The hit: the painted burst sheet (amber star and sparks, violet ink drops) plus a light flash and shake. */
export function hitBurst(scene: Phaser.Scene, x: number, y: number, dir: 1 | -1, pivots: Pivots): void {
  const [px, py] = pivots.spark_hit;
  const burst = scene.add.sprite(x, y, 'spark_hit').setOrigin(dir === 1 ? px : 1 - px, py).setFlipX(dir === -1)
    .setDepth(DEPTH.fx + 3);
  burst.enableFilters();
  burst.filters?.internal.addGlow(0xffb060, 1.2, 0, 1, false, 10, 4);
  burst.play('spark_hit');
  burst.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => burst.destroy());
  const light = scene.lights.addLight(x, y, 240, 0xffe0a0, 3.6, 30);
  scene.tweens.add({ targets: light, intensity: 0, duration: 340, onComplete: () => scene.lights.removeLight(light) });
  scene.cameras.main.shake(90, 0.003);
}

// ---------------------------------------------------------------- shadow pool and the called shadow
export interface Pool {
  image: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  light: Phaser.GameObjects.Light;
  x: number;
  y: number;
}

export function spawnPool(scene: Phaser.Scene, x: number, y: number, chance: number): Pool {
  const image = scene.add.image(x, y + 1, 'pool').setOrigin(0.5, 1).setTint(COLOR.shadowRim)
    .setDepth(DEPTH.actors - 1).setScale(0.2, 1);
  image.enableFilters();
  image.filters?.internal.addGlow(COLOR.shadowRim, 3, 0, 1, false, 10, 6);
  scene.tweens.add({ targets: image, scaleX: 1, duration: 260, ease: 'Back.easeOut' });
  const label = scene.add.text(x, y - 40, `Call ${chance}%`, {
    fontFamily: 'ArkPixel', fontSize: '12px', color: '#d6e6ff', stroke: '#05070e', strokeThickness: 3,
  }).setOrigin(0.5, 1).setDepth(DEPTH.fx + 4).setResolution(1).setAlpha(0);
  scene.tweens.add({ targets: label, alpha: 1, y: y - 46, duration: 300, delay: 150 });
  const light = scene.lights.addLight(x, y - 6, 90, COLOR.shadowRim, 1.4, 12);
  return { image, label, light, x, y };
}

export interface Shadow {
  body: Phaser.GameObjects.Sprite;
  eyes: Phaser.GameObjects.Sprite;
}

export function riseShadow(scene: Phaser.Scene, pool: Pool, origin: [number, number]): Shadow {
  pool.label.setText('Bound!').setColor('#9fc4ff');
  scene.tweens.add({ targets: pool.label, alpha: 0, y: pool.y - 48, delay: 500, duration: 500 });
  scene.tweens.add({ targets: pool.image, scaleX: 0.3, alpha: 0, delay: 250, duration: 450 });
  const body = scene.add.sprite(pool.x, pool.y, 'rat_idle').setOrigin(origin[0], origin[1]).setDepth(DEPTH.actors + 1)
    .setTint(0x06060d).setTintMode(Phaser.TintModes.FILL).setScale(1, 0);
  body.enableFilters();
  body.filters?.internal.addGlow(COLOR.shadowRim, 3.5, 0.4, 1, false, 12, 6);
  body.play('rat_idle');
  const eyes = scene.add.sprite(pool.x, pool.y, 'rat_idle_eyes').setOrigin(origin[0], origin[1]).setDepth(DEPTH.actors + 2)
    .setTint(0xcfe6ff).setBlendMode(Phaser.BlendModes.ADD).setScale(1, 0);
  eyes.enableFilters();
  eyes.filters?.internal.addGlow(0x9fd0ff, 6, 0, 1, false, 10, 6);
  body.on(Phaser.Animations.Events.ANIMATION_UPDATE, () => eyes.setFrame(body.frame.name));
  scene.tweens.add({ targets: [body, eyes], scaleY: 1, duration: 650, ease: 'Back.easeOut' });
  const rise = scene.add.particles(pool.x, pool.y, 'px', {
    x: { min: -18, max: 18 }, speedY: { min: -70, max: -20 }, lifespan: 700, alpha: { start: 1, end: 0 },
    tint: [COLOR.shadowRim, 0x9fd0ff, 0x1a2a60], blendMode: Phaser.BlendModes.ADD, frequency: 18, duration: 700,
  }).setDepth(DEPTH.fx);
  scene.time.delayedCall(1600, () => rise.destroy());
  scene.tweens.add({ targets: pool.light, intensity: 2.6, radius: 140, yoyo: true, duration: 350 });
  return { body, eyes };
}
