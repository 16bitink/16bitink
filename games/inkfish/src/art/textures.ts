import type { SliceJob } from '@16bitink/game-sdk';
import type Phaser from 'phaser';
import { PLAYER_FISH } from '../levels/zones';
import { BONES_SIZE, drawBones, drawPan, PAN_SIZE } from './deathArt';
import { drawItem, ITEM_SIZE } from './itemArt';
import { DARK_TEX, drawDarkness } from './twistArt';
import { drawFood, FOOD_SIZE } from './foodArt';
import { ALL_FOOD_IDS } from '../levels/foodFalls';
import { ITEM_IDS } from '../levels/items';
import { drawCreature, FISH_TEX, fishLights, type FishShape, type InkVariant } from './fishArt';
import { drawFishGlow, drawSoftGlow, GLOW_TEX } from './glowArt';
import { drawJellyGlow, drawJellyKind, JELLY_TEX } from './jellyArt';
import { JELLY_INFO, type JellyId } from '../levels/jellies';
import { isCritter } from './critterArt';
import { drawSquidBody, drawSquidFin, drawSquidLimb, drawSquidPortrait, drawSquidPupil, isSquid, SQUID_TEX } from './squidArt';
import { DECOR_SIZE, drawDecor, type DecorId } from './decorArt';
import { drawDecorGlow, isGlowDecor } from './decorGlow';
import { xAt } from './fish/kit';
import { ANATOMY } from './fish/registry';
import { makeCanvas } from './pen';
import { atlasOf, originOf } from './atlas';
import { noteArt, rememberArt, takeArt } from './artCache';
import { BOAT_KINDS, BOAT_SPEC, CLOUD_SIZE, drawBoat, drawCloud } from './skyArt';
import { BIRD_FRAMES, BIRD_TEX, drawBird } from './birdArt';
import type { BirdId } from '../logic/birds';
import type { ShoreKind } from '../levels/shore';
import { drawShore, SHORE_SIZE } from './shoreArt';
import { drawFirework, drawFlake, drawGarland, drawGarlandGlow, drawPresent, FIREWORK_KINDS, FIREWORK_SIZE, FLAKE_KINDS, FLAKE_SIZE, GARLAND, PRESENT_SIZE, snowCap } from './seasonArt';
import { ART_RES, drawBubble, drawHook, drawPaper, drawRock, drawWeed, type WeedKind } from './propArt';
import { BEND_FROM_RATIO } from '../logic/bend';

export { ART_RES };

/** Number of redrawn frames cycled for the hand-drawn "line boil". */
export const BOIL_FRAMES = 3;
export const BOIL_FPS = 8;


export const fishKey = (shape: FishShape, variant: InkVariant, frame: number): string => `fish-${shape}-${variant}-${frame}`;
export const boilKey = (base: string, frame: number): string => `${base}-${frame}`;
export const WEED_KINDS: readonly WeedKind[] = [0, 1, 2];
export const CLOUD_COUNT = 3;
export const cloudKey = (i: number): string => `cloud-${i}`;
export const weedKey = (kind: WeedKind, frame: number): string => `weed-${kind}-${frame}`;
/** Prop texture sizes at in-game scale (textures are ART_RES times larger). */
export const WEED_SIZE = { w: 128, h: 256 } as const;
export const ROCK_SIZE = { w: 256, h: 128 } as const;

/** Drawings that must keep a texture of their own: tiled paper, and the darkness, whose opaque edge is stretched across the screen. */
const OWN_TEXTURE = new Set(['paper', 'darkness']);

/**
 * Makes texture `key` (w×h px) unless it exists: from the art cache when the
 * drawing was saved on an earlier visit, else by running `draw`. Most land in
 * the shared atlas (see atlas.ts).
 */
