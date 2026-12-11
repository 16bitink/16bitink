import Phaser from 'phaser';
import { Flint, Grid, NO_INPUT, Rat, type AnimMeta, type BodyMeta, type Input } from './actors';
import { ASSET, COLOR, DEMO, PLATEAU, PROP_KEYS, QUERY, ROOM_H, ROOM_W, VIEW_H, VIEW_W } from './config';
import { Demo } from './demo';
import { hitBurst, killSpark, riseShadow, spawnPool, spawnSpark, stepSpark, type Pivots, type Pool, type Shadow, type Spark } from './fx';
import { applyGrade } from './grade';
import { Hud } from './hud';
import { makeTextures } from './textures';
import { buildWorld, driftFog, type World } from './world';

type SheetMeta = AnimMeta & { pivot?: [number, number]; ms?: number[] };
type Meta = Record<string, SheetMeta> & {
  bbox: Record<string, [number, number, number, number]>;
  flint: BodyMeta;
  rat: BodyMeta;
};

const FLINT_ANIMS: Array<[string, number, number]> = [
  // key, fps, repeat
  ['idle', 7, -1], ['run', 14, -1], ['cast', 14, 0], ['roll', 18, 0], ['hurt', 10, 0], ['jump', 12, 0],
];
const RAT_ANIMS: Array<[string, number, number]> = [['idle', 1, -1], ['walk', 12, -1], ['attack', 14, 0], ['hurt', 12, 0]];
const SPARK_SHEETS = ['spark_bolt', 'spark_hit'] as const;

class SliceScene extends Phaser.Scene {
  private meta!: Meta;
  private grid!: Grid;
  private world!: World;
  private flint!: Flint;
  private rat!: Rat;
  private hud!: Hud;
  private sparks: Spark[] = [];
  private pool: Pool | null = null;
  private shadow: Shadow | null = null;
  private demo: Demo | null = DEMO ? new Demo() : null;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private ratState: 'wait' | 'approach' | 'snarl' | 'down' = 'wait';

  constructor() {
    super('slice');
  }

  preload(): void {
    this.load.json('level', `${ASSET}level.json`);
    // frame sizes live in anims.json, so the sheets are queued once it has loaded
    this.load.once('filecomplete-json-meta', (_key: string, _type: string, meta: Meta) => this.loadSheets(meta));
    this.load.json('meta', `${ASSET}anims.json`);
    this.load.image('level', [`${ASSET}level.png`, `${ASSET}level_n.png`]);
    this.load.image('far_arcade', `${ASSET}far_arcade.png`);
    for (const k of ['cellgate', 'runedoor', 'niche', 'pillar', 'bookshelf', 'cage', 'rockspire']) {
      this.load.image(k, [`${ASSET}${k}.png`, `${ASSET}${k}_n.png`]);
    }
    for (const k of PROP_KEYS) this.load.image(`prop_${k}`, [`${ASSET}prop_${k}.png`, `${ASSET}prop_${k}_n.png`]);
  }

  private loadSheets(meta: Meta): void {
    const fs = meta.flint.size;
    for (const [name] of FLINT_ANIMS) {
      this.load.spritesheet({ key: `flint_${name}`, url: `${ASSET}flint_${name}.png`, normalMap: `${ASSET}flint_${name}_n.png`, frameConfig: { frameWidth: fs, frameHeight: fs } });
    }
    const rs = meta.rat.size;
    for (const [name] of RAT_ANIMS) {
      this.load.spritesheet({ key: `rat_${name}`, url: `${ASSET}rat_${name}.png`, normalMap: `${ASSET}rat_${name}_n.png`, frameConfig: { frameWidth: rs, frameHeight: rs } });
      this.load.spritesheet(`rat_${name}_eyes`, `${ASSET}rat_${name}_eyes.png`, { frameWidth: rs, frameHeight: rs });
    }
    for (const key of SPARK_SHEETS) {
      this.load.spritesheet(key, `${ASSET}${key}.png`, { frameWidth: meta[key].w, frameHeight: meta[key].h });
    }
  }

  private get pivots(): Pivots {
    return {
      spark_bolt: this.meta.spark_bolt.pivot ?? [0.5, 0.5],
      spark_hit: this.meta.spark_hit.pivot ?? [0.5, 0.5],
    };
  }

  create(): void {
    this.meta = this.cache.json.get('meta') as Meta;
    this.grid = new Grid((this.cache.json.get('level') as { rows: string[] }).rows);
    makeTextures(this);
    this.makeAnims();
    this.world = buildWorld(this, this.meta.bbox);

    const startX = Number(QUERY.get('x') ?? 150);
    const startY = Number(QUERY.get('y') ?? 448);
    this.flint = new Flint(this, this.grid, startX, startY, this.meta, this.meta.flint);
    if (QUERY.get('face') === 'left') this.flint.facing = -1;
    this.flint.onCast = (x, y, dir) => this.sparks.push(spawnSpark(this, x, y, dir, this.pivots));
    this.flint.onCall = () => this.call();
    this.rat = new Rat(this, Number(QUERY.get('ratx') ?? 1150), PLATEAU.y, this.meta.rat);
    this.hud = new Hud(this);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, ROOM_W, ROOM_H).setRoundPixels(true);
    cam.startFollow(this.flint.sprite, true, 0.1, 0.1, 0, 40);
    cam.setDeadzone(60, 40);
    if (QUERY.get('grade') !== '0') applyGrade(cam);
    cam.filters.external.addVignette(0.5, 0.5, 1.05, 0.35, 0x000000);

