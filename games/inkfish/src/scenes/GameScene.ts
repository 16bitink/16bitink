import Phaser from 'phaser';
import { crispText, DPR, screenToView, screenZoom, viewSize } from './hidpi';
import { ART_RES, BOIL_FPS, BOIL_FRAMES, boilKey, ensureBossTextures, ensureFishTextures, jellyGlowKey, releaseFishTextures, weedKey } from '../art/textures';
import { getChapters, getHost, getSound, trackGame } from '../host';
import type { LevelDef, SpeciesId } from '../levels/types';
import { drainFrenzy, feedFrenzy, frenzyLabel, frenzyMultiplier, frenzyPeak, frenzyShout, initialFrenzy, namesNewStep, type FrenzyState } from '../logic/frenzy';
import { addMeal, emptyTally, type Meal, type MealTally } from '../logic/meals';
import { addGrowth, growthGoal, growthProgress, initialGrowth, playerSizeFor, type GrowthState } from '../logic/growth';
import { canHunt, HUNT_COOLDOWN_MS } from '../logic/ecosystem';
import { causeOfBite, deathText, hitText, type Death, type DeathCause } from '../logic/deaths';
import { initialProgress, objectiveLine, objectiveOutcome, type ObjectiveProgress } from '../logic/objective';
import { createRng, type Rng } from '../logic/rng';
import { waterTop } from '../logic/water';
import { growthPointsFor, relationTo, scoreFor } from '../logic/sizing';
import { targetZoom } from './game/camera';
import { playEaten, playSpiked, spikeMarks } from './game/deathFx';
import { isHelpless, isSpent, makeFish, renderFish, spawnFish, stunFish, updateFish, type Fish } from './game/fish';
import { Ducks } from './game/ducks';
import { clubsTouch, takeSquidEvents } from './game/squid';
import { SharkSense } from './game/sharkSense';
import { isSquid } from '../art/squidArt';
import {
  destroyHook, hangPoint, hookCatch, hookRelease, hookTip, spawnJellies, updateHook, updateJelly, type Hook, type Jelly,
} from './game/hazards';
import {
  createControls, createPlayer, dashReady, desiredDirection, movePlayer, renderPlayer, isSettled, settlePlayer, tryDash, type Controls, type Player,
} from './game/player';
import { applyItem, type ItemHost } from './game/itemEffects';
import { spawnItem, updateItem, type FallingItem } from './game/items';
import { bodyOf, gulp, mouthOf, noseReach } from './game/swim';
import { capsulesTouch, capsuleTouchesCircle, type Capsule } from '../logic/body';
import { TUNING } from './game/tuning';
import { TwistRunner } from './game/twistRunner';
import { drawWorld, swayWeeds } from './game/world';
import { Culler } from './game/culler';
import { Ring } from './game/ring';
import { RING_REACH, ringViewWidth } from '../logic/ring';
import { DeepLight, playerGlowTint } from './game/deepLight';
import { BURP_DELAY_MS, burpPitch, burpsAfter, itemSfx, pitchForSize, type SfxId } from '../audio/recipes';
import { JELLY_INFO } from '../levels/jellies';
import { buildCover, type CoverView } from './game/coverPatches';
import { makeBoss, type Boss, type BossHost } from './game/bosses';
import { Hideout } from './game/hideout';
import { planCover } from '../levels/cover';
import { isCrawler, spawnCrawler, updateCrawler } from './game/crawlers';
import { seabedFor, SKY, type Seabed } from '../logic/water';
import { Fleet } from './game/boats';
import { Flock, type Bird } from './game/flock';
import { Sightings } from './game/sightings';
import { splash } from './game/splash';
import { describeLevel, levelNumber } from '../levels/twists';
import { PLAYER_FISH_NAMES, ZONE_SKY, zoneInfo } from '../levels/zones';
import { capital, levelFood } from '../levels/foodFalls';
import { PLAYER_STATS } from '../levels/playerStats';
import { allLevels, chapterOf } from '../levels/chapters';
import { describeDaily, hudGoalLine, playerOf, skinOf } from '../levels/daily';
import type { DailyOutcome, DailyStart } from '../daily/client';
import type { DailyData } from './DailyScene';
import { HAND_FONT } from './ui';
import { artCacheEnabled, dropUnusedArt, trackArt, warmArt } from '../art/artCache';
import { SeaEvents } from './game/seaEvents';
import { paced } from '../logic/pace';
import { ChiliDrops } from './game/chili';
import { FURY, furyBites, furyLeft, furyMeal, furyStatus } from '../logic/fury';
import { RuleFx } from './game/ruleFx';
import { ABILITY, ABILITY_INFO, abilityMeter, abilityUnlocked, canSwallow, lightBoost, shrugsOff } from '../logic/abilities';
import { blindHunters, drawFlash, drawInkCloud, drawnToFlash, swimToFlash } from './game/abilityFx';
import { ClipDirector } from './game/clipDirector';
import { clipFileName } from '../logic/clips/card';
import type { Box } from '../logic/hintFade';

export interface HudSnapshot {
  readonly levelName: string;
  readonly progress: number;
  readonly tierMarks: readonly number[];
  readonly score: number;
  readonly lives: number;
  readonly frenzyMeter: number;
  readonly multiplier: number;
  readonly frenzyLabel: string;
  readonly dashReady: boolean;
  /** The fish's key-or-button ability on this level (ink, flash), and how ready it is, 0..1; null when it has none. */
  readonly ability: { readonly name: string; readonly ready: number } | null;
  readonly speedLeft: number;
  /** The level goal's progress line, e.g. "Beetles 3/10". */
  readonly objective: string;
  readonly urgent: boolean;
}

export interface GameSceneData {
  /** A campaign level's place in allLevels; ignored for a daily. */
  readonly levelIndex?: number;
  /** A daily dive: its level comes with it, and it never touches campaign progress. */
  readonly daily?: DailyStart;
  /** Set on the restart after the level's saved drawings were decoded (see create). */
  readonly artWarmed?: boolean;
}

/** Emitted on the Game scene once its level is built: create can return early to decode saved drawings first. */
export const LEVEL_BUILT = 'levelBuilt';
export const HUD_EVENT = 'hud';
/** A sea event has started: the HUD shows its banner. */
export const SEA_EVENT = 'seaEvent';

export interface SeaEventBanner {
  readonly title: string;
  readonly line: string;
  readonly danger: boolean;
}

/** Every species a level can put in the water, goals included. */
function levelSpecies(level: LevelDef): SpeciesId[] {
  const o = level.objective;
  const goal = o.kind === 'bounty' || o.kind === 'boss' ? [o.species] : [];
  return [...level.spawns.map((s) => s.species), ...level.bottom.map((s) => s.species), ...goal];
}

/** How far the camera leans up into the sky while you swim near the surface, px. */
const SKY_LOOK = 110;
/** Extra points per bird for each one already caught in the same leap. */
const COMBO_POINTS = 100;
/** Share of the level's growth each piece of a food fall gives: the task feeds the main goal, but can't replace it. */
const FOOD_GROWTH_SHARE = 0.02;
/** Longest the win card waits for the fish to settle, ms past the usual pause. */
const SETTLE_MAX_MS = 3000;
/** The art-cache group of the level built last (see create). */
let lastBuiltGroup = '';

