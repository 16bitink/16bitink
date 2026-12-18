import type { DailyStanding } from '@16bitink/game-sdk';
import Phaser from 'phaser';
import { DailyClient, type DailyOutcome, type DailyStart } from '../daily/client';
import { countdown, longDate, msUntil, FIRST_DIVE } from '../daily/dates';
import { clock } from '../daily/text';
import { getHost, getSound, trackOffer } from '../host';
import { ClipPanel } from '../clips/panel';
import type { ClipJob } from '../clips/types';
import { calendarCard } from './daily/calendarCard';
import { CardBuilder, SOFT_INK } from './daily/cardKit';
import { endCard } from './daily/endCard';
import { introCard } from './daily/introCard';
import { screenScene, viewSize } from './hidpi';
import { inkText } from './ui';

/** What the daily's screen shows: the card before a dive, the end card, or the calendar. */
export type DailyData =
  | { readonly mode: 'intro'; readonly date: string }
  | { readonly mode: 'end'; readonly start: DailyStart; readonly outcome: DailyOutcome; readonly clip?: ClipJob }
  | { readonly mode: 'calendar'; readonly month?: { readonly year: number; readonly month0: number } };

/** The host's daily as the game uses it, or null where the host has none. */
export function dailyClient(scene: Phaser.Scene): DailyClient | null {
  const daily = getHost(scene).daily;
  return daily ? new DailyClient(daily) : null;
}

/** Each dive's play, recorded once (a resized screen lays the end card out again without recording twice). */
const records = new Map<string, Promise<DailyStanding | null>>();

/** Days played, as last heard from the host this session (the end card counts on from it). */
const TOTAL = 'dailyTotalDays';
const PAPER = 0xf4eddc;
/** The clip's small preview (and its title) at the bottom of a tall screen, CSS px. */
const CLIP_PREVIEW_ROOM = 200;

/**
 * Today's Dive, InkFish's daily: the card before it, the end card (over the
 * stilled sea) and the calendar. Everything goes through host.daily (see
 * DailyClient); a daily never touches the campaign's progress. Species met
 * still tick the Fish guide (the Game scene's sightings).
 */
export class DailyScene extends Phaser.Scene {
  private client!: DailyClient;
  private card: Phaser.GameObjects.Container | null = null;
  /** The level's clip shows beside the end card. */
  private clipShown = false;

  constructor() {
    super('Daily');
  }

