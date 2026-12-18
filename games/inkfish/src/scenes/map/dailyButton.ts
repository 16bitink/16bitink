import type { EventId } from '@16bitink/game-sdk';
import Phaser from 'phaser';
import { getSound } from '../../host';
import { playerOf } from '../../levels/daily';
import type { LevelDef } from '../../levels/types';
import { star } from '../daily/calendarCard';
import { fishPicture, SEA_GREEN } from '../daily/cardKit';
import { BACKING_PAD, backingSize, dailyBox, SHADOW_DROP } from './dailySpot';
import { toView } from '../hidpi';
import { BLUE_INK, HAND_FONT, INK_HEX } from '../ui';

const PAPER_HEX = 0xfffaf0;
const RED_HEX = 0xa3342b;
const CHECK_GREEN = 0x3e8e3e;
const PUMPKIN = 0xd9782d;
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] as const;
/** A press that moves further than this (CSS px) is a drag of the map, not a tap. */
const TAP_SLOP = 12;
/** The idle nudge while today's dive is unplayed, ms between pulses. */
const PULSE_EVERY = 4200;
const CANDY_EVENTS: readonly EventId[] = ['christmasEve', 'christmas', 'boxingDay'];

export interface DailyButtonOpts {
  readonly x: number;
  readonly y: number;
  /** The page's size, CSS px (at least 64 wide on a phone). */
  readonly w: number;
  readonly h: number;
  /** The label's font size, CSS px. */
  readonly label: number;
  /** Today, YYYY-MM-DD. */
  readonly date: string;
  readonly onOpen: () => void;
}

/**
 * Today's Dive's way in from the map (docs/inkfish-daily.md, "In the
 * game"): a calendar page fixed on the right rail (it doesn't scroll with
 * the map and is never a level node), the month on a sea-green header and
 * today's day big, the day's fish in a corner, "Today's dive" under it.
 * Unplayed: a red dot and a gentle pulse every few seconds. Played: a green
 * check, still. No streak words.
 */
export class DailyButton {
  readonly root: Phaser.GameObjects.Container;
  private readonly page: Phaser.GameObjects.Container;
  private readonly marks: Phaser.GameObjects.Graphics;
  private pulse: Phaser.Time.TimerEvent | null = null;

  constructor(private readonly scene: Phaser.Scene, private readonly o: DailyButtonOpts) {
    const { w, h } = o;
    const head = h * 0.28;
    const g = scene.add.graphics();
    // Shadow, page, header, the two rings it hangs from.
    g.fillStyle(INK_HEX, 0.16).fillRoundedRect(-w / 2 + 2, -h / 2 + 4, w, h, 6);
    g.fillStyle(PAPER_HEX, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 6);
    g.fillStyle(SEA_GREEN, 0.95).fillRoundedRect(-w / 2, -h / 2, w, head, { tl: 6, tr: 6, bl: 0, br: 0 });
    g.lineStyle(2, INK_HEX, 0.85).strokeRoundedRect(-w / 2, -h / 2, w, h, 6);
    for (const rx of [-w * 0.24, w * 0.24]) {
      g.fillStyle(PAPER_HEX, 1).fillCircle(rx, -h / 2 + 2, 3.2);
      g.lineStyle(1.6, INK_HEX, 0.9).strokeCircle(rx, -h / 2 + 2, 3.2);
    }
    const [, month, day] = o.date.split('-').map(Number);
    const monthText = scene.add.text(0, -h / 2 + head / 2 + 1, MONTHS[(month ?? 1) - 1] ?? '', {
      fontFamily: HAND_FONT, fontSize: `${Math.round(head * 0.75)}px`, color: '#fffaf0', padding: { x: 2, y: 2 },
    }).setOrigin(0.5);
    const dayText = scene.add.text(0, head / 2 - h * 0.04, String(day ?? ''), {
      fontFamily: HAND_FONT, fontSize: `${Math.round(h * 0.48)}px`, color: BLUE_INK, padding: { x: 2, y: 4 },
    }).setOrigin(0.5);
    this.marks = scene.add.graphics();
    this.page = scene.add.container(0, 0, [g, monthText, dayText, this.marks]);
    const label = scene.add.text(0, h / 2 + 4 + o.label * 0.6, 'Today’s dive', {
      fontFamily: HAND_FONT, fontSize: `${o.label}px`, color: BLUE_INK, padding: { x: 4, y: 4 },
    }).setOrigin(0.5);
    const back = backingSize(o);
    const backing = this.backing(Math.max(back.w, label.width + BACKING_PAD), back.h);
    this.root = scene.add.container(o.x, o.y, [backing, this.page, label]);
    this.wire(w, h + o.label * 1.5);
    this.setPlayed(false);
  }

  /** Everything it draws, CSS px (presses there aren't on the map under it). */
  get box(): { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number } {
    return dailyBox(this.o);
  }

  /**
   * An opaque sheet of paper under the page and its label, with a soft
   * shadow, so the map's names and nodes slide under it, not through it.
   */
  private backing(bw: number, bh: number): Phaser.GameObjects.Graphics {
    const top = -this.o.h / 2 - BACKING_PAD;
    const g = this.scene.add.graphics();
    for (let i = 3; i >= 1; i--) {
      g.fillStyle(INK_HEX, 0.05).fillRoundedRect(-bw / 2 + i, top + SHADOW_DROP * (i / 3) + i, bw, bh, 10);
    }
    g.fillStyle(PAPER_HEX, 1).fillRoundedRect(-bw / 2, top, bw, bh, 10);
    g.lineStyle(1.2, INK_HEX, 0.22).strokeRoundedRect(-bw / 2, top, bw, bh, 10);
    return g;
  }

