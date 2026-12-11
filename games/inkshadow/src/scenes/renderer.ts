import Phaser from 'phaser';
import { ART, EDGE, type SpriteDef, type SpriteId } from './art';

/**
 * The thin layer between "what to draw" (draw.ts) and Phaser. Draw code only
 * talks to this interface, so parallax backgrounds, Lights with normal maps
 * and Glow filters can be added here (per layer) without touching draw code.
 */
export type LayerId = 'back' | 'tiles' | 'actors' | 'fx' | 'dark' | 'debug';

export interface SpriteOpts {
  readonly w: number;
  readonly h: number;
  readonly flip?: boolean;
  readonly alpha?: number;
  /** Overrides the art table fill (rarity tints, hurt flashes). */
  readonly tint?: number;
  /** A coloured rim (bound shadows, pools). */
  readonly rim?: number;
  readonly anim?: string;
  readonly t?: number;
}

export interface Renderer {
  /** Clears the per-frame layers. */
  begin(): void;
  rect(layer: LayerId, x: number, y: number, w: number, h: number, fill: number, alpha?: number): void;
  frame(layer: LayerId, x: number, y: number, w: number, h: number, edge: number, alpha?: number): void;
  circle(layer: LayerId, x: number, y: number, r: number, fill: number, alpha?: number): void;
  /** A sprite by id, bottom-centre anchored at (x, y). */
  sprite(layer: LayerId, id: SpriteId, x: number, y: number, o: SpriteOpts): void;
  /** World-space text; `key` keeps one text object per label across frames. */
  label(key: string, text: string, x: number, y: number, colour: string, size?: number): void;
  /** Hides labels that weren't drawn this frame. */
  end(): void;
}

const DEPTH: Record<LayerId, number> = { back: 0, tiles: 10, actors: 20, fx: 30, dark: 40, debug: 50 };
const STATIC: ReadonlySet<LayerId> = new Set(['back', 'tiles']);

export class PhaserRenderer implements Renderer {
  private readonly layers = new Map<LayerId, Phaser.GameObjects.Graphics>();
  private readonly labels = new Map<string, Phaser.GameObjects.Text>();
  private readonly used = new Set<string>();

  constructor(private readonly scene: Phaser.Scene) {
    for (const id of Object.keys(DEPTH) as LayerId[]) this.layers.set(id, scene.add.graphics().setDepth(DEPTH[id]));
  }

  /** Static layers (tiles, background) are cleared only when redrawn. */
  clearStatic(): void {
    for (const id of STATIC) this.g(id).clear();
  }

  begin(): void {
    for (const [id, g] of this.layers) if (!STATIC.has(id)) g.clear();
    this.used.clear();
  }

  private g(id: LayerId): Phaser.GameObjects.Graphics {
    return this.layers.get(id)!;
  }

  rect(layer: LayerId, x: number, y: number, w: number, h: number, fill: number, alpha = 1): void {
    this.g(layer).fillStyle(fill, alpha).fillRect(x, y, w, h);
  }

  frame(layer: LayerId, x: number, y: number, w: number, h: number, edge: number, alpha = 1): void {
    this.g(layer).lineStyle(EDGE, edge, alpha).strokeRect(x, y, w, h);
  }

  circle(layer: LayerId, x: number, y: number, r: number, fill: number, alpha = 1): void {
    this.g(layer).fillStyle(fill, alpha).fillCircle(x, y, r);
  }

  sprite(layer: LayerId, id: SpriteId, x: number, y: number, o: SpriteOpts): void {
    const def: SpriteDef = ART[id];
    // Sheets plug in here (def.sheet + def.frames) once the art test is approved.
    drawPlaceholder(this.g(layer), def, x, y, o);
  }

  label(key: string, text: string, x: number, y: number, colour: string, size = 8): void {
    let t = this.labels.get(key);
    if (!t) {
      t = this.scene.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: `${size}px`, color: colour, resolution: 4 }).setOrigin(0.5, 1).setDepth(DEPTH.fx + 1);
      this.labels.set(key, t);
    }
    t.setText(text).setColor(colour).setPosition(Math.round(x), Math.round(y)).setVisible(true);
    this.used.add(key);
  }

  end(): void {
    for (const [k, t] of this.labels) if (!this.used.has(k)) t.setVisible(false);
  }

  destroy(): void {
    for (const g of this.layers.values()) g.destroy();
    for (const t of this.labels.values()) t.destroy();
  }
}

function drawPlaceholder(g: Phaser.GameObjects.Graphics, def: SpriteDef, x: number, y: number, o: SpriteOpts): void {
  const a = o.alpha ?? 1;
  const fill = o.tint ?? def.fill;
  const left = x - o.w / 2;
  const top = y - o.h;
  g.fillStyle(fill, a);
  if (o.rim !== undefined) g.lineStyle(EDGE * 2, o.rim, a);
  else g.lineStyle(EDGE, def.edge, a);
  switch (def.shape) {
    case 'capsule': {
      const r = o.w / 2;
      g.fillRoundedRect(left, top + r * 0.8, o.w, o.h - r * 0.8, r).strokeRoundedRect(left, top + r * 0.8, o.w, o.h - r * 0.8, r);
      g.fillStyle(def.head ?? def.edge, a).fillCircle(x + (o.flip ? -1 : 1) * r * 0.15, top + r, r * 0.95);
      break;
    }
    case 'blob':
      g.fillEllipse(x, y - o.h / 2, o.w, o.h).strokeEllipse(x, y - o.h / 2, o.w, o.h);
      break;
    case 'puddle':
      g.fillEllipse(x, y - o.h / 2, o.w, o.h);
      if (o.rim !== undefined) g.strokeEllipse(x, y - o.h / 2, o.w + EDGE * 2, o.h + EDGE * 2);
      break;
    case 'ring':
      g.lineStyle(EDGE * 2, fill, a).strokeCircle(x, y - o.h / 2, o.w / 2);
      break;
    case 'dot':
      g.fillCircle(x, y - o.h / 2, o.w / 2);
      break;
    default:
      g.fillRect(left, top, o.w, o.h).strokeRect(left, top, o.w, o.h);
  }
  if (hasEyes(def, o)) {
    const ex = x + (o.flip ? -1 : 1) * o.w * 0.22;
    g.fillStyle(o.rim ?? 0xfff4c0, a).fillCircle(ex - o.w * 0.1, top + o.h * 0.3, Math.max(1, o.w * 0.06)).fillCircle(ex + o.w * 0.1, top + o.h * 0.3, Math.max(1, o.w * 0.06));
  }
}

/** Bound shadows (solid ink with a rim) get two glowing eyes. */
function hasEyes(def: SpriteDef, o: SpriteOpts): boolean {
  return def === ART.shadow && o.rim !== undefined;
}
