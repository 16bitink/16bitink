import { eventOn, type DailyDay } from '@16bitink/game-sdk';
import Phaser from 'phaser';
import { FIRST_DIVE, monthGrid, monthTitle } from '../../daily/dates';
import { inkButton, inkText } from '../ui';
import { CardBuilder, SOFT_INK, TEXT_W } from './cardKit';

export interface CalendarData {
  readonly today: string;
  readonly year: number;
  readonly month0: number;
  readonly days: readonly DailyDay[];
  readonly totalDays: number;
  readonly owned: boolean;
}

export interface CalendarActs {
  play(date: string): void;
  locked(): void;
  month(delta: number): void;
  back(): void;
}

const BLUE_HEX = 0x1f3f8a;
const RED_HEX = 0xa3342b;
const DESK_CELL = 54;
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/**
 * InkFish's calendar of dives, a month at a time (InkSnake's, on InkFish's
 * paper): a blot on every day played (a ring for a loss, outlined when it
 * was played late), a star on event days, today circled. Owners pick past
 * days from it; for everyone else a past day offers the full game. No
 * streaks: only days played.
 */
export function calendarCard(scene: Phaser.Scene, d: CalendarData, a: CalendarActs): CardBuilder {
  const c = new CardBuilder(scene, 75);
  const cell = Math.min(TEXT_W / 7, c.tap(DESK_CELL));
  const played = new Map(d.days.map((x) => [x.date, x]));
  const arrow = c.tap(44);
  c.block(arrow, (cy) => [
    inkButton(scene, -TEXT_W / 2 + 24, cy, '‹', () => a.month(-1), { width: Math.max(48, arrow), height: arrow, size: 30 }),
    inkText(scene, 0, cy, monthTitle(d.year, d.month0), c.size(32)),
    inkButton(scene, TEXT_W / 2 - 24, cy, '›', () => a.month(1), { width: Math.max(48, arrow), height: arrow, size: 30 }),
  ], 4);
  c.block(24, (cy) => WEEKDAYS.map((w, i) => inkText(scene, (i - 3) * cell, cy, w, c.size(18, 'small'), SOFT_INK)), 2);
  for (const week of monthGrid(d.year, d.month0)) {
    c.block(cell - 4, (cy) => week.flatMap((date, i) => (date ? dayCell(scene, c, (i - 3) * cell, cy, cell, date, played.get(date), d, a) : [])), 4);
  }
  c.y += 4;
  c.text(`${d.totalDays} ${d.totalDays === 1 ? 'day' : 'days'} played`, 26, undefined, 2);
  c.text(d.owned ? 'Tap a past day to dive it.' : 'Past days are for the full game.', 19, SOFT_INK, 8, 'small');
  c.buttons([{ label: 'Back', run: a.back }], 48, 24);
  return c;
}

function dayCell(
  scene: Phaser.Scene, c: CardBuilder, x: number, y: number, cell: number, date: string, day: DailyDay | undefined, d: CalendarData, a: CalendarActs,
): Phaser.GameObjects.GameObject[] {
  const g = scene.add.graphics();
  const future = date > d.today;
  // Before the first dive there is nothing: no theme, no tap.
  const none = date < FIRST_DIVE;
  const r = cell * 0.38;
  if (day && !none) {
    if (day.result === 'win' && !day.late) g.fillStyle(BLUE_HEX, 0.78).fillCircle(x, y, r);
    g.lineStyle(day.late ? 2.4 : 2, BLUE_HEX, day.late ? 0.9 : 0.7).strokeCircle(x, y, r);
  }
  if (date === d.today) g.lineStyle(2.4, RED_HEX, 0.9).strokeCircle(x, y, r + 4);
  if (eventOn(date) && !future && !none) g.fillStyle(RED_HEX, 0.85).fillPoints(star(x + r * 0.85, y - r * 0.85, 6.5, 3), true);
  const light = day?.result === 'win' && !day.late;
  const t = inkText(scene, x, y, String(Number(date.slice(8))), c.size(22, 'small'), light ? '#fffaf0' : future || none ? '#b8b2a4' : SOFT_INK);
  const out: Phaser.GameObjects.GameObject[] = [g, t];
  if (!future && !none) {
    const zone = scene.add.zone(x, y, cell, cell).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => (date === d.today || d.owned ? a.play(date) : a.locked()));
    out.push(zone);
  }
  return out;
}

/** A five-pointed star's points (an event day's mark). */
export function star(x: number, y: number, outer: number, inner: number): Phaser.Math.Vector2[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? inner : outer;
    return new Phaser.Math.Vector2(x + Math.cos(a) * k, y + Math.sin(a) * k);
  });
}
