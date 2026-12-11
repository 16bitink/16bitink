import Phaser from 'phaser';
import {
  COLOR, FLOOR_Y, HALOS, LIGHTS, PROPS, ROOM_H, ROOM_W, VIEW_H, VIEW_W, para, type PropPlacement,
} from './config';

export const DEPTH = {
  back: 0, far: 10, farFog: 14, mid: 20, midFog: 26, ray: 28, level: 40, propsBack: 44,
  actors: 50, propsFront: 54, fx: 60, floorFog: 64, front: 80, hud: 100,
} as const;

type BBoxes = Record<string, [number, number, number, number]>;

const SCROLL = { far: 0.25, mid: 0.6, front: 1.35 } as const;

function backdrop(scene: Phaser.Scene): void {
  scene.add.rectangle(0, 0, VIEW_W, VIEW_H, COLOR.backdrop).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.back);
  // a faint cool glow low on the back wall, so the far arches sit in haze rather than in a void
  scene.add.image(VIEW_W / 2, 330, 'fog').setScrollFactor(0).setDisplaySize(1300, 420)
    .setTint(0x2f4a72).setAlpha(0.7).setDepth(DEPTH.back + 1);
}

function farLayer(scene: Phaser.Scene): void {
  const w = Math.ceil(VIEW_W + ROOM_W * SCROLL.far) + 64;
  scene.add.tileSprite(-32, 438, w, 212, 'far_arcade').setOrigin(0, 1)
    .setScrollFactor(SCROLL.far, 1).setTint(COLOR.far).setDepth(DEPTH.far);
  // darkness falling from the vault above the arches
  scene.add.image(-32, 200, 'vgrad').setOrigin(0, 0).setDisplaySize(w, 120).setFlipY(true)
    .setScrollFactor(SCROLL.far, 1).setTint(COLOR.backdrop).setDepth(DEPTH.far + 1);
  scene.add.rectangle(-32, 0, w, 210, COLOR.backdrop).setOrigin(0).setScrollFactor(SCROLL.far, 1).setDepth(DEPTH.far + 1);
}

function midPiece(scene: Phaser.Scene, key: string, worldX: number, bottom: number, box: BBoxes): Phaser.GameObjects.Image {
  const [, , , y1] = box[key];
  const img = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  // lit with its own normal map: the room's lights shade the back wall, not only the play layer
  return scene.add.image(para(worldX, SCROLL.mid), bottom, key)
    .setOrigin(0.5, y1 / img.height).setScrollFactor(SCROLL.mid, 1).setTint(COLOR.mid).setLighting(true)
    .setDepth(DEPTH.mid);
}

function midLayer(scene: Phaser.Scene, box: BBoxes): void {
  const bottom = 474;
  for (const x of [120, 600, 1080, 1560, 2040]) midPiece(scene, 'pillar', x, bottom, box).setDepth(DEPTH.mid + 1);
  midPiece(scene, 'cellgate', 360, bottom, box);
  midPiece(scene, 'bookshelf', 840, bottom, box);
  midPiece(scene, 'runedoor', 1320, bottom, box);
  midPiece(scene, 'niche', 1800, bottom, box);
  // the sealed door's runes keep a faint glow of their own
  scene.add.pointlight(para(1320, SCROLL.mid), bottom - 118, COLOR.teal, 110, 0.1, 0.04)
    .setScrollFactor(SCROLL.mid, 1).setDepth(DEPTH.mid + 2);
  scene.add.image(para(1800, SCROLL.mid), -8, 'cage').setOrigin(0.5, 0).setScrollFactor(SCROLL.mid, 1)
    .setTint(COLOR.mid).setLighting(true).setDepth(DEPTH.mid);
  scene.add.image(para(1160, SCROLL.mid), -40, 'cage').setOrigin(0.5, 0).setScrollFactor(SCROLL.mid, 1)
    .setTint(0x3a4664).setLighting(true).setDepth(DEPTH.mid - 1).setScale(1);
}

function haze(scene: Phaser.Scene, depth: number, color: number, alpha: number): void {
  scene.add.rectangle(0, 0, VIEW_W, VIEW_H, color, alpha).setOrigin(0).setScrollFactor(0).setDepth(depth);
}

