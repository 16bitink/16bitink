import { EVENTS } from '@16bitink/game-sdk';
import type Phaser from 'phaser';
import type { DailyStart } from '../../daily/client';
import { countdown, longDate, msToMidnight } from '../../daily/dates';
import { clock, fishName, goalLine, paidLine, zoneName, zoneOfLevel } from '../../daily/text';
import { playerOf } from '../../levels/daily';
import { ruleLine } from '../../levels/dailyRules';
import { fullViewSize } from '../hidpi';
import { BLUE_INK, RED_INK } from '../ui';
import { CardBuilder, fishPicture, GOLD_INK, SEA_GREEN, SEA_GREEN_INK, SOFT_INK } from './cardKit';

export interface IntroActs {
  play(): void;
  calendar(): void;
  guide(): void;
  menu(): void;
}

/**
 * Before the dive: the date, the zone (and "chapter N of the full game" on a
 * paid one), the fish, the goal and the rule's line, a challenge's time to
 * beat, then Dive!, Calendar, Fish guide and Map. No tutorial notes.
 */
export function introCard(scene: Phaser.Scene, s: DailyStart, isToday: boolean, a: IntroActs): CardBuilder {
  const { level } = s;
  const daily = level.daily!;
  const zone = zoneOfLevel(level);
  const c = new CardBuilder(scene, 71);
  c.text(`${isToday ? 'Today’s dive' : 'Dive'} · ${longDate(s.date)}`, 22, SEA_GREEN_INK, 2, 'small');
  if (daily.event) c.text(EVENTS[daily.event].name, 34, RED_INK, 0);
  // An event day's dive is often named after it: say it once.
  if (!daily.event || level.name !== EVENTS[daily.event].name) c.text(level.name, daily.event ? 28 : 36, BLUE_INK, 2);
  c.text(`${zoneName(zone)} · ${fishName(playerOf(level), daily.skin)}`, 24, undefined, 2);
  const paid = paidLine(zone);
  if (paid) c.text(paid, 18, GOLD_INK, 4, 'small');
  // A phone on its side has no height to spare: the fish's picture goes, the essentials stay.
  const css = fullViewSize(scene);
  if (!(c.phone && css.width > css.height)) c.block(78, (cy) => fishPicture(scene, playerOf(level), 0, cy, 150, 70), 6);
  c.text(ruleLine(daily.rule), 30, RED_INK, 4);
  c.text(goalLine(level), 21, SOFT_INK, 4);
  if (s.beat !== null) c.text(`A friend’s time to beat: ${clock(s.beat)}`, 24, GOLD_INK, 4);
  if (isToday) {
    // When the next dive opens: something to look forward to, not a deadline.
    const next = c.text('', 18, SOFT_INK, 4, 'small');
    const tick = (): void => {
      if (next.active) next.setText(`New dive in ${countdown(msToMidnight(new Date()))}`);
    };
    tick();
    scene.time.addEvent({ delay: 1000, loop: true, callback: tick });
  }
  c.y += 6;
  c.buttons([{ label: 'Dive!', run: a.play, color: '#fffaf0', fill: SEA_GREEN }], 60, 34, true);
  c.buttons([{ label: 'Calendar', run: a.calendar }, { label: 'Fish guide', run: a.guide }, { label: 'Map', run: a.menu }], 48, 23);
  return c;
}