  /** The day's fish in the corner, and the event's motif on an event day. */
  setLevel(level: LevelDef): void {
    if (!this.root.active) return;
    const { w, h } = this.o;
    const fish = fishPicture(this.scene, playerOf(level), w / 2 - w * 0.2, h / 2 - h * 0.13, w * 0.34, h * 0.2).setFlipX(true);
    this.page.add(fish);
    const event = level.daily?.event;
    if (!event) return;
    const g = this.scene.add.graphics();
    if (CANDY_EVENTS.includes(event)) candyCorner(g, w, h);
    else if (event === 'valentines') heart(g, -w / 2 + w * 0.2, h / 2 - h * 0.16, h * 0.09);
    else if (event === 'halloween') pumpkin(g, -w / 2 + w * 0.2, h / 2 - h * 0.15, h * 0.09);
    else g.fillStyle(RED_HEX, 0.95).fillPoints(star(-w / 2 + w * 0.2, h / 2 - h * 0.16, h * 0.1, h * 0.045), true);
    this.page.addAt(g, 3);
  }

  /** Unplayed: a red dot and the idle pulse. Played: a green check, no pulse. */
  setPlayed(played: boolean): void {
    if (!this.root.active) return;
    const { w, h } = this.o;
    const g = this.marks.clear();
    const x = w / 2 - 2;
    const y = -h / 2 + 2;
    if (played) {
      const r = h * 0.14;
      g.fillStyle(CHECK_GREEN, 1).fillCircle(x, y, r).lineStyle(1.6, PAPER_HEX, 1).strokeCircle(x, y, r);
      g.lineStyle(2.4, PAPER_HEX, 1).beginPath().moveTo(x - r * 0.5, y).lineTo(x - r * 0.1, y + r * 0.42).lineTo(x + r * 0.55, y - r * 0.4).strokePath();
    } else {
      g.fillStyle(RED_HEX, 1).fillCircle(x, y, h * 0.085).lineStyle(1.6, PAPER_HEX, 1).strokeCircle(x, y, h * 0.085);
    }
    this.pulse?.remove();
    this.pulse = played ? null : this.scene.time.addEvent({
      delay: PULSE_EVERY, loop: true,
      callback: () => this.scene.tweens.add({ targets: this.page, scale: 1.08, angle: 3, duration: 260, yoyo: true, ease: 'Sine.InOut' }),
    });
  }

  /** A tap (not a drag) opens the dive's card; the page presses in while held. */
  private wire(w: number, h: number): void {
    const zone = this.scene.add.zone(0, h / 2 - this.o.h / 2, w + 12, h + 12).setInteractive({ useHandCursor: true });
    this.root.add(zone);
    let at: { x: number; y: number } | null = null;
    zone.on('pointerdown', (p: Phaser.Input.Pointer) => {
      at = toView(p.x, p.y);
      this.page.setScale(0.95);
    });
    zone.on('pointerout', () => {
      at = null;
      this.page.setScale(1);
    });
    zone.on('pointerup', (p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
      const from = at;
      at = null;
      this.page.setScale(1);
      const to = toView(p.x, p.y);
      if (!from || Math.hypot(from.x - to.x, from.y - to.y) > TAP_SLOP) return;
      ev.stopPropagation();
      getSound(this.scene)?.play('click');
      this.o.onOpen();
    });
  }
}

/** A candy cane's stripes across the header's top-left corner (Christmas). */
function candyCorner(g: Phaser.GameObjects.Graphics, w: number, h: number): void {
  const c = w * 0.34;
  for (let i = 0; i < 5; i++) {
    g.fillStyle(i % 2 ? PAPER_HEX : RED_HEX, 1);
    const a = (i / 5) * c;
    const b = ((i + 1) / 5) * c;
    g.fillPoints([
      new Phaser.Math.Vector2(-w / 2 + c - a, -h / 2), new Phaser.Math.Vector2(-w / 2 + c - b, -h / 2),
      new Phaser.Math.Vector2(-w / 2, -h / 2 + c - b), new Phaser.Math.Vector2(-w / 2, -h / 2 + c - a),
    ], true);
  }
}

function heart(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number): void {
  g.fillStyle(RED_HEX, 0.95).fillCircle(x - r * 0.5, y - r * 0.2, r * 0.6).fillCircle(x + r * 0.5, y - r * 0.2, r * 0.6)
    .fillTriangle(x - r * 1.08, y, x + r * 1.08, y, x, y + r * 1.2);
}

function pumpkin(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number): void {
  g.fillStyle(PUMPKIN, 1).fillEllipse(x, y, r * 2.4, r * 1.9);
  g.lineStyle(1.2, INK_HEX, 0.7).strokeEllipse(x, y, r * 1.1, r * 1.9).strokeEllipse(x, y, r * 2.4, r * 1.9);
  g.fillStyle(0x3f6b2a, 1).fillRect(x - r * 0.15, y - r * 1.3, r * 0.3, r * 0.45);
}
