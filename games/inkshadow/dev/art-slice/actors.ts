import Phaser from 'phaser';
import { COLOR, TILE } from './config';
import { DEPTH } from './world';

export interface AnimMeta {
  frames: number;
  w: number;
  h: number;
  glow?: Array<[number, number]>;
}

/** Per-character frame facts from tools/build.py: frame size, feet row, head column, standing box. */
export interface BodyMeta {
  size: number;
  feet: number;
  head: number;
  box: [number, number, number, number];
  body: [number, number];
}

export interface Input {
  left: boolean;
  right: boolean;
  jump: boolean; // edge
  roll: boolean; // edge
  cast: boolean; // edge
  call: boolean; // edge
}

export const NO_INPUT: Input = { left: false, right: false, jump: false, roll: false, cast: false, call: false };

// ---------------------------------------------------------------- the room grid
export class Grid {
  constructor(private readonly rows: string[]) {}

  solidAt(px: number, py: number): boolean {
    const cx = Math.floor(px / TILE);
    const cy = Math.floor(py / TILE);
    if (cx < 0 || cx >= this.rows[0].length || cy < 0) return true;
    if (cy >= this.rows.length) return true;
    return this.rows[cy][cx] === '#';
  }
}

// ---------------------------------------------------------------- Flint
const RUN = 210;
const GRAVITY = 1500;
const JUMP_V = 620;
const ROLL_V = 280;
// Hitbox: the standing pose is 90 px tall (ear tips to toes) and 28 px across the robe (57 with the tail).
const BODY_W = 28;
const BODY_H = 84;
// where the Spark leaves the staff, relative to the feet, facing right
const STAFF_TIP = { x: 46, y: 58 };

type FlintState = 'move' | 'roll' | 'cast' | 'hurt';

/** Characters keep part of their own colour in the dark: an unlit copy over the lit sprite. */
const FLINT_FILL = 0.3;
const FLINT_LIT_TINT = 0x8a8a96;
const RAT_FILL = 0.3;

export class Flint {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly fill: Phaser.GameObjects.Sprite;
  readonly lantern: Phaser.GameObjects.Light;
  readonly halo: Phaser.GameObjects.PointLight;
  private readonly spill: Phaser.GameObjects.PointLight;
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  grounded = false;
  state: FlintState = 'move';
  hp = 100;
  mana = 30;
  readonly manaMax = 30;
  private stateTime = 0;
  onCast: ((x: number, y: number, dir: 1 | -1) => void) | null = null;
  onCall: (() => void) | null = null;

  private readonly frame: number;
  private readonly feet: number;

  constructor(private readonly scene: Phaser.Scene, private readonly grid: Grid, x: number, y: number,
    private readonly meta: Record<string, AnimMeta>, body: BodyMeta) {
    this.x = x;
    this.y = y;
    this.frame = body.size;
    this.feet = body.feet + 1;
    const ox = body.head / body.size;
    const oy = this.feet / body.size;
    // the lit copy is toned down so the lantern hanging on him shapes him without burning out the white fur;
    // the unlit fill copy on top keeps his own colours
    this.sprite = scene.add.sprite(x, y, 'flint_idle').setOrigin(ox, oy).setLighting(true).setTint(FLINT_LIT_TINT)
      .setDepth(DEPTH.actors + 2);
    this.sprite.play('flint_idle');
    this.fill = scene.add.sprite(x, y, 'flint_idle').setOrigin(ox, oy).setAlpha(FLINT_FILL)
      .setDepth(DEPTH.actors + 3);
    this.lantern = scene.lights.addLight(x, y - 40, 420, COLOR.lantern, 2.6, 90);
    this.halo = scene.add.pointlight(x, y - 40, COLOR.lantern, 16, 0.3, 0.08).setDepth(DEPTH.fx);
    // warm spill on the unlit back wall, so the lantern reads as lighting the room, not only the rock
    this.spill = scene.add.pointlight(x, y - 40, COLOR.lantern, 260, 0.08, 0.03).setDepth(DEPTH.midFog);
    this.sprite.on(Phaser.Animations.Events.ANIMATION_UPDATE, (anim: Phaser.Animations.Animation, frame: Phaser.Animations.AnimationFrame) => {
      if (anim.key === 'flint_cast' && frame.index === 5) this.release();
    });
    this.sprite.on(Phaser.Animations.Events.ANIMATION_COMPLETE, (anim: Phaser.Animations.Animation) => {
      if (anim.key === 'flint_cast' || anim.key === 'flint_hurt') this.state = 'move';
    });
  }