export function add(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): void {
  noteArt(key);
  if (scene.textures.exists(key)) return;
  const cached = takeArt(key);
  const source = cached && cached.width === w && cached.height === h ? cached : drawn(key, w, h, draw);
  if (OWN_TEXTURE.has(key) || !atlasOf(scene.game).place(key, source, w, h)) {
    if (source instanceof HTMLCanvasElement) scene.textures.addImage(key, source as unknown as HTMLImageElement);
    else {
      const { canvas, ctx } = makeCanvas(w, h);
      ctx.drawImage(source, 0, 0);
      scene.textures.addImage(key, canvas as unknown as HTMLImageElement);
    }
  }
  cached?.close();
}

function drawn(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(w, h);
  draw(ctx);
  rememberArt(key, canvas);
  return canvas;
}

/**
 * Every placeholder ink texture drawn at boot, one job per drawing, so the
 * boot can run them a slice at a time and show its progress (see BootScene).
 * When scanned pen drawings arrive, load an atlas with the same keys instead.
 */
export function inkTextureJobs(scene: Phaser.Scene): SliceJob[] {
  const jobs: SliceJob[] = [];
  const job = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): void => {
    jobs.push(() => add(scene, key, w, h, draw));
  };
  for (let f = 0; f < BOIL_FRAMES; f++) {
    const seed = 101 + f * 977;
    const R = ART_RES;
    job(boilKey('hook', f), 48 * R, 76 * R, (ctx) => drawHook(ctx, seed));
    for (const kind of ITEM_IDS) job(boilKey(`item-${kind}`, f), ITEM_SIZE * R, ITEM_SIZE * R, (ctx) => drawItem(ctx, kind, seed));
    for (const kind of ALL_FOOD_IDS) job(boilKey(`food-${kind}`, f), FOOD_SIZE * R, FOOD_SIZE * R, (ctx) => drawFood(ctx, kind, seed));
    for (const kind of WEED_KINDS) {
      const { w, h } = WEED_SIZE;
      job(weedKey(kind, f), w * R, h * R, (ctx) => drawWeed(ctx, 7 + kind * 13, kind, f, w * R, h * R));
    }
  }
  // The player is never a predator to itself: light variant only. Other fish are drawn per level.
  for (const shape of PLAYER_FISH) jobs.push(() => ensureFishTextures(scene, [shape], ['light']));
  job('bubble', 16 * ART_RES, 16 * ART_RES, (ctx) => drawBubble(ctx, 3));
  for (let i = 0; i < 3; i++) {
    const { w, h } = ROCK_SIZE;
    job(`rock-${i}`, w * ART_RES, h * ART_RES, (ctx) => drawRock(ctx, 40 + i, w * ART_RES, h * ART_RES));
  }
  job('bones', BONES_SIZE.w * ART_RES, BONES_SIZE.h * ART_RES, (ctx) => drawBones(ctx, 9));
  job('pan', PAN_SIZE.w * ART_RES, PAN_SIZE.h * ART_RES, (ctx) => drawPan(ctx, 12));
  job('darkness', DARK_TEX, DARK_TEX, drawDarkness);
  job(GLOW_KEY, GLOW_TEX, GLOW_TEX, drawSoftGlow);
  job('paper', 512, 512, (ctx) => drawPaper(ctx, 512));
  for (const kind of BOAT_KINDS) job(`boat-${kind}`, BOAT_SPEC[kind].w * ART_RES, BOAT_SPEC[kind].h * ART_RES, (ctx) => drawBoat(ctx, kind, 31));
  for (let i = 0; i < CLOUD_COUNT; i++) job(cloudKey(i), CLOUD_SIZE.w * ART_RES, CLOUD_SIZE.h * ART_RES, (ctx) => drawCloud(ctx, 61 + i * 17));
  return jobs;
}

const frameSeed = (f: number): number => 101 + f * 977;

/** The plain soft dot (see glowArt.ts). */
export const GLOW_KEY = 'glow';
export const fishGlowKey = (shape: FishShape, res = 1): string => (res === 1 ? `fishglow-${shape}` : `fishglow-${shape}@${res}`);

