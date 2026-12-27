import { describe, expect, it } from 'vitest';
import { ribbon } from '../src/engine/glow';

describe('a jellyfish ribbon', () => {
  const at = ribbon(0.24, 1.7).attributes.position!;
  const widthAt = (y: number): number => {
    const xs = Array.from({ length: at.count }, (_, i) => i).filter((i) => Math.abs(at.getY(i) - y) < 1e-4).map((i) => at.getX(i));
    return Math.max(...xs) - Math.min(...xs);
  };
  it('hangs at full width from the bell', () => expect(widthAt(0)).toBeCloseTo(0.24));
  it('ends in a point, never cut off square', () => expect(widthAt(-1.7)).toBeCloseTo(0));
});
