# WebTimeTracker

WebTimeTracker est une extension Microsoft Edge Manifest V3 qui mesure le temps actif passe sur les sites web, agrege les donnees par domaine et expose un tableau de bord compact dans le popup.

## Fonctionnalites

- Suivi du temps uniquement quand l’onglet actif est visible dans une fenetre Edge focalisee
- Agregation journaliere par domaine normalise
- Popup compact avec temps total du jour, top des sites, total cumule et exclusions rapides
- Page d’options dediee pour les reglages, la liste complete des exclusions et le reset global
- Exclusions par domaine avec normalisation automatique
- Synchronisation robuste via service worker MV3 et `chrome.storage.local`
- Vue lecture seule sur les 7 derniers jours

## Architecture

- `src/background/`
  - `background.ts` branche les evenements Chromium et les messages runtime
  - `tracker.ts` contient la logique metier de suivi et de synchronisation
- `src/shared/`
  - helpers de domaine, temps, statistiques, stockage et types partages
- `src/popup/`
  - interface popup et interactions rapides
- `src/options/`
  - page d’options complete et vue 7 jours
- `scripts/copy-extension-files.mjs`
  - copie le `manifest.json` et les icones dans `dist/` apres le build Vite

La logique metier vit principalement dans `src/background/tracker.ts`. Le service worker garde une session active persistante, flush le temps accumule avant chaque changement de contexte, puis stocke les durees par jour dans `statsByDate`.

## Structure du projet

```text
.
|-- assets/
|-- manifest.json
|-- package.json
|-- scripts/
|   `-- copy-extension-files.mjs
|-- src/
|   |-- background/
|   |   |-- background.ts
|   |   `-- tracker.ts
|   |-- options/
|   |   |-- index.html
|   |   |-- options.css
|   |   `-- options.ts
|   |-- popup/
|   |   |-- index.html
|   |   |-- popup.css
|   |   `-- popup.ts
|   `-- shared/
|       |-- constants.ts
|       |-- domain.test.ts
|       |-- domain.ts
|       |-- stats.ts
|       |-- storage.ts
|       |-- time.test.ts
|       |-- time.ts
|       `-- types.ts
|-- tsconfig.json
`-- vite.config.ts
```

## Installation

### 1. Installer les dependances

```bash
npm install
```

### 2. Lancer les tests unitaires

```bash
npm run test
```

### 3. Construire l’extension

```bash
npm run build
```

### 4. Mode watch pendant le developpement

```bash
npm run dev
```

`npm run dev` rebuild les sources Vite en continu. Le `manifest.json` et les icones sont deja stables ; relance `npm run build` si tu modifies ces fichiers.

## Chargement dans Microsoft Edge

1. Lance `npm run build`.
2. Ouvre `edge://extensions`.
3. Active le mode developpeur.
4. Clique sur `Charger l’extension non empaquetee`.
5. Selectionne le dossier `dist/`.

## Fonctionnement du tracking

- Le service worker ecoute les changements d’onglet, d’URL, de focus de fenetre, le demarrage du navigateur et une alarme periodique.
- Avant chaque changement de contexte, le tracker calcule la duree ecoulee depuis `lastSyncedAt`.
- Le temps est ecrit dans `statsByDate[YYYY-MM-DD][domain].totalMs`.
- Si une session traverse minuit, la duree est automatiquement coupee entre les deux jours.
- Les domaines exclus et les pages internes du navigateur sont filtres avant tout comptage.

## Donnees stockees

```ts
interface ExtensionStorageData {
  statsByDate: Record<string, Record<string, { totalMs: number; lastUpdatedAt: number }>>;
  excludedDomains: string[];
  settings: {
    ignoreBrowserInternalPages: boolean;
    trackFileUrls: boolean;
  };
  runtime: {
    activeSession: {
      domain: string;
      tabId: number;
      windowId: number;
      url: string;
      startedAt: number;
      lastSyncedAt: number;
    } | null;
    lastContextCheckAt: number | null;
  };
}
```

## Limites connues

- Les pages internes du navigateur et les pages d’extension ne sont pas suivies.
- Le service worker MV3 reste event-driven ; l’alarme periodique limite les pertes de temps cumule en cas de suspension, mais ne transforme pas l’extension en processus resident permanent.
- Les URLs `file://` sont ignorees par defaut et doivent etre activees depuis la page d’options.

## Evolutions possibles

- Vue hebdomadaire et mensuelle plus detaillee
- Export JSON des statistiques
- Objectifs de temps par domaine
- Alertes ou notifications de depassement
- Synchronisation cloud optionnelle
