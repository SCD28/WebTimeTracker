export interface DomainStat {
  totalMs: number;
  lastUpdatedAt: number;
}

export type DailyDomainStats = Record<string, DomainStat>;
export type StatsByDate = Record<string, DailyDomainStats>;

export interface Settings {
  ignoreBrowserInternalPages: boolean;
  trackFileUrls: boolean;
}

export interface PersistedActiveSession {
  domain: string;
  tabId: number;
  windowId: number;
  url: string;
  startedAt: number;
  lastSyncedAt: number;
}

export interface RuntimeState {
  activeSession: PersistedActiveSession | null;
  lastContextCheckAt: number | null;
}

export interface ExtensionStorageData {
  statsByDate: StatsByDate;
  excludedDomains: string[];
  settings: Settings;
  runtime: RuntimeState;
}

export interface TrackableTarget {
  domain: string;
  hostname: string;
  url: string;
  tabId: number;
  windowId: number;
}

export interface TopSiteEntry {
  domain: string;
  totalMs: number;
  percentage: number;
  barWidth: number;
}

export interface PopupViewModel {
  todayLabel: string;
  todayTotalMs: number;
  cumulativeTotalMs: number;
  activeDomain: string | null;
  topSites: TopSiteEntry[];
  excludedDomains: string[];
}

export interface SevenDayPoint {
  date: string;
  label: string;
  totalMs: number;
}

export interface OptionsViewModel {
  excludedDomains: string[];
  settings: Settings;
  cumulativeTotalMs: number;
  activeDomain: string | null;
  sevenDayActivity: SevenDayPoint[];
}

export type RuntimeMessage =
  | { type: 'get-dashboard-data' }
  | { type: 'get-options-data' }
  | { type: 'flush-active-session' };

export interface RuntimeSuccessResponse<T> {
  ok: true;
  payload: T;
}

export interface RuntimeErrorResponse {
  ok: false;
  error: string;
}

export type RuntimeResponse<T> = RuntimeSuccessResponse<T> | RuntimeErrorResponse;
