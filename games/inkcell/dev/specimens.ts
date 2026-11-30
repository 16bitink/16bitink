import { drawCell } from '../src/art/compose';
import { PLANT_SHAPES, plantCanvas, proteinCanvas, ringCanvas, RING_FPS, RING_FRAMES } from '../src/art/foodArt';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/palette';
import { Pen } from '../src/art/pen';
import { CATALOGUE, INKS, PART_KINDS, SPECIES, TIERS, type CellDesign, type PartKind, type SpeciesId, type Tier } from '../src/design';
import { heading, paper, text } from './plate';

/**
 * The specimens plate: every chapter 1 species and Speck animated, every
 * part kind at tiers 1–3, plant food, protein and the gene ring, labelled
 * like an engraved scientific plate. ?still=SECONDS freezes the clock.
 */

const W = 1400;
const H = 2640;
const ROMAN = ['I', 'II', 'III'] as const;
const query = new URLSearchParams(location.search);
const still = query.has('still') ? Number(query.get('still')) : null;

interface Figure {
  readonly design: CellDesign;
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly facing: number;
  readonly seed: number;
}

const SPECIES_ROW: readonly { id: SpeciesId; x: number; y: number; r: number; facing: number }[] = [
  { id: 'speck', x: 210, y: 300, r: 100, facing: -0.25 },
  { id: 'grazer', x: 530, y: 300, r: 100, facing: 0.2 },
  { id: 'nipper', x: 860, y: 300, r: 92, facing: Math.PI - 0.3 },
  { id: 'puffball', x: 1170, y: 300, r: 82, facing: -0.6 },
  { id: 'blob', x: 330, y: 650, r: 150, facing: 0.15 },
];
const BACTERIA = [
  { x: 690, y: 600, facing: 0.4 },
  { x: 760, y: 680, facing: -2.6 },
  { x: 640, y: 700, facing: 1.9 },
];

const bare = (kind: PartKind, tier: Tier): { design: CellDesign; facing: number } => {
  const slot = CATALOGUE[kind].slot;
  const angle = slot === 'front' ? 0 : slot === 'back' ? Math.PI : -Math.PI / 2;
  const mirror = kind === 'eyespot';
  const a = mirror ? 0.5 : angle;
  return {
    design: { body: { aspect: 1, bulge: 0 }, ink: INKS[PART_KINDS.indexOf(kind) % INKS.length]!, pattern: 'plain', parts: [{ kind, tier, angle: a, ...(mirror ? { mirror } : {}) }] },
    facing: mirror ? -Math.PI / 2 : -Math.PI / 2 - angle,
  };
};

/** Chapters 2-5's cosmetics: the eye looks, the patterns, the gold ink and the frost trim, two rows of six. */
const REWARD_TOP = 2110;
const REWARD_COLS = 6;
const REWARD_COL_W = (W - 140) / REWARD_COLS;
const REWARD_ROW_H = 230;
const EYE_PAIR: CellDesign['parts'] = [{ kind: 'eyespot', tier: 3, angle: 0.5, mirror: true }];
const round = (extra: Partial<CellDesign>): CellDesign => ({ body: { aspect: 1.05, bulge: 0.1 }, ink: 'teal', pattern: 'plain', parts: [], ...extra });
const REWARDS: readonly { name: string; design: CellDesign }[] = [
  { name: 'Starry eyes', design: round({ ink: 'rose', parts: EYE_PAIR, eyes: 'starry' }) },
  { name: 'Brave eyes', design: round({ ink: 'moss', parts: EYE_PAIR, eyes: 'brave' }) },
  { name: 'Glowing eyes', design: round({ ink: 'violet', parts: EYE_PAIR, eyes: 'glowing' }) },
  { name: 'Crown eyes', design: round({ ink: 'sky', parts: EYE_PAIR, eyes: 'crown' }) },
  { name: 'Bright (free), for comparison', design: round({ ink: 'ochre', parts: EYE_PAIR }) },
  { name: 'Frost trim', design: round({ ink: 'sky', parts: EYE_PAIR, trim: 'frost' }) },
  { name: 'Spots', design: round({ ink: 'sky', pattern: 'spots' }) },
  { name: 'Scales', design: round({ ink: 'moss', pattern: 'scales' }) },
  { name: 'Frost', design: round({ ink: 'sky', pattern: 'frost' }) },
  { name: 'Glow', design: round({ ink: 'teal', pattern: 'glow' }) },
  { name: 'Gold ink', design: round({ ink: 'gold', parts: EYE_PAIR }) },
  { name: 'Ochre, beside gold', design: round({ ink: 'ochre', parts: EYE_PAIR }) },
];
const rewardAt = (i: number): { x: number; y: number } => ({ x: 70 + REWARD_COL_W * ((i % REWARD_COLS) + 0.5), y: REWARD_TOP + Math.floor(i / REWARD_COLS) * REWARD_ROW_H + 100 });

const PART_COLS = 9;
const PART_TOP = 960;
const PART_ROW_H = 270;
const PART_COL_W = (W - 140) / PART_COLS;

