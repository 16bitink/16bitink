import Phaser from 'phaser';
import { screenScene, viewSize } from './hidpi';
import { getChapters, getHost, getSound, trackOffer } from '../host';
import { ART_RES, birdKey, ensureBirdTextures, fishKey } from '../art/textures';
import { PAN_SIZE } from '../art/deathArt';
import { bodyProportions } from '../art/fishArt';
import { isSquid } from '../art/squidArt';
import { beakTip } from '../art/birdArt';
import { DEMO_CHAPTER, LOCKED_CHAPTER_TEASERS } from '../levels/demo';
import type { PlayerFishId, SpeciesId } from '../levels/types';
import { deathText, type Death } from '../logic/deaths';
import type { BirdId } from '../logic/birds';
import { blotsFor } from '../logic/growth';
import type { MealTally } from '../logic/meals';
import { foodBank } from './foodBank';
import { loadSave, recordResult } from '../logic/save';
import { commitSave } from '../logic/accountSave';
import { allLevels } from '../levels/chapters';
import { BLUE_INK, drawBlot, inkButton, inkText, RED_INK, uiScale } from './ui';
import { ClipPanel } from '../clips/panel';
import type { ClipJob } from '../clips/types';

export interface ResultData {
  readonly kind: 'win' | 'lose';
  readonly levelIndex: number;
  readonly score: number;
  readonly seconds: number;
  /** How the player died, for a lost level. */
  readonly death?: Death;
  readonly player?: PlayerFishId;
  /** The level's clip, being made while this screen shows. */
  readonly clip?: ClipJob;
  /** What was eaten, for the food bank on a win. */
  readonly meals?: MealTally;
}

const DEAD_TINT = 0xb3ab9c;
/** Light golden-brown: cooked, but the fish's own stripes and spots still show. */
const COOKED_TINT = 0xf2c084;

/**
 * Scale that fits this fish (fins and tail included) inside a w x h box, so a
 * long barracuda and a tall butterflyfish both come out at a sensible size.
 */
function fitBox(shape: PlayerFishId | SpeciesId, w: number, h: number): number {
  const a = bodyProportions(shape);
  return Math.min(w / (a.hl * 2.3), h / (a.hh * 3));
}

/**
 * Carried off: the bird climbs away, wings up, with you held by the head in
 * its beak, dangling and dripping. The fish goes under the bird so the beak
 * closes over its head.
 */
function snatchedPicture(scene: Phaser.Scene, kind: BirdId, player: PlayerFishId, y: number): Phaser.GameObjects.GameObject[] {
  ensureBirdTextures(scene, [kind]);
  const at = { x: -30, y: y - 6 };
  const scale = 0.8;
  const rotation = -0.12;
  const tip = beakTip(kind);
  const tx = tip.x * ART_RES * scale;
  const ty = tip.y * ART_RES * scale;
  const beak = { x: at.x + tx * Math.cos(rotation) - ty * Math.sin(rotation), y: at.y + tx * Math.sin(rotation) + ty * Math.cos(rotation) };
  const fishScale = fitBox(player, 66, 42);
  const hang = -Math.PI / 2 + 0.14;
  const hold = bodyProportions(player).hl * fishScale * 0.8;
  const fish = scene.add.image(beak.x - Math.cos(hang) * hold, beak.y - Math.sin(hang) * hold, fishKey(player, 'light', 0))
    .setScale(fishScale).setRotation(hang);
  // Drips falling off the tail.
  const tail = { x: beak.x - Math.cos(hang) * hold * 2.2, y: beak.y - Math.sin(hang) * hold * 2.2 };
  const drips = scene.add.graphics();
  [[0, 10, 3], [-7, 24, 2.4], [5, 36, 2]].forEach(([dx, dy, r]) => {
    const cx = tail.x + dx!;
    const cy = tail.y + dy!;
    drips.fillStyle(0x7fa3e0, 0.75).fillCircle(cx, cy, r!).fillTriangle(cx - r! * 0.9, cy - r! * 0.4, cx + r! * 0.9, cy - r! * 0.4, cx, cy - r! * 2.6);
  });
  const bird = scene.add.image(at.x, at.y, birdKey(kind, 0)).setScale(scale).setRotation(rotation);
  return [fish, drips, bird];
}