/** Cave ceiling at mid depth: generated rock spires hung upside down, cool and dim. */
function vault(scene: Phaser.Scene): void {
  const spec: Array<[number, number, number, boolean]> = [[150, -30, 0.45, false], [700, -54, 0.45, true], [1250, -24, 0.45, false], [1800, -50, 0.45, true]];
  for (const [x, y, s, fx] of spec) {
    scene.add.image(para(x, s), y, 'rockspire').setOrigin(0.5, 0).setFlipY(true).setFlipX(fx)
      .setScrollFactor(s, 1).setTint(0x2a3a58).setDepth(DEPTH.far + 2);
  }
}

function rays(scene: Phaser.Scene): void {
  for (const [x, a] of [[520, 0.3], [1420, 0.26]] as const) {
    scene.add.image(para(x, 0.8), 40, 'ray').setOrigin(0.5, 0).setScrollFactor(0.8, 1)
      .setTint(0x6fa8d8).setAlpha(a).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.ray);
  }
}

function prop(scene: Phaser.Scene, p: PropPlacement, box: BBoxes): Phaser.GameObjects.Image {
  const key = `prop_${p.key}`;
  const [, y0, , y1] = box[key];
  const s = scene.add.image(p.x, p.y, key).setLighting(true).setFlipX(!!p.flip)
    .setOrigin(0.5, p.hang ? y0 / 48 : y1 / 48)
    .setDepth((p.hang ? DEPTH.propsBack : DEPTH.propsBack) + (p.depth ?? 0));
  return s;
}

function frontLayer(scene: Phaser.Scene, box: BBoxes): void {
  // near-black shapes with a thin cool rim (as if backlit by the room), so they read as rock and clutter
  const ink = (o: Phaser.GameObjects.Image) => {
    o.setTint(COLOR.silhouette).setTintMode(Phaser.TintModes.FILL).setScrollFactor(SCROLL.front, 1).setDepth(DEPTH.front);
    o.enableFilters();
    o.filters?.internal.addGlow(COLOR.frontRim, 1.4, 0, 1, false, 6, 2);
    return o;
  };
  ink(scene.add.image(para(250, SCROLL.front), -18, 'rockspire').setOrigin(0.5, 0).setFlipY(true));
  ink(scene.add.image(para(1330, SCROLL.front), -40, 'rockspire').setOrigin(0.5, 0).setFlipY(true).setFlipX(true));
  ink(scene.add.image(para(1700, SCROLL.front), ROOM_H + 30, 'rockspire').setOrigin(0.5, 1));
  ink(scene.add.image(para(-40, SCROLL.front), ROOM_H + 20, 'pillar').setOrigin(0.5, 1));
  ink(scene.add.image(para(980, SCROLL.front), -6, 'prop_chain').setOrigin(0.5, 0));
  ink(scene.add.image(para(980, SCROLL.front), 36, 'prop_chain').setOrigin(0.5, 0));
  ink(scene.add.image(para(640, SCROLL.front), -4, 'prop_roots').setOrigin(0.5, box.prop_roots[1] / 48));
  ink(scene.add.image(para(430, SCROLL.front), ROOM_H + 70, 'rockspire').setOrigin(0.5, 1).setFlipX(true));
  ink(scene.add.image(para(1120, SCROLL.front), ROOM_H + 78, 'rockspire').setOrigin(0.5, 1));
  ink(scene.add.image(para(790, SCROLL.front), ROOM_H + 6, 'prop_barrel').setOrigin(0.5, 1));
  ink(scene.add.image(para(826, SCROLL.front), ROOM_H + 4, 'prop_crate').setOrigin(0.5, 1));
  ink(scene.add.image(para(1460, SCROLL.front), ROOM_H + 2, 'prop_sack').setOrigin(0.5, 1));
  // ground lip in the foreground: the bottom of the frame is solid ink
  scene.add.image(0, ROOM_H, 'vgrad').setOrigin(0, 0).setDisplaySize(VIEW_W, 22).setFlipY(true)
    .setScrollFactor(0).setTint(COLOR.silhouette).setDepth(DEPTH.front - 1).setY(VIEW_H - 22);
}

function lights(scene: Phaser.Scene): void {
  scene.lights.enable().setAmbientColor(COLOR.ambient);
  for (const [x, y, c, r, i] of LIGHTS) scene.lights.addLight(x, y, r, c, i);
  for (const [x, y, c, r] of LIGHTS) {
    scene.add.pointlight(x, y, c, Math.round(r * 1.1), 0.09, 0.035).setDepth(DEPTH.midFog);
  }
  for (const [x, y, c, r, i] of HALOS) {
    scene.add.pointlight(x, y, c, r, i, 0.08).setDepth(DEPTH.fx);
  }
}

