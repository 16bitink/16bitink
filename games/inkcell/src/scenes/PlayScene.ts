import Phaser from 'phaser';
import { FOOD_SIZE, PLANT_SHAPES, plantKey, pollenKey, proteinKey, ringKey, RING_FPS, RING_FRAMES } from '../art/foodArt';
import { BOIL_FPS, BOIL_FRAMES, UNIT_PX } from '../art/palette';
import { Backdrop, type CrestMark, type DepthSprite } from '../art/world/backdrop';
import { RAIN_ARROW, RAIN_ARROW_KEY, RAIN_SHADOW_KEY, rainArrowCanvas, shadowCanvas, shadowScale } from '../art/world/rainArt';
import { CLOUD_PX, FX_FRAMES, FX_KEYS, FX_PX } from '../art/world/fxArt';
import { WEED_FRAMES, weedCanvas, weedKey } from '../art/world/weedArt';
import { ensureFoodTextures, ensureTexture } from '../art/textures';
import { WHIRLY_ANCHOR, WHIRLY_POSES, whirlyKey, type WorldImages } from '../art/world/images';
import { LiveCell } from '../art/world/liveCell';
import { SPECIES } from '../design/species';
import { stats } from '../design/stats';
import type { CellDesign } from '../design/types';
import type { SoundBoard } from '../audio/sound';
import { STEP, weedsOf, type WeedView, type CellView, type Sim, type SimEvent, type SimInput, type SimView } from '../app/contract';
import { PlayCamera, zoomFor } from './camera';
import { Fx } from './fx';
import type { InputHub, PlayerOnScreen } from './input';
import { meterOn, PerfMeter } from './perf';
import { ATTACK_GLOW_KEY, edgePoint, ensureAttackGlow, ensureGlow, glowScale, GLOW_KEY, GoalPointer } from './goalPointer';
import { chapterFood, ChapterLayers, preloadChapter } from './chapters';
import { CRUST_FRAMES, crustKey } from '../art/ch3/ch3Art';
import { buildStrand } from './strand';
import { cellTint } from './cellExtras45';
import { Ending } from './ending';
import { inShaft } from './winter';

/**
 * The play scene: the sim's world drawn as a microscope slide. Two cameras
 * share one view: the main camera draws only the depth (the next size of life,
 * blurred by a camera filter and faded), the front camera everything in
 * focus. A size step plays THE moment: the camera breathes in and eases out
 * over 1.2 s while the depth's cells cross-fade up into focus. The backdrop
 * (water, glass, meniscus, silhouettes) is a 2D canvas under this one.
 */
export const WU = UNIT_PX;
const MAX_STEPS_PER_FRAME = 5;
const BELOW_ALPHA = 0.42;
const FADING_ALPHA = 0.4;
const DEPTH_SETS = 6;
const DIVIDE_SECONDS = 1.05;
/** Dev only (?speed=N): the world runs N times faster, to reach late moments for screenshots. */
const DEV_Q = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
/** Dev only (?zoom=0.5): the camera shows more (or less) of the drop. */
const DEV_ZOOM = DEV_Q ? Math.min(4, Math.max(0.1, Number(DEV_Q.get('zoom')) || 1)) : 1;
/** Dev only (?ending): plays the finale straight away, for screenshots. */
const DEV_ENDING = !!DEV_Q?.has('ending');
const DEV_SPEED = import.meta.env.DEV ? Math.min(20, Math.max(1, Number(new URLSearchParams(location.search).get('speed')) || 1)) : 1;

export interface PlayHooks {
  paused(): boolean;
  /** Every step's events, after the scene's own juice. */
  events(ev: readonly SimEvent[], view: SimView): void;
  /** The divide animation finished: open the editor (then call resumeDivide). */
  divided(design: CellDesign): void;
}

export interface PlayOpts {
  readonly key: string;
  readonly sim: Sim;
  readonly images: WorldImages;
  readonly backdrop: Backdrop;
  readonly hub: InputHub;
  readonly hooks: PlayHooks;
  readonly sound: SoundBoard;
  readonly phone: boolean;
  /** Level number, seeds the depth's silhouettes. */
  readonly seed: number;
  readonly autopilot?: (view: SimView) => SimInput;
}

interface View2 { cell: LiveCell; design: CellDesign }
interface DepthSet { step: number; alpha: number; target: number; sprites: DepthSprite[] }

