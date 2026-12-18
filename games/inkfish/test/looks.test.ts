import { describe, expect, it } from 'vitest';
import { DEMO_CHAPTER } from '../src/levels/demo';
import { DRAWN_SKINS, skinOf } from '../src/levels/daily';
import { lookOf, NO_LOOK } from '../src/levels/dailyLook';
import { ALL_FOOD_IDS, FOOD_IDS, FOODS, TREAT_IDS } from '../src/levels/foodFalls';
import { EVENT_FISH } from '../src/levels/dailyRules';
import type { LevelDef } from '../src/levels/types';
import { ANATOMY } from '../src/art/fish/registry';
import { coverFrame, COVER_DAYS, visitorDrawn, VISITOR_GUIDE, VISITORS } from '../src/guide/visitors';
import { guideName } from '../src/guide';
import { coverStyle } from '../src/guide/cover';

const campaign = DEMO_CHAPTER.levels[1]!;
const daily = (over: Partial<NonNullable<LevelDef['daily']>>, chapter = campaign.chapter): LevelDef => ({
  ...campaign, chapter, daily: { date: '2026-12-24', player: 'inkling', rule: 'plenty', season: 'winter', number: 10, ...over },
});

describe('winter sky and event looks', () => {
  it('never touches a campaign level', () => {
    expect(lookOf(campaign)).toEqual(NO_LOOK);
  });
  it('turns the winter sky on for a sunlit winter daily only', () => {
    expect(lookOf(daily({})).winterSky).toBe(true);
    expect(lookOf(daily({ season: 'summer' })).winterSky).toBe(false);
    expect(lookOf(daily({}, 7)).winterSky).toBe(false);
  });
  it('gives each event its look', () => {
    expect(lookOf(daily({ event: 'christmasEve' })).fairyLights).toBe(true);
    expect(lookOf(daily({ event: 'christmas' })).fairyLights).toBe(true);
    expect(lookOf(daily({ event: 'boxingDay' })).presents).toBe(true);
    expect(lookOf(daily({ event: 'boxingDay' })).fairyLights).toBe(false);
    expect(lookOf(daily({ event: 'newYearsEve' })).fireworks).toBe(true);
    expect(lookOf(daily({ event: 'newYear' })).fireworks).toBe(true);
    expect(lookOf(daily({})).fireworks).toBe(false);
  });
  it('keeps the lights and fireworks out of the deep, where there is no sky', () => {
    expect(lookOf(daily({ event: 'newYearsEve' }, 8)).fireworks).toBe(false);
  });
});

describe('treats and skins', () => {
  it('has a lore line and scavenger for every treat, and keeps them out of the zones', () => {
    for (const id of TREAT_IDS) {
      expect(FOODS[id].lore.length).toBeGreaterThan(10);
      expect(FOOD_IDS).not.toContain(id);
      expect(ALL_FOOD_IDS).toContain(id);
    }
    expect(FOODS.cookie.lore).toContain('Christmas cookies');
  });
  it('draws the Christmas wrasse as a recolour of the wrasse', () => {
    expect(DRAWN_SKINS).toContain('xmaswrasse');
    expect(ANATOMY.xmaswrasse).toBeDefined();
    expect(ANATOMY.xmaswrasse.hl).toBe(ANATOMY.wrasse.hl);
    expect(ANATOMY.xmaswrasse.wash).not.toBe(ANATOMY.wrasse.wash);
    expect(skinOf(daily({ skin: 'xmaswrasse' }))).toBe('xmaswrasse');
  });
  it('only lists a skin as drawn when it has an anatomy', () => {
    for (const skin of DRAWN_SKINS) expect(ANATOMY[skin]).toBeDefined();
  });
});

describe('the Fish guide’s visitors and covers', () => {
  it('lists every event fish once, and a card for each drawn one', () => {
    expect(VISITORS.map((v) => v.fish).sort()).toEqual([...EVENT_FISH].sort());
    for (const v of VISITORS) expect(visitorDrawn(v.fish)).toBe(v.fish in VISITOR_GUIDE);
    expect(guideName('xmaswrasse')).toBe('Christmas wrasse');
  });
  it('gives the guide a new cover frame at each day milestone', () => {
    expect(COVER_DAYS).toEqual([3, 7, 14, 30, 50, 100]);
    expect([0, 2, 3, 6, 7, 14, 29, 30, 50, 99, 100, 400].map(coverFrame)).toEqual([0, 0, 1, 1, 2, 3, 3, 4, 5, 5, 6, 6]);
    expect(coverFrame(Number.NaN)).toBe(0);
    for (let f = 1; f <= 6; f++) expect(coverStyle(f)).not.toBeNull();
    expect(coverStyle(0)).toBeNull();
  });
});
