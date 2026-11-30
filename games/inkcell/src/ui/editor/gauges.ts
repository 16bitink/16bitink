import type { Gauges } from './model';

/**
 * The stats panel as pen gauges: each a ruled tube with ticks, filled with a
 * hatched wash up to the value; a thin mark keeps the value the editor
 * opened with, so every change shows as a gain (teal) or a loss (madder).
 * Values ease towards their targets so changes are felt.
 */
export const GAUGE_ROWS: readonly { key: keyof Gauges; label: string }[] = [
  { key: 'speed', label: 'Speed' }, { key: 'turn', label: 'Turn' }, { key: 'hearts', label: 'Hearts' },
  { key: 'bite', label: 'Bite' }, { key: 'armor', label: 'Armor' }, { key: 'view', label: 'View' },
];

const INK = '#1b1a1f';

export class GaugePanel {
  private shown: Record<keyof Gauges, number> | null = null;
  private readonly canvases = new Map<keyof Gauges, HTMLCanvasElement>();

  constructor(root: HTMLElement, private readonly base: Gauges) {
    root.innerHTML = GAUGE_ROWS.map((r) => `<div class="gauge"><span class="kicker">${r.label}</span><canvas data-g="${r.key}"></canvas></div>`).join('');
    for (const c of root.querySelectorAll<HTMLCanvasElement>('canvas[data-g]')) this.canvases.set(c.dataset.g as keyof Gauges, c);
  }

  /** Eases the shown values towards `g` and redraws; returns true while still moving. */
  draw(g: Gauges, dt: number): boolean {
    this.shown ??= { ...g };
    let moving = false;
    for (const { key } of GAUGE_ROWS) {
      const cur = this.shown[key];
      const next = cur + (g[key] - cur) * Math.min(1, dt * 9);
      this.shown[key] = Math.abs(next - g[key]) < 0.002 ? g[key] : next;
      if (this.shown[key] !== g[key]) moving = true;
      const c = this.canvases.get(key);
      if (c) this.bar(c, this.shown[key], this.base[key], g[key]);
    }
    return moving;
  }

  private bar(c: HTMLCanvasElement, v: number, base: number, target: number): void {
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const w = c.clientWidth || 160;
    const h = c.clientHeight || 18;
    if (c.width !== Math.round(w * dpr)) c.width = Math.round(w * dpr);
    if (c.height !== Math.round(h * dpr)) c.height = Math.round(h * dpr);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const x0 = 2;
    const y0 = 3;
    const bw = w - 4;
    const bh = h - 6;
    const gain = target > base + 0.005;
    const loss = target < base - 0.005;
    const fill = gain ? '#86c0b4' : loss ? '#dc8a70' : '#ddb862';
    const deep = gain ? '#3d7d74' : loss ? '#9a4430' : '#987226';
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x0, y0, bw, bh, bh / 2);
    ctx.clip();
    ctx.fillStyle = '#fbf6e8';
    ctx.fillRect(x0, y0, bw, bh);
    ctx.fillStyle = fill;
    ctx.fillRect(x0, y0, bw * v, bh);
    ctx.strokeStyle = deep;
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.7;
    for (let x = x0 - bh; x < x0 + bw * v; x += 4) {
      ctx.beginPath();
      ctx.moveTo(x, y0 + bh);
      ctx.lineTo(x + bh, y0);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x0, y0, bw, bh, bh / 2);
    ctx.stroke();
    ctx.lineWidth = 0.7;
    for (let i = 1; i < 10; i++) {
      const x = x0 + (bw * i) / 10;
      ctx.beginPath();
      ctx.moveTo(x, y0 + bh);
      ctx.lineTo(x, y0 + bh - (i % 5 === 0 ? bh * 0.6 : bh * 0.3));
      ctx.stroke();
    }
    if (gain || loss) {
      const bx = x0 + bw * base;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx, y0 - 2);
      ctx.lineTo(bx, y0 + bh + 2);
      ctx.stroke();
    }
  }
}
