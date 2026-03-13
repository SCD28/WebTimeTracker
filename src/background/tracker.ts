import { TRACKING_ALARM_NAME } from '../shared/constants';
import { normalizeTrackableUrl } from '../shared/domain';
import { buildOptionsViewModel, buildPopupViewModel, recordTrackedTime } from '../shared/stats';
import { loadStorageData, saveStorageData } from '../shared/storage';
import type {
  ExtensionStorageData,
  OptionsViewModel,
  PopupViewModel,
  RuntimeMessage,
  RuntimeResponse,
  TrackableTarget
} from '../shared/types';

type SyncReason =
  | 'initialize'
  | 'tab-activated'
  | 'tab-updated'
  | 'tab-removed'
  | 'window-focus'
  | 'startup'
  | 'installed'
  | 'message'
  | 'alarm'
  | 'storage-change';

type TrackerMessagePayload = PopupViewModel | OptionsViewModel | null;

export class BrowserTracker {
  private taskQueue = Promise.resolve();

  enqueue<T>(task: () => Promise<T>): Promise<T> {
    const nextTask = this.taskQueue.then(task, task);
    this.taskQueue = nextTask.then(
      () => undefined,
      () => undefined
    );
    return nextTask;
  }

  async initialize(): Promise<void> {
    await chrome.alarms.create(TRACKING_ALARM_NAME, {
      periodInMinutes: 1
    });

    await this.syncWithBrowserContext('initialize');
  }

  async syncWithBrowserContext(reason: SyncReason): Promise<ExtensionStorageData> {
    const now = Date.now();
    const storageData = await loadStorageData();
    const candidate = await this.getCurrentTrackableTarget(storageData);

    let nextData: ExtensionStorageData = {
      ...storageData,
      runtime: {
        ...storageData.runtime,
        lastContextCheckAt: now
      }
    };

    const previousSession = nextData.runtime.activeSession;

    if (previousSession) {
      nextData = recordTrackedTime(nextData, previousSession.domain, previousSession.lastSyncedAt, now);
      nextData.runtime = {
        ...nextData.runtime,
        activeSession: null
      };
    }

    if (candidate) {
      nextData.runtime = {
        ...nextData.runtime,
        activeSession: {
          domain: candidate.domain,
          tabId: candidate.tabId,
          windowId: candidate.windowId,
          url: candidate.url,
          startedAt:
            previousSession &&
            previousSession.tabId === candidate.tabId &&
            previousSession.windowId === candidate.windowId &&
            previousSession.domain === candidate.domain
              ? previousSession.startedAt
              : now,
          lastSyncedAt: now
        }
      };
    }

    await saveStorageData(nextData);

    if (reason === 'alarm') {
      return nextData;
    }

    return nextData;
  }

  async handleMessage(message: RuntimeMessage): Promise<RuntimeResponse<TrackerMessagePayload>> {
    switch (message.type) {
      case 'get-dashboard-data': {
        const storageData = await this.syncWithBrowserContext('message');
        return {
          ok: true,
          payload: buildPopupViewModel(storageData)
        };
      }

      case 'get-options-data': {
        const storageData = await this.syncWithBrowserContext('message');
        return {
          ok: true,
          payload: buildOptionsViewModel(storageData)
        };
      }

      case 'flush-active-session': {
        await this.syncWithBrowserContext('message');
        return {
          ok: true,
          payload: null
        };
      }

      default:
        return {
          ok: false,
          error: 'Message non supporte.'
        };
    }
  }

  private async getCurrentTrackableTarget(storageData: ExtensionStorageData): Promise<TrackableTarget | null> {
    const focusedWindow = await chrome.windows.getLastFocused({
      populate: true
    });

    if (!focusedWindow || focusedWindow.id === chrome.windows.WINDOW_ID_NONE || !focusedWindow.focused) {
      return null;
    }

    const activeTab = focusedWindow.tabs?.find((tab) => tab.active);

    if (!activeTab) {
      return null;
    }

    return normalizeTrackableUrl(
      activeTab.url,
      activeTab.id,
      activeTab.windowId,
      storageData.settings,
      storageData.excludedDomains
    );
  }
}
