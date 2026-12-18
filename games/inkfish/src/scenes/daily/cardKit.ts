import { isPhone, TEXT_MIN, TOUCH } from '@16bitink/game-sdk';
import Phaser from 'phaser';
import { ensureFishTextures, fishKey } from '../../art/textures';
import { bodyProportions } from '../../art/fishArt';
import type { PlayerFishId } from '../../levels/types';
import { fullViewSize, toView } from '../hidpi';
import { inkButton, inkText, INK_HEX, wobblyRect, type ButtonOpts } from '../ui';

/**
 * The daily's cards share this (as InkSnake's): a paper card built top-down
 * with a cursor (each piece says how tall it is), centred on the screen and
 * fitted to it. On a phone it keeps the phone minimums (text, 44 px
 * targets, 8 px gaps): a card taller than the screen scrolls, never shrinks.
 */

export const SOFT_INK = '#5b5446';
export const GOLD_INK = '#a0622c';
/** The daily's own colour: sea green, which no map node or button uses. */
export const SEA_GREEN = 0x2f7d6b;
export const SEA_GREEN_INK = '#2f7d6b';
export const CARD_W = 460;
const PAD = 30;
export const TEXT_W = CARD_W - PAD * 2;
/** Room kept round a card, CSS px. */
const ROOM = { x: 16, y: 20 } as const;
/** Caveat has a small x-height: hand lettering adds this to the phone minimums (game-sdk phone.ts). */
const HAND_EXTRA = 2;
const PAPER = 0xfffaf0;
/** A button row's margin from the card's edges, and the room kept each side of a label inside its box, card units. */
const BUTTON_MARGIN = 14;
const BUTTON_ROOM = 12;
/** CSS px per unit for a card on a phone held on its side. */
const SIDE_FIT = 0.82;

export type TextRole = 'body' | 'small';

export class CardBuilder {
  readonly root: Phaser.GameObjects.Container;
  y = 26;
  readonly phone: boolean;
  /** CSS px per card unit on a phone, chosen up front (by width) so minimums can be met; 0 elsewhere (fitted at the end). */
  private readonly fit: number;

  constructor(private readonly scene: Phaser.Scene, private readonly seed: number) {
    this.root = scene.add.container(0, 0);
    const css = fullViewSize(scene);
    this.phone = isPhone(css);
    // A phone draws the card as big as its width allows (never past full size), on its side a little smaller: it scrolls.
    this.fit = this.phone ? Math.min(css.width > css.height ? SIDE_FIT : 1, (css.width - ROOM.x) / CARD_W) : 0;
  }

  /** A font size in card units, raised on a phone so it draws at least the role's minimum. */
  size(units: number, role: TextRole = 'body'): number {
    return this.phone ? Math.max(units, (TEXT_MIN[role] + HAND_EXTRA) / this.fit) : units;
  }

  /** A target's height in card units, at least 44 CSS px on a phone (48 for `comfy`). */
  tap(units: number, comfy = false): number {
    return this.phone ? Math.max(units, (comfy ? TOUCH.comfy : TOUCH.min) / this.fit) : units;
  }

  /** A gap between targets, at least 8 CSS px on a phone. */
  gap(units: number): number {
    return this.phone ? Math.max(units, TOUCH.gap / this.fit) : units;
  }

  /** A line (or a wrapped paragraph) of hand lettering, centred. */
  text(s: string, size: number, color?: string, gap = 6, role: TextRole = 'body'): Phaser.GameObjects.Text {
    const t = inkText(this.scene, 0, this.y, s, this.size(size, role), color).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(TEXT_W);
    this.root.add(t);
    this.y += t.height + gap;
    return t;
  }

  /** Room for something `h` tall, placed by `put` at its centre line. */
  block(h: number, put: (cy: number) => Phaser.GameObjects.GameObject | readonly Phaser.GameObjects.GameObject[], gap = 10): void {
    const objs = put(this.y + h / 2);
    this.root.add(Array.isArray(objs) ? [...objs] : [objs as Phaser.GameObjects.GameObject]);
    this.y += h + gap;
  }

  /**
   * A row of buttons side by side, sharing the card's width. Every label fits
   * inside its box with room each side: the buttons widen first (up to the
   * card's width), then the lettering shrinks, never below the phone minimum.
   */
  buttons(list: readonly { readonly label: string; readonly run: () => void; readonly color?: string; readonly fill?: number }[], h = 54, size = 26, comfy = false): void {
    const between = this.gap(10);
    const n = list.length;
    const widest = (CARD_W - BUTTON_MARGIN * 2 - (n - 1) * between) / n;
    const fs0 = this.size(size);
    const need = Math.max(...list.map((b) => this.labelWidth(b.label, fs0))) + BUTTON_ROOM * 2;
    const w = Math.min(widest, Math.max(n === 1 ? 300 : 200, need));
    const fs = need <= w ? fs0 : Math.max(this.minButtonSize(), (fs0 * (w - BUTTON_ROOM * 2)) / (need - BUTTON_ROOM * 2));
    const bh = this.tap(h, comfy);
    this.block(bh, (cy) => list.map((b, i) => {
      const opts: ButtonOpts = { width: w, height: bh, size: fs, ...(b.color ? { color: b.color } : {}), ...(b.fill !== undefined ? { fill: b.fill } : {}) };
      return inkButton(this.scene, (i - (n - 1) / 2) * (w + between), cy, b.label, b.run, opts);
    }), this.gap(10));
  }

