/// <reference types="vite/client" />
import Phaser from 'phaser';
import endingUrl from '../art/img/ending.webp?url';
import { FX_KEYS, FX_PX } from '../art/world/fxArt';
import { depthKey } from '../art/world/lookImages';
import { LiveCell } from '../art/world/liveCell';
import { UNIT_PX } from '../art/palette';
import type { SoundBoard } from '../audio/sound';
import type { CellDesign } from '../design/types';
import type { SimView } from '../sim/types';

/**
 * The finale (L50 won, SimView.ending 'fry'): a short ink cinematic over the
 * play view, then the ending painting as a full card.
 *
 * The lake washes pale; your colony (you, your sisters, and a few more
 * daughters budding in) drifts together into a tight clump; the cells take
 * jobs (a stipple shimmer runs through them, one by one); the clump becomes
 * a fish fry (the lake's own ink drawing of one) that flicks its tail and
 * swims off. Then ending.webp fills the screen with its line and a way back
 * to the map. A tap or a key skips straight to the painting.
 *
 * The app shows its win card meanwhile; the cinematic hides it (and the HUD)
 * with a class on the game's root, and "Back to the map" presses the card's
 * own Levels button, so the save and the map stay the app's business.
 */
const WU = UNIT_PX;
const WASH = 0xdfe7cf;
const T_WASH = 0.9;
const T_CLUMP = 2.8;
const T_JOBS = 4.3;
const T_FRY = 5.4;
const T_SWIM = 7.6;
const CLUMP = 7;
const FRY_KEY = depthKey('oldlake', 2);
const ROOT_CLASS = 'ikc-ending';

interface Member { cell: LiveCell; x0: number; y0: number; tx: number; ty: number; born: number }

export interface ViewRect {
  /** World point (units) at the screen centre, and CSS px per unit. */
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

export class Ending {
  private t = 0;
  private readonly root: HTMLElement | null;
  private readonly wash: Phaser.GameObjects.Rectangle;
  private readonly layer: Phaser.GameObjects.Container;
  private readonly members: Member[] = [];
  private readonly sparks: Phaser.GameObjects.Image[] = [];
  private readonly fry: Phaser.GameObjects.Image | null;
  private card: HTMLElement | null = null;
  private skipped = false;
  private dead = false;
  private readonly unit: number;
  private readonly cx: number;
  private readonly cy: number;
  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') this.skip();
  };
  private readonly onTap = (): void => this.skip();

  constructor(private readonly scene: Phaser.Scene, view: SimView, private readonly sound: SoundBoard, hideFromDepth: (o: Phaser.GameObjects.GameObject[]) => void) {
    this.root = scene.game.canvas.closest<HTMLElement>('.ikc');
    injectCss();
    this.root?.classList.add(ROOT_CLASS);
    const p = view.player;
    this.cx = p.x;
    this.cy = p.y;
    this.unit = p.r;
    this.wash = scene.add.rectangle(0, 0, 10, 10, WASH, 1).setAlpha(0).setDepth(60);
    this.layer = scene.add.container(0, 0).setDepth(61);
    hideFromDepth([this.wash, this.layer]);
    // the colony: you and your sisters where they are, then daughters budding in to fill the clump
    const allies = view.cells.filter((c) => c.ally && c.focus !== 'below');
    const sources = [p, ...allies].slice(0, CLUMP);
    const slots = hexSlots(CLUMP, p.r * 1.75);
    for (let i = 0; i < CLUMP; i++) {
      const src = sources[i];
      const design: CellDesign = src?.design ?? p.design;
      const cell = new LiveCell(scene, design, p.r * WU, (i * 0.173) % 1);
      this.layer.add(cell.container);
      const x0 = src ? src.x : p.x + slots[i]!.x * 1.6;
      const y0 = src ? src.y : p.y + slots[i]!.y * 1.6;
      this.members.push({ cell, x0, y0, tx: p.x + slots[i]!.x, ty: p.y + slots[i]!.y, born: src ? 0 : 0.9 + i * 0.18 });
    }
    this.fry = scene.textures.exists(FRY_KEY) ? scene.add.image(0, 0, FRY_KEY).setAlpha(0).setFlipX(true).setTint(0x2c3a2a) : null;
    if (this.fry) this.layer.add(this.fry);
    for (let i = 0; i < 10; i++) {
      const s = scene.add.image(0, 0, FX_KEYS.star).setVisible(false).setTint(0xf2cf6a);
      this.layer.add(s);
      this.sparks.push(s);
    }
    window.addEventListener('keydown', this.onKey);
    scene.game.canvas.addEventListener('pointerdown', this.onTap);
    sound.play('ending');
  }