export class GameScene extends Phaser.Scene {
  private level!: LevelDef;
  private levelIndex = 0;
  /** The daily dive being played, or null on a campaign level. */
  private daily: DailyStart | null = null;
  private rng!: Rng;
  private player!: Player;
  private controls!: Controls;
  private fish: Fish[] = [];
  private jellies: Jelly[] = [];
  private deep!: DeepLight;
  /** The mako's electric sense; null for fish without one. */
  private sense: SharkSense | null = null;
  private hooks: Hook[] = [];
  /** What each hook is reeling in, if it caught a fish. */
  private hookedFish = new Map<Hook, Fish>();
  /** The hook the player is on, if any. */
  private playerHook: Hook | null = null;
  private releaseAt = 0;
  private items: FallingItem[] = [];
  private itemHost!: ItemHost;
  private ducks!: Ducks;
  private shieldG!: Phaser.GameObjects.Graphics;
  /** Weed and coral to hide in. */
  private hideout!: Hideout;
  private covers: readonly CoverView[] = [];
  /** The level's giant, when it has skills of its own (see game/bosses). */
  private boss: Boss | null = null;
  /** Fish a giant brought in this frame: they join the shoal once this frame's update has rebuilt it. */
  private summoned: Fish[] = [];
  /** Fish a giant swallowed this frame (their sprites go with the gulp), dropped after the fish pass. */
  private devoured: Fish[] = [];
  private weeds: Phaser.GameObjects.Image[] = [];
  /** Hides scenery that's out of view, so it isn't drawn. */
  private culler!: Culler;
  /** This level's sand: crawlers walk on it, swimmers can't go below it. */
  private seabed!: Seabed;
  /** Open air above the water: leaping, and boats behind the hooks. */
  private sky = false;
  private fleet!: Fleet;
  private flock!: Flock;
  /** Creatures met this level, for the fish guide. */
  private sightings!: Sightings;
  private growth: GrowthState = initialGrowth;
  private frenzy: FrenzyState = initialFrenzy;
  /** Hot chili peppers sinking (`modifiers.chili`), or null. */
  private chili: ChiliDrops | null = null;
  /** The day's look: frost, heat shimmer, haze, the current's arrows (see game/ruleFx.ts). */
  private ruleFx: RuleFx | null = null;
  /** The highest frenzy step already named in this frenzy. */
  private peak = 1;
  private score = 0;
  private lives: number = TUNING.lives;
  private elapsedMs = 0;
  private nextHookAt = 0;
  private nextItemAt = 0;
  private boilFrame = 0;
  private boilClock = 0;
  private ended = false;
  private death: Death | null = null;
  private twist!: TwistRunner;
  private progress: ObjectiveProgress = initialProgress;
  /** Something happening in the water every half a minute or so. */
  private seaEvents!: SeaEvents;
  /** The fish's ability goes on a key and a button here (ink, flash; see logic/abilities.ts). */
  private activeAbility = false;
  /** Seconds of grazing since the last puff of bubbles. */
  private grazeClock = 0;
  /** Birds caught since the player last left the water: two or more in one leap make a combo. */
  private leapCatches = 0;
  /** Fish and birds eaten this level, for the clip's card. */
  private meals = 0;
  /** What was eaten this level, for the result screen's food bank. */
  private tally: MealTally = emptyTally;
  /** The frenzy step's name over your fish: a new step replaces it rather than piling on top. */
  private shout: Phaser.GameObjects.Text | null = null;
  /** Records the level for the clip shown on the result screen. */
  private clips: ClipDirector | null = null;
  /**
   * Fish bodies for the collision passes that run once every fish has moved
   * (hunting, stings, hooks, diving birds), so each capsule is built once a
   * frame instead of once per pair. Emptied at the end of each frame.
   */
  private readonly bodies = new Map<Fish, Capsule>();
  private data0: GameSceneData = { levelIndex: 0 };
  /** False until create has built the level (it may first wait for the art cache). */
  private built = false;
  /** Updates since the level was built: culling waits for the camera's first real view. */
  private ticks = 0;
  /** Bumped by every init, so a warm-up from an earlier start can't restart this one. */
  private startId = 0;

  constructor() {
    super('Game');
  }

  init(data: GameSceneData): void {
    const levels = allLevels(getChapters(this));
    this.daily = data.daily ?? null;
    this.levelIndex = this.daily ? -1 : Phaser.Math.Clamp(data.levelIndex ?? 0, 0, levels.length - 1);
    const level = this.daily?.level ?? levels[this.levelIndex];
    if (!level) throw new Error(`Level ${data.levelIndex} not found`);
    this.level = level;
    this.data0 = data;
    this.built = false;
    this.ticks = 0;
    this.startId += 1;
    this.rng = createRng(Date.now());
    Object.assign(this, {
      fish: [], jellies: [], hooks: [], hookedFish: new Map(), playerHook: null, releaseAt: 0, items: [], growth: initialGrowth, frenzy: initialFrenzy, peak: 1,
      score: 0, elapsedMs: 0, boilFrame: 0, boilClock: 0, ended: false, death: null, progress: initialProgress, leapCatches: 0, meals: 0, tally: emptyTally, shout: null, clips: null,
      lives: level.modifiers.lives ?? TUNING.lives,
    });
    this.nextHookAt = level.hazards.hookEverySec * 1000;
    this.nextItemAt = TUNING.itemEverySec * 600;
  }

  create(): void {
    const group = `level:${this.level.id}`;
    // A retry of the level just played already has its drawings.
    if (artCacheEnabled && !this.data0.artWarmed && group !== lastBuiltGroup) {
      // Decode this level's saved drawings (off the main thread), then build it.
      const start = this.startId;
      void warmArt(group, (key) => this.textures.exists(key)).then(() => {
        if (start === this.startId && this.scene.isActive()) this.scene.restart({ ...this.data0, artWarmed: true });
      });
      return;
    }
    lastBuiltGroup = group;
    const stopArt = trackArt(group);
    this.build();
    // Glow layers and birds are drawn during play too: keep noting until the level ends.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopArt);
    dropUnusedArt();
    this.built = true;
    this.events.emit(LEVEL_BUILT);
  }