  create(data: DailyData): void {
    screenScene(this);
    this.card = null;
    this.clipShown = false;
    const client = dailyClient(this);
    if (!client) {
      this.scene.start('Menu');
      return;
    }
    this.client = client;
    const behind = this.scene.isPaused('Game');
    const view = viewSize(this);
    if (!behind) getSound(this)?.music('menu');
    if (!behind) this.cameras.main.setBackgroundColor('#f4eddc');
    this.add.rectangle(-200, -200, view.width + 400, view.height + 400, PAPER, behind ? 0.72 : 1).setOrigin(0).setInteractive();
    this.input.keyboard?.on('keydown-ESC', () => this.menu());
    if (data.mode === 'intro') void this.intro(data.date);
    else if (data.mode === 'end') void this.end(data.start, data.outcome, data.clip);
    else void this.calendar(data.month);
    const relayout = (): void => {
      // The clip is being made once: a laid-out-again end card shows it without it.
      this.scene.restart(data.mode === 'end' ? { ...data, clip: undefined } : data);
    };
    this.scale.once('resize', relayout);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off('resize', relayout));
  }

  private show(c: CardBuilder): void {
    this.card?.destroy();
    this.card = c.finish(this.cardView());
    getSound(this)?.play('click');
  }

  /**
   * The room the card has: the screen less the clip's panel when it shows
   * (clips/panel.ts: on the right of a wide screen, a 150 px preview at the
   * bottom left of a tall one), so the card never sits under the video.
   */
  private cardView(): { width: number; height: number } {
    const view = viewSize(this);
    if (!this.clipShown) return view;
    if (view.width / view.height > 5 / 4) {
      const panel = (Math.min(view.height * 0.62, 560) * 9) / 16 + Math.max(16, view.width * 0.04) + 20;
      return { width: view.width - panel, height: view.height };
    }
    return { width: view.width, height: view.height - CLIP_PREVIEW_ROOM };
  }

  private wait(text: string): Phaser.GameObjects.Text {
    const view = viewSize(this);
    return inkText(this, view.width / 2, view.height / 2, text, 30, SOFT_INK).setAlign('center');
  }

  /** The card before a dive (or when the first one opens, or why it isn't here). */
  private async intro(date: string): Promise<void> {
    if (date < FIRST_DIVE) {
      this.show(this.soonCard());
      return;
    }
    const note = this.wait('Filling the inkwell…');
    try {
      const start = await this.client.start(date);
      if (!this.scene.isActive()) return;
      note.destroy();
      this.show(introCard(this, start, date === this.client.today(), {
        play: () => this.dive(start),
        calendar: () => this.go({ mode: 'calendar' }),
        guide: () => this.leave('Guide', { chapter: start.level.chapter }),
        menu: () => this.menu(),
      }));
    } catch (err) {
      console.error(`[inkfish] could not load the daily for ${date}`, err);
      if (!this.scene.isActive()) return;
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
      note.setText(offline ? 'No connection: today’s dive needs one to start.\nTap to try again.' : 'Today’s dive is still on its way.\nTap to try again.');
      note.setInteractive({ useHandCursor: true }).once('pointerup', () => this.go({ mode: 'intro', date }));
    }
  }

  /** Before the first dive: when it starts, counting down. Something to look forward to. */
  private soonCard(): CardBuilder {
    const c = new CardBuilder(this, 71);
    c.text('The daily dives begin soon', 32, undefined, 8);
    c.text('The first dive starts', 22, SOFT_INK, 0);
    c.text(longDate(FIRST_DIVE), 26, undefined, 4);
    const clockText = c.text('', 28, undefined, 4);
    const tick = (): void => {
      if (clockText.active) clockText.setText(`in ${countdown(msUntil(FIRST_DIVE, new Date()))}`);
    };
    tick();
    this.time.addEvent({ delay: 1000, loop: true, callback: tick });
    c.text('A new zone, fish and rule every day.', 20, SOFT_INK, 4, 'small');
    c.y += 6;
    c.buttons([{ label: 'Map', run: () => this.menu() }], 52, 26);
    return c;
  }

  /** The end card: shown at once, then the standing and days played as the host answers. */
  private async end(start: DailyStart, outcome: DailyOutcome, clip: ClipJob | undefined): Promise<void> {
    const host = getHost(this);
    const before = (this.registry.get(TOTAL) as number | undefined) ?? 0;
    this.showClip(clip);
    const card = endCard(this, {
      start, outcome, isToday: start.date === this.client.today(), owned: host.unlocked, canBuy: host.canBuy !== false, price: host.price ?? null,
      canShare: typeof navigator !== 'undefined' && typeof navigator.share === 'function', totalDays: before,
    }, {
      share: () => void this.share(start.date, outcome.seconds, (s) => card.note(s)),
      again: () => this.dive(start),
      calendar: () => this.go({ mode: 'calendar' }),
      menu: () => this.menu(),
      buy: () => host.onBuy('daily_end'),
    });
    this.show(card.card);
    if (card.offers) trackOffer(this, 'daily_end');
    const key = `${start.date}:${outcome.seconds}:${outcome.won}`;
    const pending = records.get(key) ?? this.client.record(start.date, outcome);
    records.set(key, pending);
    const standing = await pending;
    if (!this.scene.isActive()) return;
    card.standing(standing);
    const total = await this.client.totalDays(before);
    if (!this.scene.isActive()) return;
    this.registry.set(TOTAL, total);
    card.days(total, before);
  }

  private async share(date: string, seconds: number, note: (s: string) => void): Promise<void> {
    const url = this.client.challengeLink(date, seconds);
    const text = `I grew to full size in today’s InkFish dive in ${clock(seconds)}. Can you beat it?`;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: 'InkFish: Today’s Dive', text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      note('Link copied. Send it to a friend!');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      note(url);
    }
  }

  private async calendar(month?: { readonly year: number; readonly month0: number }): Promise<void> {
    const host = getHost(this);
    const today = this.client.today();
    const m = month ?? { year: Number(today.slice(0, 4)), month0: Number(today.slice(5, 7)) - 1 };
    const note = this.wait('Opening the calendar…');
    const [days, total] = await Promise.all([this.client.history(), this.client.totalDays((this.registry.get(TOTAL) as number | undefined) ?? 0)]);
    if (!this.scene.isActive()) return;
    note.destroy();
    this.registry.set(TOTAL, total);
    this.show(calendarCard(this, { today, ...m, days, totalDays: total, owned: host.unlocked }, {
      play: (date) => this.go({ mode: 'intro', date }),
      locked: () => {
        if (host.canBuy === false) return;
        trackOffer(this, 'locked');
        host.onBuy('locked');
      },
      month: (delta) => {
        const d = new Date(m.year, m.month0 + delta, 1);
        this.go({ mode: 'calendar', month: { year: d.getFullYear(), month0: d.getMonth() } });
      },
      back: () => this.menu(),
    }));
  }

  /** The level's clip beside the end card (an HTML overlay: it's a video), gone with this screen. */
  private showClip(job: ClipJob | undefined): void {
    const parent = this.game.canvas.parentElement;
    if (!job || !parent) {
      job?.cancel();
      return;
    }
    const panel = new ClipPanel(parent, job);
    this.clipShown = true;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => panel.destroy());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => panel.destroy());
  }

  private dive(start: DailyStart): void {
    this.leave('Game', { daily: start });
  }

  /** Another of the daily's screens (the held sea goes). */
  private go(data: DailyData): void {
    this.scene.stop('Game');
    this.scene.stop('Hud');
    this.scene.restart(data);
  }

  private leave(key: string, data?: object): void {
    this.scene.stop('Game');
    this.scene.stop('Hud');
    this.scene.start(key, data);
  }

  private menu(): void {
    this.leave('Menu');
  }
}
