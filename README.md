# AutoSort – Thunderbird Extension

Automatische Nachrichtensortierung pro Ordner: **markierte Mails zuerst, dann nach Datum** – und das sowohl beim Öffnen eines Ordners als auch sobald eine Markierung gesetzt oder entfernt wird.

---

## Was macht diese Extension?

- **Beim Öffnen eines Ordners** wird die Sortierung automatisch angewendet.
- **Beim Setzen oder Entfernen einer Markierung (Stern)** wird sofort neu sortiert.
- Die Sortierung ist **pro Ordner konfigurierbar** – über das Rechtsklick-Menü des Ordners.

### Sortierreihenfolge

| Priorität | Kriterium | Reihenfolge |
|-----------|-----------|-------------|
| 1. (primär) | Markiert (★) | Markierte Mails oben |
| 2. (sekundär) | Datum | Neueste zuerst |

---

## Voraussetzungen

- **Thunderbird 128** oder neuer (Manifest V3 wird ab TB 128 offiziell unterstützt)

---

## Installation

### Methode A: Temporär laden (zum Testen, kein Neustart nötig)

1. Thunderbird öffnen
2. Menü: **Extras → Add-ons und Themes** (oder `Strg+Shift+A`)
3. Zahnrad-Symbol oben rechts anklicken → **„Add-on aus Datei installieren…"** — *Achtung: das lädt eine .zip-Datei*
4. Alternativ für Entwickler: Zahnrad → **„Debugging von Add-ons"** → **„Temporäres Add-on laden"** → `manifest.json` aus dem Ordner auswählen

> Temporär geladene Add-ons werden beim Neustart von Thunderbird entfernt. Für dauerhaften Einsatz → Methode B.

### Methode B: Als .xpi-Datei installieren (dauerhaft)

1. Den Ordner `thunderbird-autosort/` als ZIP-Archiv packen:
   - **Windows**: Ordnerinhalt markieren (nicht den Ordner selbst!) → Rechtsklick → „Zu ZIP-Datei hinzufügen"
   - **macOS/Linux**: Im Terminal:
     ```bash
     cd thunderbird-autosort
     zip -r ../autosort.xpi manifest.json background.js
     ```
2. Die erzeugte Datei in `autosort.xpi` umbenennen (falls noch nicht geschehen)
3. In Thunderbird: **Extras → Add-ons und Themes** → Zahnrad → **„Add-on aus Datei installieren…"**
4. Die `autosort.xpi` auswählen und dem Installationsdialog folgen

---

## Benutzung

### Ordner aktivieren

1. Im Ordner-Bereich (linke Seitenleiste) **Rechtsklick** auf den gewünschten Ordner
2. **„AutoSort: Für diesen Ordner aktivieren"** anklicken – ein Haken erscheint ✓
3. Die Sortierung wird sofort angewendet

### Ordner deaktivieren

1. Erneut **Rechtsklick** auf den Ordner
2. **„AutoSort: Für diesen Ordner aktivieren"** anklicken – der Haken verschwindet

> Die Einstellungen werden dauerhaft gespeichert und bleiben auch nach einem Neustart von Thunderbird erhalten.

---

## Dateistruktur

```
thunderbird-autosort/
├── manifest.json    – Extension-Metadaten und Berechtigungen
├── background.js    – Gesamte Logik (Sortierung, Events, Menü)
└── README.md        – Diese Datei
```

---

## Berechtigungen

Die Extension benötigt folgende Berechtigungen:

| Berechtigung | Zweck |
|---|---|
| `accountsRead` | Ordnerinformationen lesen (für Ordner-ID und Kontextmenü) |
| `messagesRead` | Nachrichteneigenschaften überwachen (Flag-Änderungen) |
| `storage` | Aktivierungszustand pro Ordner speichern |
| `menus` | Kontextmenü-Eintrag im Ordner-Bereich erstellen |

---

## Bekannte Einschränkungen

- **Sekundäre Sortierung:** Thunderbird's WebExtension-API unterstützt offiziell nur eine primäre Sortierspalte. Die Doppel-Sortierung (erst Datum, dann Markiert) funktioniert durch zwei aufeinanderfolgende `mailTabs.update()`-Aufrufe. Ob Thunderbird das zweite Kriterium intern als sekundäre Sortierung beibehält, kann je nach TB-Version leicht variieren.

- **Flag-Trigger nur im aktiven Ordner:** Die Neu-Sortierung nach Flag-Änderung wird nur ausgelöst, wenn die betreffende Nachricht im aktuell angezeigten, AutoSort-aktivierten Ordner liegt.

---

## Fehlerbehebung

**Die Sortierung wird nicht angewendet:**
- Prüfen ob der Ordner aktiviert ist (Rechtsklick → Haken vorhanden?)
- Thunderbird-Konsole öffnen: **Extras → Entwicklerwerkzeuge → Fehlerkonsole** – dort erscheinen `[AutoSort]`-Meldungen

**Das Kontextmenü zeigt keinen AutoSort-Eintrag:**
- Prüfen ob Thunderbird 128+ verwendet wird
- Extension neu laden: Add-ons-Manager → AutoSort → „Neu laden"

---

## Lizenz

MIT – frei verwendbar und anpassbar.
