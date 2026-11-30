import Phaser from 'phaser';
import {
  ALERT_KEY, alertCanvas, DIATOM, diatomCanvas, diatomKey, MARKER, MARKER_TICK_KEY, markerCanvas, markerKey, MOTE_KEY, moteCanvas,
  ROCK, ROCK_SHADOW_KEY, rockCanvas, rockKey, rockShadowCanvas, SPEED_KEY, speedCanvas, tickCanvas,
} from '../art/ch2/ch2Art';
import { COLUMN_KEY, columnCanvas, CRUST_FRAMES, crustCanvas, crustKey, MAT, matCanvas, matKey, PUFF_KEY, puffCanvas, SHIMMER_KEY, shimmerCanvas, VENT_KEY, ventCanvas } from '../art/ch3/ch3Art';
import { ch4Bakes, SNOW, snowKey } from '../art/ch4/ch4Art';
import { ch5Bakes } from '../art/ch5/ch5Art';
import { ensureTexture } from '../art/textures';
import { lightBakes } from '../art/world/lightArt';
import { depthCount, depthKey, lookFiles, lookStyle, waterKey } from '../art/world/lookImages';
import type { Backdrop } from '../art/world/backdrop';
import { UNIT_PX } from '../art/palette';
import type { SoundBoard } from '../audio/sound';
import type { BossView, CellView, FoodView, SimEvent, SimView } from '../sim/types';
import { bakeHydraHeads } from './boss45';
import { BossDraw } from './bossDraw';
import { CellExtras } from './cellExtras';
import { CellExtras45 } from './cellExtras45';
import { juice45 } from './juice45';
import type { Fx } from './fx';
import { NightLayer } from './night';
import { WinterLayer } from './winter';
import { WorldDecor, type DecorCam } from './worldDecor';

/**
 * Everything the paid chapters add to the play scene, kept out of
 * PlayScene: loading the chapter's look and boss poses (Phaser's loader, in
 * preload), baking their pen art up front, the scenery (WorldDecor), the
 * night (NightLayer), cell extras, Zoe and Mossy (BossDraw) and the juice
 * and sounds of the new events. All containers are front-camera only.
 */
const WU = UNIT_PX;

export interface ChapterParts {
  readonly scene: Phaser.Scene;
  readonly backdrop: Backdrop;
  readonly sound: SoundBoard;
  readonly fx: Fx;
  readonly front: Phaser.Cameras.Scene2D.Camera;
  /** Containers the depth camera must not draw. */
  readonly hideFromDepth: (objs: Phaser.GameObjects.GameObject | Phaser.GameObjects.GameObject[]) => void;
  readonly main: Phaser.GameObjects.Container;
  readonly below: Phaser.GameObjects.Container;
  readonly pan: (x: number) => number;
}

/** Queues the level's chapter pictures on the scene's loader (call from preload). */
export function preloadChapter(scene: Phaser.Scene, view: SimView): void {
  for (const [key, url] of lookFiles(view.look, view.boss?.kind ?? null)) if (!scene.textures.exists(key)) scene.load.image(key, url);
}

const isPuddle = (view: SimView): boolean => !view.look || !lookStyle(view.look.water);

/** Food textures for diatoms and mats: key and scale, or null for the chapter 1 kinds. */
export function chapterFood(f: FoodView, boil: number): { key: string; scale: number } | null {
  const kind = f.kind as string;
  if (kind === 'diatom') return { key: diatomKey(f.variant, !!(f as { cracked?: boolean }).cracked, (boil + f.id) % DIATOM.frames), scale: (f.r * WU) / DIATOM.r };
  if (kind === 'mat') return { key: matKey(f.variant + f.id, (boil + f.id) % MAT.frames), scale: (f.r * WU * 1.25) / MAT.r };
  if (kind === 'snow') return { key: snowKey(boil + f.id), scale: (f.r * WU) / SNOW.r };
  return null;
}

export class ChapterLayers {
  private readonly decor: WorldDecor;
  private readonly night: NightLayer;
  private readonly extras: CellExtras;
  private readonly boss: BossDraw;
  private readonly winter: WinterLayer;
  private readonly extras45: CellExtras45;
  private lastTurn = -1;
  private turnSoundAt = -99;

