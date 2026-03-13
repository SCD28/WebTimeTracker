import type { ExtensionStorageData, Settings } from './types';

export const STORAGE_KEY = 'webTimeTrackerData';
export const TRACKING_ALARM_NAME = 'tracking-heartbeat';
export const TOP_SITES_LIMIT = 5;
export const OPTIONS_SEVEN_DAY_WINDOW = 7;

export const DEFAULT_SETTINGS: Settings = {
  ignoreBrowserInternalPages: true,
  trackFileUrls: false
};

export const DEFAULT_STORAGE_DATA: ExtensionStorageData = {
  statsByDate: {},
  excludedDomains: [],
  settings: DEFAULT_SETTINGS,
  runtime: {
    activeSession: null,
    lastContextCheckAt: null
  }
};
