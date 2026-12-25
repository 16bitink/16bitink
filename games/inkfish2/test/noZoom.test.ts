import { describe, expect, it } from 'vitest';
import { blockPinchZoom } from '../src/ui/noZoom';

const refused = (type: string, extra: object = {}): boolean => {
  const page = new EventTarget();
  blockPinchZoom(page);
  return !page.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), extra));
};

describe('two-finger zoom', () => {
  it('is refused in Safari', () => {
    expect(refused('gesturestart')).toBe(true);
    expect(refused('gesturechange')).toBe(true);
  });
  it('is refused for two fingers, while one still scrolls', () => {
    expect(refused('touchmove', { touches: [{}, {}] })).toBe(true);
    expect(refused('touchmove', { touches: [{}] })).toBe(false);
  });
  it('is refused on a trackpad, while the plain wheel still scrolls', () => {
    expect(refused('wheel', { ctrlKey: true })).toBe(true);
    expect(refused('wheel', { ctrlKey: false })).toBe(false);
  });
});
