import Phaser from 'phaser';
import { LIGHT_KEYS, LIGHT_PX } from '../art/world/lightArt';
import { UNIT_PX } from '../art/palette';
import type { SimView } from '../sim/types';
import type { DecorCam } from './worldDecor';

/**
 * The night: one small render texture over the view, filled blue-black and
 * with soft holes erased by the pre-made light texture (the pool round the
 * player, each Glowbug flash, a vent's glow, glowing eyes). It is a quarter
 * of the screen's size and stretched (the light is soft anyway), so a frame
 * costs one tiny fill, a few stamps and one full-screen quad: no canvas work.
 */
const WU = UNIT_PX;
const SCALE = 0.25;
const NIGHT = 0x050a1a;
const DEEPEST = 0.86;

export class NightLayer {
  private rt: Phaser.GameObjects.RenderTexture | null = null;
  private readonly light: Phaser.GameObjects.Image;
  /** The lamp's light on the water inside the pool (under the cells, added). */
  private lamp: Phaser.GameObjects.Image | null = null;
  private w = 0;
  private h = 0;

  constructor(private readonly scene: Phaser.Scene, private readonly depth: number, private readonly onCreate: (o: Phaser.GameObjects.GameObject) => void) {
    this.light = new Phaser.GameObjects.Image(scene, 0, 0, LIGHT_KEYS.pool);
  }

  /** Is the scene dark enough to hide things (for the reveal marks)? */
  static isDark(view: SimView): boolean {
    return (view.dark?.level ?? 0) > 0.3;
  }

  update(view: SimView, cam: DecorCam, dpr: number): void {
    const dark = view.dark ?? null;
    const level = dark?.level ?? 0;
    if (!dark || level < 0.01) {
      this.rt?.setVisible(false);
      this.lamp?.setVisible(false);
      return;
    }
    if (!this.lamp) {
      this.lamp = this.scene.add.image(0, 0, LIGHT_KEYS.pool).setDepth(16).setBlendMode(Phaser.BlendModes.ADD).setTint(0x6fb4c4);
      this.onCreate(this.lamp);
    }
    this.lamp.setVisible(true).setPosition(view.player.x * WU, view.player.y * WU).setScale((dark.light * 1.1 * WU * 2) / LIGHT_PX).setAlpha(0.55 * level);
    const w = Math.max(16, Math.ceil(cam.cssW * dpr * SCALE));
    const h = Math.max(16, Math.ceil(cam.cssH * dpr * SCALE));
    if (!this.rt) {
      this.rt = this.scene.add.renderTexture(0, 0, w, h).setOrigin(0, 0).setDepth(this.depth);
      this.onCreate(this.rt);
    } else if (w !== this.w || h !== this.h) this.rt.resize(w, h);
    this.w = w;
    this.h = h;
    const hx = cam.cssW / 2 / cam.zoom;
    const hy = cam.cssH / 2 / cam.zoom;
    const left = cam.x - hx;
    const top = cam.y - hy;
    const px = w / (2 * hx); // rt px per world unit
    const rt = this.rt.setVisible(true);
    rt.clear();
    rt.fill(NIGHT, DEEPEST * level);
    const stamp = (x: number, y: number, r: number, a: number): void => {
      const sx = (x - left) * px;
      const sy = (y - top) * px;
      const rp = r * px;
      if (sx + rp < 0 || sy + rp < 0 || sx - rp > w || sy - rp > h || a <= 0.01) return;
      this.light.setScale((rp * 2) / LIGHT_PX).setAlpha(Math.min(1, a));
      rt.erase(this.light, sx, sy);
    };
    const p = view.player;
    stamp(p.x, p.y, dark.light * 1.25, 1);
    for (const s of dark.sources) stamp(s.x, s.y, s.r * 1.15, 0.35 + 0.65 * s.strength);
    rt.render();
    rt.setPosition(left * WU, top * WU).setDisplaySize(2 * hx * WU, 2 * hy * WU);
  }

  destroy(): void {
    this.rt?.destroy();
    this.lamp?.destroy();
    this.light.destroy();
  }
}
