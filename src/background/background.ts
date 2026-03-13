import { TRACKING_ALARM_NAME } from '../shared/constants';
import type { RuntimeMessage } from '../shared/types';
import { BrowserTracker } from './tracker';

const tracker = new BrowserTracker();

function enqueueSync(reason: Parameters<BrowserTracker['syncWithBrowserContext']>[0]): void {
  void tracker.enqueue(() => tracker.syncWithBrowserContext(reason));
}

chrome.runtime.onInstalled.addListener(() => {
  enqueueSync('installed');
});

chrome.runtime.onStartup.addListener(() => {
  enqueueSync('startup');
});

chrome.tabs.onActivated.addListener(() => {
  enqueueSync('tab-activated');
});

chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' || typeof changeInfo.url === 'string' || tab.active) {
    enqueueSync('tab-updated');
  }
});

chrome.tabs.onRemoved.addListener(() => {
  enqueueSync('tab-removed');
});

chrome.windows.onFocusChanged.addListener(() => {
  enqueueSync('window-focus');
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === TRACKING_ALARM_NAME) {
    enqueueSync('alarm');
  }
});

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  void tracker
    .enqueue(() => tracker.handleMessage(message))
    .then((response) => sendResponse(response))
    .catch((error: unknown) => {
      const errorMessage = error instanceof Error ? error.message : 'Erreur inattendue.';
      sendResponse({
        ok: false,
        error: errorMessage
      });
    });

  return true;
});

void tracker.initialize();
