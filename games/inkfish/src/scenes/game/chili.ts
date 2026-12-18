import Phaser from 'phaser';
import { CHILI_KEY, CHILI_SIZE, ensureChiliTexture } from '../../art/chiliArt';
import { ART_RES } from '../../art/propArt';
import { capsuleTouchesCircle } from '../../logic/body';
import { FURY, furyShare, nextChili } from '../../logic/fury';
import { rangeOf, type Rng } from '../../logic/rng';
import { WATER } from '../../logic/water';
import { bodyOf } from './swim';
import type { Player } from './player';
import { TUNING } from './tuning';

/** In-game size the pepper is drawn at (the art is drawn at ART_RES times it). */
const SCALE = 0.8;
/** Sinking speed, world units per second: a little quicker than the food fall, so it's gone if you dawdle. */
const SINK = 62;
/** How near a fish has to be to bite one. */
const CATCH_RADIUS = 26;
const RED = 0xa3342b;
const RING = { gap: 8, width: 3.5, track: 0.25, blinkMs: 1500 } as const;

interface Pepper {
  readonly sprite: Phaser.GameObjects.Image;
  readonly sway: number;
  landedAt: number | null;
}

/**
 * Hot chili peppers (fury mode, logic/fury.ts): one sinks from above the view
 * every so often (`modifiers.chili` seconds), like a falling item. It sits on
 * the seabed a while if nobody takes it. `update` returns true on the frame a
 * fish bites one: the scene then starts the fury. Opt-in per level, so a
 * campaign level without the field never makes one.
 */
export class ChiliDrops {
  private peppers: Pepper[] = [];
  private nextAt: number;
  private readonly ring: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene, private readonly every: number, private readonly rng: Rng) {
    ensureChiliTexture(scene);
    this.nextAt = nextChili(0, every, rng, true);
    this.ring = scene.add.graphics().setDepth(21);
  }

  /** Drops a pepper when it's time, sinks them all, and returns whether the player bit one. */
  update(seconds: number, now: number, dt: number, view: Phaser.Geom.Rectangle, floorAt: (x: number) => number, player: Player): boolean {
    if (seconds >= this.nextAt) {
      this.nextAt = nextChili(seconds, this.every, this.rng);
      this.drop(view);
    }
    let bitten = false;
    this.peppers = this.peppers.filter((c) => {
      if (!this.sink(c, now, dt, floorAt)) return false;
      if (bitten || player.hooked || player.airborne || !capsuleTouchesCircle(bodyOf(player.sprite, player.shape), c.sprite.x, c.sprite.y, CATCH_RADIUS)) return true;
      bitten = true;
      c.sprite.destroy();
      return false;
    });
    return bitten;
  }

  /** The peppers still about, for an edge arrow if wanted. */
  get targets(): readonly { readonly x: number; readonly y: number }[] {
    return this.peppers.map((c) => c.sprite);
  }

  /** The countdown ring round the fish while it's furious: a track and a red arc that shrinks to nothing. */
  drawRing(player: Player, furyUntil: number, now: number): void {
    const g = this.ring.clear();
    const share = furyShare(furyUntil, now);
    if (share <= 0) return;
    const left = share * FURY.seconds * 1000;
    // The last moments blink, so the end is no surprise.
    if (left < RING.blinkMs && Math.floor(now / 110) % 2 === 0) return;
    const r = player.drawSize * 1.3 + RING.gap;
    const { x, y } = player.sprite;
    g.lineStyle(RING.width, RED, RING.track).strokeCircle(x, y, r);
    g.lineStyle(RING.width, RED, 0.95).beginPath().arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share).strokePath();
  }

  /** Clears the ring (the fury is over, or the level is). */
  clearRing(): void {
    this.ring.clear();
  }

  private drop(view: Phaser.Geom.Rectangle): void {
    const x = rangeOf(this.rng, view.left + 100, view.right - 100);
    const y = Math.max(WATER.surface, view.top - 60);
    const sprite = this.scene.add.image(x, y, CHILI_KEY).setDepth(13).setRotation(rangeOf(this.rng, -0.5, 0.5));
    // The art is CHILI_SIZE * ART_RES square: show it at CHILI_SIZE * SCALE in-game px.
    sprite.setDisplaySize(CHILI_SIZE * SCALE, CHILI_SIZE * SCALE);
    this.peppers.push({ sprite, sway: this.rng() * Math.PI * 2, landedAt: null });
  }

  /** Sinks, tumbles and settles on the seabed; false once it's gone. */
  private sink(c: Pepper, now: number, dt: number, floorAt: (x: number) => number): boolean {
    const s = c.sprite;
    if (c.landedAt === null) {
      s.y += SINK * dt;
      s.x += Math.sin(now / 700 + c.sway) * 18 * dt;
      s.rotation += Math.sin(now / 900 + c.sway) * 0.6 * dt;
      const floor = floorAt(s.x) - 8;
      if (s.y >= floor) {
        s.y = floor;
        c.landedAt = now;
      }
      return true;
    }
    const left = c.landedAt + TUNING.itemRestMs - now;
    if (left <= 0) {
      s.destroy();
      return false;
    }
    s.setAlpha(left < 2000 && Math.floor(now / 150) % 2 === 0 ? 0.35 : 1);
    return true;
  }
}
