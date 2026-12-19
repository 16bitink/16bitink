// Review sheets: ?sheet=stages (both families through 4 stages) or ?sheet=lineup (12 adults).
import { createRng, noise } from './lib/core.js';
import { drawMonster } from './monster.js';
import { CAT, FROG } from './palettes.js';

const PAPER = '#f4eddc';
const STAGES = ['Hatchling', 'Young', 'Adult', 'Apex'];

function paper(ctx, w, h) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const rng = createRng(3);
  for (let i = 0; i < img.data.length; i += 4) {
    const x = (i / 4) % w;
    const y = Math.floor(i / 4 / w);
    const v = (noise(x * 0.02, y * 0.02, 2) - 0.5) * 8 + (rng() - 0.5) * 6;
    img.data[i] += v;
    img.data[i + 1] += v;
    img.data[i + 2] += v * 0.9;
  }
  ctx.putImageData(img, 0, 0);
}

function label(ctx, text, x, y, size = 13) {
  ctx.fillStyle = '#4a4440';
  ctx.font = `${size}px Helvetica, Arial, sans-serif`;
  ctx.fillText(text, x, y);
}

const catBase = { family: 'cat', palette: CAT.silver, pattern: 'stripes', seed: 4, parts: { head: 'horns', tail: 'flame' } };
const frogBase = { family: 'frog', palette: FROG.olive, pattern: 'spots', seed: 6, parts: { back: 'ice' } };

function stagesSheet(ctx) {
  const W = 1600;
  const H = 860;
  ctx.canvas.width = W;
  ctx.canvas.height = H;
  paper(ctx, W, H);
  label(ctx, 'Code-drawn (Canvas 2D, no image files) — cat: horns + flame tail · frog: ice crystals; extra adult frog on the right wears wings', 30, 32, 15);
  const xs = [120, 340, 640, 1090];
  STAGES.forEach((name, i) => {
    drawMonster(ctx, { ...catBase, stage: i }, xs[i], 380, 2.25);
    label(ctx, name, xs[i] - 70, 410);
  });
  const fx = [110, 330, 650, 1110];
  STAGES.forEach((name, i) => {
    const parts = i >= 2 ? { back: 'ice' } : { back: 'ice' };
    drawMonster(ctx, { ...frogBase, stage: i, parts }, fx[i], 790, 2.35);
    label(ctx, name, fx[i] - 70, 825);
  });
  // A second apex frog wearing wings, to show the other back part.
  drawMonster(ctx, { ...frogBase, stage: 2, parts: { back: 'wings' }, palette: FROG.olive, seed: 8 }, 1440, 790, 2.0);
  label(ctx, 'Adult, wings', 1380, 825);
}

export const LINEUP = [
  { family: 'cat', palette: CAT.silver, pattern: 'stripes', parts: { head: 'horns', tail: 'flame' }, prop: {}, seed: 4, name: 'silver tabby · horns, flame' },
  { family: 'cat', palette: CAT.ginger, pattern: 'stripes', parts: { back: 'wings' }, prop: { leg: 0.55, body: 1.12, head: 1.15, ear: 0.75, earRound: 1, tail: 1.2, tuft: 0, fluff: 0.8, eye: 1.15, stride: 0.6 }, seed: 11, name: 'ginger · wings · short legs, round ears' },
  { family: 'cat', palette: CAT.snow, pattern: 'none', parts: { back: 'ice' }, prop: { fluff: 2.0, chub: 1.25, ear: 0.8, tail: 1.15, tailPose: 'curl', leg: 0.85, tuft: 0.5 }, seed: 12, name: 'snow · ice · maned, stocky' },
  { family: 'cat', palette: CAT.sand, pattern: 'spots', parts: { tail: 'flame' }, prop: { leg: 1.45, body: 1.12, head: 0.85, ear: 1.45, tuft: 0, fluff: 0.5, chub: 0.8, tailPose: 'low', tail: 0.8 }, seed: 13, name: 'sand spots · flame · long legs, big ears' },
  { family: 'cat', palette: CAT.smoke, pattern: 'stripes', parts: { head: 'horns', back: 'wings' }, prop: { ear: 1.35, tuft: 1.8, muzzle: 1.15, eye: 0.95, fluff: 1.2 }, seed: 14, name: 'smoke · horns, wings · lynx' },
  { family: 'cat', palette: CAT.lilac, pattern: 'rosettes', parts: {}, prop: { head: 1.35, body: 0.78, leg: 0.8, eye: 1.3, muzzle: 0.8, tail: 0.9, tailPose: 'curl', earRound: 0.5 }, seed: 15, name: 'lilac rosettes · no parts · big head' },
  { family: 'frog', palette: FROG.olive, pattern: 'spots', parts: { back: 'ice' }, prop: {}, seed: 6, name: 'olive toad · ice' },
  { family: 'frog', palette: FROG.teal, pattern: 'stripes', parts: { back: 'wings' }, prop: { body: 0.75, chub: 0.8, leg: 1.55, eye: 1.2, head: 1.05 }, seed: 21, name: 'teal bands · wings · tree-frog build' },
  { family: 'frog', palette: FROG.ember, pattern: 'spots', parts: { back: 'flame' }, prop: { chub: 1.15, head: 1.1, eye: 0.85, body: 1.1 }, seed: 22, name: 'ember · back flame · heavy' },
  { family: 'frog', palette: FROG.azure, pattern: 'none', parts: { head: 'horns' }, prop: { head: 1.3, eye: 1.35, muzzle: 0.8, body: 0.85, leg: 1.2 }, seed: 23, name: 'azure · horns · big head, big eyes' },
  { family: 'frog', palette: FROG.violet, pattern: 'stripes', parts: { back: 'ice' }, prop: { body: 1.2, chub: 1.25, head: 0.85, muzzle: 1.3, eye: 0.85 }, seed: 24, name: 'violet bands · ice · broad, long snout' },
  { family: 'frog', palette: FROG.gold, pattern: 'spots', parts: {}, prop: { body: 0.85, eye: 1.15, leg: 1.35, chub: 0.9 }, seed: 25, name: 'gold · no parts · leggy' },
];

function lineupSheet(ctx) {
  const cw = 300;
  const ch = 330;
  const W = cw * 6;
  const H = ch * 2 + 50;
  ctx.canvas.width = W;
  ctx.canvas.height = H;
  paper(ctx, W, H);
  label(ctx, 'Code-drawn lineup — 12 adults at the same scale; variety from palette, pattern, parts and proportion genes', 24, 30, 15);
  LINEUP.forEach((spec, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const gx = col * cw + cw * 0.5;
    const gy = 50 + row * ch + ch - 55;
    drawMonster(ctx, { ...spec, stage: 2 }, gx, gy, 1.85);
    label(ctx, spec.name, col * cw + 16, gy + 38, 12);
  });
}

function faceSheet(ctx) {
  ctx.canvas.width = 1400;
  ctx.canvas.height = 700;
  paper(ctx, 1400, 700);
  drawMonster(ctx, { ...catBase, stage: 2 }, 420, 680, 6);
  drawMonster(ctx, { ...frogBase, stage: 2 }, 1050, 680, 5);
}

const sheet = new URLSearchParams(location.search).get('sheet') ?? 'stages';
const ctx = document.getElementById('c').getContext('2d', { willReadFrequently: true });
try {
  ({ lineup: lineupSheet, face: faceSheet }[sheet] ?? stagesSheet)(ctx);
  window.__ready = true;
} catch (e) {
  window.__error = `${e.message}\n${e.stack}`;
  window.__ready = true;
}