function fog(scene: Phaser.Scene): Phaser.GameObjects.Image[] {
  const banks: Phaser.GameObjects.Image[] = [];
  const spec: Array<[number, number, number, number, number, number]> = [
    // worldX, y, scroll, alpha, depth, tint
    [300, 380, 0.4, 0.10, DEPTH.farFog, 0x5c86b0],
    [1100, 360, 0.4, 0.10, DEPTH.farFog, 0x5c86b0],
    [1800, 390, 0.4, 0.09, DEPTH.farFog, 0x5c86b0],
    [600, 420, 0.7, 0.09, DEPTH.midFog, 0x4f7fa8],
    [1400, 400, 0.7, 0.08, DEPTH.midFog, 0x4f7fa8],
    [200, FLOOR_Y + 6, 1, 0.12, DEPTH.floorFog, 0x7aa6c8],
    [760, FLOOR_Y + 10, 1, 0.10, DEPTH.floorFog, 0x7aa6c8],
    [1300, 358, 1, 0.10, DEPTH.floorFog, 0x7aa6c8],
    [1700, 360, 1, 0.09, DEPTH.floorFog, 0x7aa6c8],
  ];
  for (const [x, y, s, a, d, t] of spec) {
    const f = scene.add.image(para(x, s), y, 'fog').setScrollFactor(s, 1).setAlpha(a).setTint(t)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(d).setScale(d === DEPTH.floorFog ? 1.1 : 1.6, d === DEPTH.floorFog ? 0.45 : 1);
    f.setData('base', f.x).setData('phase', Math.random() * Math.PI * 2).setData('amp', 18 + Math.random() * 22);
    banks.push(f);
  }
  return banks;
}

function particles(scene: Phaser.Scene): void {
  // drifting dust in the cool air, across the whole room
  scene.add.particles(0, 0, 'px', {
    x: { min: 0, max: ROOM_W }, y: { min: 40, max: 460 },
    lifespan: 7000, speedX: { min: -6, max: 10 }, speedY: { min: -8, max: 4 },
    alpha: { onEmit: () => 0, onUpdate: (_p: unknown, _k: unknown, t: number) => Math.sin(t * Math.PI) * 0.55 },
    tint: [0x9fb8d8, 0xc8d8f0, 0x7d98bf], quantity: 1, frequency: 70,
  }).setDepth(DEPTH.fx);
  // embers rising from the candles and the lamp
  for (const [x, y] of [[382, 228], [566, 398], [1236, 168]] as const) {
    scene.add.particles(x, y, 'px', {
      x: { min: -6, max: 6 }, lifespan: { min: 900, max: 1800 }, speedY: { min: -34, max: -14 }, speedX: { min: -8, max: 8 },
      alpha: { start: 1, end: 0 }, tint: [0xffd27a, 0xff9a48, 0xffe8b0], frequency: 260, blendMode: Phaser.BlendModes.ADD,
    }).setDepth(DEPTH.fx);
  }
  // teal motes over the rune and the crystals
  for (const [x, y] of [[112, 420], [1748, 326]] as const) {
    scene.add.particles(x, y, 'px', {
      x: { min: -14, max: 14 }, lifespan: 2400, speedY: { min: -14, max: -5 },
      alpha: { start: 0.9, end: 0 }, tint: [COLOR.teal, 0xa6fff2], frequency: 380, blendMode: Phaser.BlendModes.ADD,
    }).setDepth(DEPTH.fx);
  }
}

export interface World {
  fog: Phaser.GameObjects.Image[];
}

export function buildWorld(scene: Phaser.Scene, box: BBoxes): World {
  backdrop(scene);
  farLayer(scene);
  vault(scene);
  haze(scene, DEPTH.far + 5, 0x0c1424, 0.45);
  midLayer(scene, box);
  haze(scene, DEPTH.midFog - 1, 0x0a1020, 0.32);
  rays(scene);
  scene.add.image(0, 0, 'level').setOrigin(0).setLighting(true).setDepth(DEPTH.level);
  for (const p of PROPS) prop(scene, p, box);
  frontLayer(scene, box);
  lights(scene);
  particles(scene);
  return { fog: fog(scene) };
}

export function driftFog(world: World, time: number): void {
  for (const f of world.fog) {
    const base = f.getData('base') as number;
    f.x = Math.round(base + Math.sin(time / 6000 + (f.getData('phase') as number)) * (f.getData('amp') as number));
  }
}
