import { OPTIONS_SEVEN_DAY_WINDOW, TOP_SITES_LIMIT } from './constants';
import { formatLongDateLabel, formatShortDateLabel, getDateKey, getRecentDateKeys, splitDurationByDate } from './time';
import type { DailyDomainStats, DomainStat, ExtensionStorageData, OptionsViewModel, PopupViewModel, SevenDayPoint } from './types';

function ensureDomainStat(stats: DailyDomainStats, domain: string): DomainStat {
  if (!stats[domain]) {
    stats[domain] = {
      totalMs: 0,
      lastUpdatedAt: 0
    };
  } else {
    stats[domain] = {
      ...stats[domain]
    };
  }

  return stats[domain];
}

export function recordTrackedTime(
  storageData: ExtensionStorageData,
  domain: string,
  startMs: number,
  endMs: number
): ExtensionStorageData {
  if (endMs <= startMs) {
    return storageData;
  }

  const nextData: ExtensionStorageData = {
    ...storageData,
    statsByDate: { ...storageData.statsByDate }
  };

  for (const slice of splitDurationByDate(startMs, endMs)) {
    const dailyStats = {
      ...(nextData.statsByDate[slice.dateKey] ?? {})
    };

    const domainStat = ensureDomainStat(dailyStats, domain);
    domainStat.totalMs += slice.durationMs;
    domainStat.lastUpdatedAt = endMs;

    nextData.statsByDate[slice.dateKey] = dailyStats;
  }

  return nextData;
}

export function getTotalForDate(storageData: ExtensionStorageData, dateKey: string): number {
  const dailyStats = storageData.statsByDate[dateKey] ?? {};
  return Object.values(dailyStats).reduce((total, entry) => total + entry.totalMs, 0);
}

export function getCumulativeTotal(storageData: ExtensionStorageData): number {
  return Object.values(storageData.statsByDate).reduce(
    (sum, day) => sum + Object.values(day).reduce((dailyTotal, entry) => dailyTotal + entry.totalMs, 0),
    0
  );
}

export function getSortedDomainsForDate(storageData: ExtensionStorageData, dateKey: string) {
  const dailyStats = storageData.statsByDate[dateKey] ?? {};

  return Object.entries(dailyStats)
    .map(([domain, stat]) => ({
      domain,
      totalMs: stat.totalMs
    }))
    .sort((left, right) => right.totalMs - left.totalMs);
}

export function buildPopupViewModel(storageData: ExtensionStorageData): PopupViewModel {
  const todayKey = getDateKey(new Date());
  const todayTotalMs = getTotalForDate(storageData, todayKey);
  const topSites = getSortedDomainsForDate(storageData, todayKey)
    .slice(0, TOP_SITES_LIMIT)
    .map((entry) => ({
      domain: entry.domain,
      totalMs: entry.totalMs,
      percentage: todayTotalMs > 0 ? Math.round((entry.totalMs / todayTotalMs) * 100) : 0,
      barWidth: todayTotalMs > 0 ? Math.max(8, Math.round((entry.totalMs / todayTotalMs) * 100)) : 0
    }));

  return {
    todayLabel: formatLongDateLabel(todayKey),
    todayTotalMs,
    cumulativeTotalMs: getCumulativeTotal(storageData),
    activeDomain: storageData.runtime.activeSession?.domain ?? null,
    topSites,
    excludedDomains: storageData.excludedDomains
  };
}

export function buildSevenDayActivity(storageData: ExtensionStorageData): SevenDayPoint[] {
  return getRecentDateKeys(OPTIONS_SEVEN_DAY_WINDOW).map((dateKey) => ({
    date: dateKey,
    label: formatShortDateLabel(dateKey),
    totalMs: getTotalForDate(storageData, dateKey)
  }));
}

export function buildOptionsViewModel(storageData: ExtensionStorageData): OptionsViewModel {
  return {
    excludedDomains: storageData.excludedDomains,
    settings: storageData.settings,
    cumulativeTotalMs: getCumulativeTotal(storageData),
    activeDomain: storageData.runtime.activeSession?.domain ?? null,
    sevenDayActivity: buildSevenDayActivity(storageData)
  };
}