export class PlayScene extends Phaser.Scene {
  private readonly cam = new PlayCamera();
  private front!: Phaser.Cameras.Scene2D.Camera;
  private below!: Phaser.GameObjects.Container;
  private foodLayer!: Phaser.GameObjects.Container;
  private main!: Phaser.GameObjects.Container;
  private top!: Phaser.GameObjects.Container;
  private fxLayer!: Phaser.GameObjects.Container;
  private fx!: Fx;
  private readonly inViews = new Map<number, View2>();
  private readonly belowViews = new Map<number, View2>();
  private readonly foodViews = new Map<number, Phaser.GameObjects.Image>();
  private readonly ringViews = new Map<number, Phaser.GameObjects.Image>();
  private readonly cloudViews = new Map<number, Phaser.GameObjects.Image>();
  /** In the Winter Pond's cold light: a faint sickly glow under each toxin cloud, so it reads in the dark. */
  private readonly cloudGlows = new Map<number, Phaser.GameObjects.Image>();
  private readonly glows = new Map<number, Phaser.GameObjects.Image>();
  private goal!: GoalPointer;
  private readonly weedViews = new Map<number, Phaser.GameObjects.Container>();
  private player: View2 | null = null;
  private boss: Phaser.GameObjects.Image | null = null;
  private swirls: Phaser.GameObjects.Image[] = [];
  private arrow!: Phaser.GameObjects.Graphics;
  private readonly lastFocus = new Map<number, CellView['focus']>();
  private rising = new Set<number>();
  private depth: DepthSet[] = [];
  private acc = 0;
  private t = 0;
  private hurtUntil = -1;
  private dividing: { t: number; sister: LiveCell | null; done: boolean; allyId?: number } | null = null;
  /** The finale (L50 won): plays over everything, on its own clock. */
  private ending: Ending | null = null;
  private sisters: { cell: LiveCell; x: number; y: number; vx: number; vy: number; r: number; life: number }[] = [];
  private nextTwinkle = 0;
  private playerScreen: PlayerOnScreen = { x: 0, y: 0, r: 20 };
  private perf: PerfMeter | null = null;
  private backdropMs = 0;
  private rainLayer!: Phaser.GameObjects.Container;
  private rainShadow!: Phaser.GameObjects.Image;
  private rainArrow!: Phaser.GameObjects.Image;
  /** How far passing crests have shoved the water (world units), and its drift now. */
  private readonly water = { x: 0, y: 0, vx: 0, vy: 0 };
  private crestAt: { id: number; t: number } = { id: -1, t: 0 };
  /** The paid chapters' scenery, night, extras, Zoe and Mossy. */
  private chapters!: ChapterLayers;

  constructor(private readonly o: PlayOpts) {
    super({ key: o.key });
  }

  /** The level's chapter pictures (water, depth, boss poses) load before create. */
  preload(): void {
    preloadChapter(this, this.o.sim.view);
  }

  create(): void {
    const { images } = this.o;
    for (const pose of WHIRLY_POSES) if (!this.textures.exists(whirlyKey(pose))) this.textures.addImage(whirlyKey(pose), images.whirly[pose]);
    ensureFoodTextures(this);
    for (let f = 0; f < WEED_FRAMES; f++) ensureTexture(this, weedKey(f), () => weedCanvas(f));
    this.below = this.add.container(0, 0).setDepth(10);
    this.foodLayer = this.add.container(0, 0).setDepth(20);
    this.main = this.add.container(0, 0).setDepth(30);
    this.top = this.add.container(0, 0).setDepth(40);
    this.fxLayer = this.add.container(0, 0).setDepth(50);
    this.arrow = this.add.graphics().setDepth(45);
    ensureTexture(this, RAIN_SHADOW_KEY, shadowCanvas);
    ensureTexture(this, RAIN_ARROW_KEY, rainArrowCanvas);
    this.rainShadow = this.add.image(0, 0, RAIN_SHADOW_KEY).setVisible(false);
    this.rainArrow = this.add.image(0, 0, RAIN_ARROW_KEY).setOrigin(RAIN_ARROW.tipX / RAIN_ARROW.w, 0.5).setVisible(false);
    this.rainLayer = this.add.container(0, 0, [this.rainShadow, this.rainArrow]).setDepth(46);
    this.fx = new Fx(this, this.fxLayer);
    ensureGlow(this);
    ensureAttackGlow(this);
    this.goal = new GoalPointer(this, this.fxLayer);
    this.cameras.main.transparent = true;
    this.front = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    this.front.transparent = true;
    this.cameras.main.ignore([this.foodLayer, this.main, this.top, this.fxLayer, this.arrow, this.rainLayer]);
    this.front.ignore(this.below);
    try {
      this.cameras.main.filters.internal.addBlur(1, 2.2, 2.2, 1.4);
    } catch (e) {
      console.warn('[inkcell] depth blur unavailable', e);
    }
    this.scale.on('resize', this.onResize, this);
    // Stage.endPlay removes the scene (Phaser emits 'destroy', not 'shutdown'): drop the listener on both,
    // or a later stage resize reaches a scene without cameras.
    const off = (): void => {
      this.scale.off('resize', this.onResize, this);
    };
    this.events.once('shutdown', off);
    this.events.once('destroy', off);
    this.chapters = new ChapterLayers({
      scene: this, backdrop: this.o.backdrop, sound: this.o.sound, fx: this.fx, front: this.front, main: this.main, below: this.below,
      hideFromDepth: (o) => this.cameras.main.ignore(o), pan: (x) => this.pan(x),
    }, this.o.sim.view);
    const off2 = (): void => this.chapters.destroy();
    this.events.once('shutdown', off2);
    this.events.once('destroy', off2);
    this.onResize();
    this.syncButtons(this.o.sim.view.player.design);
    if (meterOn()) this.perf = new PerfMeter(this);
    // dev only: the live view, for screenshot scripts that wait for a moment (a boss's dizzy, a vent's burst)
    if (import.meta.env.DEV) (window as unknown as { __view?: () => SimView }).__view = () => this.o.sim.view;
  }

  private onResize(): void {
    const { width, height } = this.scale;
    this.cameras.main.setSize(width, height);
    this.front.setSize(width, height);
    this.o.backdrop.resize(width, height);
  }

  private get dpr(): number {
    return 1 / (this.scale.zoom || 1);
  }

  /** Where the player is on screen (CSS px): the input hub steers by it. */
  get playerOnScreen(): PlayerOnScreen {
    return this.playerScreen;
  }