  update(dt: number, cam: ViewRect): void {
    if (this.card) return;
    this.t += dt;
    const t = this.t;
    const w = this.scene.scale.width / (cam.zoom * (1 / (this.scene.scale.zoom || 1)));
    const h = this.scene.scale.height / (cam.zoom * (1 / (this.scene.scale.zoom || 1)));
    this.wash.setPosition(cam.x * WU, cam.y * WU).setSize(w * WU * 1.2, h * WU * 1.2).setOrigin(0.5).setAlpha(0.88 * ease(t / T_WASH));
    const u = this.unit;
    // the clump forms, then hums with jobs
    const gather = ease((t - T_WASH * 0.6) / (T_CLUMP - T_WASH * 0.6));
    const melt = ease((t - T_JOBS) / (T_FRY - T_JOBS));
    this.members.forEach((m, i) => {
      const born = ease((t - m.born) / 0.5);
      const wob = Math.sin(t * 3 + i * 1.3) * u * 0.08 * (1 - melt);
      const x = m.x0 + (m.tx - m.x0) * gather + wob;
      const y = m.y0 + (m.ty - m.y0) * gather + Math.cos(t * 2.6 + i) * u * 0.06;
      const job = t > T_CLUMP && t < T_FRY ? Math.max(0, Math.sin((t - T_CLUMP) * 6 - i * 0.9)) : 0;
      m.cell.container.setPosition(x * WU, y * WU).setAlpha(born * (1 - melt));
      m.cell.setRadius(u * WU * (0.92 + 0.12 * job) * (1 - 0.35 * melt)).setFacing(Math.atan2(this.cy - y, this.cx - x) + Math.PI);
      m.cell.update(t);
    });
    // the jobs: gold stipple sparks running through the clump
    this.sparks.forEach((s, i) => {
      const k = (t * 1.6 + i / this.sparks.length) % 1;
      const on = t > T_CLUMP && t < T_FRY + 0.3;
      const a = i * 2.4 + t;
      const d = u * 2.4 * Math.sqrt((i + 1) / this.sparks.length);
      s.setVisible(on).setPosition((this.cx + Math.cos(a) * d) * WU, (this.cy + Math.sin(a) * d) * WU)
        .setScale((u * WU * 0.55 * Math.sin(k * Math.PI)) / FX_PX).setRotation(a);
    });
    // the fry: fades in where the clump was, flicks its tail, swims off to the right
    if (this.fry) {
      const len = u * 6.5;
      const swim = Math.max(0, t - T_FRY);
      const off = swim * swim * u * 2.4;
      const flick = Math.sin(t * (swim > 0 ? 11 : 4)) * (swim > 0 ? 0.06 : 0.03);
      this.fry.setPosition((this.cx + off) * WU, (this.cy + Math.sin(t * 2) * u * 0.2) * WU).setScale((len * WU) / this.fry.width, ((len * WU) / this.fry.width) * (1 + flick))
        .setRotation(flick * 0.6).setAlpha(Math.min(1, melt * 1.2) * (1 - ease((t - T_SWIM + 0.4) / 0.6) * 0.6));
    }
    if (t > T_SWIM) this.showCard();
  }

  private skip(): void {
    if (this.card || this.skipped || this.t < 0.3) return;
    this.skipped = true;
    this.showCard();
  }

/** The painting, full screen: its line and the way back. */
  private showCard(): void {
    if (this.card) return;
    window.removeEventListener('keydown', this.onKey);
    this.scene.game.canvas.removeEventListener('pointerdown', this.onTap);
    const host = this.root ?? document.body;
    const el = document.createElement('div');
    el.className = 'ikc-end-card';
    el.innerHTML = endCardHtml(endingUrl);
    host.appendChild(el);
    this.card = el;
    el.querySelector('[data-end="map"]')?.addEventListener('click', () => this.toMap());
  }

