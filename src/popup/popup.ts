import { addExcludedDomain, removeExcludedDomain, resetStatistics } from '../shared/storage';
import { formatDuration } from '../shared/time';
import type { PopupViewModel, RuntimeResponse } from '../shared/types';

const topSitesElement = document.querySelector<HTMLUListElement>('#top-sites');
const todayTotalElement = document.querySelector<HTMLElement>('#today-total');
const todayLabelElement = document.querySelector<HTMLElement>('#today-label');
const cumulativeTotalElement = document.querySelector<HTMLElement>('#cumulative-total');
const activeStatusElement = document.querySelector<HTMLElement>('#active-status');
const activeDomainElement = document.querySelector<HTMLElement>('#active-domain');
const emptyStateElement = document.querySelector<HTMLElement>('#empty-state');
const excludedDomainsElement = document.querySelector<HTMLUListElement>('#excluded-domains');
const feedbackElement = document.querySelector<HTMLElement>('#form-feedback');
const excludeFormElement = document.querySelector<HTMLFormElement>('#exclude-form');
const excludeInputElement = document.querySelector<HTMLInputElement>('#exclude-input');
const resetButtonElement = document.querySelector<HTMLButtonElement>('#reset-button');

async function requestDashboard(): Promise<PopupViewModel> {
  const response = (await chrome.runtime.sendMessage({
    type: 'get-dashboard-data'
  })) as RuntimeResponse<PopupViewModel>;

  if (!response.ok) {
    throw new Error(response.error);
  }

  return response.payload;
}

async function refreshView(): Promise<void> {
  const viewModel = await requestDashboard();
  render(viewModel);
}

function render(viewModel: PopupViewModel): void {
  if (
    !topSitesElement ||
    !todayTotalElement ||
    !todayLabelElement ||
    !cumulativeTotalElement ||
    !activeStatusElement ||
    !activeDomainElement ||
    !emptyStateElement ||
    !excludedDomainsElement
  ) {
    return;
  }

  todayTotalElement.textContent = formatDuration(viewModel.todayTotalMs);
  todayLabelElement.textContent = viewModel.todayLabel;
  cumulativeTotalElement.textContent = `Total cumule : ${formatDuration(viewModel.cumulativeTotalMs)}`;
  activeStatusElement.textContent = viewModel.activeDomain ? 'Suivi actif' : 'Aucun site actif';
  activeDomainElement.textContent = viewModel.activeDomain ?? 'Aucun domaine suivi pour le moment.';

  topSitesElement.innerHTML = '';
  emptyStateElement.hidden = viewModel.topSites.length > 0;

  for (const site of viewModel.topSites) {
    const item = document.createElement('li');
    item.className = 'site-item';
    item.innerHTML = `
      <div class="site-row">
        <strong>${site.domain}</strong>
        <span>${formatDuration(site.totalMs)}</span>
      </div>
      <div class="progress-track">
        <span class="progress-bar" style="width: ${site.barWidth}%"></span>
      </div>
      <div class="site-meta">${site.percentage}% du temps du jour</div>
    `;
    topSitesElement.append(item);
  }

  excludedDomainsElement.innerHTML = '';

  if (viewModel.excludedDomains.length === 0) {
    const item = document.createElement('li');
    item.className = 'tag-empty';
    item.textContent = 'Aucun domaine exclu.';
    excludedDomainsElement.append(item);
    return;
  }

  for (const domain of viewModel.excludedDomains) {
    const item = document.createElement('li');
    item.className = 'tag-item';
    item.innerHTML = `
      <span>${domain}</span>
      <button type="button" data-domain="${domain}">Retirer</button>
    `;
    excludedDomainsElement.append(item);
  }
}

async function handleExcludeSubmit(event: SubmitEvent): Promise<void> {
  event.preventDefault();

  if (!excludeInputElement) {
    return;
  }

  const inputValue = excludeInputElement.value.trim();

  if (!inputValue) {
    setFeedback('Saisis un domaine avant de valider.', true);
    return;
  }

  try {
    await addExcludedDomain(inputValue);
    await chrome.runtime.sendMessage({ type: 'flush-active-session' });
    excludeInputElement.value = '';
    setFeedback("Domaine ajoute a la liste d'exclusion.", false);
    await refreshView();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Impossible d'ajouter ce domaine.";
    setFeedback(message, true);
  }
}

async function handleExcludedDomainsClick(event: Event): Promise<void> {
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

async function handleResetClick(): Promise<void> {
  if (!window.confirm('Supprimer toutes les statistiques enregistrees ?')) {
    return;
  }

  await resetStatistics();
  await chrome.runtime.sendMessage({ type: 'flush-active-session' });
  setFeedback('Les statistiques ont ete reinitialisees.', false);
  await refreshView();
}

function setFeedback(message: string, isError: boolean): void {
  if (!feedbackElement) {
    return;
  }

  feedbackElement.textContent = message;
  feedbackElement.dataset.variant = isError ? 'error' : 'success';
}

excludeFormElement?.addEventListener('submit', (event) => {
  void handleExcludeSubmit(event);
});

excludedDomainsElement?.addEventListener('click', (event) => {
  void handleExcludedDomainsClick(event);
});

resetButtonElement?.addEventListener('click', () => {
  void handleResetClick();
});

void refreshView().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Impossible de charger les statistiques.';
  setFeedback(message, true);
});