  constructor(private readonly p: ChapterParts, view: SimView) {
    const { scene } = p;
    this.setLook(view);
    if (!isPuddle(view) || (view.rocks?.length ?? 0) > 0 || (view.hazards?.length ?? 0) > 0 || (view.lanes?.length ?? 0) > 0) this.bake();
    const layer = (depth: number): Phaser.GameObjects.Container => scene.add.container(0, 0).setDepth(depth);
    const ground = layer(15);
    const rocks = layer(25);
    const under = layer(28);
    const glows = layer(31);
    const air = layer(36);
    const over = layer(41);
    // over the night (depth 48): what shines in the dark, like a lurking Frost Nipper's glinting eyes
    const lit = layer(49);
    p.hideFromDepth([ground, rocks, under, glows, air, over, lit]);
    this.decor = new WorldDecor(scene, { ground, rocks, air });
    this.extras = new CellExtras(scene, { under, over: glows });
    this.extras45 = new CellExtras45(scene, { under, over: glows }, lit);
    this.winter = new WinterLayer(scene, { ground, rocks, air });
    this.boss = new BossDraw(scene, { body: p.main, under, over });
    this.night = new NightLayer(scene, 48, (o) => p.hideFromDepth(o));
  }

  /** The backdrop's water and depth for this level's look (the puddle for chapter 1). */
  private setLook(view: SimView): void {
    const look = view.look;
    const style = look ? lookStyle(look.water) : null;
    const tex = this.p.scene.textures;
    if (!look || !style || !tex.exists(waterKey(look.water))) {
      this.p.backdrop.setLook(null);
      return;
    }
    const img = (key: string): HTMLImageElement | null => (tex.exists(key) ? (tex.get(key).getSourceImage() as HTMLImageElement) : null);
    const depth = Array.from({ length: depthCount(look.depth) }, (_, i) => img(depthKey(look.depth, i))).filter((x): x is HTMLImageElement => !!x);
    this.p.backdrop.setLook({ key: `${look.water}|${look.depth}`, water: img(waterKey(look.water))!, depth, tint: style.tint, glaze: style.glaze });
  }

  /** Bakes the chapters' pen art before play, so no texture is made mid-level. */
  private bake(): void {
    const s = this.p.scene;
    for (const kind of ['sand', 'ice']) for (let v = 0; v < ROCK.variants; v++) for (let f = 0; f < ROCK.frames; f++) ensureTexture(s, rockKey(kind, v, f), () => rockCanvas(kind, v, f));
    for (let v = 0; v < DIATOM.variants; v++) for (let f = 0; f < DIATOM.frames; f++) for (const c of [false, true]) ensureTexture(s, diatomKey(v, c, f), () => diatomCanvas(v, c, f));
    for (let v = 0; v < MAT.variants; v++) for (let f = 0; f < MAT.frames; f++) ensureTexture(s, matKey(v, f), () => matCanvas(v, f));
    for (let f = 0; f < CRUST_FRAMES; f++) ensureTexture(s, crustKey(f), () => crustCanvas(f));
    for (let n = 1; n <= MARKER.count; n++) ensureTexture(s, markerKey(n), () => markerCanvas(n));
    const once: readonly (readonly [string, () => HTMLCanvasElement])[] = [
      [ROCK_SHADOW_KEY, rockShadowCanvas], [MARKER_TICK_KEY, tickCanvas], [ALERT_KEY, alertCanvas], [SPEED_KEY, speedCanvas], [MOTE_KEY, moteCanvas],
      [VENT_KEY, ventCanvas], [SHIMMER_KEY, shimmerCanvas], [COLUMN_KEY, columnCanvas], [PUFF_KEY, puffCanvas],
    ];
    for (const [k, make] of once) ensureTexture(s, k, make);
    for (const b of lightBakes()) ensureTexture(s, b.key, b.make);
    for (const [k, make] of [...ch4Bakes(), ...ch5Bakes()]) ensureTexture(s, k, make);
    bakeHydraHeads(s);
  }

  update(view: SimView, t: number, dt: number, cam: DecorCam, dpr: number): void {
    this.decor.update(view, t, dt, cam);
    const dark = NightLayer.isDark(view);
    const sources = dark ? (view.dark?.sources ?? []).filter((s) => s.kind === 'glow' && s.strength > 0.2) : [];
    // a hunter a flash has lit: it can see you now, and you it
    const revealed = (c: CellView): boolean => dark && c.id !== 0 && c.mood === 'chase' && sources.some((s) => Math.hypot(s.x - c.x, s.y - c.y) < s.r + c.r);
    this.extras.update(view, t, revealed);
    this.extras45.update(view, t);
    this.winter.update(view, t, dt, cam);
    this.night.update(view, cam, dpr);
    this.tide(view);
  }

  /** Zoe, Mossy, the Hydra and Big Daff (true); Whirly is drawn by the scene. */
  drawBoss(view: SimView, t: number): boolean {
    const b = view.boss;
    if (!b || !BossDraw.handles(b.kind)) {
      this.boss.hide();
      return false;
    }
    this.boss.update(b, view, t, this.p.below);
    return true;
  }