  private build(): void {
    crispText(this);
    const { world } = this.level;
    const chapter = chapterOf(this.level);
    getSound(this)?.music('play', chapter.id);
    this.sky = ZONE_SKY[chapter.zone];
    const skyH = this.sky ? SKY.height : 0;
    // No side edges: the level is a ring (see game/ring.ts), so the camera roams freely across.
    this.cameras.main.setBounds(-RING_REACH, -skyH, RING_REACH * 2, world.height + skyH).setBackgroundColor('#f4eddc');
    const ring = new Ring(this, world.width);
    this.fleet = new Fleet(this, chapter.zone, this.sky, this.rng);
    this.flock = new Flock(this, chapter.zone, this.rng);
    this.ducks = new Ducks(this, this.sky, this.rng);
    // The daily's own fish (home or guest) before the chapter's.
    const fish = playerOf(this.level);
    // An event fish wears a drawn skin; meeting it fills the Visitors page of the guide.
    const skin = skinOf(this.level);
    this.sightings = new Sightings(getHost(this), skin ? [fish, skin] : [fish]);
    const residents = levelSpecies(this.level);
    const drawn = skin ? [...residents, skin] : residents;
    releaseFishTextures(this, drawn);
    ensureFishTextures(this, drawn);
    const goal = this.level.objective;
    if (goal.kind === 'boss') ensureBossTextures(this, goal.species);
    const seed = this.level.seed ?? this.level.id;
    this.seabed = seabedFor(seed, world);
    const scenery = drawWorld(this, this.level, chapter.zone, this.seabed, ring, this.sky);
    this.weeds = scenery.weeds;
    this.culler = new Culler();
    this.culler.add(scenery.fixed);
    this.deep = new DeepLight(this, chapter.zone, world, levelNumber(this.level) * 53 + 11, ring);
    this.deep.lightDecor(scenery.decor);
    const covers = buildCover(this, planCover(seed, levelNumber(this.level), chapter.zone, world.width), this.seabed.floorAt, levelNumber(this.level) * 31 + 7);
    this.weeds.push(...covers.flatMap((c) => c.weeds));
    this.culler.add(covers.flatMap((c) => [...new Set([...c.weeds, ...c.front])]));
    this.covers = covers;
    this.hideout = new Hideout(this, covers, this.seabed.floorAt, world.width);
    this.player = createPlayer(this, this.level, fish, skin);
    this.deep.lightPlayer(this.player.sprite, fish, playerGlowTint(fish));
    this.sense = PLAYER_STATS[fish].sense ? new SharkSense(this) : null;
    this.twist = new TwistRunner(this, this.level, this.seabed.floorAt, this.rng);
    this.itemHost = this.makeItemHost();
    this.chili = this.level.modifiers.chili ? new ChiliDrops(this, this.level.modifiers.chili, this.rng) : null;
    this.ruleFx = new RuleFx(this, this.level);
    this.shieldG = this.add.graphics().setDepth(21);
    this.fish = [...this.fish, ...this.twist.setup(this.player.sprite)];
    this.seaEvents = new SeaEvents({
      scene: this, level: this.level, rng: this.rng, flock: this.flock, twist: this.twist, items: this.itemHost, floorAt: this.seabed.floorAt,
      player: () => this.player,
      fish: () => this.fish,
      addFish: (fish) => {
        this.fish = [...this.fish, ...fish];
      },
      dropHook: () => {
        this.hooks.push(this.fleet.launch(this.level, this.player.sprite.x, this.player.sprite.y));
      },
      dropItem: () => {
        const it = spawnItem(this, this.level, this.cameras.main.worldView, this.rng);
        if (it) this.items.push(it);
      },
      addJellies: (jellies) => {
        for (const j of jellies) {
          if (JELLY_INFO[j.kind].glow) this.deep.attach(j.sprite, jellyGlowKey(j.kind), { alpha: 1, pulse: 0.5 });
        }
        this.jellies = [...this.jellies, ...jellies];
      },
      removeJellies: (jellies) => {
        const gone = new Set(jellies);
        this.jellies = this.jellies.filter((j) => !gone.has(j));
        this.tweens.add({ targets: jellies.map((j) => j.sprite), alpha: 0, duration: 1200, onComplete: () => jellies.forEach((j) => j.sprite.destroy()) });
      },
      announce: (title, line, danger) => {
        this.events.emit(SEA_EVENT, { title, line, danger } satisfies SeaEventBanner);
        this.sfx(danger ? 'spotted' : 'powerup');
      },
    }, this.sky);
    const giant = this.fish.find((f) => f.role === 'boss');
    this.boss = giant ? makeBoss(giant, this.makeBossHost()) : null;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.boss?.destroy());
    this.controls = createControls(this);
    this.activeAbility = ABILITY_INFO[this.player.ability].active && abilityUnlocked(fish, levelNumber(this.level));
    this.controls.abilityButton = this.activeAbility;
    this.jellies = spawnJellies(this, this.level, chapter.zone, this.rng);
    for (const j of this.jellies) {
      if (JELLY_INFO[j.kind].glow) this.deep.attach(j.sprite, jellyGlowKey(j.kind), { alpha: 1, pulse: 0.5 });
    }
    this.cameras.main.startFollow(this.player.sprite, true, 0.08, 0.08);
    this.cameras.main.setZoom(this.zoomFor(this.player.size));