  private release(): void {
    const dir = this.facing;
    this.onCast?.(this.x + dir * STAFF_TIP.x, this.y - STAFF_TIP.y, dir);
  }

  hurt(fromX: number): void {
    if (this.state === 'roll' || this.state === 'hurt') return;
    this.hp = Math.max(0, this.hp - 12);
    this.state = 'hurt';
    this.vx = Math.sign(this.x - fromX) * 120;
    this.vy = -180;
    this.sprite.play('flint_hurt');
  }

  update(dt: number, input: Input): void {
    this.stateTime += dt;
    if (this.state === 'move') this.control(input);
    if (this.state === 'roll') {
      this.vx = this.facing * ROLL_V;
      if (this.stateTime > 0.42) this.state = 'move';
    }
    if (this.state === 'cast' && this.grounded) this.vx *= 0.8;
    if (this.state === 'hurt') this.vx *= 0.92;
    this.vy = Math.min(this.vy + GRAVITY * dt, 900);
    this.moveX(this.vx * dt);
    this.moveY(this.vy * dt);
    this.mana = Math.min(this.manaMax, this.mana + dt * 1.5);
    this.draw();
  }

  private control(input: Input): void {
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    this.vx = dir * RUN;
    if (dir !== 0) this.facing = dir as 1 | -1;
    if (input.jump && this.grounded) {
      this.vy = -JUMP_V;
      this.grounded = false;
    }
    if (input.roll && this.grounded) {
      this.state = 'roll';
      this.stateTime = 0;
      this.sprite.play('flint_roll');
      return;
    }
    if (input.cast && this.mana >= 6) {
      this.mana -= 6;
      this.state = 'cast';
      this.stateTime = 0;
      this.sprite.play('flint_cast');
      return;
    }
    if (input.call && this.mana >= 10) {
      this.mana -= 10;
      this.onCall?.();
    }
  }

  private moveX(dx: number): void {
    if (dx === 0) return;
    const nx = this.x + dx;
    const edge = nx + Math.sign(dx) * BODY_W / 2;
    for (const yy of [this.y - 2, this.y - BODY_H / 2, this.y - BODY_H + 2]) {
      if (this.grid.solidAt(edge, yy)) {
        const cell = Math.floor(edge / TILE);
        this.x = dx > 0 ? cell * TILE - BODY_W / 2 - 0.01 : (cell + 1) * TILE + BODY_W / 2 + 0.01;
        this.vx = 0;
        return;
      }
    }
    this.x = nx;
  }

  private moveY(dy: number): void {
    const ny = this.y + dy;
    const xs = [this.x - BODY_W / 2 + 1, this.x + BODY_W / 2 - 1];
    if (dy > 0) {
      if (xs.some((xx) => this.grid.solidAt(xx, ny))) {
        this.y = Math.floor(ny / TILE) * TILE;
        if (!this.grounded && this.state === 'move') this.sprite.play('flint_land', true);
        this.vy = 0;
        this.grounded = true;
        return;
      }
    } else if (xs.some((xx) => this.grid.solidAt(xx, ny - BODY_H))) {
      this.y = (Math.floor((ny - BODY_H) / TILE) + 1) * TILE + BODY_H;
      this.vy = 0;
      return;
    }
    this.y = ny;
    this.grounded = dy === 0 && this.grounded;
    if (dy > 0.5) this.grounded = false;
  }

