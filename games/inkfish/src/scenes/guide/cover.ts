import Phaser from 'phaser';
import { coverStyle } from '../../guide/cover';
import { createRng } from '../../logic/rng';

function star(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, j: () => number): void {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.42 : r;
    return new Phaser.Math.Vector2(x + Math.cos(a) * rr + j() * 0.3, y + Math.sin(a) * rr + j() * 0.3);
  });
  g.lineStyle(1.6, 0xb8862b, 1).strokePoints(pts, true);
}

/**
 * A hand-inked frame round the whole guide screen: the guide's cover, which
 * wears a richer one for every day milestone reached. Decoration only (no
 * input), drawn under the cards.
 */
export function drawCoverFrame(scene: Phaser.Scene, frame: number, width: number, height: number, s: number): Phaser.GameObjects.Graphics | null {
  const style = coverStyle(frame);
  if (!style) return null;
  const rng = createRng(1000 + frame);
  const j = (): number => (rng() - 0.5) * 2.4;
  const g = scene.add.graphics().setDepth(1);
  for (let k = 0; k < style.rules; k++) {
    const inset = (5 + k * 6) * s;
    const [x0, y0, x1, y1] = [inset, inset, width - inset, height - inset];
    g.lineStyle(k === 0 ? 2.4 : 1.4, style.color, 1);
    g.lineBetween(x0 + j(), y0 + j(), x1 + j(), y0 + j());
    g.lineBetween(x1 + j(), y0 + j(), x1 + j(), y1 + j());
    g.lineBetween(x1 + j(), y1 + j(), x0 + j(), y1 + j());
    g.lineBetween(x0 + j(), y1 + j(), x0 + j(), y0 + j());
  }
  const edge = 5 * s;
  const gap = 15 * s;
  if (style.rope) {
    g.lineStyle(1.2, style.color, 0.8);
    for (let x = edge + 20 * s; x < width - edge - 20 * s; x += gap) {
      g.lineBetween(x, edge + 2 * s, x + 4 * s, edge + 9 * s);
      g.lineBetween(x, height - edge - 2 * s, x + 4 * s, height - edge - 9 * s);
    }
    for (let y = edge + 20 * s; y < height - edge - 20 * s; y += gap) {
      g.lineBetween(edge + 2 * s, y, edge + 9 * s, y + 4 * s);
      g.lineBetween(width - edge - 2 * s, y, width - edge - 9 * s, y + 4 * s);
    }
  }
  if (style.waves) {
    g.lineStyle(1.3, style.color, 0.75);
    for (const [y, dir] of [[edge + 12 * s, 1], [height - edge - 12 * s, -1]] as const) {
      for (let x = edge + 30 * s; x < width - edge - 36 * s; x += 18 * s) {
        g.beginPath();
        g.arc(x + 9 * s, y, 9 * s, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI : Math.PI * 2, false);
        g.strokePath();
      }
    }
  }
  if (style.dots) {
    g.fillStyle(style.color, 0.8);
    for (let x = edge + 30 * s; x < width - edge - 30 * s; x += 30 * s) {
      g.fillCircle(x, edge + 9 * s - 0.5, 1.6);
      g.fillCircle(x, height - edge - 9 * s + 0.5, 1.6);
    }
  }
  if (style.stars) for (const [x, y] of [[edge + 14 * s, edge + 14 * s], [width - edge - 14 * s, edge + 14 * s], [edge + 14 * s, height - edge - 14 * s], [width - edge - 14 * s, height - edge - 14 * s]] as const) star(g, x, y, 10 * s, j);
  return g;
}
