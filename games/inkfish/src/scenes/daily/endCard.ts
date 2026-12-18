import type { DailyStanding } from '@16bitink/game-sdk';
import type Phaser from 'phaser';
import type { DailyOutcome, DailyStart } from '../../daily/client';
import { longDate, msToMidnight } from '../../daily/dates';
import {
  challengeLine, clock, daysLine, eventTeaser, fishName, hoursLeft, paidLine, standingLine, zoneName, zoneOfLevel,
} from '../../daily/text';
import { playerOf } from '../../levels/daily';
import { ruleLine } from '../../levels/dailyRules';
import { deathText } from '../../logic/deaths';
import { foodBank } from '../foodBank';
import { BLUE_INK, inkText, RED_INK } from '../ui';
import { CardBuilder, fishPicture, fishSilhouette, GOLD_INK, panel, SEA_GREEN, SOFT_INK, TEXT_W } from './cardKit';

export interface EndData {
  readonly start: DailyStart;
  readonly outcome: DailyOutcome;
  readonly isToday: boolean;
  /** The full game is owned: no unlock offer. */
  readonly owned: boolean;
  /** The full game can be bought here (host.canBuy): no offer at all where it can't. */
  readonly canBuy: boolean;
  readonly price: string | null;
  readonly canShare: boolean;
  readonly totalDays: number;
}

export interface EndActs {
  share(): void;
  again(): void;
  calendar(): void;
  menu(): void;
  /** The paid zone's Unlock button (offer place `daily_end`). */
  buy(): void;
}

/** The parts of the end card filled in once the host answers. */
export interface EndCard {
  readonly card: CardBuilder;
  /** Whether the card shows the full-game offer (for the offer_view stat). */
  readonly offers: boolean;
  standing(s: DailyStanding | null): void;
  days(n: number, before: number): void;
  note(s: string): void;
}

/** The food bank is laid out for the wide win card: drawn smaller here. */
const BANK_SCALE = 0.72;

/**
 * After the dive, won or lost (docs/inkfish-daily.md, "End card"): the
 * result and time, the standing among the day's divers, a challenge link,
 * days played, the food bank, tomorrow's dive teased, and on a paid zone a
 * word that it's a chapter of the full game with an Unlock button. It never
 * touches campaign progress.
 */
export function endCard(scene: Phaser.Scene, d: EndData, a: EndActs): EndCard {
  const { level } = d.start;
  const o = d.outcome;
  const zone = zoneOfLevel(level);
  const c = new CardBuilder(scene, 73);
  c.text(`${level.name} · ${longDate(d.start.date)}${d.isToday ? '' : ' (played late)'}`, 20, SOFT_INK, 2, 'small');
  c.block(70, (cy) => {
    const fish = fishPicture(scene, playerOf(level), 0, cy, 130, 62);
    return o.won ? fish : fish.setTint(0xb3ab9c).setFlipY(true);
  }, 2);
  const title = o.won ? `Grown in ${clock(o.seconds)}` : deathText(o.death ?? { cause: 'eaten' }).title;
  c.text(title, 40, o.won ? BLUE_INK : RED_INK, 2);
  if (!o.won && o.death) c.text(deathText(o.death).line, 19, SOFT_INK, 2, 'small');
  const beat = challengeLine(d.start.beat, o.won, o.seconds);
  if (beat) c.text(beat, 24, GOLD_INK, 4);
  const standing = c.text(standingLine(undefined, o.won, d.isToday), 21, SOFT_INK, 4);
  if (o.won) c.buttons([{ label: d.canShare ? 'Challenge a friend' : 'Copy challenge link', run: a.share, color: BLUE_INK }], 50, 24);
  const note = c.text('', 17, SOFT_INK, 2, 'small');
  const days = c.text(daysLine(d.totalDays, d.totalDays), 23, undefined, 8);
  const bank = foodBank(scene, o.meals, 0);
  if (bank.length) c.block(130 * BANK_SCALE, (cy) => scene.add.container(0, cy + 4 * BANK_SCALE, [...bank]).setScale(BANK_SCALE), 8);
  if (d.isToday) teaser(scene, c, d);
  const soon = eventTeaser(d.start.date);
  if (soon) c.text(soon, 21, RED_INK, 6);
  const paid = paidLine(zone);
  const offers = paid !== null && !d.owned && d.canBuy;
  if (offers) {
    c.text(paid, 20, GOLD_INK, 4);
    c.buttons([{ label: d.price ? `Unlock the full ocean · ${d.price}` : 'Unlock the full ocean', run: a.buy, color: RED_INK }], 50, 23);
  }
  c.buttons([{ label: o.won ? 'Dive again' : 'Try again', run: a.again, color: '#fffaf0', fill: SEA_GREEN }, { label: 'Calendar', run: a.calendar }, { label: 'Map', run: a.menu }], 50, 24, true);
  return {
    card: c,
    offers,
    standing: (s) => standing.setText(standingLine(s, o.won, d.isToday)),
    days: (n, before) => days.setText(daysLine(n, before)),
    note: (s) => note.setText(s),
  };
}

/** Tomorrow's dive, teased: its fish as a silhouette, its zone and rule, and the time until it opens. */
function teaser(scene: Phaser.Scene, c: CardBuilder, d: EndData): void {
  const t = d.start.level.daily?.tomorrow;
  const head = c.size(19);
  const h = Math.max(100, head * 4.6);
  c.block(h, (cy) => {
    const parts: Phaser.GameObjects.GameObject[] = [panel(scene, cy, TEXT_W + 16, h)];
    const textX = t ? -TEXT_W / 2 + 104 : 0;
    if (t) parts.push(fishSilhouette(scene, t.player, -TEXT_W / 2 + 48, cy, 84, 54));
    const top = t ? `Tomorrow: ${zoneName(t.zone)}, ${fishName(t.player, t.skin)}\n${ruleLine(t.rule)}` : 'A new dive every day';
    const line = inkText(scene, textX, cy - head * 0.7, top, head).setOrigin(t ? 0 : 0.5, 0.5).setWordWrapWidth(TEXT_W - (t ? 110 : 20));
    const clockText = inkText(scene, textX, cy + head * 1.5, '', head, SOFT_INK).setOrigin(t ? 0 : 0.5, 0.5);
    const tick = (): void => {
      if (clockText.active) clockText.setText(`New dive in ${hoursLeft(msToMidnight(new Date()))}`);
    };
    tick();
    scene.time.addEvent({ delay: 15_000, loop: true, callback: tick });
    parts.push(line, clockText);
    return parts;
  }, 10);
}
