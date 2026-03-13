import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from './constants';
import { normalizeDomain, normalizeTrackableUrl, shouldIgnoreUrl } from './domain';

describe('domain helpers', () => {
  it('normalise le prefixe www', () => {
    expect(normalizeDomain('www.youtube.com')).toBe('youtube.com');
  });

  it('ignore les urls internes', () => {
    expect(shouldIgnoreUrl('edge://newtab/', DEFAULT_SETTINGS)).toBe(true);
  });

  it('ignore les domaines exclus', () => {
    const trackable = normalizeTrackableUrl(
      'https://www.youtube.com/watch?v=123',
      1,
      1,
      DEFAULT_SETTINGS,
      ['youtube.com']
    );

    expect(trackable).toBeNull();
  });
});