function partFigures(): Figure[] {
  return PART_KINDS.flatMap((kind, k) =>
    TIERS.map((tier) => {
      const col = (k % 3) * 3 + (tier - 1);
      const row = Math.floor(k / 3);
      const { design, facing } = bare(kind, tier);
      return { design, x: 70 + PART_COL_W * (col + 0.5), y: PART_TOP + row * PART_ROW_H + 150, r: 56, facing, seed: k * 0.13 + tier * 0.29 };
    }),
  );
}

function labels(ctx: CanvasRenderingContext2D, pen: Pen): void {
  text(ctx, 'InkCell', W / 2, 92, 40, { caps: true });
  text(ctx, 'Tafel I.  Infusoria of a garden puddle, drawn from life under the old microscope', W / 2, 124, 16, { italic: true, alpha: 0.75 });
  heading(ctx, pen, 'Inhabitants', W / 2, 172, W - 160);
  SPECIES_ROW.forEach((s, i) => {
    const sp = SPECIES[s.id];
    const y = s.y + s.r * (s.id === 'blob' ? 1.25 : 1.55) + 18;
    text(ctx, `Fig. ${i + 1}.  ${sp.name}`, s.x, y, 17);
    text(ctx, `${sp.latin}, ${sp.temper}`, s.x, y + 20, 14, { italic: true, alpha: 0.7 });
  });
  text(ctx, `Fig. 6.  ${SPECIES.bacterium.name}`, 700, 790, 17);
  text(ctx, `${SPECIES.bacterium.latin}, ${SPECIES.bacterium.temper}`, 700, 810, 14, { italic: true, alpha: 0.7 });
  heading(ctx, pen, 'Food & treasure', 1110, 520, 480);
  text(ctx, 'Fig. 7.  Green beads', 1000, 790, 15);
  text(ctx, 'Fig. 8.  Protein', 1170, 790, 15);
  text(ctx, 'Fig. 9.  Mutation', 1290, 790, 15);
  heading(ctx, pen, 'Organs, in three grades', W / 2, PART_TOP - 22, W - 160);
  heading(ctx, pen, 'Gifts of the deeper waters', W / 2, REWARD_TOP - 22, W - 160);
  REWARDS.forEach((r, i) => text(ctx, `${i + 30}.  ${r.name}`, rewardAt(i).x, rewardAt(i).y + 100, 15, { italic: true }));
  PART_KINDS.forEach((kind, k) => {
    const col = (k % 3) * 3 + 1;
    const row = Math.floor(k / 3);
    const y = PART_TOP + row * PART_ROW_H + 252;
    text(ctx, `${10 + k}.  ${CATALOGUE[kind].name}`, 70 + PART_COL_W * (col + 0.5), y, 15, { italic: true });
    TIERS.forEach((t) => text(ctx, ROMAN[t - 1]!, 70 + PART_COL_W * ((k % 3) * 3 + t - 0.5), y - 24, 12, { alpha: 0.6 }));
  });
}

function drawFood(ctx: CanvasRenderingContext2D, t: number): void {
  const boil = Math.floor(t * BOIL_FPS) % BOIL_FRAMES;
  PLANT_SHAPES.forEach((shape, i) => {
    const c = plantCanvas(shape, boil);
    const x = 940 + (i % 2) * 120;
    const y = 600 + Math.floor(i / 2) * 110;
    ctx.drawImage(c, x - c.width / 2, y - c.height / 2);
  });
  const p = proteinCanvas(boil);
  ctx.drawImage(p, 1170 - p.width, 640 - p.height / 2, p.width * 2, p.height * 2);
  const ring = ringCanvas(Math.floor(t * RING_FPS) % RING_FRAMES);
  ctx.drawImage(ring, 1290 - ring.width * 0.6, 650 - ring.height * 0.6, ring.width * 1.2, ring.height * 1.2);
}

async function main(): Promise<void> {
  const canvas = document.getElementById('plate') as HTMLCanvasElement;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  const ctx = canvas.getContext('2d')!;
  const ground = paper(W * dpr, H * dpr);
  const figures: Figure[] = [
    ...SPECIES_ROW.map((s, i) => ({ design: SPECIES[s.id].design, x: s.x, y: s.y, r: s.r, facing: s.facing, seed: i * 0.31 })),
    ...BACTERIA.map((b, i) => ({ design: SPECIES.bacterium.design, x: b.x, y: b.y, r: 40, facing: b.facing, seed: i * 0.5 })),
    ...partFigures(),
    ...REWARDS.map((r, i) => ({ design: r.design, ...rewardAt(i), r: 68, facing: -Math.PI / 2, seed: i * 0.21 })),
  ];
  const start = performance.now();
  const frame = (): void => {
    const t = still ?? (performance.now() - start) / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(ground, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    labels(ctx, new Pen(ctx, 9, 0.3));
    figures.forEach((f) => drawCell(ctx, f.design, { x: f.x, y: f.y, radius: f.r, facing: f.facing, time: t, seed: f.seed }));
    drawFood(ctx, t);
    if (still === null) requestAnimationFrame(frame);
  };
  frame();
  (window as unknown as { __ready: boolean }).__ready = true;
}

void main();
