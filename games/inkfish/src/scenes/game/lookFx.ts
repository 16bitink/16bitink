import Phaser from 'phaser';
import {
  ART_RES, ensureFireworkTextures, ensureFlakeTextures, ensureGarlandTextures, ensurePresentTextures, fireworkKey, flakeKey, garlandGlowKey, garlandKey, GLOW_KEY,
} from '../../art/textures';
import { CRYSTAL_KIND, FIREWORK_COLORS, FIREWORK_KINDS, GARLAND } from '../../art/seasonArt';
import { SHORE_PARALLAX } from '../../levels/shore';
import type { DailyLook } from '../../levels/dailyLook';
import { createRng, rangeOf, type Rng } from '../../logic/rng';
import { hashUnit, SKY } from '../../logic/water';
import type { Ring } from './ring';

/**
 * What a daily adds above the water (levels/dailyLook.ts): snow that melts as
 * it lands on the surface, strings of fairy lights along the shore, fireworks
 * that light the water. Nothing here touches the sea's own drawing or play.
 */

/** Soft specks, and the odd small crystal among them. */
const SPECKS = 58;
const CRYSTALS = 3;
const FLAKES = SPECKS + CRYSTALS;
/** Flakes' fall speed range, world units per second, and their sideways sway. */
const FALL: readonly [number, number] = [38, 84];
const MELT_MS = 380;
const BURST_EVERY_MS: readonly [number, number] = [1500, 3000];

/** Whether the camera can see any sky: everything here sleeps while you're deep. */
const skyInView = (view: Phaser.Geom.Rectangle): boolean => view.top < SKY.surfaceY - 30;

interface Flake {
  readonly sprite: Phaser.GameObjects.Image;
  fall: number;
  sway: number;
  size: number;
  meltedAt: number;
  /** Multiplies the fall speed. */
  speed: number;
}

function respawn(f: Flake, view: Phaser.Geom.Rectangle, rng: Rng, anywhere: boolean): void {
  const top = Math.max(view.top - 40, -SKY.height);
  const y = anywhere ? rangeOf(rng, top, SKY.surfaceY - 6) : top;
  f.meltedAt = -1;
  f.fall = rangeOf(rng, FALL[0], FALL[1]) * f.speed;
  f.sprite.setPosition(rangeOf(rng, view.left - 40, view.right + 40), y).setAlpha(0.95).setScale(f.size);
}

/** Snow drifting down above the water and melting where it touches the surface. */
function snowFall(scene: Phaser.Scene, rng: Rng): void {
  ensureFlakeTextures(scene);
  const flakes: Flake[] = Array.from({ length: FLAKES }, (_, i) => {
    const kind = i < SPECKS ? i % 4 : CRYSTAL_KIND;
    const size = (kind === CRYSTAL_KIND ? 0.62 : rangeOf(rng, 0.8, 1.2)) / ART_RES;
    const sprite = scene.add.image(0, -9999, flakeKey(kind)).setDepth(2.5).setVisible(false);
    // Bigger specks fall a little faster: near and far snow.
    return { sprite, fall: 60, sway: rng() * Math.PI * 2, size, meltedAt: -1, speed: kind === CRYSTAL_KIND ? 0.7 : 0.75 + kind * 0.15 };
  });
  let placed = false;
  const onUpdate = (time: number, delta: number): void => {
    const view = scene.cameras.main.worldView;
    const awake = skyInView(view);
    const dt = Math.min(delta, 50) / 1000;
    for (const f of flakes) {
      f.sprite.setVisible(awake);
      if (!awake) continue;
      if (!placed) respawn(f, view, rng, true);
      const s = f.sprite;
      if (f.meltedAt >= 0) {
        // On the water: it spreads a little, thins out and is gone.
        const u = (time - f.meltedAt) / MELT_MS;
        if (u >= 1) respawn(f, view, rng, false);
        else s.setAlpha(0.95 * (1 - u)).setScale(f.size * (1 + u * 0.5), f.size * (1 - u * 0.6));
        continue;
      }
      s.y += f.fall * dt;
      // Thinner snow over the HUD's corners (name and goal, buttons), so the top band stays readable.
      const sx = (s.x - view.left) / view.width;
      const sy = (s.y - view.top) / view.height;
      s.setAlpha(sy < 0.32 && (sx < 0.42 || sx > 0.72) ? 0.2 : 0.95);
      s.x += Math.sin(time / 900 + f.sway) * 16 * dt;
      s.rotation += dt * (f.sway - 3);
      if (s.y >= SKY.surfaceY + 2) {
        f.meltedAt = time;
        s.y = SKY.surfaceY + 4;
        s.rotation = 0;
      } else if (s.x < view.left - 80 || s.x > view.right + 80 || s.y < view.top - 120) respawn(f, view, rng, true);
    }
    placed = placed || awake;
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate));
}