    const kb = this.input.keyboard;
    if (!kb) throw new Error('keyboard input unavailable');
    this.keys = kb.addKeys('LEFT,RIGHT,A,D,UP,W,SPACE,SHIFT,K,J,U,E,R') as Record<string, Phaser.Input.Keyboard.Key>;
    (window as unknown as { slice: SliceScene }).slice = this;
  }

  private makeAnims(): void {
    for (const [name, fps, repeat] of FLINT_ANIMS) {
      this.anims.create({ key: `flint_${name}`, frames: this.anims.generateFrameNumbers(`flint_${name}`), frameRate: fps, repeat });
    }
    this.anims.create({ key: 'flint_land', frames: this.anims.generateFrameNumbers('flint_jump', { start: 7, end: 7 }), frameRate: 10, repeat: 0 });
    for (const [name, fps, repeat] of RAT_ANIMS) {
      this.anims.create({ key: `rat_${name}`, frames: this.anims.generateFrameNumbers(`rat_${name}`), frameRate: fps, repeat });
    }
    for (const key of SPARK_SHEETS) {
      const ms = this.meta[key].ms ?? [];
      const fps = ms.length ? 1000 / (ms.reduce((a, b) => a + b, 0) / ms.length) : 12;
      this.anims.create({ key, frames: this.anims.generateFrameNumbers(key), frameRate: fps, repeat: key === 'spark_bolt' ? -1 : 0 });
    }
  }

  private readInput(): Input {
    const k = this.keys;
    const down = Phaser.Input.Keyboard.JustDown;
    return {
      left: k.LEFT.isDown || k.A.isDown,
      right: k.RIGHT.isDown || k.D.isDown,
      jump: down(k.UP) || down(k.W) || down(k.SPACE),
      roll: down(k.SHIFT) || down(k.K),
      cast: down(k.J) || down(k.U),
      call: down(k.E),
    };
  }

  private call(): void {
    if (!this.pool || this.shadow) return;
    if (Math.abs(this.flint.x - this.pool.x) > 120) return;
    this.shadow = riseShadow(this, this.pool, this.rat.origin);
  }

  private updateRat(time: number): void {
    const r = this.rat;
    if (r.alive) {
      const near = this.flint.x > 740 && this.flint.y <= PLATEAU.y;
      if (this.ratState === 'wait' && near) {
        this.ratState = 'approach';
        r.play('walk');
      }
      if (this.ratState === 'approach') {
        r.x -= 0.9;
        if (r.x <= 1104) {
          this.ratState = 'snarl';
          r.play('attack');
        }
      }
      if (this.ratState === 'snarl' && !r.busy) r.play('idle');
    } else if (this.ratState !== 'down' && !r.busy) {
      this.ratState = 'down';
      this.tweens.add({ targets: r.sprite, scaleY: 0.15, alpha: 0, duration: 280, ease: 'Quad.easeIn' });
      this.time.delayedCall(220, () => { this.pool = spawnPool(this, Math.round(r.x), PLATEAU.y, 45); });
    }
    r.update(time);
  }

  update(time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 1 / 30);
    if (Phaser.Input.Keyboard.JustDown(this.keys.R)) { this.scene.restart(); return; }
    const manual = this.readInput();
    const input = this.demo && !this.demo.done ? this.demo.next(this.flint, !this.rat.alive, dt) : this.demo ? NO_INPUT : manual;
    this.flint.update(dt, input);
    this.updateRat(time);
    this.sparks = this.sparks.filter((s) => {
      const keep = stepSpark(s, dt, (x, y) => this.sparkHits(x, y, time), (x, y) => this.grid.solidAt(x, y));
      if (!keep) killSpark(this, s);
      return keep;
    });
    if (this.shadow) {
      this.shadow.body.setFlipX(this.flint.x > this.shadow.body.x);
      this.shadow.eyes.setFlipX(this.shadow.body.flipX);
    }
    driftFog(this.world, time);
    this.hud.draw(this.flint.hp, this.flint.mana, this.flint.manaMax);
  }

  private sparkHits(x: number, y: number, time: number): boolean {
    const r = this.rat;
    if (!r.alive || Math.abs(x - r.x) > 30 || y < r.y - 60 || y > r.y + 2) return false;
    r.hit(time);
    hitBurst(this, x, y, x < this.flint.x ? -1 : 1, this.pivots);
    return true;
  }
}

async function boot(): Promise<void> {
  try {
    await document.fonts.load('12px ArkPixel');
  } catch (err: unknown) {
    console.warn('ArkPixel font did not load; using the fallback', err);
  }
  new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: VIEW_W,
  height: VIEW_H,
  zoom: 2,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: COLOR.backdrop,
  render: { maxLights: 16 },
  scene: [SliceScene],
  });
}

void boot();