  private syncButtons(design: CellDesign): void {
    this.o.hub.setButtons(stats(design).buttons);
  }

  override update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.1, deltaMs / 1000) * DEV_SPEED;
    const paused = this.o.hooks.paused();
    if ((this.o.sim.view.ending === 'fry' || (DEV_ENDING && this.t > 1.5)) && !this.ending) {
      this.ending = new Ending(this, this.o.sim.view, this.o.sound, (o) => this.cameras.main.ignore(o));
      const end = this.ending;
      this.o.sound.setMusic('ending');
      this.o.sound.setAmbient(null);
      this.events.once('shutdown', () => end.destroy());
      this.events.once('destroy', () => end.destroy());
    }
    this.ending?.update(Math.min(0.1, deltaMs / 1000), this.cam.state);
    const perf = this.perf;
    perf?.beginFrame(this.o.sim.view.sizeStep);
    const t0 = perf ? performance.now() : 0;
    if (!paused) {
      this.t += dt;
      if (this.dividing) this.stepDivide(dt);
      else this.stepSim(dt);
    }
    const t1 = perf ? performance.now() : 0;
    this.render(paused ? 0 : dt);
    if (perf) {
      perf.sim(t1 - t0);
      perf.sync(performance.now() - t1, this.backdropMs);
    }
  }

  private stepSim(dt: number): void {
    const { sim, hub, hooks } = this.o;
    this.acc += dt;
    let n = 0;
    while (this.acc >= STEP && n < MAX_STEPS_PER_FRAME * DEV_SPEED) {
      this.acc -= STEP;
      n += 1;
      const input = hub.read(this.playerScreen);
      const ev = sim.step(this.o.autopilot ? this.o.autopilot(sim.view) : input);
      if (ev.length === 0) continue;
      const view = sim.view;
      for (const e of ev) this.juice(e, view);
      hooks.events(ev, view);
      if (this.dividing) break;
    }
    if (n >= MAX_STEPS_PER_FRAME * DEV_SPEED) this.acc = 0;
  }

  // Events ------------------------------------------------------------------

  private pan(x: number): number {
    const c = this.cam.state;
    return Math.max(-0.8, Math.min(0.8, ((x - c.x) * c.zoom) / (this.scale.width * this.dpr * 0.5 || 1)));
  }

  private juice(e: SimEvent, view: SimView): void {
    const s = this.o.sound;
    const pr = view.player.r * WU;
    this.chapters.juice(e, view);
    switch (e.type) {
      case 'eat':
        this.fx.bubbles(e.x * WU, e.y * WU, pr * 0.8, 4, 0.7);
        if (e.food === 'pollen') {
          this.fx.stars(e.x * WU, e.y * WU, pr * 1.1, 8);
          s.play('pollen', 1, this.pan(e.x));
        } else s.play(e.food === 'cell' ? 'eatBig' : 'eat', 0.9 + Math.random() * 0.25, this.pan(e.x));
        break;
      case 'rain':
        if (e.what === 'warn') s.play('rumble', 1, this.pan(e.x));
        else if (e.what === 'crest') s.play('wave', 1, this.pan(e.x));
        break;
      case 'bite':
      case 'stab': {
        const who = e.by === 0 ? this.player : this.inViews.get(e.by);
        who?.cell.bite(this.t);
        const ang = Math.atan2(e.y - view.player.y, e.x - view.player.x);
        this.fx.snap(e.x * WU, e.y * WU, ang, pr * 1.1);
        s.play('bite', e.by === 0 ? 1.1 : 0.85, this.pan(e.x));
        break;
      }
      case 'zap':
        this.fx.sparks(e.x * WU, e.y * WU, pr);
        break;
      case 'hurt':
        if (e.target === 0) {
          this.hurtUntil = this.t + 0.8;
          this.front.shake(140, 0.006);
          s.play('hurt');
        }
        break;
      case 'heartLost':
        this.fx.heart(view.player.x * WU, (view.player.y - view.player.r) * WU, pr * 1.2);
        break;
      case 'pop':
        this.fx.popRing(e.x * WU, e.y * WU, e.r * WU);
        this.fx.bubbles(e.x * WU, e.y * WU, e.r * WU * 1.4, 9, 1.1, { x: 0, y: 0 });
        s.play('pop', 1, this.pan(e.x));
        break;
      case 'ring':
        this.fx.stars(e.x * WU, e.y * WU, pr * 1.4, 12);
        s.play('ring');
        break;
      case 'ringDrop':
        // the carrier lets its mutation go: a golden burst where it was, the helix pops out (drawRings scales it in)
        this.fx.popRing(e.x * WU, e.y * WU, pr * 0.9);
        this.fx.stars(e.x * WU, e.y * WU, pr * 0.9, 8);
        s.play('ring', 1.25, this.pan(e.x)); // a lighter chime; the pickup rings out at full
        break;
      case 'grow':
        this.startGrow(view);
        break;
      case 'ally':
        // a sister born of this divide stays: the scene's own divide sister becomes her (no second one swimming off)
        if (e.what === 'join' && this.dividing) this.dividing.allyId = e.target;
        break;
      case 'lifeGained':
        this.o.sound.play('lifeGained');
        break;
      case 'divide':
        this.dividing = { t: 0, sister: null, done: false };
        this.o.sound.play('divide');
        break;
      case 'dash':
        this.player?.cell.dash(this.t);
        this.fx.bubbles(e.x * WU - Math.cos(view.player.angle) * pr, e.y * WU - Math.sin(view.player.angle) * pr, pr, 6, 0.6, { x: -Math.cos(view.player.angle), y: -Math.sin(view.player.angle) });
        s.play('dash');
        break;
      case 'shock':
        this.player?.cell.zap(this.t);
        this.fx.sparks(e.x * WU, e.y * WU, pr * 2.4);
        s.play('zap');
        break;
      case 'toxin':
        s.play('toxin');
        break;
      case 'boss':
        if (e.what === 'hit' && view.boss) {
          this.fx.snap(view.boss.x * WU, view.boss.y * WU, 0, view.boss.r * WU);
          this.front.shake(160, 0.008);
          s.play('bite', 0.7);
        } else if (e.what === 'defeated' && view.boss) {
          this.fx.stars(view.boss.x * WU, view.boss.y * WU, view.boss.r * WU, 16);
          s.play('ring');
        } else if (e.what === 'rise') s.play('grow', 0.7);
        else if (e.what === 'pull') s.play('toxin', 0.6);
        break;
      case 'respawn':
        this.cam.snap(view.player.x, view.player.y, this.targetZoom(view));
        break;
      default:
        break;
    }
  }

  private targetZoom(view: SimView): number {
    const cssW = this.scale.width / this.dpr;
    const cssH = this.scale.height / this.dpr;
    return zoomFor(view.viewRadius, cssW, cssH, this.o.phone) * DEV_ZOOM;
  }

  private startGrow(view: SimView): void {
    this.cam.startGrow(this.targetZoom(view));
    this.rising = new Set([...this.lastFocus].filter(([, f]) => f === 'below').map(([id]) => id));
    this.o.sound.play('grow');
    for (const d of this.depth) d.target = 0;
  }

  /** The cell pinches in two, the sister drifts aside, then the editor opens. */
  private stepDivide(dt: number): void {
    const d = this.dividing!;
    const p = this.player;
    const view = this.o.sim.view;
    d.t += dt;
    const u = Math.min(1, d.t / DIVIDE_SECONDS);
    if (!p) return;
    const r = view.player.r * WU;
    const px = -Math.sin(view.player.angle);
    const py = Math.cos(view.player.angle);
    if (u < 0.35) {
      const k = u / 0.35;
      p.cell.container.setScale((r / UNIT_PX) * (1 - 0.1 * k), (r / UNIT_PX) * (1 + 0.38 * k));
    } else {
      if (!d.sister) {
        d.sister = new LiveCell(this, view.player.design, r, 0.37);
        this.top.add(d.sister.container);
      }
      const k = Math.sin(((u - 0.35) / 0.65) * Math.PI * 0.5);
      const off = r * 1.08 * k;
      const sc = (r / UNIT_PX) * (0.9 + 0.02 * k);
      for (const [cell, sign] of [[p.cell, 1], [d.sister, -1]] as const) {
        cell.container.setPosition(view.player.x * WU + px * off * sign, view.player.y * WU + py * off * sign);
        cell.container.setScale(sc * (1 + 0.12 * (1 - k)), sc * (1 + 0.3 * (1 - k)));
        cell.setFacing(view.player.angle + sign * 0.25 * k);
        cell.update(this.t);
      }
    }
    if (u >= 1 && !d.done) {
      d.done = true;
      this.o.hooks.divided(view.player.design);
    }
  }

  /** After the editor: the daughter plays on, the sister swims off and fades. */
  resumeDivide(design: CellDesign): void {
    const d = this.dividing;
    this.dividing = null;
    this.o.sim.applyDesign(design);
    this.syncButtons(design);
    const view = this.o.sim.view;
    if (d?.sister && d.allyId !== undefined) this.sisters.push({ cell: d.sister, x: d.sister.container.x, y: d.sister.container.y, vx: 0, vy: 0, r: view.player.r * WU * 0.92, life: 0.3 });
    else if (d?.sister) {
      this.sisters.push({ cell: d.sister, x: d.sister.container.x, y: d.sister.container.y, vx: Math.sin(view.player.angle), vy: -Math.cos(view.player.angle), r: view.player.r * WU * 0.92, life: 2.6 });
    }
  }

  // Rendering ---------------------------------------------------------------

  private render(dt: number): void {
    const view = this.o.sim.view;
    const zTarget = this.targetZoom(view);
    const c = this.cam.update(dt, view.player.x, view.player.y, zTarget);
    if (!c.growing && this.rising.size) this.rising.clear();
    const dpr = this.dpr;
    const zoomDev = c.zoom * dpr;
    for (const camera of [this.cameras.main, this.front]) {
      camera.setZoom(zoomDev / WU);
      camera.centerOn(c.x * WU, c.y * WU);
    }
    const cssW = this.scale.width / dpr;
    const cssH = this.scale.height / dpr;
    this.playerScreen = { x: cssW / 2 + (view.player.x - c.x) * c.zoom, y: cssH / 2 + (view.player.y - c.y) * c.zoom, r: view.player.r * c.zoom };
    this.drawBackdrop(view, c.zoom, zTarget, dt);
    this.drawCells(view, c.focus);
    this.drawPlayer(view);
    this.drawWeeds(view);
    this.drawFood(view);
    this.drawCarried(view);
    this.drawRings(view);
    this.drawClouds(view);
    this.drawBoss(view);
    this.drawSisters(dt);
    this.drawArrow(view);
    this.drawRain(view, c.x, c.y, c.zoom, cssW, cssH, dt);
    this.chapters.update(view, this.t, dt, { x: c.x, y: c.y, zoom: c.zoom, cssW, cssH }, dpr);
    this.goal.update(view, { x: c.x, y: c.y, zoom: c.zoom, cssW, cssH, phone: this.o.phone }, this.t, Math.floor(this.t * RING_FPS) % RING_FRAMES);
    // The depth camera's blur is a stack of full-screen passes: skip it while the depth holds nothing.
    this.cameras.main.setVisible(this.below.list.length > 0);
  }

  private drawBackdrop(view: SimView, zoom: number, zTarget: number, dt: number): void {
    if (!this.depth.some((d) => d.step === view.sizeStep)) this.depth.push(this.depthSet(view));
    for (const d of this.depth) d.alpha += (d.target - d.alpha) * Math.min(1, dt * 1.4);
    this.depth = this.depth.filter((d) => d.target > 0 || d.alpha > 0.01);
    const sprites = this.depth.flatMap((d) => d.sprites.map((s, i) => ({
      ...s,
      x: s.x + Math.sin(this.t * 0.07 + i) * s.size * 0.3,
      y: s.y + Math.cos(this.t * 0.05 + i * 1.7) * s.size * 0.2,
      angle: s.angle + Math.sin(this.t * 0.1 + i) * 0.15,
      alpha: s.alpha * d.alpha,
    })));
    const dpr = this.dpr;
    const cssShort = Math.min(this.scale.width, this.scale.height) / dpr;
    const b0 = this.perf ? performance.now() : 0;
    this.o.backdrop.draw(
      { x: this.cam.state.x, y: this.cam.state.y, zoom: zoom * dpr, view: cssShort / (2 * zoom), tileScale: zoom / zTarget },
      view.drop.r, sprites, this.crestMark(view), this.water, dpr,
    );
    if (this.perf) this.backdropMs = performance.now() - b0;
  }

  private crestMark(view: SimView): CrestMark | null {
    const r = view.rain;
    return r && r.phase === 'crest' ? { cx: r.cx, cy: r.cy, r: r.r, band: r.band, alpha: 1 } : null;
  }

  /**
   * Rain on screen: during the telegraph a soft shadow grows over the impact
   * side and an ink arrow sits at that edge; the crest itself is drawn on the
   * water (backdrop). The water tile drifts as a bead at the screen centre
   * would, so the medium visibly moves when a crest goes by.
   */
  private drawRain(view: SimView, cx: number, cy: number, zoom: number, cssW: number, cssH: number, dt: number): void {
    const r = view.rain ?? null;
    const w = this.water;
    const drag = Math.exp(-2 * dt);
    if (r && r.phase === 'crest') {
      const d = Math.hypot(cx - r.cx, cy - r.cy) || 1;
      const behind = r.r - d;
      if (behind >= 0 && behind <= r.band) {
        const k = 1 - Math.exp(-10 * dt);
        w.vx += (((cx - r.cx) / d) * r.strength - w.vx) * k;
        w.vy += (((cy - r.cy) / d) * r.strength - w.vy) * k;
      } else {
        w.vx *= drag;
        w.vy *= drag;
      }
    } else {
      w.vx *= drag;
      w.vy *= drag;
    }
    // the tide carries the water itself (a share of the flow, so the tile reads as moving water, not sliding paper)
    const cur = view.current;
    w.x += (w.vx + (cur ? cur.x * 0.6 : 0)) * dt;
    w.y += (w.vy + (cur ? cur.y * 0.6 : 0)) * dt;
    if (!r) {
      this.rainShadow.setVisible(false);
      this.rainArrow.setVisible(false);
      return;
    }
    if (r.phase === 'crest' && this.crestAt.id !== r.id) this.crestAt = { id: r.id, t: this.t };
    const halfW = cssW / 2 / zoom;
    const halfH = cssH / 2 / zoom;
    const along = Math.abs(r.from.x) * halfW + Math.abs(r.from.y) * halfH; // screen edge distance towards the impact
    // shadow: grows in with the warning, gone soon after the crest comes in
    const ease = r.warn * r.warn * (3 - 2 * r.warn);
    const fadeOut = r.phase === 'crest' ? Math.max(0, 1 - (this.t - this.crestAt.t) / 0.9) : 1;
    const size = Math.min(halfW, halfH) * 2 * (1.5 + 0.5 * ease);
    const reach = along + size * 0.1 - Math.min(halfW, halfH) * 0.55 * ease;
    this.rainShadow.setVisible(fadeOut > 0)
      .setPosition((cx + r.from.x * reach) * WU, (cy + r.from.y * reach) * WU)
      .setScale(shadowScale(size * WU)).setAlpha(0.7 * ease * fadeOut);
    // arrow: at the edge towards the impact until the crest is on screen
    const past = r.phase === 'crest' ? r.r - Math.hypot(view.player.x - r.cx, view.player.y - r.cy) : -Infinity;
    const showArrow = past < -along * 0.9;
    const at = showArrow ? edgePoint({ x: cx, y: cy, zoom, cssW, cssH, phone: this.o.phone }, cx + r.from.x * 1e5, cy + r.from.y * 1e5) : null;
    this.rainArrow.setVisible(at !== null);
    if (at) {
      const css = (this.o.phone ? 64 : 84) * (1 + 0.08 * Math.sin(this.t * 12));
      this.rainArrow.setPosition(at.x * WU, at.y * WU).setRotation(at.angle).setScale((css / zoom) * WU / RAIN_ARROW.w).setAlpha(Math.min(1, r.warn * 3));
    }
  }

  /** Silhouettes of the sizes far below, one set per size step, faded in as it arrives. */
  private depthSet(view: SimView): DepthSet {
    let h = (this.o.seed * 7919 + view.sizeStep * 104729) >>> 0;
    const rnd = (): number => {
      h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
      return (h % 10000) / 10000;
    };
    const sprites: DepthSprite[] = Array.from({ length: DEPTH_SETS }, (_, i) => {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * view.drop.r * 0.85;
      return { img: Math.floor(rnd() * 6), x: Math.cos(a) * d, y: Math.sin(a) * d, size: view.viewRadius * (0.6 + rnd() * 0.6), angle: rnd() * 6.28, alpha: 0.1 + 0.06 * (i % 2) };
    });
    return { step: view.sizeStep, alpha: 0, target: 1, sprites };
  }

  private viewFor(map: Map<number, View2>, c: CellView, layer: Phaser.GameObjects.Container): View2 {
    let v = map.get(c.id);
    if (v && v.design !== c.design) {
      v.cell.destroy();
      v = undefined;
    }
    if (!v) {
      v = { cell: new LiveCell(this, c.design, c.r * WU, (c.id * 0.137) % 1), design: c.design };
      layer.add(v.cell.container);
      map.set(c.id, v);
    }
    return v;
  }

  private place(v: View2, c: CellView, alpha: number, view: SimView): void {
    // hidden: a sister being born (the divide's own sister stands in), or the colony while the finale's copies play
    const hidden = this.dividing?.allyId === c.id || (this.ending !== null && (c.id === 0 || !!c.ally));
    v.cell.container.setPosition(c.x * WU, c.y * WU).setAlpha(hidden ? 0 : alpha);
    v.cell.setRadius(c.r * WU).setFacing(c.angle);
    // a Stalker's charge: the body stretches along its run; a snapped Bell cell squashes shut
    if (c.act === 'charge') v.cell.container.setScale((c.r * WU * 1.16) / UNIT_PX, (c.r * WU * 0.86) / UNIT_PX);
    else if (c.act === 'snap') v.cell.container.setScale((c.r * WU * 0.8) / UNIT_PX, (c.r * WU * 1.12) / UNIT_PX);
    v.cell.setGape(c.mood === 'chase' || c.mood === 'bite');
    v.cell.setTint(cellTint(c));
    // the cold: out of the light the ink boils slower
    const cold = view.cold && (c.id === 0 ? !view.cold.warm : !inShaft(view, c.x, c.y));
    v.cell.update(this.t, cold ? this.t * 0.4 : this.t);
  }

  private drawCells(view: SimView, focus: number): void {
    const seenIn = new Set<number>();
    const seenBelow = new Set<number>();
    for (const c of view.cells) {
      const rising = this.rising.has(c.id) && c.focus === 'in';
      if (c.focus === 'below' || rising) {
        seenBelow.add(c.id);
        this.place(this.viewFor(this.belowViews, c, this.below), c, BELOW_ALPHA * (rising ? 1 - focus : 1), view);
      }
      if (c.focus !== 'below') {
        seenIn.add(c.id);
        // a ring carrier never fades: the player must always be able to find the ring
        const a = c.focus === 'fading' && !c.ring ? FADING_ALPHA : rising ? focus : 1;
        this.place(this.viewFor(this.inViews, c, this.main), c, a, view);
      }
      this.lastFocus.set(c.id, c.focus);
    }
    for (const [map, seen] of [[this.inViews, seenIn], [this.belowViews, seenBelow]] as const) {
      for (const [id, v] of map) if (!seen.has(id)) {
        v.cell.destroy();
        map.delete(id);
      }
    }
    for (const id of this.lastFocus.keys()) if (!seenIn.has(id) && !seenBelow.has(id)) this.lastFocus.delete(id);
  }

  private drawPlayer(view: SimView): void {
    const p = view.player;
    if (!this.player || this.player.design !== p.design) {
      this.player?.cell.destroy();
      this.player = { cell: new LiveCell(this, p.design, p.r * WU, 0.5), design: p.design };
      this.top.add(this.player.cell.container);
      this.syncButtons(p.design);
    }
    if (this.dividing) return;
    const hurt = this.t < this.hurtUntil;
    this.place(this.player, p, hurt ? 0.45 + 0.55 * (Math.sin(this.t * 40) > 0 ? 1 : 0) : 1, view);
    const near = view.food.some((f) => f.focus === 'in' && Math.hypot(f.x - p.x, f.y - p.y) < p.r * 2.4) || view.cells.some((c) => c.focus === 'in' && c.r < p.r && Math.hypot(c.x - p.x, c.y - p.y) < p.r * 3);
    this.player.cell.setGape(near);
  }

  private drawFood(view: SimView): void {
    const boil = Math.floor(this.t * BOIL_FPS) % BOIL_FRAMES;
    const seen = new Set<number>();
    for (const f of view.food) {
      seen.add(f.id);
      const ch = chapterFood(f, boil);
      const key = ch ? ch.key : f.kind === 'protein' ? proteinKey(boil) : f.kind === 'pollen' ? pollenKey(f.variant, (boil + f.id) % BOIL_FRAMES) : plantKey(PLANT_SHAPES[f.kind === 'speck' ? 3 : f.variant % PLANT_SHAPES.length]!, boil);
      let im = this.foodViews.get(f.id);
      if (!im) {
        im = this.add.image(0, 0, key);
        this.foodViews.set(f.id, im);
      }
      const layer = f.focus === 'below' ? this.below : this.foodLayer;
      if (im.parentContainer !== layer) layer.add(im);
      const scale = ch ? ch.scale : f.r / (f.kind === 'pollen' ? FOOD_SIZE.pollen : 0.2);
      const rot = ch ? (f.id * 2.3) % 6.28 + Math.sin(this.t * 0.3 + f.id) * 0.15 : Math.sin(this.t * 0.6 + f.id) * 0.4;
      im.setTexture(key).setPosition(f.x * WU, f.y * WU).setScale(scale).setRotation(rot)
        .setAlpha(f.focus === 'below' ? BELOW_ALPHA : f.focus === 'fading' ? FADING_ALPHA : 1);
    }
    for (const [id, im] of this.foodViews) if (!seen.has(id)) {
      im.destroy();
      this.foodViews.delete(id);
    }
  }

  private drawRings(view: SimView): void {
    const frame = Math.floor(this.t * RING_FPS) % RING_FRAMES;
    const seen = new Set<number>();
    for (const r of view.rings) {
      const size = ((r as { r?: number }).r ?? view.player.r * 0.95) * WU;
      seen.add(r.id);
      let im = this.ringViews.get(r.id);
      if (!im) {
        im = this.add.image(0, 0, ringKey(0));
        this.foodLayer.add(im);
        this.ringViews.set(r.id, im);
      }
      const bob = Math.sin(this.t * 2 + r.id) * 0.08;
      im.setTexture(ringKey(frame)).setPosition(r.x * WU, r.y * WU).setScale((size / (FOOD_SIZE.ring * UNIT_PX)) * (1 + bob) * popIn(r.age ?? 1));
      if (this.t > this.nextTwinkle) {
        const a = Math.random() * Math.PI * 2;
        this.fx.twinkle(r.x * WU + Math.cos(a) * size, r.y * WU + Math.sin(a) * size, size * 0.45);
      }
    }
    if (this.t > this.nextTwinkle) this.nextTwinkle = this.t + 0.35;
    for (const [id, im] of this.ringViews) if (!seen.has(id)) {
      im.destroy();
      this.ringViews.delete(id);
    }
  }

  private drawClouds(view: SimView): void {
    const frame = Math.floor(this.t * 4) % FX_FRAMES;
    const seen = new Set<number>();
    for (const c of view.clouds) {
      seen.add(c.id);
      let im = this.cloudViews.get(c.id);
      if (!im) {
        im = this.add.image(0, 0, FX_KEYS.cloud(0));
        this.foodLayer.add(im);
        this.cloudViews.set(c.id, im);
      }
      im.setTexture(FX_KEYS.cloud(frame)).setPosition(c.x * WU, c.y * WU).setScale((c.r * WU * 2) / (CLOUD_PX * 0.8)).setAlpha(Math.min(1, c.life * 1.6));
      if (view.cold) this.cloudGlow(c, im);
    }
    for (const [id, im] of this.cloudViews) if (!seen.has(id)) {
      im.destroy();
      this.cloudViews.delete(id);
      this.cloudGlows.get(id)?.destroy();
      this.cloudGlows.delete(id);
    }
  }

  /** A sickly green-yellow wash glowing softly under a toxin cloud (lit, so the cold's dark doesn't swallow it). */
  private cloudGlow(c: { id: number; x: number; y: number; r: number; life: number }, cloud: Phaser.GameObjects.Image): void {
    let g = this.cloudGlows.get(c.id);
    if (!g) {
      g = this.add.image(0, 0, GLOW_KEY).setTint(0xc9e05a).setBlendMode(Phaser.BlendModes.ADD);
      this.foodLayer.addAt(g, Math.max(0, this.foodLayer.getIndex(cloud)));
      this.cloudGlows.set(c.id, g);
    }
    cloud.setTint(0xe4f0a0);
    const breathe = 1 + 0.06 * Math.sin(this.t * 2.2 + c.id);
    g.setPosition(c.x * WU, c.y * WU).setScale(glowScale(c.r * WU * 1.25 * breathe)).setAlpha(0.42 * Math.min(1, c.life * 1.6));
  }

  private drawBoss(view: SimView): void {
    const b = view.boss;
    if (this.chapters.drawBoss(view, this.t)) return;
    if (!b) {
      this.boss?.destroy();
      this.boss = null;
      return;
    }
    if (!this.boss) {
      this.boss = this.add.image(0, 0, whirlyKey('idle')).setOrigin(WHIRLY_ANCHOR.x, 0.62);
      this.main.add(this.boss);
      this.swirls = Array.from({ length: 14 }, () => {
        const s = this.add.image(0, 0, FX_KEYS.swirl);
        this.main.addAt(s, 0);
        return s;
      });
    }
    const below = b.focus === 'below';
    const layer = below ? this.below : this.main;
    if (this.boss.parentContainer !== layer) {
      layer.add(this.boss);
      for (const sw of this.swirls) layer.addAt(sw, 0);
    }
    const tex = whirlyKey(b.pose);
    const img = this.boss.setTexture(tex).setAlpha(below ? BELOW_ALPHA : 1);
    const h = b.r * WU * 2.9;
    img.setScale(h / img.height).setPosition(b.x * WU, b.y * WU).setRotation(b.angle + Math.PI / 2);
    const pull = b.pull?.strength ?? 0;
    const pr = (b.pull?.r ?? b.r * 2) * WU;
    this.swirls.forEach((s, i) => {
      const ring = 0.35 + (i % 3) * 0.25;
      const a = i * 2.4 - this.t * (1.6 + ring) * (0.4 + pull);
      s.setPosition(b.x * WU + Math.cos(a) * pr * ring, b.y * WU + Math.sin(a) * pr * ring).setRotation(a + Math.PI * 0.9)
        .setScale((pr * 0.5 * ring) / FX_PX).setAlpha(0.15 + 0.6 * pull);
    });
  }

  private drawSisters(dt: number): void {
    this.sisters = this.sisters.filter((s) => {
      s.life -= dt;
      s.x += s.vx * s.r * 1.6 * dt;
      s.y += s.vy * s.r * 1.6 * dt;
      s.cell.container.setPosition(s.x, s.y).setAlpha(Math.max(0, Math.min(1, s.life / 1.2)));
      s.cell.setRadius(s.r).setFacing(Math.atan2(s.vy, s.vx));
      s.cell.update(this.t);
      if (s.life > 0) return true;
      s.cell.destroy();
      return false;
    });
  }

  /** Feelers: an ink chevron at the edge of the cell pointing to the nearest food or ring. */
  private drawArrow(view: SimView): void {
    this.arrow.clear();
    const to = view.pointerTo;
    if (!to) return;
    const p = view.player;
    const a = Math.atan2(to.y - p.y, to.x - p.x);
    const d = p.r * 1.9 * WU;
    const x = p.x * WU + Math.cos(a) * d;
    const y = p.y * WU + Math.sin(a) * d;
    const s = p.r * WU * 0.35;
    // a paper backing under the ink, so it reads on the dark and cold water too
    for (const [w, col, alpha] of [[Math.max(4, s * 0.34), 0xfffbf0, 0.75], [Math.max(2, s * 0.16), 0x1b1a1f, 0.85]] as const) {
      this.arrow.lineStyle(w, col, alpha);
      this.arrow.beginPath();
      this.arrow.moveTo(x + Math.cos(a + 2.5) * s, y + Math.sin(a + 2.5) * s);
      this.arrow.lineTo(x, y);
      this.arrow.lineTo(x + Math.cos(a - 2.5) * s, y + Math.sin(a - 2.5) * s);
      this.arrow.strokePath();
    }
  }

  /**
   * A mutation carrier glows gold (owner, 2026-11-30: no helix orbiting it). Faint and still while you cannot
   * hurt it yet; a bright, pulsing halo once you can swallow or bite it now (CellView.attackable), so the glow says "attack".
   */
  private drawCarried(view: SimView): void {
    const seen = new Set<number>();
    for (const c of view.cells) {
      if (!c.ring || c.focus === 'below') continue;
      seen.add(c.id);
      let glow = this.glows.get(c.id);
      if (!glow) {
        glow = this.add.image(0, 0, GLOW_KEY);
        this.main.addAt(glow, 0);
        this.glows.set(c.id, glow);
      }
      const pulse = Math.sin(this.t * 5 + c.id);
      const size = c.attackable ? 2.25 + 0.15 * pulse : 1.8;
      glow.setTexture(c.attackable ? ATTACK_GLOW_KEY : GLOW_KEY)
        .setPosition(c.x * WU, c.y * WU).setScale(glowScale(c.r * WU * size)).setAlpha(c.attackable ? 0.8 + 0.2 * pulse : 0.45);
    }
    for (const [id, im] of this.glows) if (!seen.has(id)) {
      im.destroy();
      this.glows.delete(id);
    }
  }

  /** Algae strands: chains of green bead-cells along each polyline, threaded with a fine ink line. */
  private drawWeeds(view: SimView): void {
    const weeds = weedsOf(view);
    const seen = new Set<number>();
    for (const w of weeds) {
      seen.add(w.id);
      if (!this.weedViews.has(w.id)) this.weedViews.set(w.id, this.buildWeed(w));
    }
    for (const [id, c] of this.weedViews) if (!seen.has(id)) {
      c.destroy(true);
      this.weedViews.delete(id);
    }
    const boil = Math.floor(this.t * BOIL_FPS) % WEED_FRAMES;
    for (const c of this.weedViews.values()) {
      c.each((im: Phaser.GameObjects.GameObject) => {
        if (!(im instanceof Phaser.GameObjects.Image)) return;
        const k = (boil + (im.getData('k') as number)) % WEED_FRAMES;
        im.setTexture(im.getData('crust') ? crustKey(k % CRUST_FRAMES) : weedKey(k));
      });
    }
  }

  private buildWeed(w: WeedView): Phaser.GameObjects.Container {
    return buildStrand(this, this.foodLayer, w);
  }

  /** Bakes every species' textures up front so the first meeting never hitches. */
  prebake(designs: readonly CellDesign[]): void {
    for (const d of [...designs, ...Object.values(SPECIES).map((s) => s.design)]) {
      const v = new LiveCell(this, d, 10);
      v.destroy();
    }
  }
}

/** A dropped mutation pops in: 0 → 1.25 → 1 over its first 0.4 s (an older or placed one is just 1). */
function popIn(age: number): number {
  if (age >= 0.4) return 1;
  const k = age / 0.4;
  return k < 0.6 ? (k / 0.6) * 1.25 : 1.25 - ((k - 0.6) / 0.4) * 0.25;
}
