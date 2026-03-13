import { DEFAULT_SETTINGS, DEFAULT_STORAGE_DATA, STORAGE_KEY } from './constants';
import { normalizeDomain } from './domain';
import type { ExtensionStorageData, RuntimeState, Settings } from './types';

function normalizeRuntimeState(runtime: unknown): RuntimeState {
  if (!runtime || typeof runtime !== 'object') {
    return DEFAULT_STORAGE_DATA.runtime;
  }

  const candidate = runtime as RuntimeState;

  if (!candidate.activeSession) {
    return {
      activeSession: null,
      lastContextCheckAt:
        typeof candidate.lastContextCheckAt === 'number' ? candidate.lastContextCheckAt : null
    };
  }

  return {
    activeSession: {
      domain: candidate.activeSession.domain,
      tabId: candidate.activeSession.tabId,
      windowId: candidate.activeSession.windowId,
      url: candidate.activeSession.url,
      startedAt: candidate.activeSession.startedAt,
      lastSyncedAt: candidate.activeSession.lastSyncedAt
    },
    lastContextCheckAt:
      typeof candidate.lastContextCheckAt === 'number' ? candidate.lastContextCheckAt : null
  };
}

function normalizeSettings(settings: unknown): Settings {
  if (!settings || typeof settings !== 'object') {
    return DEFAULT_SETTINGS;
  }

  const candidate = settings as Partial<Settings>;

  return {
    ignoreBrowserInternalPages:
      typeof candidate.ignoreBrowserInternalPages === 'boolean'
        ? candidate.ignoreBrowserInternalPages
        : DEFAULT_SETTINGS.ignoreBrowserInternalPages,
    trackFileUrls:
      typeof candidate.trackFileUrls === 'boolean' ? candidate.trackFileUrls : DEFAULT_SETTINGS.trackFileUrls
  };
}

function normalizeStorageData(rawData: unknown): ExtensionStorageData {
  if (!rawData || typeof rawData !== 'object') {
    return DEFAULT_STORAGE_DATA;
  }

  const candidate = rawData as Partial<ExtensionStorageData>;
  const excludedDomains = Array.isArray(candidate.excludedDomains)
    ? candidate.excludedDomains
        .map((item) => (typeof item === 'string' ? normalizeDomain(item) : null))
        .filter((item): item is string => Boolean(item))
        .sort((left, right) => left.localeCompare(right))
    : [];

  return {
    statsByDate: candidate.statsByDate && typeof candidate.statsByDate === 'object' ? candidate.statsByDate : {},
    excludedDomains: [...new Set(excludedDomains)],
    settings: normalizeSettings(candidate.settings),
    runtime: normalizeRuntimeState(candidate.runtime)
  };
}

export async function loadStorageData(): Promise<ExtensionStorageData> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return normalizeStorageData(result[STORAGE_KEY]);
}

export async function saveStorageData(storageData: ExtensionStorageData): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEY]: storageData
  });
}

export async function updateStorageData(
  updater: (storageData: ExtensionStorageData) => ExtensionStorageData
): Promise<ExtensionStorageData> {
  const current = await loadStorageData();
  const next = updater(current);
  await saveStorageData(next);
  return next;
}

export async function addExcludedDomain(input: string): Promise<ExtensionStorageData> {
  const domain = normalizeDomain(input);

  if (!domain) {
    throw new Error('Domaine invalide.');
  }

  return updateStorageData((storageData) => {
    if (storageData.excludedDomains.includes(domain)) {
      return storageData;
    }

    return {
      ...storageData,
      excludedDomains: [...storageData.excludedDomains, domain].sort((left, right) => left.localeCompare(right))
    };
  });
}

export async function removeExcludedDomain(domain: string): Promise<ExtensionStorageData> {
  const normalizedDomain = normalizeDomain(domain);

  if (!normalizedDomain) {
    return loadStorageData();
  }

  return updateStorageData((storageData) => ({
    ...storageData,
    excludedDomains: storageData.excludedDomains.filter((entry) => entry !== normalizedDomain)
  }));
}

export async function updateSettings(patch: Partial<Settings>): Promise<ExtensionStorageData> {
  return updateStorageData((storageData) => ({
    ...storageData,
    settings: {
      ...storageData.settings,
      ...patch
    }
  }));
}

export async function resetStatistics(): Promise<ExtensionStorageData> {
  return updateStorageData((storageData) => ({
    ...storageData,
    statsByDate: {},
    runtime: {
      activeSession: null,
      lastContextCheckAt: Date.now()
    }
  }));
}

export async function resetAllData(): Promise<ExtensionStorageData> {
  await saveStorageData(DEFAULT_STORAGE_DATA);
  return DEFAULT_STORAGE_DATA;
}
