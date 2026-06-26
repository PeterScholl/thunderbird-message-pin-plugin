/**
 * AutoSort – Thunderbird Extension
 *
 * Sortiert Nachrichten in aktivierten Ordnern automatisch:
 *   1. Primär:   Markiert (flagged) – markierte Mails zuerst
 *   2. Sekundär: Datum (date)       – innerhalb jeder Gruppe neueste zuerst
 *
 * Trigger:
 *   - Ordner wird geöffnet (onDisplayedFolderChanged)
 *   - Markierung einer Nachricht wird gesetzt oder entfernt (messages.onUpdated)
 *
 * Aktivierung per Rechtsklick auf einen Ordner → "AutoSort: Für diesen Ordner aktivieren"
 */

// ─── Konstanten ────────────────────────────────────────────────────────────────

const STORAGE_KEY_PREFIX = "autosort_folder_";
const MENU_ITEM_ID       = "autosort-toggle";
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
 */
async function applySort(tabId) {
  try {
    // Schritt 1: Sekundäre Sortierung – Datum absteigend
    await messenger.mailTabs.update(tabId, {
      sortType:  "date",
      sortOrder: "descending",
    });

    // Kurz warten, damit Thunderbird die erste Sortierung intern registriert
    await new Promise(resolve => setTimeout(resolve, SORT_DELAY_MS));

    // Schritt 2: Primäre Sortierung – Markiert absteigend (markierte Mails oben)
    await messenger.mailTabs.update(tabId, {
      sortType:  "flagged",
      sortOrder: "descending",
    });

    console.log(`[AutoSort] Sortierung angewendet (Tab ${tabId})`);
  } catch (err) {
    console.error("[AutoSort] Fehler beim Sortieren:", err);
  }
}

/**
 * Gibt die Folder-ID des aktuell im Tab angezeigten Ordners zurück,
 * oder null wenn keiner ermittelt werden kann.
 */
async function getCurrentFolderId(tabId) {
  try {
    const tabs = await messenger.mailTabs.query({ active: true, currentWindow: true });
    for (const tab of tabs) {
      if (tab.tabId === tabId && tab.displayedFolderId) {
        return tab.displayedFolderId;
      }
    }
    // Fallback: direkt den Tab abrufen
    const tab = await messenger.mailTabs.get(tabId);
    return tab?.displayedFolderId ?? null;
  } catch {
    return null;
  }
}

// ─── Kontextmenü ───────────────────────────────────────────────────────────────

/**
 * Erstellt den Kontextmenü-Eintrag für den Ordner-Bereich.
 * Typ "checkbox" zeigt einen Haken an, wenn AutoSort aktiv ist.
 */
messenger.menus.create({
  id:       MENU_ITEM_ID,
  title:    "AutoSort: Für diesen Ordner aktivieren",
  type:     "checkbox",
  checked:  false,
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
 * Wenn der Menü-Eintrag angeklickt wird, den Zustand umschalten
 * und im Storage speichern.
 */
messenger.menus.onClicked.addListener(async (info) => {
  if (info.menuItemId !== MENU_ITEM_ID) return;

  const folders = info.selectedFolders;
  if (!folders || folders.length === 0) return;

  const folderId = folders[0].id;
  const enabled  = info.checked; // Thunderbird toggelt den Haken bereits selbst

  await setFolderEnabled(folderId, enabled);

  const status = enabled ? "aktiviert" : "deaktiviert";
  console.log(`[AutoSort] Ordner ${folderId} ${status}`);

  // Wenn gerade aktiv und der Ordner geöffnet ist, sofort sortieren
  if (enabled) {
    const mailTabs = await messenger.mailTabs.query({ active: true, currentWindow: true });
    for (const tab of mailTabs) {
      if (tab.displayedFolderId === folderId) {
        await applySort(tab.tabId);
        break;
      }
    }
  }
});

// ─── Trigger 1: Ordner wird geöffnet ──────────────────────────────────────────

/**
 * Wird ausgelöst, sobald der Benutzer einen anderen Ordner öffnet.
 * Prüft, ob AutoSort für diesen Ordner aktiv ist, und sortiert dann.
 */
messenger.mailTabs.onDisplayedFolderChanged.addListener(async (tab, displayedFolder) => {
  const folderId = displayedFolder?.id;
  if (!folderId) return;

  const enabled = await isFolderEnabled(folderId);
  if (!enabled) return;

  // Kurze Verzögerung: Thunderbird lädt den Ordnerinhalt asynchron
  await new Promise(resolve => setTimeout(resolve, 300));
  await applySort(tab.tabId);
});

// ─── Trigger 2: Markierung wird geändert ──────────────────────────────────────

/**
 * Wird ausgelöst, wenn sich eine Nachrichten-Eigenschaft ändert.
 * Reagiert nur auf Änderungen der "flagged"-Eigenschaft (Stern/Markierung).
 * Prüft dann, ob der aktuelle Ordner AutoSort-aktiviert ist, und sortiert.
 */
messenger.messages.onUpdated.addListener(async (message, changedProperties) => {
  // Nur reagieren, wenn die Markierung geändert wurde
  if (!("flagged" in changedProperties)) return;

  // Aktuellen Mail-Tab ermitteln
  const mailTabs = await messenger.mailTabs.query({ active: true, currentWindow: true });
  if (!mailTabs || mailTabs.length === 0) return;

  const tab      = mailTabs[0];
  const folderId = tab.displayedFolderId;
  if (!folderId) return;

  // Prüfen ob dieser Ordner aktiviert ist
  const enabled = await isFolderEnabled(folderId);
  if (!enabled) return;

  // Prüfen ob die geänderte Nachricht auch im aktuellen Ordner liegt
  // (verhindert unnötiges Sortieren bei Hintergrund-Änderungen)
  if (message.folder?.id && message.folder.id !== folderId) return;

  await applySort(tab.tabId);
});

// ─── Initialisierung ───────────────────────────────────────────────────────────

console.log("[AutoSort] Extension geladen und bereit.");
