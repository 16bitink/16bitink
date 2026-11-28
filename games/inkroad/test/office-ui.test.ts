import { describe, expect, it } from 'vitest';
import { reviewCard } from '../src/ui/cards/review';
import { yearEndCard } from '../src/ui/cards/yearEnd';
import { officeHasContent, officeSections } from '../src/ui/officeParts';
import type { UiEnv } from '../src/ui/types';
import { cityAtYear, runDay } from './city-helpers';

const CONTROLS = /data-act="(price|pol|commission|float|vote|tollmax)"/;
const envOf = (city: ReturnType<typeof cityAtYear>): UiEnv => ({ city, phone: false, card: null }) as unknown as UiEnv;

describe('the night review only reports', () => {
  it('has no price, policy, commission or float control, but a way to the Office', () => {
    const v = cityAtYear(4);
    runDay(v);
    const html = reviewCard(envOf(v));
    expect(html).not.toMatch(CONTROLS);
    expect(html).toContain('data-act="next"');
    expect(html).toContain('data-act="office"');
  });
  it('says once where the controls went, and not in year 1', () => {
    const v = cityAtYear(4);
    runDay(v);
    expect(reviewCard(envOf(v), 0, true)).toContain('in the Office');
    expect(reviewCard(envOf(v), 0, false)).not.toContain('in the Office');
    const first = cityAtYear(1);
    runDay(first);
    expect(officeHasContent(envOf(first))).toBe(false);
    expect(reviewCard(envOf(first), 0, true)).not.toContain('in the Office');
  });
  it('the year review keeps the verdict and the technology, and floats a company in the Office', () => {
    const v = cityAtYear(4);
    runDay(v);
    const html = yearEndCard(envOf(v), false);
    expect(html).not.toMatch(CONTROLS);
    expect(html).toContain('plates');
  });
});

describe('the Office', () => {
  it('holds prices, policies and commissions during the day', () => {
    const v = cityAtYear(4);
    v.apply({ t: 'next' });
    expect(v.phase).toBe('day');
    const all = officeSections(envOf(v)).map((s) => s.html).join('');
    expect(all).toContain('data-act="price"');
    expect(all).toContain('data-act="pol"');
    expect(all).toContain('data-act="commission"');
  });
  it('tells a price that moved to wait for the payday', () => {
    const v = cityAtYear(2);
    v.apply({ t: 'next' });
    const before = officeSections(envOf(v))[0]!.html;
    expect(before).toContain('one step a month');
    v.apply({ t: 'prices', prices: { park: v.prices.park + v.priceLimits.park.step } });
    expect(officeSections(envOf(v))[0]!.html).toContain('after the payday: Parking, off-peak');
  });
});