/** Strings of lights strung along the horizon between posts, twinkling in two halves. */
function fairyLights(scene: Phaser.Scene, width: number, ring: Ring): void {
  ensureGarlandTextures(scene);
  const count = Math.max(2, Math.round(width / GARLAND.w));
  const span = width / count;
  const spans = Array.from({ length: count }, (_, i) => {
    const x = span * (i + 0.5);
    const origin = (GARLAND.h - 4) / GARLAND.h;
    const place = (img: Phaser.GameObjects.Image): Phaser.GameObjects.Image =>
      img.setOrigin(0.5, origin).setScrollFactor(SHORE_PARALLAX, 1).setScale(span / GARLAND.w / ART_RES, 1 / ART_RES);
    const wire = place(scene.add.image(x, SKY.surfaceY + 3, garlandKey)).setDepth(1.6);
    const glows = [0, 1].map((p) => place(scene.add.image(x, SKY.surfaceY + 3, garlandGlowKey(p))).setDepth(1.7));
    return { wire, glows };
  });
  ring.addParallax(spans.flatMap((s) => [s.wire, ...s.glows]), SHORE_PARALLAX, width);
  const onUpdate = (time: number): void => {
    // The two halves swap: one brightens as the other dims.
    const a = 0.5 + 0.5 * Math.sin(time / 520);
    for (const s of spans) {
      s.glows[0]!.setAlpha(0.25 + 0.7 * a);
      s.glows[1]!.setAlpha(0.25 + 0.7 * (1 - a));
    }
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate));
}

/** A rocket climbs, bursts over the surface, and its colour washes over the water below before it fades. */
function burst(scene: Phaser.Scene, view: Phaser.Geom.Rectangle, rng: Rng): void {
  const kind = Math.floor(rng() * FIREWORK_KINDS);
  const top = Math.max(view.top + 60, -SKY.height + 110);
  const x = rangeOf(rng, view.left + view.width * 0.12, view.right - view.width * 0.12);
  const y = rangeOf(rng, top, Math.max(top + 1, SKY.surfaceY - 130));
  const tint = Phaser.Display.Color.HexStringToColor(FIREWORK_COLORS[kind]!).color;
  const rocket = scene.add.image(x, SKY.surfaceY - 10, GLOW_KEY).setDepth(2.4).setTint(tint).setScale(0.12).setAlpha(0.9);
  scene.tweens.add({
    targets: rocket, y, duration: 420, ease: 'Quad.easeOut',
    onComplete: () => {
      rocket.destroy();
      const flash = scene.add.image(x, y, fireworkKey(kind)).setDepth(2.4).setScale(0.2 / ART_RES).setAlpha(1);
      scene.tweens.add({ targets: flash, scale: 0.8 / ART_RES, duration: 520, ease: 'Cubic.easeOut' });
      scene.tweens.add({ targets: flash, alpha: 0, delay: 760, duration: 900, onComplete: () => flash.destroy() });
      // The water takes the colour: a broad soft wash under the burst.
      const wash = scene.add.image(x, SKY.surfaceY + 70, GLOW_KEY).setDepth(2.2).setTint(tint).setScale(7, 3.2).setAlpha(0);
      scene.tweens.add({ targets: wash, alpha: 0.42, duration: 260, yoyo: true, hold: 360, onComplete: () => wash.destroy() });
    },
  });
}

/** Fireworks every couple of seconds while the sky is in view. */
function fireworks(scene: Phaser.Scene, rng: Rng): void {
  ensureFireworkTextures(scene);
  let timer: Phaser.Time.TimerEvent | null = null;
  const schedule = (): void => {
    timer = scene.time.delayedCall(rangeOf(rng, BURST_EVERY_MS[0], BURST_EVERY_MS[1]), () => {
      const view = scene.cameras.main.worldView;
      if (skyInView(view)) burst(scene, view, rng);
      schedule();
    });
  };
  schedule();
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => timer?.remove(false));
}

/** Sets up whatever the level's look asks for above the water. */
export function createLookFx(scene: Phaser.Scene, level: { readonly id: string }, look: DailyLook, width: number, ring: Ring): void {
  const rng = createRng(Math.floor(hashUnit(level.id, 61) * 1e6) + 1);
  if (look.winterSky) snowFall(scene, rng);
  if (look.fairyLights) fairyLights(scene, width, ring);
  if (look.fireworks) fireworks(scene, rng);
  if (look.presents) ensurePresentTextures(scene);
}
