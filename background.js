/**
 * AutoSort – Thunderbird Extension
 *
 * Sortiert Nachrichten in aktivierten Ordnern automatisch:
 *   1. Primär:   Markiert (flagged) – markierte Mails zuerst (ascending!)
 *   2. Sekundär: Datum (date)       – innerhalb jeder Gruppe neueste zuerst
 *
 * Trigger:
 *   - Ordner wird geöffnet (onDisplayedFolderChanged)
 *   - Tastenkürzel Ctrl+Shift+S (anpassbar unter Extras → Add-ons → Zahnrad → Tastenkombinationen)
 *
 * Aktivierung per Rechtsklick auf einen Ordner → "AutoSort: Beim Betreten aktivieren"
 */

// ─── Konstanten ────────────────────────────────────────────────────────────────

const STORAGE_KEY_PREFIX = "autosort_folder_";
const MENU_ITEM_ID       = "autosort-toggle";
const MENU_ITEM_SORT_NOW = "autosort-sort-now";
const SORT_DELAY_MS      = 150; // kurze Verzögerung, damit TB die Änderung verarbeiten kann

// ─── Hilfsfunktionen ───────────────────────────────────────────────────────────

/**
 * Gibt den Storage-Key für eine Folder-ID zurück.
 */
function storageKey(folderId) {
  return STORAGE_KEY_PREFIX + folderId;
}

/**
 * Prüft, ob AutoSort für den gegebenen Ordner aktiviert ist.
 */
async function isFolderEnabled(folderId) {
  const key    = storageKey(folderId);
  const result = await messenger.storage.local.get(key);
  return result[key] === true;
}

/**
 * Aktiviert oder deaktiviert AutoSort für einen Ordner.
 */
async function setFolderEnabled(folderId, enabled) {
  const key = storageKey(folderId);
  if (enabled) {
    await messenger.storage.local.set({ [key]: true });
  } else {
    await messenger.storage.local.remove(key);
  }
}

/**
 * Führt die Doppel-Sortierung im angegebenen Mail-Tab durch.
 *
 * Strategie: Erst nach Datum setzen, dann nach Markiert.
 * Thunderbird merkt sich intern die vorherige Sortierung als sekundäres
 * Kriterium, sodass innerhalb der "markiert / nicht markiert"-Gruppen
 * nach Datum (neueste zuerst) sortiert wird.
 *
 * flagged wird mit "ascending" sortiert: in Thunderbird bedeutet das,
 * dass markierte Nachrichten (Wert = true/1) oben erscheinen.
 */
async function applySort(tabId) {
  try {
    // Schritt 1: Sekundäre Sortierung – Datum absteigend (neueste zuerst)
    await messenger.mailTabs.update(tabId, {
      sortType:  "date",
      sortOrder: "descending",
    });

    // Kurz warten, damit Thunderbird die erste Sortierung intern registriert
    await new Promise(resolve => setTimeout(resolve, SORT_DELAY_MS));

    // Schritt 2: Primäre Sortierung – Markiert ascending (markierte Mails oben)
    await messenger.mailTabs.update(tabId, {
      sortType:  "flagged",
      sortOrder: "ascending",
    });

    console.log(`[AutoSort] Sortierung angewendet (Tab ${tabId})`);
  } catch (err) {
    console.error("[AutoSort] Fehler beim Sortieren:", err);
  }
}

// ─── Kontextmenü ───────────────────────────────────────────────────────────────

/**
 * Erstellt die beiden Kontextmenü-Einträge für den Ordner-Bereich:
 *   1. Checkbox zum Aktivieren/Deaktivieren von AutoSort beim Betreten
 *   2. Eintrag zum sofortigen manuellen Sortieren
 */
messenger.menus.create({
  id:       MENU_ITEM_ID,
  title:    "AutoSort: Beim Betreten aktivieren",
  type:     "checkbox",
  checked:  false,
  contexts: ["folder_pane"],
});

messenger.menus.create({
  id:       MENU_ITEM_SORT_NOW,
  title:    "AutoSort: Jetzt sortieren",
  type:     "normal",
  contexts: ["folder_pane"],
});