  /** Close the painting and press the win card's Levels button (it may still be on its way). */
  private toMap(): void {
    let tries = 0;
    const press = (): void => {
      const btn = Array.from(this.root?.querySelectorAll<HTMLButtonElement>('.screen.card button') ?? []).find((b) => b.textContent?.trim() === 'Levels');
      if (btn || tries++ > 30) {
        this.close();
        btn?.click();
        return;
      }
      setTimeout(press, 100);
    };
    press();
  }

  private close(): void {
    this.card?.remove();
    this.root?.classList.remove(ROOT_CLASS);
  }

  destroy(): void {
    if (this.dead) return;
    this.dead = true;
    window.removeEventListener('keydown', this.onKey);
    this.scene.game.canvas.removeEventListener('pointerdown', this.onTap);
    this.close();
    this.members.forEach((m) => m.cell.destroy());
    this.wash.destroy();
    this.layer.destroy(true);
  }
}

/** The ending card's markup: the painting, its line and the way back (also used by dev/dialogs.ts). */
export function endCardHtml(url: string): string {
  return `<img src="${url}" alt="Your colony became a fish fry, swimming off into the lake" draggable="false">
      <div class="ikc-end-text"><p class="kicker">The Old Lake · the end</p><h2>The end of the beginning</h2>
      <p>Seven little cells took jobs and became one creature. A fish fry is out there now, swimming into the big wide lake.</p>
      <button class="btn big go" data-end="map">Back to the map</button></div>`;
}

const ease = (u: number): number => {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
};

/** A clump: one in the middle, the rest round it (two rings if needed). */
function hexSlots(n: number, step: number): { x: number; y: number }[] {
  const out = [{ x: 0, y: 0 }];
  for (let i = 0; out.length < n; i++) {
    const ring = i < 6 ? 1 : 2;
    const k = i < 6 ? i : i - 6;
    const per = ring === 1 ? 6 : 12;
    const a = (k / per) * Math.PI * 2 + (ring === 2 ? 0.26 : 0);
    out.push({ x: Math.cos(a) * step * ring, y: Math.sin(a) * step * ring * 0.9 });
  }
  return out;
}

export function injectCss(): void {
  if (document.getElementById('ikc-ending-css')) return;
  const st = document.createElement('style');
  st.id = 'ikc-ending-css';
  st.textContent = `
.ikc.${ROOT_CLASS} > .screen, .ikc.${ROOT_CLASS} > .hud, .ikc.${ROOT_CLASS} > .toasts { visibility: hidden !important; }
.ikc .ikc-end-card { position: absolute; inset: 0; z-index: 30; background: #c9d6bd; animation: ikc-end-in 1.1s ease both; overflow: hidden; }
.ikc .ikc-end-card img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.ikc .ikc-end-text { position: absolute; left: 50%; bottom: 6%; transform: translateX(-50%); width: min(620px, 86%); text-align: center;
  background: rgba(251, 246, 232, 0.9); border: 2px solid #1b1a1f; border-radius: 14px; padding: 14px 22px 16px; box-shadow: 0 4px 0 rgba(40,30,20,0.25); }
.ikc .ikc-end-text h2 { margin: 2px 0 6px; font: italic 700 34px var(--serif, Georgia, serif); }
.ikc .ikc-end-text p { margin: 0 0 10px; font-size: 17px; }
.ikc .ikc-end-text .kicker { font-variant: small-caps; letter-spacing: 0.12em; font-size: 14px; opacity: 0.7; margin: 0; }
.ikc.phone .ikc-end-text { bottom: 3%; padding: 8px 14px 10px; }
.ikc.phone .ikc-end-text h2 { font-size: 24px; }
.ikc.phone .ikc-end-text p { font-size: 14px; margin-bottom: 6px; }
@keyframes ikc-end-in { from { opacity: 0; } to { opacity: 1; } }
`;
  document.head.appendChild(st);
}