  /** How wide a button label draws at `size` card units (inkButton's lettering, padding included). */
  private labelWidth(label: string, size: number): number {
    const t = inkText(this.scene, 0, 0, label, size);
    const w = t.width;
    t.destroy();
    return w;
  }

  /** The smallest a button's lettering may get: the phone's body minimum, or 18 units elsewhere. */
  private minButtonSize(): number {
    return this.phone ? (TEXT_MIN.body + HAND_EXTRA) / this.fit : 18;
  }

  /** Puts the paper under everything built, sized to it, and fits the card on screen (`view`: the safe area, CSS px). */
  finish(view: { readonly width: number; readonly height: number }): Phaser.GameObjects.Container {
    const h = Math.ceil((this.y + 14) / 10) * 10;
    const g = this.scene.add.graphics();
    g.fillStyle(INK_HEX, 0.12).fillRect(-CARD_W / 2 + 4, 6, CARD_W, h);
    g.fillStyle(PAPER, 0.97).fillRect(-CARD_W / 2, 0, CARD_W, h);
    wobblyRect(g, -CARD_W / 2, 0, CARD_W, h, this.seed);
    const body = this.scene.add.zone(0, h / 2, CARD_W, h).setInteractive();
    this.root.addAt([body, g], 0);
    const fits = Math.min(1.15, (view.height - ROOM.y) / h, (view.width - ROOM.x) / CARD_W);
    const fit = this.phone ? this.fit : Math.max(0.3, fits);
    const tall = h * fit > view.height - ROOM.y;
    const y = tall ? ROOM.y / 2 : view.height / 2 - (h / 2) * fit;
    this.root.setPosition(view.width / 2, y).setScale(fit * 0.94).setAlpha(0);
    this.scene.tweens.add({ targets: this.root, scale: fit, alpha: 1, duration: 200, ease: 'Back.Out' });
    if (tall) this.scrolls(view.height - ROOM.y / 2 - h * fit, ROOM.y / 2);
    return this.root;
  }

  /** Lets the card be dragged (or wheeled) up and down between `minY` and `maxY`. */
  private scrolls(minY: number, maxY: number): void {
    const input = this.scene.input;
    let from: { y: number; rootY: number } | null = null;
    const clamp = (v: number): number => Math.min(maxY, Math.max(minY, v));
    const down = (p: Phaser.Input.Pointer): void => {
      from = { y: toView(p.x, p.y).y, rootY: this.root.y };
    };
    const move = (p: Phaser.Input.Pointer): void => {
      if (!from || !p.isDown) return;
      this.root.setY(clamp(from.rootY + toView(p.x, p.y).y - from.y));
    };
    const up = (): void => {
      from = null;
    };
    const wheel = (_p: unknown, _o: unknown, _dx: number, dy: number): void => {
      this.root.setY(clamp(this.root.y - dy));
    };
    input.on('pointerdown', down).on('pointermove', move).on('pointerup', up).on('wheel', wheel);
    this.root.once(Phaser.GameObjects.Events.DESTROY, () => {
      input.off('pointerdown', down).off('pointermove', move).off('pointerup', up).off('wheel', wheel);
    });
  }
}

/** A player fish's drawing, fitted into a w × h box (fins and tail in). */
export function fishPicture(scene: Phaser.Scene, fish: PlayerFishId, x: number, y: number, w: number, h: number): Phaser.GameObjects.Image {
  ensureFishTextures(scene, [fish], ['light']);
  const a = bodyProportions(fish);
  return scene.add.image(x, y, fishKey(fish, 'light', 0)).setScale(Math.min(w / (a.hl * 2.3), h / (a.hh * 3)));
}

/** The fish as an ink silhouette (tomorrow's: a secret until midnight). */
export function fishSilhouette(scene: Phaser.Scene, fish: PlayerFishId, x: number, y: number, w: number, h: number): Phaser.GameObjects.Image {
  return fishPicture(scene, fish, x, y, w, h).setTint(INK_HEX).setTintMode(Phaser.TintModes.FILL).setAlpha(0.8);
}

/** A soft wash panel behind a part of the card (the teaser), `w` × `h` at its centre. */
export function panel(scene: Phaser.Scene, cy: number, w: number, h: number, colour = 0xece0c4): Phaser.GameObjects.Graphics {
  return scene.add.graphics().fillStyle(colour, 0.85).fillRoundedRect(-w / 2, cy - h / 2, w, h, 14);
}