/** A little pen vignette of how it ended, drawn above the title. */
function deathPicture(scene: Phaser.Scene, death: Death, player: PlayerFishId, staple: SpeciesId, y: number): Phaser.GameObjects.GameObject[] {
  const me = (frame: string): Phaser.GameObjects.Image => scene.add.image(0, 0, frame);
  if (death.cause === 'hooked' || death.cause === 'snagged') {
    // Lifted a little: the steam needs headroom and the pan must clear the title.
    const panScale = 220 / (PAN_SIZE.w * ART_RES);
    return [
      scene.add.image(0, y - 14, 'pan').setScale(panScale),
      // Belly-up in the pan, sized to fill it so you can tell which fish it was.
      me(fishKey(player, 'light', 0)).setPosition(-24, y - 4).setScale(fitBox(player, 100, 46)).setTint(COOKED_TINT).setFlipY(true).setRotation(0.06),
    ];
  }
  if (death.cause === 'timeout') {
    // The school swims off; the player trails behind, too late.
    return [
      ...[0, 1, 2].map((i) => scene.add.image(40 + i * 46, y - 18 + (i % 2) * 26, fishKey(staple, 'light', 0)).setScale(0.26)),
      me(fishKey(player, 'light', 0)).setPosition(-90, y + 4).setScale(fitBox(player, 100, 70)),
    ];
  }
  if (death.cause === 'snatched' && death.bird) return snatchedPicture(scene, death.bird, player, y);
  const killerShape = death.killer ?? staple;
  // The giant squid's picture includes its long arms: draw it smaller.
  const killer = scene.add.image(-85, y, fishKey(killerShape, 'heavy', 0)).setScale(isSquid(killerShape) ? 0.32 : 0.55);
  if (death.cause === 'spiked' || death.cause === 'pinched') {
    return [killer, me(fishKey(player, 'light', 0)).setPosition(80, y + 6).setScale(fitBox(player, 100, 70)).setTint(DEAD_TINT).setFlipY(true).setRotation(-0.12)];
  }
  return [killer, scene.add.image(85, y + 8, 'bones').setScale(0.5).setRotation(0.1)];
}

const PAPER = 0xf4eddc;

/**
 * The paper laid over the frozen level: the sea still shows faintly at the
 * edges, but behind the card itself the paper thickens to opaque, so fish
 * left in the water never sit on top of the title, stars or buttons.
 */
