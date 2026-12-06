import { describe, expect, it } from 'vitest';
import { runBot, CHILDREN } from '../dev/bot';

describe('learner bot (chapters 1-2)', () => {
  const report = runBot({ seeds: 150 });

  it('finishes every job for every simulated child', () => {
    for (const child of CHILDREN) expect(report.unfinished[child], child).toEqual([]);
  });

  it('never shows an item outside the job\'s limits', () => {
    expect(report.outOfLimits).toEqual([]);
  });

  it('keeps each child at 75-92% after warm-up, per job', () => {
    for (const child of CHILDREN) {
      for (const [job, acc] of Object.entries(report.accuracy[child])) {
        expect(acc, `${child} ${job}`).toBeGreaterThanOrEqual(0.75);
        expect(acc, `${child} ${job}`).toBeLessThanOrEqual(0.92);
      }
    }
  });
});