/** The glow layer for a fish that carries lights, drawn at `res` like its body; null for fish that don't glow. */
export function ensureFishGlow(scene: Phaser.Scene, shape: FishShape, res = 1): string | null {
  const lights = fishLights(shape);
  if (lights.length === 0) return null;
  const key = fishGlowKey(shape, res);
  add(scene, key, FISH_TEX * res, FISH_TEX * res, (ctx) => {
    ctx.scale(res, res);
    drawFishGlow(ctx, lights);
  });
  return key;
}

/**
 * The giants are drawn at BOSS_RES times a fish's texture size, so their fine
 * pen work holds up at the size they swim at. In play they use bossKey (and
 * swim.ts's setArtRes); portraits elsewhere keep the usual fishKey drawing.
 */
export const BOSS_RES = 2;
export const bossKey = (shape: FishShape, variant: InkVariant, frame: number): string => `boss-${shape}-${variant}-${frame}`;

/** The giant's boil frames at BOSS_RES, with the swimming tail frames cut at the same scale. */
export function ensureBossTextures(scene: Phaser.Scene, shape: FishShape, variants: readonly InkVariant[] = ['light', 'heavy']): void {
  if (isSquid(shape) || isCritter(shape)) return;
  const side = FISH_TEX * BOSS_RES;
  for (const variant of variants) {
    for (let f = 0; f < BOIL_FRAMES; f++) {
      const key = bossKey(shape, variant, f);
      add(scene, key, side, side, (ctx) => {
        ctx.scale(BOSS_RES, BOSS_RES);
        drawCreature(ctx, shape, variant, f, frameSeed(f));
      });
      addSwimFrames(scene, key, shape, BOSS_RES);
    }
  }
}

export const jellyKey = (kind: JellyId, frame: number): string => `jelly-${kind}-${frame}`;
export const jellyGlowKey = (kind: JellyId): string => `jellyglow-${kind}`;

/** Boil frames (and the glow layer, for glowing kinds) for the jellies a level uses. */
export function ensureJellyTextures(scene: Phaser.Scene, kinds: readonly JellyId[]): void {
  const side = JELLY_TEX * ART_RES;
  for (const kind of new Set(kinds)) {
    for (let f = 0; f < BOIL_FRAMES; f++) add(scene, jellyKey(kind, f), side, side, (ctx) => drawJellyKind(ctx, kind, f, frameSeed(f)));
    if (JELLY_INFO[kind].glow) add(scene, jellyGlowKey(kind), side, side, (ctx) => drawJellyGlow(ctx, kind));
  }
}

export const shoreKey = (kind: ShoreKind, snow = false): string => (snow ? `shore-${kind}-snow` : `shore-${kind}`);

/** Horizon scenery for a level, drawn on demand. */
export function ensureShoreTextures(scene: Phaser.Scene, kinds: readonly ShoreKind[], snow = false): void {
  for (const kind of new Set(kinds)) {
    const { w, h } = SHORE_SIZE[kind];
    add(scene, shoreKey(kind, snow), w * ART_RES, h * ART_RES, (ctx) => {
      drawShore(ctx, kind, 47);
      if (snow) snowCap(ctx, w * ART_RES, h * ART_RES, 47);
    });
  }
}

export const birdKey = (kind: BirdId, frame: number): string => `bird-${kind}-${frame}`;

/** Wing frames for the birds a level uses (only sunlit levels have any). */
export function ensureBirdTextures(scene: Phaser.Scene, kinds: readonly BirdId[]): void {
  for (const kind of new Set(kinds)) {
    for (let f = 0; f < BIRD_FRAMES; f++) add(scene, birdKey(kind, f), BIRD_TEX.w * ART_RES, BIRD_TEX.h * ART_RES, (ctx) => drawBird(ctx, kind, f, 5 + f));
  }
}

/**
 * Draws the boil frames for these fish if they aren't cached yet. With ~65
 * species, drawing them all at boot would take seconds; a level only needs
 * its own handful.
 */
