import { TOUCH } from '@16bitink/game-sdk';
import { describe, expect, it } from 'vitest';
import { boardLayout, THUMB_STRIP, TOP_STRIP } from '../src/render/layout';
import { BOARD_H, BOARD_W } from '../src/sim/types';
import { Drag, DRAG, dragTo, isTap, STICK, stickDir, trail } from '../src/ui/dragPad';

function clock(): { now: () => number; at: (t: number) => void } {
  let t = 0;
  return { now: () => t, at: (v) => { t = v; } };
}

describe('finger drag', () => {
  it('reports exactly how far the finger moved, however it moved', () => {
    const d = new Drag(clock().now);
    d.down('a', 100);
    d.move('a', 103);
    expect(d.takeDx()).toBe(3);
    d.move('a', 160);
    d.move('a', 150);
    expect(d.takeDx()).toBe(47);
    expect(d.takeDx()).toBe(0);
  });

  it('moves the raft in proportion to the finger: no dead zone, no jump in speed', () => {
    const perCss = 1 / 0.72; // a 390 px wide phone: 540 board px in 390 css px
    const tiny = dragTo(270, 2, perCss) - 270;
    const small = dragTo(270, 10, perCss) - 270;
    const big = dragTo(270, 100, perCss) - 270;
    expect(tiny).toBeGreaterThan(0);
    expect(small / tiny).toBeCloseTo(5);
    expect(big / small).toBeCloseTo(10);
    expect(dragTo(270, -10, perCss) - 270).toBeCloseTo(-small);
    // On screen the raft goes DRAG.gain times as far as the thumb.
    expect(small / perCss).toBeCloseTo(10 * DRAG.gain);
  });

  it('lets one thumb swipe cross a phone board', () => {
    const l = boardLayout(390, 763, THUMB_STRIP);
    const swipe = (BOARD_W * l.scale) / DRAG.gain;
    expect(swipe).toBeLessThan(l.w * 0.75);
  });

  it('follows only the finger that came down last', () => {
    const d = new Drag(clock().now);
    d.down('a', 100);
    d.down('b', 300);
    d.move('a', 150);
    expect(d.takeDx()).toBe(0);
    d.move('b', 290);
    expect(d.takeDx()).toBe(-10);
  });

  it('counts a short, still touch as a tap (a throw) and a slide as no tap', () => {
    const c = clock();
    const d = new Drag(c.now);
    d.down('a', 100);
    c.at(120);
    d.up('a');
    expect(d.takeTap()).toBe(true);
    expect(d.takeTap()).toBe(false);
    d.down('a', 100);
    d.move('a', 140);
    c.at(200);
    d.up('a');
    expect(d.takeTap()).toBe(false);
    expect(isTap(120, 4)).toBe(true);
    expect(isTap(600, 2)).toBe(false);
  });

  it('forgets everything on release (pause)', () => {
    const d = new Drag(clock().now);
    d.down('a', 100);
    d.move('a', 130);
    d.release();
    expect(d.held).toBe(false);
    expect(d.takeDx()).toBe(0);
    d.move('a', 200);
    expect(d.takeDx()).toBe(0);
  });

  it('draws a rail a thumb fits in', () => {
    expect(DRAG.rail).toBeGreaterThanOrEqual(TOUCH.comfy);
    expect(THUMB_STRIP).toBeGreaterThanOrEqual(DRAG.rail + TOUCH.gap * 2);
  });
});

describe('the strip as a one-speed stick', () => {
  it('steers as soon as the thumb leaves the tiny dead zone, and only gives a direction', () => {
    expect(stickDir(100, 100 + STICK.dead)).toBe(0);
    expect(stickDir(100, 100 + STICK.dead + 1)).toBe(1);
    expect(stickDir(100, 100 + 80)).toBe(1);
    expect(stickDir(100, 100 - STICK.dead - 1)).toBe(-1);
    expect(STICK.dead).toBeLessThanOrEqual(8);
  });

  it('keeps steering while the thumb is held still off the middle', () => {
    const d = new Drag(clock().now);
    d.down('pad', 100, true);
    expect(d.dir()).toBe(0);
    d.move('pad', 110);
    expect(d.dir()).toBe(1);
    expect(d.dir()).toBe(1);
    expect(d.takeDx()).toBe(0);
    d.up('pad');
    expect(d.dir()).toBe(0);
  });

  it('turns back after a short move, however far the thumb was pushed', () => {
    const d = new Drag(clock().now);
    d.down('pad', 100, true);
    d.move('pad', 260);
    expect(d.dir()).toBe(1);
    d.move('pad', 260 - STICK.follow);
    expect(d.dir()).toBe(0);
    d.move('pad', 260 - STICK.follow - STICK.dead - 1);
    expect(d.dir()).toBe(-1);
    expect(trail(100, 260)).toBe(260 - STICK.follow);
  });

  it('moves the raft faster than the fastest stone, slower than the keys', () => {
    expect(STICK.speed).toBeGreaterThan(640);
    expect(STICK.speed).toBeLessThan(900);
  });

  it('a still tap on the strip throws, and the board still drags', () => {
    const c = clock();
    const d = new Drag(c.now);
    d.down('pad', 100, true);
    c.at(100);
    d.up('pad');
    expect(d.takeTap()).toBe(true);
    d.down('board', 100);
    d.move('board', 130);
    expect(d.dir()).toBe(0);
    expect(d.takeDx()).toBe(30);
  });

  it('stops on release (pause)', () => {
    const d = new Drag(clock().now);
    d.down('pad', 100, true);
    d.move('pad', 140);
    d.release();
    expect(d.dir()).toBe(0);
  });
});

describe('board layout with the drag strip', () => {
  it('keeps a strip under the board for the thumb on a phone held upright', () => {
    const l = boardLayout(390, 763, THUMB_STRIP);
    expect(l.mode).toBe('top');
    expect(l.y).toBeGreaterThanOrEqual(TOP_STRIP);
    expect(l.pad).not.toBeNull();
    expect(l.pad!.y).toBeCloseTo(l.y + l.h);
    expect(l.pad!.h).toBeGreaterThanOrEqual(THUMB_STRIP);
    expect(l.pad!.y + l.pad!.h).toBeCloseTo(763);
    expect(l.h).toBeCloseTo((l.w / BOARD_W) * BOARD_H);
  });

  it('gives the board as much room as before without touch (mouse, keys)', () => {
    const l = boardLayout(390, 844);
    expect(l.pad).toBeNull();
    expect(l.w).toBeCloseTo(390);
  });

  it('puts the strip low in the right band of a wide screen', () => {
    const l = boardLayout(844, 390, THUMB_STRIP);
    expect(l.mode).toBe('side');
    expect(l.pad!.x).toBeCloseTo(l.x + l.w);
    expect(l.pad!.y + l.pad!.h).toBeCloseTo(390);
    expect(l.pad!.h).toBeGreaterThanOrEqual(THUMB_STRIP);
  });
});
