import type Phaser from 'phaser';

/**
 * Dev only (?perf): a frame-time readout in the corner and `window.__perf`
 * for scripts (dev/perf.mjs). Splits each frame into the sim steps, the
 * scene's sync (sprites from the SimView), the backdrop's 2D canvas and the
 * WebGL submit, and counts draw calls, texture binds, live sprites and
 * textures. Frames over 50 ms are kept as hitches with what was going on.
 */
export const PERF_ON = import.meta.env.DEV && new URLSearchParams(location.search).has('perf');

/** Scene numbers the corner readout shows while a level plays. */
export interface SceneStats {
  readonly sprites: number;
  readonly textures: number;
  readonly sim: number;
  readonly scene: number;
  readonly backdrop: number;
  readonly gl: number;
  readonly draws: number;
}

/**
 * The corner readout (host.devTools, or ?perf in dev): fps and the worst
 * frame of the last second, measured by its own rAF loop so it runs on every
 * screen (menus, editor), plus the play scene's counts while a level runs.
 * A small paper plate in the game's ink, bottom centre (clear of the HUD's
 * corner buttons and the phone's side columns), never takes pointer events.
 */
export class DevMeter {
  static current: DevMeter | null = null;
  private readonly el: HTMLDivElement;
  private raf = 0;
  private last = 0;
  private times: number[] = [];
  private nextPaint = 0;
  private text = '';
  source: (() => SceneStats) | null = null;

  constructor(root: HTMLElement, private readonly detail: boolean) {
    this.el = document.createElement('div');
    this.el.className = 'ikc-devmeter';
    if (!document.getElementById('ikc-devmeter-css')) {
      const css = document.createElement('style');
      css.id = 'ikc-devmeter-css';
      // phones: top centre, clear of the edge arrows' usual bottom spot and the side columns
      css.textContent = '.ikc-devmeter{bottom:6px}.ikc.phone .ikc-devmeter{bottom:auto;top:4px}';
      document.head.appendChild(css);
    }
    this.el.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);z-index:60;pointer-events:none;'
      + 'font:600 12px/1.3 ui-monospace,Menlo,monospace;font-variant-numeric:tabular-nums;color:var(--ink,#1b1a1f);white-space:pre;text-align:center;'
      + 'background:var(--paper,#f6efe0);border:1.5px solid var(--ink,#1b1a1f);border-radius:7px 5px 8px 6px;padding:2px 8px;opacity:0.86;'
      + 'box-shadow:1px 2px 0 rgba(27,26,31,0.35)';
    root.appendChild(this.el);
    const loop = (now: number): void => {
      if (this.last) this.times.push(now - this.last);
      this.last = now;
      if (now >= this.nextPaint) this.paint(now);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    DevMeter.current = this;
  }

  private paint(now: number): void {
    this.nextPaint = now + 500;
    // keep the last second
    let sum = 0;
    let n = 0;
    for (let i = this.times.length - 1; i >= 0 && sum < 1000; i--) {
      sum += this.times[i]!;
      n += 1;
    }
    this.times = this.times.slice(-n);
    const fps = sum ? (n * 1000) / sum : 0;
    const worst = this.times.reduce((m, t) => Math.max(m, t), 0);
    const s = this.source?.();
    let text = `${fps.toFixed(0)} fps · worst ${worst.toFixed(0)} ms${s ? ` · ${s.sprites} sprites · ${s.textures} tex` : ''}`;
    if (s && this.detail) text += `\nsim ${s.sim.toFixed(2)} · sync ${s.scene.toFixed(2)} · backdrop ${s.backdrop.toFixed(2)} · gl ${s.gl.toFixed(2)} ms · ${s.draws.toFixed(0)} draws`;
    if (text !== this.text) this.el.textContent = this.text = text;
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.el.remove();
    if (DevMeter.current === this) DevMeter.current = null;
  }
}

/** True when the play scene should keep its frame counters (readout or ?perf). */
export const meterOn = (): boolean => PERF_ON || DevMeter.current !== null;

const N = 240;

interface Hitch { at: number; ms: number; texturesAdded: number; sizeStep: number }

class Ring {
  private readonly a = new Float64Array(N);
  private i = 0;
  private n = 0;
  push(v: number): void {
    this.a[this.i] = v;
    this.i = (this.i + 1) % N;
    this.n = Math.min(N, this.n + 1);
  }
  values(): number[] {
    return Array.from(this.a.subarray(0, this.n));
  }
  mean(): number {
    const v = this.values();
    return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;
  }
  clear(): void {
    this.i = 0;
    this.n = 0;
  }
}