export function ensureFishTextures(scene: Phaser.Scene, shapes: readonly FishShape[], variants: readonly InkVariant[] = ['light', 'heavy']): void {
  for (const shape of new Set(shapes)) {
    if (isSquid(shape)) {
      ensureSquidTextures(scene, variants);
      continue;
    }
    for (const variant of variants) {
      for (let f = 0; f < BOIL_FRAMES; f++) {
        add(scene, fishKey(shape, variant, f), FISH_TEX, FISH_TEX, (ctx) => drawCreature(ctx, shape, variant, f, frameSeed(f)));
        addSwimFrames(scene, fishKey(shape, variant, f), shape);
      }
    }
  }
}

export type SquidPart = 'body' | 'arm' | 'tentacle' | 'fin';
export const squidKey = (part: SquidPart, variant: InkVariant, frame: number): string => `squid-${part}-${variant}-${frame}`;
export const SQUID_PUPIL_KEY = 'squid-pupil';

/** The giant squid: its portrait under the usual fish key, and the parts its rig moves in play. */
function ensureSquidTextures(scene: Phaser.Scene, variants: readonly InkVariant[]): void {
  const { body, limb, fin, pupil, portrait } = SQUID_TEX;
  for (const variant of variants) {
    for (let f = 0; f < BOIL_FRAMES; f++) {
      const seed = frameSeed(f);
      add(scene, fishKey('giantsquid', variant, f), portrait.w, portrait.h, (ctx) => drawSquidPortrait(ctx, variant, seed));
      add(scene, squidKey('body', variant, f), body.w, body.h, (ctx) => drawSquidBody(ctx, variant, seed));
      add(scene, squidKey('arm', variant, f), limb.w, limb.h, (ctx) => drawSquidLimb(ctx, 'arm', variant, seed + 11));
      add(scene, squidKey('tentacle', variant, f), limb.w, limb.h, (ctx) => drawSquidLimb(ctx, 'tentacle', variant, seed + 23));
      add(scene, squidKey('fin', variant, f), fin.w, fin.h, (ctx) => drawSquidFin(ctx, variant, seed + 37));
    }
  }
  add(scene, SQUID_PUPIL_KEY, pupil.w, pupil.h, drawSquidPupil);
}

/** The tail piece reaches this far under the body, so no gap opens at the hinge when it swings. */
const TAIL_OVERLAP = 5;

/**
 * Where a fish texture splits into body and swinging tail (px from the left),
 * just inside the tail stalk; null for fish that swim by bending the whole
 * body (eels, the oarfish), which keep a single image.
 */
export function tailCut(shape: FishShape): number | null {
  if (isCritter(shape) || isSquid(shape)) return null;
  const a = ANATOMY[shape];
  if (a.tail === 'point' || a.wave) return null;
  return Math.round(xAt(a, 1) + Math.max(5, a.hl * 0.08));
}

/**
 * Swims by bending its whole body (see scenes/game/bendRig.ts): a fish whose
 * tail tapers to a point, or one so long and thin that swinging only its tail
 * fin would leave a rigid stick. Crawlers and the squid have rigs of their own.
 */
export function bendsToSwim(shape: FishShape): boolean {
  if (isCritter(shape) || isSquid(shape)) return false;
  const a = ANATOMY[shape];
  return tailCut(shape) === null || a.hl / a.hh >= BEND_FROM_RATIO;
}

/**
 * 'body' and 'tail' frames on a fish texture, pivoting on the hinge: the body
 * on the fish's centre, the tail on the stalk. A custom pivot also makes
 * flipX mirror around that point instead of the frame's middle.
 */
function addSwimFrames(scene: Phaser.Scene, key: string, shape: FishShape, res = 1): void {
  const tailAt = tailCut(shape);
  const tex = scene.textures.get(key);
  if (tailAt === null || bendsToSwim(shape) || tex.has('body')) return;
  const cut = tailAt * res;
  const side = FISH_TEX * res;
  const overlap = TAIL_OVERLAP * res;
  // The drawing may sit anywhere in an atlas page.
  const at = originOf(tex);
  const body = tex.add('body', 0, at.x + cut, at.y, side - cut, side);
  const tail = tex.add('tail', 0, at.x, at.y, cut + overlap, side);
  // Adding a frame makes it the texture's default; keep the whole fish as the
  // default so plain images (map, intro card, end screens) still show the tail.
  tex.firstFrame = '__BASE';
  if (!body || !tail) return;
  Object.assign(body, { customPivot: true, pivotX: (side / 2 - cut) / (side - cut), pivotY: 0.5 });
  Object.assign(tail, { customPivot: true, pivotX: cut / (cut + overlap), pivotY: 0.5 });
}

