# AutoSort — Thunderbird Extension

> Automatische Nachrichtensortierung pro Ordner: markierte Mails zuerst, dann nach Datum.

![Thunderbird](https://img.shields.io/badge/Thunderbird-128%2B-blue?logo=thunderbird)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-green)
![Lizenz](https://img.shields.io/badge/Lizenz-GPL%20v3-blue)

---

## Features

- **Automatische Sortierung beim Öffnen** eines aktivierten Ordners
- **Manuell sortieren** per Rechtsklick-Menü oder Tastenkürzel
- **Pro Ordner konfigurierbar** — andere Ordner bleiben unberührt
- **Tastenkürzel** `Ctrl+Shift+S` (frei umkonfigurierbar)
- Keine externen Abhängigkeiten, kein Experiment-API

### Sortierreihenfolge

| Priorität | Kriterium | Reihenfolge |
|---|---|---|
| 1. (primär) | Markiert ★ | Markierte Mails oben |
| 2. (sekundär) | Datum | Neueste zuerst |

---

## Voraussetzungen

- **Thunderbird 128** oder neuer

---

## Zur Sicherheit

Der Code ist sehr übersichtlich und leicht zu verstehen - entweder den Quellcode lesen und das xpi-selbst packen oder das xpi in zip umbenennen und kurz in den Quellcode schauen - ausführlicher Kommetar von Claude enthalten und gut verständlich.

---

## Installation

### Option A — .xpi direkt installieren

1. [`autosort.xpi`](./autosort.xpi) herunterladen
2. In Thunderbird: **Extras → Add-ons und Themes**
3. Zahnrad-Symbol → **„Add-on aus Datei installieren…"**
4. Die `autosort.xpi` auswählen und bestätigen

### Option B — Temporär laden (Entwicklermodus)

1. Repository klonen oder als ZIP herunterladen
2. In Thunderbird: **Extras → Add-ons und Themes**
3. Zahnrad-Symbol → **„Debugging von Add-ons"** → **„Temporäres Add-on laden"**
4. `manifest.json` aus dem Projektordner auswählen

> Temporär geladene Add-ons werden beim Thunderbird-Neustart entfernt.

### Option C — Selbst als .xpi bauen

```bash
git clone https://github.com/dein-name/autosort-thunderbird
cd autosort-thunderbird
zip -j autosort.xpi manifest.json background.js
```

---

## Benutzung

### Ordner aktivieren / deaktivieren

Rechtsklick auf einen Ordner in der Seitenleiste:

- **„AutoSort: Beim Betreten aktivieren"** — Checkbox; Haken = aktiv

Beim Aktivieren wird sofort sortiert, falls der Ordner gerade geöffnet ist. Die Einstellung bleibt auch nach einem Neustart erhalten.

### Manuell sortieren

Zwei Wege — beide funktionieren unabhängig vom Checkbox-Status:

| Weg | Aktion |
|---|---|
| Kontextmenü | Rechtsklick auf Ordner → **„AutoSort: Jetzt sortieren"** |
| Tastenkürzel | `Ctrl+Shift+S` im aktiven Ordner |

### Tastenkürzel anpassen

**Extras → Add-ons und Themes → Zahnrad → Tastenkombinationen verwalten**

Dort das Kürzel für „AutoSort: Jetzt sortieren" nach Wunsch belegen.

---

## Dateistruktur

```
autosort-thunderbird/
├── manifest.json   — Metadaten, Berechtigungen, Tastenkürzel-Definition
├── background.js   — Gesamte Logik (Sortierung, Menü, Events, Shortcut)
└── README.md       — Diese Datei
```

---

## Berechtigungen

| Berechtigung | Zweck |
|---|---|
| `accountsRead` | Ordnerinformationen für das Kontextmenü lesen |
| `messagesRead` | Ordner-ID der aktuell angezeigten Mails lesen |
| `storage` | Aktivierungszustand pro Ordner dauerhaft speichern |
| `menus` | Einträge im Rechtsklick-Menü des Ordnerbereichs erstellen |

---

## Bekannte Einschränkungen

**Sekundäre Sortierung:** Die WebExtension-API unterstützt offiziell nur eine primäre Sortierspalte. Die Doppel-Sortierung (erst Datum, dann Markiert) wird durch zwei aufeinanderfolgende `mailTabs.update()`-Aufrufe mit kurzer Verzögerung realisiert. Ob Thunderbird das zweite Kriterium intern als sekundäre Sortierung beibehält, kann je nach TB-Version variieren.

---

## Fehlerbehebung

**Sortierung wird nicht angewendet:**
- Prüfen ob der Ordner aktiviert ist (Rechtsklick → Haken vorhanden?)
- Fehlerkonsole öffnen: **Extras → Entwicklerwerkzeuge → Fehlerkonsole** — dort erscheinen `[AutoSort]`-Meldungen

**Kontextmenü zeigt keinen AutoSort-Eintrag:**
- Thunderbird-Version prüfen (mind. 128 erforderlich)
- Extension neu laden: Add-ons-Manager → AutoSort → „Neu laden"

**Tastenkürzel funktioniert nicht:**
- Unter **Extras → Add-ons → Zahnrad → Tastenkombinationen** prüfen ob das Kürzel korrekt eingetragen ist
- Konflikt mit anderem Shortcut möglich → dort umbelegen

---

## Changelog

### v1.1.0
- Tastenkürzel `Ctrl+Shift+S` zum manuellen Sortieren hinzugefügt
- Kontextmenü um „Jetzt sortieren" erweitert
- Checkbox-Label präzisiert: „Beim Betreten aktivieren"

### v1.0.0
- Erstveröffentlichung
- Automatische Sortierung beim Ordnerwechsel
- Pro-Ordner-Aktivierung per Kontextmenü-Checkbox

---

## Lizenz

Dieses Projekt steht unter der [GNU General Public License v3.0](LICENSE).  
Du darfst es frei verwenden, verändern und weitergeben – abgeleitete Werke müssen ebenfalls unter der GPL v3 veröffentlicht werden.