export class PerfMeter {
  private readonly frame = new Ring();
  private readonly simMs = new Ring();
  private readonly sceneMs = new Ring();
  private readonly backMs = new Ring();
  private readonly glMs = new Ring();
  private readonly draws = new Ring();
  private readonly binds = new Ring();
  private readonly hitches: Hitch[] = [];
  private last = 0;
  private glStart = 0;
  private drawCount = 0;
  private bindCount = 0;
  private texCount = 0;
  private sprites = 0;
  private sizeStep = 0;
  private nextCount = 0;

  constructor(private readonly scene: Phaser.Scene) {
    const meter = DevMeter.current;
    const source = (): SceneStats => this.summary();
    if (meter) meter.source = source;
    const gl = (scene.renderer as Phaser.Renderer.WebGL.WebGLRenderer).gl as WebGLRenderingContext | undefined;
    if (gl) {
      const wrap = <K extends 'drawElements' | 'drawArrays' | 'bindTexture'>(k: K, count: () => void): void => {
        const orig = gl[k].bind(gl) as (...a: unknown[]) => void;
        (gl as unknown as Record<string, unknown>)[k] = (...a: unknown[]): void => {
          count();
          orig(...a);
        };
      };
      wrap('drawElements', () => (this.drawCount += 1));
      wrap('drawArrays', () => (this.drawCount += 1));
      wrap('bindTexture', () => (this.bindCount += 1));
    }
    const ev = scene.game.events;
    const pre = (): void => {
      this.glStart = performance.now();
    };
    const post = (): void => {
      this.glMs.push(performance.now() - this.glStart);
      this.draws.push(this.drawCount);
      this.binds.push(this.bindCount);
      this.drawCount = 0;
      this.bindCount = 0;
    };
    ev.on('prerender', pre);
    ev.on('postrender', post);
    const off = (): void => {
      ev.off('prerender', pre);
      ev.off('postrender', post);
      if (meter?.source === source) meter.source = null;
    };
    scene.events.once('shutdown', off);
    scene.events.once('destroy', off);
    (window as unknown as { __perf?: unknown }).__perf = { summary: () => this.summary(), reset: () => this.reset(), scene };
  }

  /** Call at the top of the scene's update. */
  beginFrame(sizeStep: number): void {
    const now = performance.now();
    const tex = Object.keys(this.scene.textures.list).length;
    if (this.last) {
      const ms = now - this.last;
      this.frame.push(ms);
      if (ms > 50) this.hitches.push({ at: Math.round(now), ms: Math.round(ms), texturesAdded: tex - this.texCount, sizeStep });
    }
    this.last = now;
    this.texCount = tex;
    this.sizeStep = sizeStep;
  }

  sim(ms: number): void {
    this.simMs.push(ms);
  }

  sync(sceneMs: number, backdropMs: number): void {
    this.sceneMs.push(sceneMs - backdropMs);
    this.backMs.push(backdropMs);
    const now = performance.now();
    if (now < this.nextCount) return;
    this.nextCount = now + 500;
    this.sprites = countVisible(this.scene.children.list);
  }

  summary(): { fps: number; frame: number; p95: number; max: number; sim: number; scene: number; backdrop: number; gl: number; draws: number; binds: number; sprites: number; textures: number; sizeStep: number; canvas: string; hitches: Hitch[] } {
    const f = this.frame.values().sort((a, b) => a - b);
    const mean = this.frame.mean();
    const c = this.scene.game.canvas;
    return {
      fps: mean ? 1000 / mean : 0, frame: mean, p95: f[Math.floor(f.length * 0.95)] ?? 0, max: f[f.length - 1] ?? 0,
      sim: this.simMs.mean(), scene: this.sceneMs.mean(), backdrop: this.backMs.mean(), gl: this.glMs.mean(),
      draws: this.draws.mean(), binds: this.binds.mean(), sprites: this.sprites || countVisible(this.scene.children.list), textures: this.texCount,
      sizeStep: this.sizeStep, canvas: `${c.width}x${c.height}`, hitches: [...this.hitches],
    };
  }

  reset(): void {
    for (const r of [this.frame, this.simMs, this.sceneMs, this.backMs, this.glMs, this.draws, this.binds]) r.clear();
    this.hitches.length = 0;
    this.last = 0;
  }
}

function countVisible(list: readonly Phaser.GameObjects.GameObject[]): number {
  let n = 0;
  for (const o of list) {
    const v = o as Phaser.GameObjects.GameObject & { visible?: boolean; list?: Phaser.GameObjects.GameObject[] };
    if (v.visible === false) continue;
    if (Array.isArray(v.list)) n += countVisible(v.list);
    else n += 1;
  }
  return n;
}