  /** The tide's turn (a wash), heard once per turn, even if the sim's event is missed. */
  private tide(view: SimView): void {
    const c = view.current;
    if (!c || c.turnIn === null) return;
    const turn = Math.floor(c.phase * 2);
    if (this.lastTurn >= 0 && turn !== this.lastTurn && view.t - this.turnSoundAt > 3) {
      this.turnSoundAt = view.t;
      this.p.sound.play('tide', 1);
    }
    this.lastTurn = turn;
  }

  /** Juice for the new events (the scene's juice handles the rest). */
  juice(e: SimEvent, view: SimView): void {
    const { fx, sound: s, front, pan } = this.p;
    const pr = view.player.r * WU;
    switch (e.type) {
      case 'crack':
        fx.snap(e.x * WU, e.y * WU, Math.random() * 6, pr * 1.2);
        fx.bubbles(e.x * WU, e.y * WU, pr * 0.7, 5, 0.8);
        s.play('crack', 0.95 + Math.random() * 0.1, pan(e.x));
        break;
      case 'marker':
        fx.stars(e.x * WU, e.y * WU, pr * 1.3, 10);
        s.play('marker');
        break;
      case 'ride':
        fx.bubbles(view.player.x * WU, view.player.y * WU, pr * 1.2, 10, 1.2);
        s.play('ride');
        break;
      case 'erupt': {
        const near = Math.hypot(e.x - view.player.x, e.y - view.player.y) < view.viewRadius * 1.2;
        if (e.what === 'warn') {
          if (near) {
            front.shake(1300, 0.0025);
            s.play('vent', 1, pan(e.x));
          }
        } else {
          const h = (view.hazards ?? []).find((z) => z.id === e.hazard);
          const r = (h?.r ?? view.player.r * 3) * WU;
          fx.bubbles(e.x * WU, e.y * WU, r * 1.4, 14, 1.4, { x: 0, y: -0.8 });
          fx.popRing(e.x * WU, e.y * WU, r * 1.2);
          if (near) {
            front.shake(320, 0.012);
            s.play('burst', 1, pan(e.x));
          }
        }
        break;
      }
      case 'glow':
        s.play('glow', 0.9 + Math.random() * 0.2, pan(e.x));
        break;
      case 'tide':
        if (e.what === 'turn' && view.t - this.turnSoundAt > 3) {
          this.turnSoundAt = view.t;
          s.play('tide');
        }
        break;
      case 'zap':
        if (e.by !== 0) {
          const c = view.cells.find((x) => x.id === e.by);
          if (c) fx.sparks(c.x * WU, c.y * WU, c.r * WU * 2.6);
          s.play('zap', 1.2, pan(e.x));
        }
        break;
      case 'boss':
        this.bossJuice(e.what, view);
        break;
      default:
        juice45(e, view, this.p);
        break;
    }
  }

  private bossJuice(what: string, view: SimView): void {
    const b = view.boss;
    const { sound: s, front, fx } = this.p;
    if (!b || !BossDraw.handles(b.kind)) return;
    switch (what) {
      case 'charge':
        s.play('charge', 1, this.p.pan(b.x));
        break;
      case 'ram':
      case 'dizzy':
        front.shake(260, 0.012);
        fx.stars(b.x * WU, (b.y - b.r * 0.8) * WU, b.r * WU * 0.8, 8);
        s.play('dizzy');
        break;
      case 'slurp':
        s.play('slurp', 1, this.p.pan(b.x));
        break;
      case 'cough':
        this.boss.cough(b);
        front.shake(200, 0.008);
        s.play('cough');
        break;
      case 'stomp':
        front.shake(180, 0.006);
        s.play('rumble', 1.6, this.p.pan(b.x));
        break;
      case 'tun':
        s.play('tun');
        break;
      case 'sweep':
        s.play(b.kind === 'daff' ? 'daffSweep' : 'hydraSweep', 1, this.p.pan(b.x));
        break;
      case 'curl':
        s.play('curl', 1, this.p.pan(b.x));
        fx.bubbles(b.x * WU, b.y * WU, b.r * WU, 8, 0.8);
        break;
      case 'uncurl':
        s.play('curl', 0.7, this.p.pan(b.x));
        break;
      case 'jump':
        s.play('daffJump', 1, this.p.pan(b.x));
        break;
      case 'land':
        front.shake(260, 0.01);
        fx.popRing(b.x * WU, b.y * WU, b.r * WU * 1.3);
        fx.bubbles(b.x * WU, b.y * WU, b.r * WU * 1.2, 12, 1.2);
        s.play('rumble', 1.3, this.p.pan(b.x));
        break;
      case 'watch':
        s.play('glow', 0.6, this.p.pan(b.x));
        break;
      default:
        break;
    }
  }

  destroy(): void {
    this.winter.destroy();
    this.night.destroy();
    this.boss.destroy();
  }
}