  private draw(): void {
    const s = this.sprite;
    s.setPosition(Math.round(this.x), Math.round(this.y)).setFlipX(this.facing === 1);
    if (this.state === 'move') {
      const playing = s.anims.currentAnim?.key;
      if (!this.grounded) {
        // pick the jump pose by vertical speed: crouch-off, rise, apex, fall
        const f = this.vy < -380 ? 2 : this.vy < -120 ? 3 : this.vy < 120 ? 4 : this.vy < 400 ? 5 : 6;
        if (playing !== 'flint_jump') s.play('flint_jump');
        s.anims.pause();
        s.setFrame(f);
      } else if (playing === 'flint_land' && s.anims.isPlaying) {
        // let the landing frames finish
      } else if (Math.abs(this.vx) > 1) {
        if (playing !== 'flint_run') s.play('flint_run');
      } else if (playing !== 'flint_idle') s.play('flint_idle');
    }
    this.fill.setTexture(s.texture.key, s.frame.name).setPosition(s.x, s.y).setFlipX(s.flipX);
    const key = s.texture.key;
    const glow = this.meta[key]?.glow?.[Number(s.frame.name)] ?? [this.frame / 2, this.feet - 50];
    const gx = (glow[0] - s.originX * this.frame) * (this.facing === 1 ? -1 : 1);
    const lx = Math.round(this.x + gx);
    const ly = Math.round(this.y + glow[1] - this.feet);
    this.lantern.setPosition(lx + (this.facing === 1 ? 10 : -10), ly - 4);
    this.halo.setPosition(lx, ly);
    this.spill.setPosition(lx, ly - 10);
  }
}

// ---------------------------------------------------------------- the ink rat
export class Rat {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly eyes: Phaser.GameObjects.Sprite;
  private readonly fill: Phaser.GameObjects.Sprite;
  alive = true;
  x: number;
  readonly y: number;
  private flashUntil = 0;
  readonly origin: [number, number];

  constructor(private readonly scene: Phaser.Scene, x: number, y: number, body: BodyMeta) {
    this.x = x;
    this.y = y;
    this.origin = [0.5, (body.feet + 1) / body.size];
    const [ox, oy] = this.origin;
    this.sprite = scene.add.sprite(x, y, 'rat_idle').setOrigin(ox, oy).setLighting(true).setDepth(DEPTH.actors);
    this.sprite.enableFilters();
    this.sprite.filters?.internal.addGlow(COLOR.ink, 1.6, 0, 1, false, 10, 4);
    this.fill = scene.add.sprite(x, y, 'rat_idle').setOrigin(ox, oy).setAlpha(RAT_FILL).setDepth(DEPTH.actors + 0.5);
    this.eyes = scene.add.sprite(x, y, 'rat_idle_eyes').setOrigin(ox, oy).setDepth(DEPTH.actors + 1)
      .setBlendMode(Phaser.BlendModes.ADD).setTint(0xd9c2ff);
    this.eyes.enableFilters();
    this.eyes.filters?.internal.addGlow(COLOR.ink, 6, 0, 1, false, 10, 6);
    this.sprite.play('rat_idle');
  }

  play(key: 'idle' | 'walk' | 'attack' | 'hurt'): void {
    this.sprite.play(`rat_${key}`, true);
  }

  get busy(): boolean {
    const k = this.sprite.anims.currentAnim?.key;
    return (k === 'rat_attack' || k === 'rat_hurt') && this.sprite.anims.isPlaying;
  }

  hit(time: number): void {
    this.alive = false;
    this.flashUntil = time + 90;
    this.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.sprite.play('rat_hurt');
  }

  update(time: number): void {
    if (this.flashUntil && time > this.flashUntil) {
      this.flashUntil = 0;
      this.sprite.clearTint();
    }
    // the idle is a single held pose: a slow breath keeps it alive
    if (this.alive && this.sprite.anims.currentAnim?.key === 'rat_idle') {
      this.sprite.setScale(1, 1 + Math.sin(time / 260) * 0.025);
    } else if (this.alive) this.sprite.setScale(1, 1);
    this.sprite.setPosition(Math.round(this.x), this.y);
    this.eyes.setPosition(Math.round(this.x), this.y).setFlipX(this.sprite.flipX).setScale(this.sprite.scaleX, this.sprite.scaleY);
    const eyesKey = `${this.sprite.texture.key}_eyes`;
    if (this.eyes.texture.key !== eyesKey) this.eyes.setTexture(eyesKey);
    this.eyes.setFrame(this.sprite.frame.name);
    this.eyes.setVisible(this.sprite.visible).setAlpha(this.sprite.alpha);
    this.fill.setTexture(this.sprite.texture.key, this.sprite.frame.name).setPosition(this.sprite.x, this.sprite.y)
      .setFlipX(this.sprite.flipX).setScale(this.sprite.scaleX, this.sprite.scaleY)
      .setAlpha(RAT_FILL * this.sprite.alpha).setVisible(!this.flashUntil);
  }
}