/**
 * Bevor das Menü angezeigt wird, den aktuellen Aktivierungszustand
 * des Ordners aus dem Storage laden und den Haken entsprechend setzen.
 */
messenger.menus.onShown.addListener(async (info) => {
  if (!info.menuIds.includes(MENU_ITEM_ID)) return;

  const folders = info.selectedFolders;
  if (!folders || folders.length === 0) return;

  const folderId = folders[0].id;
  const enabled  = await isFolderEnabled(folderId);

  await messenger.menus.update(MENU_ITEM_ID, { checked: enabled });
  messenger.menus.refresh();
});

/**
 * Reagiert auf Klicks auf beide Menü-Einträge:
 *   - Toggle-Checkbox: Zustand speichern, bei Aktivierung sofort sortieren
 *   - Jetzt sortieren: Sortierung unabhängig vom gespeicherten Zustand auslösen
 */
messenger.menus.onClicked.addListener(async (info) => {
  const folders = info.selectedFolders;
  if (!folders || folders.length === 0) return;

  const folderId = folders[0].id;

  if (info.menuItemId === MENU_ITEM_ID) {
    // Checkbox: Zustand umschalten und speichern
    const enabled = info.checked; // Thunderbird toggelt den Haken bereits selbst
    await setFolderEnabled(folderId, enabled);
    console.log(`[AutoSort] Ordner ${folderId} ${enabled ? "aktiviert" : "deaktiviert"}`);

    // Wenn gerade aktiviert und der Ordner bereits offen ist, sofort sortieren
    if (enabled) {
      const mailTabs = await messenger.mailTabs.query({ active: true, currentWindow: true });
      for (const tab of mailTabs) {
        if (tab.displayedFolderId === folderId) {
          await applySort(tab.tabId);
          break;
        }
      }
    }

  } else if (info.menuItemId === MENU_ITEM_SORT_NOW) {
    // Jetzt sortieren: im aktuell aktiven Tab sortieren, unabhängig vom Toggle-Status
    const mailTabs = await messenger.mailTabs.query({ active: true, currentWindow: true });
    for (const tab of mailTabs) {
      if (tab.displayedFolderId === folderId) {
        await applySort(tab.tabId);
        break;
      }
    }
    console.log(`[AutoSort] Manuell sortiert: Ordner ${folderId}`);
  }
});

// ─── Trigger: Ordner wird geöffnet ────────────────────────────────────────────

/**
 * Wird ausgelöst, sobald der Benutzer einen anderen Ordner öffnet.
 * Prüft, ob AutoSort für diesen Ordner aktiv ist, und sortiert dann.
 * Die kurze Verzögerung gibt Thunderbird Zeit, den Ordnerinhalt
 * asynchron zu laden, bevor die Sortierung angewendet wird.
 */
messenger.mailTabs.onDisplayedFolderChanged.addListener(async (tab, displayedFolder) => {
  const folderId = displayedFolder?.id;
  if (!folderId) return;

  const enabled = await isFolderEnabled(folderId);
  if (!enabled) return;

  // Verzögerung: Thunderbird lädt den Ordnerinhalt asynchron
  await new Promise(resolve => setTimeout(resolve, 300));
  await applySort(tab.tabId);
});

// ─── Initialisierung ───────────────────────────────────────────────────────────

console.log("[AutoSort] Extension geladen und bereit.");

// ─── Tastenkürzel ─────────────────────────────────────────────────────────────

/**
 * Reagiert auf das registrierte Tastenkürzel "sort-now" (Standard: Ctrl+Shift+S).
 * Sortiert den aktuell angezeigten Ordner – unabhängig vom Toggle-Status.
 * Das Kürzel kann unter Extras → Add-ons und Themes → Zahnrad →
 * Tastenkombinationen verwalten individuell umbelegt werden.
 */
messenger.commands.onCommand.addListener(async (command) => {
  if (command !== "sort-now") return;

  const mailTabs = await messenger.mailTabs.query({ active: true, currentWindow: true });
  if (!mailTabs || mailTabs.length === 0) return;

  await applySort(mailTabs[0].tabId);
  console.log("[AutoSort] Sortierung per Tastenkürzel ausgelöst");
});
