import { addExcludedDomain, removeExcludedDomain, resetAllData, updateSettings } from '../shared/storage';
import { formatDuration } from '../shared/time';
import type { OptionsViewModel, RuntimeResponse } from '../shared/types';

const cumulativeTotalElement = document.querySelector<HTMLElement>('#cumulative-total');
const activeSiteElement = document.querySelector<HTMLElement>('#active-site');
const ignoreInternalElement = document.querySelector<HTMLInputElement>('#ignore-internal');
const trackFilesElement = document.querySelector<HTMLInputElement>('#track-files');
const sevenDayListElement = document.querySelector<HTMLUListElement>('#seven-day-list');
const excludedDomainsElement = document.querySelector<HTMLUListElement>('#excluded-domains');
const excludeFormElement = document.querySelector<HTMLFormElement>('#exclude-form');
const excludeInputElement = document.querySelector<HTMLInputElement>('#exclude-input');
const feedbackElement = document.querySelector<HTMLElement>('#form-feedback');
const resetAllButtonElement = document.querySelector<HTMLButtonElement>('#reset-all-button');

async function requestOptionsData(): Promise<OptionsViewModel> {
  const response = (await chrome.runtime.sendMessage({
    type: 'get-options-data'
  })) as RuntimeResponse<OptionsViewModel>;

  if (!response.ok) {
    throw new Error(response.error);
  }

  return response.payload;
}

async function refreshView(): Promise<void> {
  const viewModel = await requestOptionsData();
  render(viewModel);
}

function render(viewModel: OptionsViewModel): void {
  cumulativeTotalElement!.textContent = formatDuration(viewModel.cumulativeTotalMs);
  activeSiteElement!.textContent = viewModel.activeDomain ? `Site actif : ${viewModel.activeDomain}` : 'Aucun site actif';
  ignoreInternalElement!.checked = viewModel.settings.ignoreBrowserInternalPages;
  trackFilesElement!.checked = viewModel.settings.trackFileUrls;

  sevenDayListElement!.innerHTML = '';
  const maxValue = Math.max(...viewModel.sevenDayActivity.map((entry) => entry.totalMs), 0);

  for (const entry of viewModel.sevenDayActivity) {
    const ratio = maxValue > 0 ? Math.max(8, Math.round((entry.totalMs / maxValue) * 100)) : 0;
    const item = document.createElement('li');
    item.className = 'activity-item';
    item.innerHTML = `
      <div class="activity-row">
        <strong>${entry.label}</strong>
        <span>${formatDuration(entry.totalMs)}</span>
      </div>
      <div class="activity-track">
        <span class="activity-bar" style="width: ${ratio}%"></span>
      </div>
    `;
    sevenDayListElement!.append(item);
  }

  excludedDomainsElement!.innerHTML = '';

  if (viewModel.excludedDomains.length === 0) {
    const item = document.createElement('li');
    item.className = 'empty-state';
    item.textContent = 'Aucun domaine exclu.';
    excludedDomainsElement!.append(item);
    return;
  }

  for (const domain of viewModel.excludedDomains) {
    const item = document.createElement('li');
    item.className = 'excluded-item';
    item.innerHTML = `
      <span>${domain}</span>
      <button type="button" data-domain="${domain}">Supprimer</button>
    `;
    excludedDomainsElement!.append(item);
  }
}

function setFeedback(message: string, isError: boolean): void {
  if (!feedbackElement) {
    return;
  }

  feedbackElement.textContent = message;
  feedbackElement.dataset.variant = isError ? 'error' : 'success';
}

async function handleExcludeSubmit(event: SubmitEvent): Promise<void> {
  event.preventDefault();

  if (!excludeInputElement) {
    return;
  }

  const value = excludeInputElement.value.trim();

  if (!value) {
    setFeedback('Saisis un domaine avant de valider.', true);
    return;
  }

  try {
    await addExcludedDomain(value);
    await chrome.runtime.sendMessage({ type: 'flush-active-session' });
    excludeInputElement.value = '';
    setFeedback('Domaine ajoute avec succes.', false);
    await refreshView();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Impossible d'ajouter ce domaine.";
    setFeedback(message, true);
  }
}

async function handleExcludedListClick(event: Event): Promise<void> {
  const target = event.target;

  if (!(target instanceof HTMLButtonElement)) {
    return;
  }

  const domain = target.dataset.domain;

  if (!domain) {
    return;
  }

  await removeExcludedDomain(domain);
  await chrome.runtime.sendMessage({ type: 'flush-active-session' });
  await refreshView();
}

async function handleSettingsChange(): Promise<void> {
  await updateSettings({
    ignoreBrowserInternalPages: Boolean(ignoreInternalElement?.checked),
    trackFileUrls: Boolean(trackFilesElement?.checked)
  });

  await chrome.runtime.sendMessage({ type: 'flush-active-session' });
  await refreshView();
}

async function handleResetAll(): Promise<void> {
  if (!window.confirm('Supprimer toutes les statistiques, exclusions et reglages personnalises ?')) {
    return;
  }

  await resetAllData();
  await chrome.runtime.sendMessage({ type: 'flush-active-session' });
  setFeedback('Toutes les donnees ont ete reinitialisees.', false);
  await refreshView();
}

excludeFormElement?.addEventListener('submit', (event) => {
  void handleExcludeSubmit(event);
});

excludedDomainsElement?.addEventListener('click', (event) => {
  void handleExcludedListClick(event);
});

ignoreInternalElement?.addEventListener('change', () => {
  void handleSettingsChange();
});

trackFilesElement?.addEventListener('change', () => {
  void handleSettingsChange();
});

resetAllButtonElement?.addEventListener('click', () => {
  void handleResetAll();
});

void refreshView().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Impossible de charger la page d'options.";
  setFeedback(message, true);
});
