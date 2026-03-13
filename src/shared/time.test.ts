import { describe, expect, it } from 'vitest';
import { formatDuration, splitDurationByDate } from './time';

describe('time helpers', () => {
  it('formate une duree humaine', () => {
    expect(formatDuration(3_900_000)).toBe('1 h 05 min');
  });

  it('decoupe une duree qui traverse minuit', () => {
    const slices = splitDurationByDate(
      new Date(2026, 2, 13, 23, 59, 0).getTime(),
      new Date(2026, 2, 14, 0, 1, 0).getTime()
    );

    expect(slices).toHaveLength(2);
    expect(slices[0]?.durationMs).toBe(60_000);
    expect(slices[1]?.durationMs).toBe(60_000);
  });
});
