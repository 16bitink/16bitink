import Phaser from 'phaser';

// Code-made FX textures only (gradients, dots, the pool). All art is generated (see README).

function canvas(scene: Phaser.Scene, key: string, w: number, h: number): CanvasRenderingContext2D {
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) throw new Error(`could not create canvas texture ${key}`);
  return tex.getContext();
}

function refresh(scene: Phaser.Scene, key: string): void {
  (scene.textures.get(key) as Phaser.Textures.CanvasTexture).refresh();
}

function radial(scene: Phaser.Scene, key: string, w: number, h: number, stops: Array<[number, number]>): void {
  const ctx = canvas(scene, key, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(w / 2, h / 2);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [at, alpha] of stops) g.addColorStop(at, `rgba(255,255,255,${alpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  refresh(scene, key);
}

/** Pixel ellipse helper: true inside the ellipse with radii rx, ry centred in a w x h grid. */
function inEllipse(x: number, y: number, w: number, h: number, shrink = 0): boolean {
  const rx = w / 2 - shrink;
  const ry = h / 2 - shrink;
  const dx = (x + 0.5 - w / 2) / rx;
  const dy = (y + 0.5 - h / 2) / ry;
  return dx * dx + dy * dy <= 1;
}

function pool(scene: Phaser.Scene): void {
  const w = 64;
  const h = 12;
  const ctx = canvas(scene, 'pool', w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!inEllipse(x, y, w, h)) continue;
      const rim = !inEllipse(x, y, w, h, 1.2);
      ctx.fillStyle = rim ? '#ffffff' : (x + y) % 7 === 0 ? '#1a1830' : '#08070f';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  refresh(scene, 'pool');
}

function solid(scene: Phaser.Scene, key: string, w: number, h: number): void {
  const ctx = canvas(scene, key, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  refresh(scene, key);
}

function vgrad(scene: Phaser.Scene): void {
  const ctx = canvas(scene, 'vgrad', 4, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 256);
  refresh(scene, 'vgrad');
}

function ray(scene: Phaser.Scene): void {
  const w = 120;
  const h = 360;
  const ctx = canvas(scene, 'ray', w, h);
  for (let y = 0; y < h; y++) {
    const t = y / h;
    const half = 10 + t * 50;
    const a = 0.55 * (1 - t) ** 1.3;
    const g = ctx.createLinearGradient(w / 2 - half, 0, w / 2 + half, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, `rgba(255,255,255,${a})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(w / 2 - half, y, half * 2, 1);
  }
  refresh(scene, 'ray');
}

export function makeTextures(scene: Phaser.Scene): void {
  solid(scene, 'px', 1, 1);
  solid(scene, 'px2', 2, 2);
  radial(scene, 'soft', 64, 64, [[0, 1], [0.4, 0.45], [1, 0]]);
  radial(scene, 'fog', 320, 120, [[0, 0.9], [0.5, 0.4], [1, 0]]);
  vgrad(scene);
  ray(scene);
  pool(scene);
}