/** Frees GPU memory held by fish textures not in `keep`. Player fish always stay. */
export function releaseFishTextures(scene: Phaser.Scene, keep: readonly FishShape[]): void {
  const kept = new Set<FishShape>([...keep, ...PLAYER_FISH]);
  const atlas = atlasOf(scene.game);
  for (const key of scene.textures.getTextureKeys()) {
    const shape = /^(?:fish|boss)-(\w+)-(light|heavy)-\d+$/.exec(key)?.[1] as FishShape | undefined;
    if (!shape || kept.has(shape)) continue;
    if (atlas.has(key)) atlas.remove(key);
    else scene.textures.remove(key);
  }
}

/** Seabed scenery for a level (drawn on demand: only the kinds this level uses). */
export function ensureDecorTextures(scene: Phaser.Scene, kinds: readonly DecorId[]): void {
  for (const kind of kinds) {
    const { w, h } = DECOR_SIZE[kind];
    add(scene, `decor-${kind}`, w * ART_RES, h * ART_RES, (ctx) => drawDecor(ctx, kind, 101));
    if (isGlowDecor(kind)) add(scene, decorGlowKey(kind), w * ART_RES, h * ART_RES, (ctx) => drawDecorGlow(ctx, kind, 101));
  }
}

export const decorGlowKey = (kind: DecorId): string => `decorglow-${kind}`;

// ---------------------------------------------------------------- the daily's seasons and events (levels/dailyLook.ts)

export const flakeKey = (kind: number): string => `snow-${kind % FLAKE_KINDS}`;
export const garlandKey = 'garland';
export const garlandGlowKey = (parity: number): string => `garland-glow-${parity}`;
export const fireworkKey = (kind: number): string => `firework-${kind % FIREWORK_KINDS}`;
export const presentKey = (which: number, frame: number): string => boilKey(`present-${which % 5}`, frame);

/** Snowflakes for a winter sky. */
export function ensureFlakeTextures(scene: Phaser.Scene): void {
  for (let k = 0; k < FLAKE_KINDS; k++) add(scene, flakeKey(k), FLAKE_SIZE * ART_RES, FLAKE_SIZE * ART_RES, (ctx) => drawFlake(ctx, k, 71 + k * 13));
}

/** One span of fairy lights, and the two halves of its twinkle. */
export function ensureGarlandTextures(scene: Phaser.Scene): void {
  const w = (GARLAND.w + GARLAND.post * 2) * ART_RES;
  const h = GARLAND.h * ART_RES;
  add(scene, garlandKey, w, h, (ctx) => drawGarland(ctx, 83));
  for (const parity of [0, 1]) add(scene, garlandGlowKey(parity), w, h, (ctx) => drawGarlandGlow(ctx, parity));
}

export function ensureFireworkTextures(scene: Phaser.Scene): void {
  for (let k = 0; k < FIREWORK_KINDS; k++) add(scene, fireworkKey(k), FIREWORK_SIZE * ART_RES, FIREWORK_SIZE * ART_RES, (ctx) => drawFirework(ctx, k, 91 + k * 17));
}

/** The five wrapping papers a Boxing Day item can wear. */
export function ensurePresentTextures(scene: Phaser.Scene): void {
  for (let which = 0; which < 5; which++) {
    for (let f = 0; f < BOIL_FRAMES; f++) add(scene, presentKey(which, f), PRESENT_SIZE * ART_RES, PRESENT_SIZE * ART_RES, (ctx) => drawPresent(ctx, which, frameSeed(f) + which));
  }
}
