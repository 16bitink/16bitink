import { describe, expect, it } from 'vitest';
import { asideAfter, getsNowhere, IN_PLACE, type Aside } from '../src/logic/aside';

const push = (seconds: number, blocked: boolean, from: Aside = IN_PLACE): Aside => {
  let a = from;
  for (let t = 0; t < seconds; t += 1 / 60) a = asideAfter(a, 1 / 60, blocked);
  return a;
};
describe('a fish that corks a shaft', () => {
  it('stays solid when you only bump into it', () => {
    expect(push(0.4, true).gives).toBe(0);
    expect(push(1, false, push(0.4, true))).toEqual(IN_PLACE);
  });
  it('gives way after a moment of pushing, long enough to pass, and is solid again later', () => {
    const open = push(0.7, true);
    expect(open.gives).toBeGreaterThan(1.5);
    expect(push(3, false, open).gives).toBe(0);
  });
  it('only counts when you steer and get nowhere', () => {
    expect([getsNowhere(6.6, 0.5), getsNowhere(6.6, 5), getsNowhere(0, 0)]).toEqual([true, false, false]);
  });
});
