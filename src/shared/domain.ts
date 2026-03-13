import type { Settings, TrackableTarget } from './types';

function stripLeadingWww(hostname: string): string {
  return hostname.replace(/^www\./, '');
}

function normalizeHostname(hostname: string): string | null {
  const normalized = stripLeadingWww(hostname.trim().toLowerCase().replace(/\.+$/, ''));
  return normalized.length > 0 ? normalized : null;
}

export function normalizeDomain(input: string): string | null {
  const trimmed = input.trim();

  if (!trimmed) {
    return null;
  }

  try {
    const candidate = trimmed.includes('://') ? trimmed : `https://${trimmed}`;
    const url = new URL(candidate);
    return normalizeHostname(url.hostname);
  } catch {
    return normalizeHostname(trimmed);
  }
}

export function isBrowserInternalUrl(url: URL): boolean {
  return ['edge:', 'chrome:', 'about:', 'chrome-extension:', 'devtools:'].includes(url.protocol);
}

export function shouldIgnoreUrl(rawUrl: string, settings: Settings): boolean {
  try {
    const url = new URL(rawUrl);

    if (isBrowserInternalUrl(url)) {
      return settings.ignoreBrowserInternalPages;
    }

    if (url.protocol === 'file:') {
      return !settings.trackFileUrls;
    }

    return !['http:', 'https:', 'file:'].includes(url.protocol);
  } catch {
    return true;
  }
}

export function normalizeTrackableUrl(
  rawUrl: string | undefined,
  tabId: number | undefined,
  windowId: number | undefined,
  settings: Settings,
  excludedDomains: string[]
): TrackableTarget | null {
  if (typeof tabId !== 'number' || typeof windowId !== 'number' || !rawUrl) {
    return null;
  }

  if (shouldIgnoreUrl(rawUrl, settings)) {
    return null;
  }

  try {
    const url = new URL(rawUrl);
    const domain = url.protocol === 'file:' ? 'local-file' : normalizeHostname(url.hostname);

    if (!domain || excludedDomains.includes(domain)) {
      return null;
    }

    return {
      domain,
      hostname: domain,
      url: rawUrl,
      tabId,
      windowId
    };
  } catch {
    return null;
  }
}
