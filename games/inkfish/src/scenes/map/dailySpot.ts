import { isPhone, TEXT_MIN } from '@16bitink/game-sdk';

/**
 * Where the map's Today's Dive page goes, and how big (docs/inkfish-daily.md,
 * "Where the button sits"), in the map's fixed-UI CSS px. Pure, so the
 * phone minimums are tested (test/dailySpot.test.ts).
 */

/** The page on a laptop, units (times the map's UI scale). */
export const DAILY_PAGE = { w: 84, h: 96 } as const;
/** A phone's page is at least this wide, CSS px (a thumb's easy target). */
export const PHONE_PAGE_MIN = 64;
/** Its label, units on a laptop; on a phone at least a caption's minimum (Caveat: 2 px more). */
const LABEL = 20;
const HAND_EXTRA = 2;
/** The label's line, as a share of its font size. */
const LABEL_LINE = 1.5;
/** The paper backing's margin round the page and label, and its shadow's drop, CSS px. */
export const BACKING_PAD = 8;
export const SHADOW_DROP = 4;
/**
 * How far the corner mark reaches above the page, as a share of its height:
 * the played check's circle (0.14 h) grown by the idle pulse (1.08).
 */
const MARK_REACH = 0.2;
/** Space kept clear between the page and every fixed map control, CSS px. */
export const CLEAR = 12;
/** MenuScene's guideBottom is the caption's middle plus 9 units; its letters reach about 4 units lower, plus 1 for luck. */
const CAPTION_TAIL = 5;
/** On a phone on its side, the page sits between this height and the offer. */
const SIDE_TOP = 120;
/** On an upright phone, the page's centre, under the stacked top buttons. */
const UPRIGHT_Y = 200;

export interface MapUi {
  /** The screen, CSS px. */
  readonly width: number;
  readonly height: number;
  /** The map's UI scale (MenuScene.menuScale). */
  readonly s: number;
  /** Portrait: the top buttons are stacked. */
  readonly narrow: boolean;
  /** The right rail's centre x (the exit button's column), and the bottom of the Fish guide's progress caption. */
  readonly railX: number;
  readonly guideBottom: number;
  /** The offer button's top, or null when there's no offer (owners). */
  readonly offerTop: number | null;
}

export interface DailySpot {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly label: number;
}

export interface Box {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

/** "Today's dive" in Caveat with its padding, wide as this many times its font size (a little over). */
const LABEL_EMS = 5.4;

/** The paper backing under the page and label, CSS px; its top is BACKING_PAD over the page's. */
export function backingSize(p: Pick<DailySpot, 'w' | 'h' | 'label'>): { readonly w: number; readonly h: number } {
  return { w: Math.max(p.w, p.label * LABEL_EMS) + BACKING_PAD * 2, h: p.h + p.label * LABEL_LINE + BACKING_PAD * 2 };
}

/** Everything the button draws (backing, shadow, the corner mark mid-pulse), CSS px. */
export function dailyBox(p: DailySpot): Box {
  const back = backingSize(p);
  const above = Math.max(BACKING_PAD, p.h * MARK_REACH);
  return {
    x0: p.x - back.w / 2,
    y0: p.y - p.h / 2 - above,
    x1: p.x + back.w / 2 + SHADOW_DROP,
    y1: p.y - p.h / 2 - BACKING_PAD + back.h + SHADOW_DROP,
  };
}

export function dailySpot(ui: MapUi): DailySpot {
  const phone = isPhone(ui);
  const w = phone ? Math.max(PHONE_PAGE_MIN, DAILY_PAGE.w * ui.s) : DAILY_PAGE.w * ui.s;
  const h = (w * DAILY_PAGE.h) / DAILY_PAGE.w;
  const label = phone ? Math.max(LABEL * ui.s, TEXT_MIN.small + HAND_EXTRA) : LABEL * ui.s;
  // The box's reach above the page's centre, and below it.
  const up = h / 2 + Math.max(BACKING_PAD, h * MARK_REACH);
  const down = h / 2 + label * LABEL_LINE + BACKING_PAD + SHADOW_DROP;
  // The lowest fixed control above the page: the Fish guide's caption (under the exit button too).
  const fixed = ui.guideBottom + CAPTION_TAIL * ui.s + CLEAR;
  const at = (y: number): DailySpot => ({ x: ui.railX, y, w, h, label });
  if (ui.narrow) return at(Math.max(UPRIGHT_Y, fixed + up));
  if (phone) {
    const top = Math.max(SIDE_TOP, fixed);
    const bottom = (ui.offerTop ?? ui.height - 24) - CLEAR;
    return at(top + up + Math.max(0, (bottom - top - up - down) / 2));
  }
  return at(fixed + up);
}