    const kb = this.input.keyboard;
    kb?.on('keydown-SPACE', () => this.dash());
    kb?.on('keydown-SHIFT', () => this.dash());
    kb?.on('keydown-E', () => this.useAbility());
    // A mouse click dashes, like Space; fingers steer, and dash with the on-screen button.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!p.wasTouch && (p.leftButtonDown() || p.rightButtonDown())) this.dash();
    });
    this.input.mouse?.disableContextMenu();

    this.scene.launch('Hud', {
      levelName: this.level.name, player: fish, touch: this.controls.touch,
      ability: this.activeAbility ? ABILITY_INFO[this.player.ability].name : null,
      // A daily's card has no tutorial notes: the card before the dive said what the day is.
      intro: this.daily ? describeDaily(this.level) : describeLevel(this.level, {
        // A new chapter means a new fish to swim as.
        newPlayer: chapter.id > 1 && this.level.index === 0 ? PLAYER_FISH_NAMES[fish] : undefined,
        newPlayerTrait: PLAYER_STATS[fish].trait,
      }),
      dark: (this.level.modifiers.dark ?? false) || this.deep.active,
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.sightings.save();
      this.scene.stop('Hud');
    });
    this.trackStart();
    const clips = new ClipDirector(this, () => this.player.sprite);
    this.clips = clips;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => clips.destroy());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => clips.destroy());
    this.emitHud();
  }

  /** Public so the HUD's touch button can trigger it. */
  dash(): void {
    if (this.ended || this.player.hooked) return;
    if (this.player.airborne && this.player.ability === 'skip' && !this.player.skipQueued) {
      // The goby: land, and bounce straight back out.
      this.player.skipQueued = true;
      return;
    }
    const dir = desiredDirection(this, this.controls, this.player);
    if (!tryDash(this.player, dir, this.time.now)) return;
    this.burst(this.player.sprite.x, this.player.sprite.y, 5);
    this.sfx('dash');
  }

  /** The fish's own key-or-button ability. Public so the HUD's touch button can trigger it. */
  useAbility(): void {
    const p = this.player;
    const now = this.time.now;
    if (!this.activeAbility || this.ended || p.hooked || now < p.abilityReadyAt) return;
    p.abilityReadyAt = now + ABILITY_INFO[p.ability].cooldownMs;
    if (p.ability === 'ink') {
      drawInkCloud(this, p.sprite.x, p.sprite.y, p.size, this.rng);
      const lost = blindHunters(this.fish, p, now);
      if (lost) this.floatText(p.sprite.x, p.sprite.y - 50, 'Lost you!', '#1f3f8a', 30);
      this.sfx('splash', undefined, 0.6);
    } else if (p.ability === 'flash') {
      p.flashUntil = now + ABILITY.flashMs;
      drawFlash(this, p.sprite.x, p.sprite.y);
      this.sfx('zap', undefined, 1.6, 0.6);
    }
  }

  /** Where the player's fish is on screen, in the HUD's layout pixels (see viewSize): for it to keep its banners from hiding it. */
  playerOnScreen(): Box {
    const cam = this.cameras.main;
    const z = screenZoom(cam);
    const b = this.player.sprite.getBounds();
    const at = screenToView((b.x - cam.worldView.x) * z, (b.y - cam.worldView.y) * z);
    return { x: at.x, y: at.y, w: b.width * z, h: b.height * z };
  }

  private zoomFor(size: number): number {
    const { width, height } = viewSize(this);
    return DPR * targetZoom(width, height, ringViewWidth(this.level.world.width), this.level.world.height + (this.sky ? SKY.height : 0), size, this.level.playerSizes[0]!);
  }

  update(_time: number, deltaMs: number): void {
    if (!this.built) return;
    this.ticks += 1;
    const dt = Math.min(deltaMs, 50) / 1000;
    const now = this.time.now;
    // The camera's view is only computed when it renders: leave everything shown until it has.
    const view = this.ticks > 1 ? this.cameras.main.worldView : null;
    if (view) this.culler.update(view);
    this.tickBoil(deltaMs);
    this.twist.setClock(this.elapsedMs / 1000);
    swayWeeds(this.weeds, this.twist.current, this.time.now);
    this.lightTheDeep(now, dt);
    if (this.ended) {
      // The sea carries on while the ending plays. A winner settles into a
      // calm pose; a loser's sprite belongs to the death animation.
      this.chili?.clearRing();
      if (!this.death) settlePlayer(this.player, this.level, now, this.boilFrame, dt, this.seabed.floorAt, this.sky);
      this.updateFishes(now, dt);
      this.updateHazards(now, deltaMs, dt);
      this.bodies.clear();
      return;
    }
    this.elapsedMs += deltaMs;

    if (!this.player.hooked) {
      const p = this.player;
      const surfaced = movePlayer(p, desiredDirection(this, this.controls, p), this.level, now, paced(dt, this.level), this.seabed.floorAt, this.sky);
      if (surfaced) {
        this.leapCatches = 0;
        splash(this, p.sprite.x, SKY.surfaceY + 8, p.size, this.rng);
        this.sfx('splash', undefined, pitchForSize(p.size) * 0.8);
      }
      if (!p.airborne) this.drift(p.sprite, 0.85, dt);
    }
    this.hideout.update(this.player, now, deltaMs, dt, () => {
      this.floatText(this.player.sprite.x, this.player.sprite.y - 40, 'Spotted!', '#a3342b', 36);
      this.sfx('spotted');
    });
    this.graze(dt);
    renderPlayer(this.player, now, this.boilFrame, paced(dt, this.level));
    const cam = this.cameras.main;
    cam.setZoom(Phaser.Math.Linear(cam.zoom, this.zoomFor(this.player.size), Math.min(1, dt * 2)));
    if (this.sky) {
      // Near the surface the view leans up into the sky, so birds and boats are in sight.
      const near = Phaser.Math.Clamp(1 - (this.player.sprite.y - SKY.surfaceY) / 320, 0, 1);
      cam.followOffset.y += (near * SKY_LOOK - cam.followOffset.y) * Math.min(1, dt * 2);
    }

    this.frenzy = drainFrenzy(this.frenzy, dt, this.level.modifiers.frenzyHold);
    this.updateFishes(now, dt);
    this.updateHazards(now, deltaMs, dt);
    this.bodies.clear();
    this.clips?.watch(this.player, this.fish, this.lives);
    this.updateItems(now, dt);
    this.updateFury(now, dt);
    this.ruleFx?.update(now, this.twist.current, this.elapsedMs / 1000);
    this.drawShield();
    this.updateObjective(now, dt);
    this.seaEvents.update(this.elapsedMs / 1000, now, dt);
    this.sense?.update(now, this.player, this.fish);
    this.emitHud();
    this.sightings.look(now, cam.worldView, () => [
      ...this.fish.map((f) => ({ x: f.sprite.x, y: f.sprite.y, id: f.species })),
      ...this.flock.birds.map((b) => ({ x: b.sprite.x, y: b.sprite.y, id: b.kind })),
      ...this.jellies.map((j) => ({ x: j.sprite.x, y: j.sprite.y, id: j.kind })),
    ]);
  }

  /** A fish's body this frame, after every fish has moved (see `bodies`). */
  private fishBody(f: Fish): Capsule {
    const known = this.bodies.get(f);
    if (known) return known;
    const body = bodyOf(f.sprite, f.species);
    this.bodies.set(f, body);
    return body;
  }

  /** Living light in the deep zones: every fish's lights, marine snow, the player's own glow. */
  private lightTheDeep(now: number, dt: number): void {
    if (!this.deep.active) return;
    for (const f of this.fish) this.deep.trackFish(f.sprite, f.species);
    this.deep.update(dt, now, this.player.sprite, this.lightRadius(), this.ticks > 1 ? this.cameras.main.worldView : null);
  }

  /** How far the player's own light reaches in the deep, px (further with a glow stick). */
  private lightRadius(): number {
    const p = this.player;
    return (170 + p.drawSize * 2.4) * (this.time.now < p.glowUntil ? TUNING.glowFactor : 1) * lightBoost(p.ability);
  }

  private tickBoil(deltaMs: number): void {
    this.boilClock += deltaMs;
    if (this.boilClock < 1000 / BOIL_FPS) return;
    this.boilClock = 0;
    this.boilFrame = (this.boilFrame + 1) % BOIL_FRAMES;
    // Hidden (culled) weeds pick up the right frame when they come back into view.
    for (const w of this.weeds) if (w.visible) w.setTexture(weedKey(w.getData('kind') as 0 | 1 | 2, this.boilFrame));
  }

  private updateFishes(now: number, dt: number): void {
    const p = this.player;
    // Leaping out of the water shakes off anything chasing you, like hiding does.
    const view = { x: p.sprite.x, y: p.sprite.y, size: p.size, hidden: p.hidden || p.airborne };
    const camView = this.cameras.main.worldView;
    const floorAt = this.seabed.floorAt;
    const crawlers = this.fish.filter((f) => isCrawler(f.species)).length;
    // The level's own mix first, then a top-up of fish small enough to eat (see TUNING.extraPreyShare).
    const cap = Math.round(this.level.maxFish * (1 + TUNING.extraPreyShare));
    for (let n = this.fish.length - crawlers; n < cap; n++) {
      this.fish.push(spawnFish(this, this.level, p.size, camView, this.rng, n >= this.level.maxFish));
    }
    if (this.level.bottom.length) {
      for (let n = crawlers; n < this.level.maxCrawlers; n++) this.fish.push(spawnCrawler(this, this.level, p.size, camView, floorAt, this.rng));
    }
    const sea = { ...this.level.world, floorAt };
    this.ducks.update(dt, camView);
    const decoys = this.ducks.decoys();
    // Cold and Warm Water: every swimmer's time runs at the level's pace.
    const pdt = paced(dt, this.level);
    this.fish = this.fish.filter((f) => {
      // Already on its way down a giant's throat.
      if (this.devoured.includes(f)) return true;
      const crawler = isCrawler(f.species);
      const x0 = f.sprite.x;
      if (crawler) updateCrawler(f, view, floorAt, now, pdt);
      else if (f === this.boss?.fish) this.boss.update(view, now, pdt);
      else if (f.led) {
        // Steered by the giant that summoned it.
      }
      else if (drawnToFlash(f, p, now)) swimToFlash(f, p, this.level.world.height, floorAt, pdt);
      else updateFish(f, view, sea, now, pdt, decoys);
      // Knocked-out fish that nobody ate sink out of the story.
      if (f.state === 'dead' && now > f.stateUntil) {
        f.sprite.destroy();
        return false;
      }
      // Crawlers hold on to the seabed against the current.
      if (f.state !== 'hooked' && !crawler) this.drift(f.sprite, 0.7, dt);
      f.swum += Math.abs(f.sprite.x - x0);
      renderFish(f, p.size, this.boilFrame, pdt);
      if (isSquid(f.species)) this.squidFx(f);
      // Ordinary fish that have swum a lap move on out of sight and are replaced; goal fish stay in play.
      if (f.state !== 'hooked' && isSpent(f, this.level, camView)) {
        f.sprite.destroy();
        return false;
      }
      // A fish on the line belongs to the angler now.
      // Hidden in cover: you can't be bitten, and you can't eat.
      // A giant tucked into its weed is out of reach either way.
      if (this.ended || p.hooked || p.hidden || p.airborne || f.state === 'hooked' || f.tucked) return true;
      if (!capsulesTouch(bodyOf(p.sprite, p.shape), bodyOf(f.sprite, f.species))) return true;
      const rel = relationTo(p.size, f.size);
      // Knocked out or shocked (and not much bigger than you): dinner, whatever its size.
      const shocked = f.state === 'stunned' && now < f.shockedUntil && f.role !== 'boss' && f.size <= p.size * TUNING.shockEdibleRatio;
      const furious = now < p.furyUntil && furyBites(f.role);
      if (canSwallow(p.ability, rel) || f.state === 'dead' || shocked || furious) {
        // A giant with a trick left (the oarfish shedding its tail) slips away instead.
        if (f === this.boss?.fish && this.boss.resist?.(now)) return true;
        this.eat(f);
        return false;
      }
      // A stung predator can't bite back.
      const cause = causeOfBite(f.species);
      // A jelly body: spines don't stick.
      if (rel === 'predator' && !isHelpless(f) && !shrugsOff(p.ability, cause === 'spiked' ? 'spiked' : 'other')) this.hurt(cause, f);
      else this.bump(f);
      return true;
    });
    if (this.devoured.length) {
      const gone = new Set(this.devoured);
      this.fish = this.fish.filter((f) => !gone.has(f));
      this.devoured = [];
    }
    if (this.summoned.length) {
      this.fish = [...this.fish, ...this.summoned];
      this.summoned = [];
    }
    this.huntPrey(now);
  }

  /** The giant squid's sounds, and its tentacle clubs grabbing you from afar. */
  private squidFx(f: Fish): void {
    for (const e of takeSquidEvents(f)) this.sfx(e === 'strike' ? 'lash' : e === 'ink' ? 'splash' : 'dash', f.sprite, e === 'jet' ? 0.7 : 1);
    const p = this.player;
    if (this.ended || p.hooked || p.hidden || p.airborne || isHelpless(f) || relationTo(p.size, f.size) !== 'predator') return;
    if (clubsTouch(f, bodyOf(p.sprite, p.shape))) this.hurt('eaten', f);
  }

  /** The food chain doesn't wait for the player: hunters snap up smaller fish they bump into. */
  private huntPrey(now: number): void {
    this.bodies.clear();
    const eaten = new Set<Fish>();
    for (const hunter of this.fish) {
      if (isHelpless(hunter) || hunter.tucked || now < hunter.fullUntil || eaten.has(hunter)) continue;
      const prey = this.fish.find((f) =>
        f !== hunter && !eaten.has(f) && f.state !== 'hooked' && f.role === 'normal' && canHunt(hunter.species, hunter.size, f.size) &&
        capsulesTouch(this.fishBody(hunter), this.fishBody(f), 0.8));
      if (!prey) continue;
      eaten.add(prey);
      hunter.fullUntil = now + HUNT_COOLDOWN_MS;
      this.boss?.smell?.(prey.sprite.x, prey.sprite.y);
      this.burst(prey.sprite.x, prey.sprite.y, 4);
      this.sfx('eat', prey.sprite, pitchForSize(prey.size), 0.45);
      gulp(prey.sprite, mouthOf(hunter.sprite, hunter.size, hunter.turn));
    }
    if (eaten.size) this.fish = this.fish.filter((f) => !eaten.has(f));
  }

  /** A meal of this size: score, frenzy, growth, the gulp, and a burp after a big one. */
  private feed(size: number, sprite: Phaser.GameObjects.Image, meal: Meal): void {
    const mult = frenzyMultiplier(this.frenzy);
    const gained = scoreFor(size, mult);
    this.score += gained;
    this.frenzy = feedFrenzy(this.frenzy);
    const combo = frenzyMultiplier(this.frenzy);
    const before = frenzyPeak(this.peak, mult);
    const climbed = combo > before;
    this.peak = frenzyPeak(before, combo);
    this.meals += 1;
    this.tally = addMeal(this.tally, meal);
    if (climbed) this.clips?.mark('frenzy', combo);
    if (namesNewStep(before, combo)) {
      const p = this.player.sprite;
      if (this.shout?.active) {
        this.tweens.killTweensOf(this.shout);
        this.shout.destroy();
      }
      this.shout = this.floatText(p.x, p.y - this.player.size * 2 - 24, frenzyShout(combo), '#a3342b', 28 + combo * 4);
    }
    this.sfx(climbed ? 'frenzy' : 'eat', undefined, climbed ? 0.9 + combo * 0.1 : pitchForSize(size));
    if (burpsAfter(size, this.player.size)) this.time.delayedCall(BURP_DELAY_MS, () => this.burp());
    this.grow(growthPointsFor(size));
    this.floatText(sprite.x, sprite.y - size, mult > 1 ? `+${gained} ×${mult}` : `+${gained}`, '#1f3f8a');
    this.boss?.smell?.(sprite.x, sprite.y);
    this.burst(sprite.x, sprite.y, 6);
    gulp(sprite, mouthOf(this.player.sprite, this.player.size, this.player.turn));
    this.player.chompAt = this.time.now;
  }

  /** A happy little burp, with a bubble or two from the mouth. */
  private burp(): void {
    if (this.ended) return;
    const p = this.player;
    const mouth = mouthOf(p.sprite, p.size, p.turn);
    this.burst(mouth.x, mouth.y, 3);
    this.sfx('burp', undefined, burpPitch(p.size));
  }

  /** Growth points gained, from a meal or from grazing: a stage-up when they're enough. */
  private grow(points: number): void {
    const before = this.growth.tier;
    this.growth = addGrowth(this.level, this.growth, points);
    if (this.growth.tier > before) this.growUp();
    this.progress = { ...this.progress, grown: this.growth.complete };
  }

  /** The butterflyfish nibbles the coral it hides in: slow, safe growth, with a puff of bubbles now and then. */
  private graze(dt: number): void {
    const p = this.player;
    if (p.ability !== 'graze' || !p.hidden || p.hooked) return;
    this.grow(ABILITY.grazePerSec * dt);
    this.grazeClock += dt;
    if (this.grazeClock < 0.8) return;
    this.grazeClock = 0;
    this.burst(p.sprite.x + (p.sprite.flipX ? -1 : 1) * p.size, p.sprite.y, 2);
  }

  private eat(f: Fish): void {
    if (this.ended) return;
    // A fury meal counts for no more than a modest big one, however huge the fish.
    const furious = this.time.now < this.player.furyUntil;
    this.feed(furious ? furyMeal(f.size, this.player.size) : f.size, f.sprite, { kind: 'fish', id: f.species });
    this.progress = {
      ...this.progress,
      bounties: this.progress.bounties + (f.role === 'bounty' ? 1 : 0),
      bossEaten: this.progress.bossEaten || f.role === 'boss',
    };
    if (f.role === 'boss' || f.role === 'bounty') {
      this.sfx('eatBig');
      this.clips?.mark(f.role === 'boss' ? 'giant' : 'bounty');
    }
    if (f.role === 'boss') this.floatText(f.sprite.x, f.sprite.y - f.size * 1.6, 'Giant eaten!', '#a3342b', 48);
    if (f.role === 'bounty' && this.level.objective.kind === 'bounty') {
      this.floatText(f.sprite.x, f.sprite.y - f.size * 1.6, `Marked ${this.progress.bounties}/${this.level.objective.count}`, '#a3342b', 36);
    }
  }

  /** The current pushes a swimmer sideways, round and round the ring. */
  private drift(sprite: Phaser.GameObjects.Image, strength: number, dt: number): void {
    sprite.x += this.twist.current * strength * dt;
  }

  /** Twist bookkeeping: falling food, goal markers, the clock, and whether the level is decided. */
  private updateObjective(now: number, dt: number): void {
    const goals = this.fish.filter((f) => f.role !== 'normal');
    const food = levelFood(this.level);
    for (const at of this.twist.update(now, dt, this.boilFrame, this.player, goals)) {
      this.sfx('rustle', at);
      this.floatText(at.x, at.y - 30, `${capital(food.scavenger.one)} got it`, '#a3342b', 26);
    }
    const eaten = this.player.hooked ? [] : this.twist.eatFood(this.player);
    for (const at of eaten) {
      this.score += 150;
      this.burst(at.x, at.y, 6);
      this.sfx('eat', at, 1.3);
      this.player.chompAt = this.time.now;
      this.grow(growthGoal(this.level) * FOOD_GROWTH_SHARE);
      if (this.level.objective.kind === 'collect') {
        this.floatText(at.x, at.y - 30, `${this.progress.collected + 1}/${this.level.objective.count}`, '#1f3f8a', 34);
      }
      this.progress = { ...this.progress, collected: this.progress.collected + 1 };
    }
    this.progress = { ...this.progress, seconds: this.elapsedMs / 1000 };
    const outcome = objectiveOutcome(this.level, this.progress);
    if (outcome === 'won') this.finish('win');
    else if (outcome === 'lost') this.die({ cause: 'timeout' });
  }

  private growUp(): void {
    const size = playerSizeFor(this.level, this.growth.tier);
    this.player.size = size;
    this.floatText(this.player.sprite.x, this.player.sprite.y - size * 2, 'Bigger!', '#a3342b', 44);
    this.clips?.mark('grow');
    this.sfx('grow');
    this.cameras.main.shake(180, 0.004);
  }

  private bump(f: Fish): void {
    const p = this.player;
    const a = Phaser.Math.Angle.Between(f.sprite.x, f.sprite.y, p.sprite.x, p.sprite.y);
    p.vx += Math.cos(a) * 160;
    p.vy += Math.sin(a) * 160;
    f.vx -= Math.cos(a) * 60;
  }

  /** A bigger fish (or bird) got you: lose a life, or the level if it was the last one. */
  private hurt(cause: DeathCause, by?: Fish, bird?: Bird): void {
    const p = this.player;
    const now = this.time.now;
    if (now < p.invulnerableUntil || this.ended) return;
    if (this.absorbHit(now)) return;
    if (by && this.spines(by, now)) return;
    this.lives -= 1;
    this.frenzy = initialFrenzy;
    this.cameras.main.shake(260, 0.01);
    if (this.lives <= 0) {
      this.die({ cause, killer: by?.species, bird: bird?.kind });
      if (bird) this.flock.carryOff(bird, p.sprite, false, noseReach(p.sprite, p.shape));
      else if (cause === 'spiked') playSpiked(this, p, waterTop(p.size));
      else if (by) playEaten(this, p, by, { burst: (x, y, n) => this.burst(x, y, n) });
      return;
    }
    if (cause === 'spiked') spikeMarks(this, p.sprite.x, p.sprite.y, p.size);
    else this.burst(p.sprite.x, p.sprite.y, 14);
    this.floatText(p.sprite.x, p.sprite.y - 40, hitText(cause), '#a3342b', 40);
    this.sfx('hurt');
    p.invulnerableUntil = now + TUNING.invulnerableMs;
    if (bird) {
      // Pecked and dropped: you tumble back down into the water, the bird flies off.
      Object.assign(p, { airborne: false, vy: 200 });
      p.sprite.setPosition(p.sprite.x, Math.max(p.sprite.y, SKY.surfaceY) + 160);
      this.flock.retreat(bird, now);
    } else {
      p.sprite.setPosition(p.sprite.x, Math.max(160, p.sprite.y - 220));
    }
  }

  /** The perch fry's spiny fin: a biter (not a giant) gets pricked and lets go, once in a while. Returns true if it did. */
  private spines(by: Fish, now: number): boolean {
    const p = this.player;
    if (p.ability !== 'spines' || by.role === 'boss' || now < p.abilityReadyAt) return false;
    p.abilityReadyAt = now + ABILITY_INFO.spines.cooldownMs;
    p.invulnerableUntil = now + ABILITY.spineSafeMs;
    stunFish(by, now, ABILITY.spineStunMs);
    spikeMarks(this, by.sprite.x, by.sprite.y, by.size * 0.6);
    this.bump(by);
    this.floatText(p.sprite.x, p.sprite.y - 40, 'Spines!', '#1f3f8a', 36);
    this.sfx('clang', undefined, 1.4);
    return true;
  }

  /** Birds overhead: snacks you can leap for, hunters that plunge in after you (and other fish). */
  private updateBirds(now: number, dt: number): void {
    const p = this.player;
    const quarry = { x: p.sprite.x, y: p.sprite.y, size: p.size, playerSize: p.size, safe: this.ended || p.hooked || p.hidden };
    const fx = {
      splash: (x: number, size: number) => {
        splash(this, x, SKY.surfaceY + 8, size, this.rng);
        this.sfx('splash', { x, y: SKY.surfaceY }, pitchForSize(size), 0.7);
      },
      squawk: (x: number, y: number) => this.sfx('squawk', { x, y }),
    };
    this.flock.update(now, dt, quarry, this.cameras.main.worldView, this.level.world.width, fx, this.ducks.quarries());
    if (this.ended) return;
    for (const b of [...this.flock.birds]) {
      if (b.state === 'carry') continue;
      if (b.state === 'dive' && this.birdCatchesDuck(b)) continue;
      if (b.state === 'dive') this.birdCatchesFish(b);
      // The body, or the beak that leads it in a dive.
      const me = bodyOf(p.sprite, p.shape);
      const beak = this.flock.beakOf(b);
      const touching = capsuleTouchesCircle(me, b.sprite.x, b.sprite.y, b.size * 0.5) || capsuleTouchesCircle(me, beak.x, beak.y, b.size * 0.25);
      if (p.hooked || p.hidden || !touching) continue;
      const rel = relationTo(p.size, b.size);
      if (rel === 'prey') {
        this.flock.take(b);
        this.feed(b.size, b.sprite, { kind: 'bird', id: b.kind });
        this.clips?.mark('bird');
        this.leapCombo(b);
      } else if (rel === 'predator') {
        this.hurt('snatched', undefined, b);
      }
    }
  }

  /** Two or more birds snapped up in one leap pay a growing bonus. */
  private leapCombo(b: Bird): void {
    if (!this.player.airborne) return;
    this.leapCatches += 1;
    if (this.leapCatches < 2) return;
    this.score += COMBO_POINTS * (this.leapCatches - 1);
    this.clips?.mark('birdCombo', this.leapCatches);
    this.floatText(b.sprite.x, b.sprite.y - 50, `Combo ×${this.leapCatches}!`, '#a3342b', 30 + this.leapCatches * 4);
    this.sfx('frenzy', undefined, 0.9 + this.leapCatches * 0.1);
  }

  /** A bird diving at a floating duck grabs it and flies off with it. Returns true if it did. */
  private birdCatchesDuck(b: Bird): boolean {
    if (!b.mark) return false;
    const beak = this.flock.beakOf(b);
    const duck = this.ducks.snatch(beak.x, beak.y, b.size * 0.35);
    if (!duck) return false;
    this.sfx('squawk', { x: beak.x, y: beak.y });
    this.flock.carryOff(b, duck, true, duck.displayHeight * 0.5, true);
    return true;
  }

  /** A plunging bird grabs the first smaller fish in its path and carries it off. */
  private birdCatchesFish(b: Bird): void {
    const beak = this.flock.beakOf(b);
    const catchable = (f: Fish): boolean => f.role === 'normal' && f.state !== 'hooked' && !isCrawler(f.species) && f.size < b.size * 0.9;
    const fish = this.fish.find((f) => catchable(f) && capsuleTouchesCircle(this.fishBody(f), beak.x, beak.y, b.size * 0.35));
    if (!fish) return;
    this.fish = this.fish.filter((f) => f !== fish);
    this.flock.carryOff(b, fish.sprite, true, noseReach(fish.sprite, fish.species));
  }

  /** Ends the level with a cause, announced where the player can see it. */
  private die(death: Death): void {
    this.death = death;
    const view = this.cameras.main.worldView;
    const p = this.player.sprite;
    const x = Phaser.Math.Clamp(p.x, view.left + 120, view.right - 120);
    const y = Phaser.Math.Clamp(p.y - 60, view.top + 80, view.bottom - 80);
    this.floatText(x, y, deathText(death).title, '#a3342b', 52);
    this.finish('lose');
  }

  private updateHazards(now: number, deltaMs: number, dt: number): void {
    const p = this.player;
    this.updateBirds(now, dt);
    for (const j of this.jellies) {
      updateJelly(j, this.level, dt, this.boilFrame);
      j.sprite.x += this.twist.current * 0.5 * dt;
      if (!this.ended && !p.hooked && !p.airborne && now > p.stunnedUntil + 600 && now > p.invulnerableUntil &&
        !shrugsOff(p.ability, 'sting') && capsuleTouchesCircle(bodyOf(p.sprite, p.shape), j.sprite.x, j.sprite.y, j.radius, 0.8)) {
        p.stunnedUntil = now + TUNING.stunMs;
        this.floatText(p.sprite.x, p.sprite.y - 30, 'zzap!', '#6b3f99');
        this.sfx('zap');
      }
      this.stingFish(j, now);
    }
    if (!this.ended && this.level.hazards.hookEverySec > 0 && this.elapsedMs > this.nextHookAt) {
      this.nextHookAt = this.elapsedMs + this.level.hazards.hookEverySec * 1000;
      this.hooks.push(this.fleet.launch(this.level, p.sprite.x, p.sprite.y));
    }
    this.fleet.update(deltaMs, this.cameras.main.worldView, this.level.world.width);
    this.hooks = this.hooks.filter((h) => {
      const alive = updateHook(h, deltaMs, this.boilFrame, this.twist.current);
      if (alive) this.biteHook(h, now);
      this.carry(h, now);
      if (!alive) this.landCatch(h);
      return alive;
    });
  }

  /** Jellyfish sting any fish that brushes them, not just the player. */
  private stingFish(j: Jelly, now: number): void {
    const view = this.cameras.main.worldView;
    for (const f of this.fish) {
      if (isHelpless(f) || !capsuleTouchesCircle(this.fishBody(f), j.sprite.x, j.sprite.y, j.radius, 0.8)) continue;
      stunFish(f, now, TUNING.fishStunMs);
      if (view.contains(f.sprite.x, f.sprite.y)) this.floatText(f.sprite.x, f.sprite.y - f.size, 'zzap!', '#6b3f99', 22);
      this.sfx('zap', f.sprite, 1.3, 0.5);
    }
  }

  /** An empty, lowered hook snags the first fish (or player) that touches the barb. */
  private biteHook(h: Hook, now: number): void {
    const tip = hookTip(h);
    if (!tip.active) return;
    const p = this.player;
    if (!this.ended && !p.hooked && !p.airborne && now > p.invulnerableUntil &&
      capsuleTouchesCircle(bodyOf(p.sprite, p.shape), tip.x, tip.y, 12, 0.9)) {
      if (!this.absorbHit(now)) this.hookPlayer(h, now);
      return;
    }
    const fish = this.fish.find((f) => f.state !== 'hooked' && f.role === 'normal' && capsuleTouchesCircle(this.fishBody(f), tip.x, tip.y, 12, 0.9));
    if (!fish) return;
    fish.state = 'hooked';
    hookCatch(h, fish.size);
    this.hookedFish.set(h, fish);
    this.burst(tip.x, tip.y, 4);
    this.sfx('hooked', tip, 1, 0.5);
  }

  /** Whatever is on the hook rides up with it. */
  private carry(h: Hook, now: number): void {
    const fish = this.hookedFish.get(h);
    if (fish) {
      const pt = hangPoint(h, fish.size, fish.phase);
      fish.sprite.setPosition(pt.x, pt.y);
    }
    if (this.playerHook !== h) return;
    const p = this.player;
    const pt = hangPoint(h, p.size, now / 1000);
    p.sprite.setPosition(pt.x, pt.y);
    // With a life to spare the player thrashes free; with none they're hauled out of the water.
    if (this.lives > 0 && (now >= this.releaseAt || pt.y < waterTop(p.size) + p.size)) this.wriggleFree(h, now);
  }

  private hookPlayer(h: Hook, now: number): void {
    const p = this.player;
    hookCatch(h, p.size);
    this.playerHook = h;
    this.releaseAt = now + TUNING.hookStruggleMs;
    Object.assign(p, { hooked: true, vx: 0, vy: 0 });
    this.lives -= 1;
    this.frenzy = initialFrenzy;
    this.burst(p.sprite.x, p.sprite.y, 10);
    this.cameras.main.shake(220, 0.008);
    this.floatText(p.sprite.x, p.sprite.y - 40, hitText('hooked'), '#a3342b', 40);
    this.sfx('hooked');
  }

  private wriggleFree(h: Hook, now: number): void {
    const p = this.player;
    hookRelease(h);
    this.playerHook = null;
    Object.assign(p, { hooked: false, vx: 0, vy: 180, invulnerableUntil: now + TUNING.invulnerableMs });
    this.burst(p.sprite.x, p.sprite.y - p.size, 6);
    this.floatText(p.sprite.x, p.sprite.y - 40, 'Wriggled free!', '#1f3f8a', 32);
    this.clips?.mark('wriggle');
    this.sfx('free');
  }

  /** The hook left the water: its catch is gone for good. */
  private landCatch(h: Hook): void {
    const fish = this.hookedFish.get(h);
    if (fish) {
      fish.sprite.destroy();
      this.fish = this.fish.filter((f) => f !== fish);
      this.hookedFish.delete(h);
    }
    if (this.playerHook === h) {
      this.playerHook = null;
      this.player.sprite.setVisible(false);
      this.die({ cause: 'hooked' });
    }
    this.fleet.hookDone(h);
    destroyHook(h);
  }

  /** Human-made things sinking through the water; eating one applies its effect. */
  /** Hot chili: peppers sink, one bitten starts the fury (red fish, a countdown ring), and a fish in fury bites anything. */
  private updateFury(now: number, dt: number): void {
    if (!this.chili) return;
    const p = this.player;
    const bit = this.chili.update(this.elapsedMs / 1000, now, dt, this.cameras.main.worldView, this.seabed.floorAt, p);
    if (bit) {
      p.furyUntil = now + FURY.seconds * 1000;
      this.burst(p.sprite.x, p.sprite.y, 8);
      this.sfx('powerup');
      this.floatText(p.sprite.x, p.sprite.y - 50, 'Hot chili! Bite anything!', '#a3342b', 34);
    }
    this.chili.drawRing(p, p.furyUntil, now);
  }

  private updateItems(now: number, dt: number): void {
    if (this.elapsedMs > this.nextItemAt) {
      this.nextItemAt = this.elapsedMs + TUNING.itemEverySec * 1000;
      const it = spawnItem(this, this.level, this.cameras.main.worldView, this.rng);
      if (it) this.items.push(it);
    }
    const p = this.player;
    this.items = this.items.filter((it) => {
      if (!updateItem(it, now, dt, this.boilFrame, this.seabed.floorAt)) return false;
      if (p.hooked || p.airborne || !capsuleTouchesCircle(bodyOf(p.sprite, p.shape), it.sprite.x, it.sprite.y, 22)) return true;
      this.burst(it.sprite.x, it.sprite.y, 5);
      for (const id of itemSfx(it.kind)) this.sfx(id, undefined, id === 'squawk' ? 1.4 : 1);
      it.sprite.destroy();
      applyItem(this.itemHost, it.kind, now);
      return false;
    });
  }

  /** What a giant's skills may reach into; see game/bosses. */
  private makeBossHost(): BossHost {
    return {
      scene: this, world: this.level.world, floorAt: this.seabed.floorAt, covers: this.covers,
      player: () => this.player,
      fish: () => this.fish,
      devour: (prey, into) => {
        this.devoured = [...this.devoured, prey];
        this.burst(prey.sprite.x, prey.sprite.y, 4);
        this.sfx('eat', prey.sprite, pitchForSize(prey.size), 0.5);
        gulp(prey.sprite, into);
      },
      summon: (species, size, x, y, vx) => {
        ensureFishTextures(this, [species]);
        const f = makeFish(this, species, size, 'normal', x, y, vx, this.rng);
        this.summoned = [...this.summoned, f];
        return f;
      },
      flushPlayer: () => this.hideout.flush(this.player, this.time.now),
      bite: (by) => {
        const p = this.player;
        if (this.ended || p.hooked || p.hidden || p.airborne) return;
        this.hurt(causeOfBite(by.species), by);
      },
      lightRadius: () => this.lightRadius(),
      drag: (dx, dy) => {
        const p = this.player;
        if (this.ended || p.hooked || p.hidden || p.airborne) return;
        p.sprite.x += dx;
        p.sprite.y += dy;
      },
      stunPlayer: (ms, text) => this.stunPlayer(ms, text),
      splash: (x, size) => splash(this, x, SKY.surfaceY + 8, size, this.rng),
      floatText: (x, y, text, color, size) => this.floatText(x, y, text, color, size),
      sfx: (id, at, pitch, gain) => this.sfx(id, at, pitch, gain),
      burst: (x, y, n) => this.burst(x, y, n),
      shake: (ms, k) => this.cameras.main.shake(ms, k),
    };
  }

  /** Stunned by a giant's skill: no steering for `ms`. Hiding, leaping and invulnerability keep you clear. */
  private stunPlayer(ms: number, text: string): boolean {
    const p = this.player;
    const now = this.time.now;
    if (this.ended || p.hooked || p.hidden || p.airborne || now < p.invulnerableUntil) return false;
    p.stunnedUntil = Math.max(p.stunnedUntil, now + ms);
    this.floatText(p.sprite.x, p.sprite.y - 36, text, '#6b3f99', 34);
    return true;
  }

  /** What item effects may reach into; see game/itemEffects.ts. */
  private makeItemHost(): ItemHost {
    return {
      scene: this, level: this.level, rng: this.rng,
      player: () => this.player,
      fish: () => this.fish,
      addFish: (fish) => {
        this.fish = [...this.fish, ...fish];
      },
      loseGrowth: (share) => {
        const floor = this.growth.tier === 0 ? 0 : this.level.tiers[this.growth.tier - 1]!;
        this.growth = { ...this.growth, points: Math.max(floor, this.growth.points - growthGoal(this.level) * share) };
      },
      addGrowth: (share) => this.grow(growthGoal(this.level) * share),
      snag: () => this.hurt('snagged'),
      releaseDuck: (x, y) => this.ducks.release(x, y),
      floatText: (x, y, text, color, size) => this.floatText(x, y, text, color, size),
      burst: (x, y, n) => this.burst(x, y, n),
    };
  }

  /** The tin can: a dashed silver ring around you while it lasts. */
  private drawShield(): void {
    const g = this.shieldG.clear();
    const p = this.player;
    if (!p.shield || !p.sprite.visible) return;
    const r = p.drawSize * 1.45;
    g.lineStyle(2, 0x8d939a, 0.85);
    for (let a = 0; a < Math.PI * 2; a += 0.5) g.beginPath().arc(p.sprite.x, p.sprite.y, r, a + this.time.now / 800, a + 0.3 + this.time.now / 800).strokePath();
  }

  /** The tin can takes a hit for you. Returns true if it did. */
  private absorbHit(now: number): boolean {
    const p = this.player;
    if (!p.shield) return false;
    p.shield = false;
    p.invulnerableUntil = now + 1200;
    this.burst(p.sprite.x, p.sprite.y, 8);
    this.floatText(p.sprite.x, p.sprite.y - 40, 'Clang!', '#4a463e', 40);
    this.sfx('clang');
    return true;
  }

  private finish(kind: 'win' | 'lose'): void {
    if (this.ended) return;
    this.ended = true;
    trackGame(this, { type: 'level_end', ...this.levelRef(), result: kind, seconds: this.seconds(), score: this.score, ...(this.death ? { cause: this.death.cause } : {}) });
    this.clips?.end();
    // Before the result screen reads the save.
    this.sightings.save();
    this.emitHud();
    this.sfx(kind);
    const daily = this.daily;
    const showResult = (): void => {
      this.scene.pause();
      if (daily) {
        // A daily's end card: the campaign's progress is left as it is.
        const outcome: DailyOutcome = {
          won: kind === 'win', seconds: this.elapsedMs / 1000, score: this.score, meals: this.tally, ...(this.death ? { death: this.death } : {}),
        };
        this.scene.stop('Hud');
        this.scene.launch('Daily', { mode: 'end', start: daily, outcome, clip: this.makeClip(kind) } satisfies DailyData);
        return;
      }
      this.scene.launch('Result', {
        kind, levelIndex: this.levelIndex, score: this.score, seconds: this.elapsedMs / 1000, meals: this.tally,
        death: this.death ?? undefined, player: this.player.shape, clip: this.makeClip(kind),
      });
    };
    // A winner is shown only once it has settled (landed from a leap, level,
    // turned all the way), so it isn't frozen mid-air, mid-dive or edge-on.
    const deadline = this.time.now + SETTLE_MAX_MS;
    const whenSettled = (): void => {
      if (isSettled(this.player) || this.time.now > deadline) showResult();
      else this.time.delayedCall(100, whenSettled);
    };
    this.time.delayedCall(kind === 'win' ? 900 : 1900, kind === 'win' ? whenSettled : showResult);
  }

  private levelRef(): { level: string; n: number; name: string } {
    return { level: this.level.id, n: this.daily ? 0 : this.levelIndex + 1, name: this.level.name };
  }

  private seconds(): number {
    return Math.round(this.elapsedMs / 100) / 10;
  }

  /** Reports the level's start, and a quit if the player leaves before it ends (level select, retry, exit). */
  private trackStart(): void {
    trackGame(this, { type: 'level_start', ...this.levelRef() });
    const quit = (): void => {
      if (this.ended) return;
      this.ended = true;
      trackGame(this, { type: 'level_end', ...this.levelRef(), result: 'quit', seconds: this.seconds() });
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.DESTROY, quit);
      quit();
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, quit);
  }

  /** Stops the recording and starts making the level's clip. */
  private makeClip(kind: 'win' | 'lose'): ReturnType<ClipDirector['finish']> | undefined {
    const death = this.death ?? undefined;
    return this.clips?.finish({
      kind, death, fishName: PLAYER_FISH_NAMES[playerOf(this.level)], levelName: this.level.name,
      seconds: this.elapsedMs / 1000, eaten: this.meals, progress: growthProgress(this.level, this.growth),
    }, clipFileName(this.level.name, kind === 'lose' ? death ?? { cause: 'eaten' } : undefined));
  }

  private emitHud(): void {
    const mult = frenzyMultiplier(this.frenzy);
    const now = this.time.now;
    const line = objectiveLine(this.level, this.progress);
    const snapshot: HudSnapshot = {
      levelName: this.level.name,
      progress: growthProgress(this.level, this.growth),
      tierMarks: this.level.tiers.slice(0, -1).map((t) => t / growthGoal(this.level)),
      score: this.score,
      lives: this.lives,
      frenzyMeter: this.frenzy.meter,
      multiplier: mult,
      frenzyLabel: frenzyLabel(mult),
      dashReady: dashReady(this.player, now),
      ability: this.activeAbility ? abilityMeter(this.player.ability, this.player.abilityReadyAt, now) : null,
      speedLeft: Math.max(0, this.player.speedUntil - now),
      // A daily's rule holds the goal line for its first seconds.
      objective: hudGoalLine(this.level, this.elapsedMs / 1000, [line.text, this.seaEvents.status(this.elapsedMs / 1000), furyStatus(furyLeft(this.player.furyUntil, now))].filter(Boolean).join(' · ')),
      urgent: line.urgent,
    };
    this.events.emit(HUD_EVENT, snapshot);
  }

  /** A sound effect; with `at`, panned and faded by where it is on (or off) screen. */
  private sfx(id: SfxId, at?: { readonly x: number; readonly y: number }, pitch = 1, gain = 1): void {
    this.clips?.sound(id, at, pitch, gain);
    getSound(this)?.play(id, { at, view: at ? this.cameras.main.worldView : undefined, pitch, gain });
  }

  private floatText(x: number, y: number, text: string, color: string, size = 30): Phaser.GameObjects.Text {
    const t = this.add
      .text(x, y, text, { fontFamily: HAND_FONT, fontSize: `${size}px`, color, stroke: '#f4eddc', strokeThickness: 5 })
      .setOrigin(0.5)
      .setDepth(40);
    this.tweens.add({ targets: t, y: y - 60, alpha: 0, duration: 900, ease: 'Cubic.Out', onComplete: () => t.destroy() });
    return t;
  }

  private burst(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const b = this.add.image(x, y, 'bubble').setDepth(30).setScale((0.6 + this.rng() * 0.8) / ART_RES);
      this.tweens.add({
        targets: b, x: x + (this.rng() - 0.5) * 90, y: y - 30 - this.rng() * 80, alpha: 0,
        duration: 600 + this.rng() * 500, ease: 'Sine.Out', onComplete: () => b.destroy(),
      });
    }
  }

}