function paperBackdrop(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(PAPER, 0.86).fillRect(-3000, -3000, 6000, 6000);
  // Stacked soft layers: a gentle fade rather than a hard-edged panel.
  for (let i = 0; i < 8; i++) {
    const w = 560 + i * 70;
    const h = 780 + i * 50;
    g.fillStyle(PAPER, 0.3).fillRoundedRect(-w / 2, -h / 2 - 20, w, h, 120);
  }
  return g;
}

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  create(data: ResultData): void {
    screenScene(this);
    getSound(this)?.music('result');
    const host = getHost(this);
    const levels = allLevels(getChapters(this));
    const level = levels[data.levelIndex];
    if (!level) throw new Error(`Result for unknown level ${data.levelIndex}`);
    const { width, height } = viewSize(this);
    const root = this.add.container(width / 2, height / 2).setScale(uiScale(this, 700, 640));
    root.add(paperBackdrop(this));
    const relayout = (): void => {
      root.setPosition(viewSize(this).width / 2, viewSize(this).height / 2).setScale(uiScale(this, 700, 640));
    };
    this.scale.on('resize', relayout);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off('resize', relayout));

    const goto = (sceneKey: string, payload?: object): void => {
      this.scene.stop('Game');
      this.scene.stop('Hud');
      this.scene.start(sceneKey, payload);
    };
    this.showClip(data.clip);
    const retry = (): void => goto('Game', { levelIndex: data.levelIndex });
    const menu = (): void => goto('Menu');

    if (data.kind === 'lose') {
      const death = data.death ?? { cause: 'eaten' };
      const text = deathText(death);
      root.add([
        ...deathPicture(this, death, data.player ?? 'inkling', level.spawns[0]!.species, -230),
        inkText(this, 0, -130, text.title, 80, RED_INK),
        inkText(this, 0, -74, text.line, 26, '#5b5446'),
        inkText(this, 0, -32, `Score ${data.score}`, 30),
        inkButton(this, 0, 40, 'Try again', retry),
        inkButton(this, 0, 110, 'Level select', menu),
      ]);
      return;
    }

    const blots = blotsFor(level, data.seconds);
    commitSave(host, recordResult(loadSave(host.storage), level.id, data.score, blots));
    const g = this.add.graphics();
    for (let i = 0; i < 3; i++) drawBlot(g, -60 + i * 60, -78, 20, i < blots, i * 7 + 1);
    // Your fish, well fed, bobbing above the title.
    const me = this.add.image(0, -282, fishKey(data.player ?? 'inkling', 'light', 0)).setScale(fitBox(data.player ?? 'inkling', 140, 80));
    this.tweens.add({ targets: me, y: me.y - 8, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const next = levels[data.levelIndex + 1];
    const isDemoEnd = !next && !host.unlocked && level.id === DEMO_CHAPTER.levels.at(-1)?.id;
    // The last free level is a milestone: cheer the whole free chapter, not just this meal.
    const title = isDemoEnd ? 'Tide pool conquered!' : 'Full belly!';
    root.add([me, inkText(this, 0, -200, title, isDemoEnd ? 64 : 76, BLUE_INK), inkText(this, 0, -130, `Score ${data.score} · ${Math.round(data.seconds)}s`, 32), g]);
    root.add(foodBank(this, data.meals ?? [], 0));

    if (isDemoEnd) {
      trackOffer(this, 'free_end');
      root.add([
        inkText(this, 0, 74, 'The ocean keeps going… deeper, darker, and drawn by hand.', 26),
        inkText(this, 0, 106, `${LOCKED_CHAPTER_TEASERS.reduce((n, c) => n + c.levelCount, 0)} more levels in ${LOCKED_CHAPTER_TEASERS.length} deeper zones, with new fish to play.`, 22, '#5b5446'),
        inkButton(this, 0, 164, host.price ? `Unlock the full ocean · ${host.price}` : 'Unlock the full ocean', () => host.onBuy('free_end'), { width: 400, color: RED_INK }),
        inkText(this, 0, 214, host.signedIn ? 'One-time purchase: no subscription, no ads.' : 'Sign in, then pay once: no subscription, no ads.', 20, '#5b5446'),
        inkButton(this, 0, 268, 'Level select', menu),
      ]);
      return;
    }
    root.add([
      next ? inkButton(this, 0, 86, 'Next level →', () => goto('Game', { levelIndex: data.levelIndex + 1 })) : inkText(this, 0, 86, 'You finished every level. Bravo!', 30),
      inkButton(this, 0, 152, 'Replay', retry),
      inkButton(this, 0, 218, 'Level select', menu),
    ]);
    const signIn = host.onSignIn;
    if (!host.signedIn && signIn) {
      // Signed out, every win offers to keep the progress: a small button, never in the way of the next level.
      root.add(inkButton(this, 0, 278, 'Sign in to save your progress', () => signIn(), { width: 300, height: 44, size: 22, color: BLUE_INK }));
    }
  }

  /** The clip beside the card (an HTML overlay: it's a video), gone with this screen. */
  private showClip(job: ClipJob | undefined): void {
    const parent = this.game.canvas.parentElement;
    if (!job || !parent) {
      job?.cancel();
      return;
    }
    const panel = new ClipPanel(parent, job);
    // The game being torn down from this screen doesn't shut the scene down first.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => panel.destroy());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => panel.destroy());
  }
}
