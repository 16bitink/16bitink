import Phaser from 'phaser';
import { ensureTexture } from '../art/textures';
import { FX_KEYS, FX_PX, fxBakes } from '../art/world/fxArt';

/**
 * Short-lived juice in world px: the bite's snap marks, bubbles, the ring's
 * stars, hearts popping off the player, sparks. Each burst is a few images
 * tweened and destroyed; all drawn with the Pen (src/art/world/fxArt.ts).
 */
export class Fx {
  constructor(private readonly scene: Phaser.Scene, private readonly layer: Phaser.GameObjects.Container) {
    for (const b of fxBakes()) ensureTexture(scene, b.key, b.make);
  }

  private img(key: string, x: number, y: number, size: number): Phaser.GameObjects.Image {
    const im = this.scene.add.image(x, y, key).setScale(size / FX_PX);
    this.layer.add(im);
    return im;
  }

  /** The jaws' snap: three strokes flung out, facing `angle`. */
  snap(x: number, y: number, angle: number, size: number): void {
    const im = this.img(FX_KEYS.snap, x, y, size * 0.5).setRotation(angle).setAlpha(0);
    this.scene.tweens.add({ targets: im, alpha: { from: 1, to: 0 }, scale: { from: (size * 0.5) / FX_PX, to: (size * 1.3) / FX_PX }, duration: 260, ease: 'Quad.easeOut', onComplete: () => im.destroy() });
  }

  /** Bubbles spreading out and rising (a gulp, a pop, a dash's wake). */
  bubbles(x: number, y: number, size: number, n: number, spread = 1, drift = { x: 0, y: -0.6 }): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      const s = size * (0.18 + Math.random() * 0.22);
      const im = this.img(FX_KEYS.bubble, x, y, s);
      const d = size * spread * (0.5 + Math.random() * 0.6);
      this.scene.tweens.add({
        targets: im, x: x + Math.cos(a) * d + drift.x * size, y: y + Math.sin(a) * d + drift.y * size, alpha: 0,
        scale: (s * 0.4) / FX_PX, duration: 420 + Math.random() * 260, ease: 'Cubic.easeOut', onComplete: () => im.destroy(),
      });
    }
  }

  /** Gold stars bursting from a collected ring. */
  stars(x: number, y: number, size: number, n = 9): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const s = size * (0.3 + (i % 3) * 0.12);
      const im = this.img(FX_KEYS.star, x, y, s).setRotation(a);
      this.scene.tweens.add({
        targets: im, x: x + Math.cos(a) * size * 1.6, y: y + Math.sin(a) * size * 1.6, rotation: a + 1.4, alpha: 0, scale: (s * 0.3) / FX_PX,
        duration: 700, delay: i * 18, ease: 'Cubic.easeOut', onComplete: () => im.destroy(),
      });
    }
  }

  /** One star twinkling in place (a ring waiting to be found). */
  twinkle(x: number, y: number, size: number): void {
    const im = this.img(FX_KEYS.star, x, y, size).setAlpha(0).setScale(0.01);
    this.scene.tweens.add({ targets: im, alpha: { from: 1, to: 0 }, scale: size / FX_PX, rotation: 0.8, duration: 520, ease: 'Sine.easeOut', onComplete: () => im.destroy() });
  }

  /** A heart lifting off and fading: a heart lost. */
  heart(x: number, y: number, size: number): void {
    const im = this.img(FX_KEYS.heart, x, y, size * 0.4);
    this.scene.tweens.add({ targets: im, y: y - size * 1.6, scale: (size * 0.75) / FX_PX, alpha: { from: 1, to: 0 }, duration: 900, ease: 'Quad.easeOut', onComplete: () => im.destroy() });
  }

  sparks(x: number, y: number, size: number): void {
    for (let i = 0; i < 3; i++) {
      const im = this.img(FX_KEYS.spark(i), x, y, size).setRotation(i * 2.1).setAlpha(0.95);
      this.scene.tweens.add({ targets: im, scale: (size * 1.5) / FX_PX, alpha: 0, rotation: i * 2.1 + 0.6, duration: 380, delay: i * 70, onComplete: () => im.destroy() });
    }
  }

  /** An ink ring widening out of a popped cell. */
  popRing(x: number, y: number, size: number): void {
    const g = this.scene.add.graphics();
    this.layer.add(g);
    const state = { r: size * 0.6, a: 0.9 };
    this.scene.tweens.add({
      targets: state, r: size * 1.6, a: 0, duration: 420, ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        g.lineStyle(Math.max(2, size * 0.05), 0x1b1a1f, state.a);
        g.strokeCircle(x, y, state.r);
        g.lineStyle(Math.max(1, size * 0.02), 0x3d6774, state.a * 0.6);
        g.strokeCircle(x, y, state.r * 0.86);
      },
      onComplete: () => g.destroy(),
    });
  }
}
