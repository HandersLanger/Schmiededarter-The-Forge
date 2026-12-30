# THE FORGE – Verbindliche Versionssystematik

Format: `A.B.C.D` (vier nichtnegative ganze Zahlen).

| Stelle | Verwendungszweck | Beispiel |
|---|---|---|
| A | Neue App-Generation / fundamentale Architektur oder inkompatibler Hauptrelease | 2.0.0.0 |
| B | Neues größeres Funktionspaket bzw. eigenständiges Modul | 1.4.0.0 |
| C | Neue oder geänderte Funktion, Logik, Datenfluss, Auswertung, technische Fehlerkorrektur | 1.4.1.0 |
| D | Ausschließlich optischer Feinschliff (Layout, Farben, Typografie, Abstände), ohne funktionale Änderung | 1.4.1.1 |

- Bei gemischten Änderungen bestimmt die höchste betroffene Stelle die neue Version.
- Bei Erhöhung einer Stelle werden alle nachfolgenden Stellen auf 0 gesetzt.
- Funktionale Fehlerkorrekturen gehören zur dritten Stelle, nicht zu Designupdates.
- Eine neue Auswertung, neue Anzeigeoption oder neue Interaktion gilt als Funktion; nur die rein visuelle Überarbeitung einer bestehenden Funktion gehört zur vierten Stelle.
- Vor jedem Release die Änderung klassifizieren und die nächste Version aus der aktuellen `version.json` ableiten. `APP_VERSION` in `index.html`, `version.json.version`, erster History-Eintrag, Changelog und Projektstatus müssen übereinstimmen.
- Bereits veröffentlichte Versionsnummern und Git-Historie nicht rückwirkend umbenennen. Bei einer fehlerhaften Einstufung wird eine neue, höhere Release-Version veröffentlicht.
- Versionen numerisch nach vier Komponenten vergleichen; keine lexikografische Sortierung.

## Korrektur 30.12.2026

`1.4.0.0` bündelt den Funktionsumfang der zuvor fälschlich als vierte-Stelle-Updates veröffentlichten Saisonsteuerung 2027, Kaderverwaltung, Archivtrennung, historischen Statistiken und produktiven Voting Week. Die früheren Release-Einträge bleiben aus Nachvollziehbarkeitsgründen bestehen.

Weitere geplante Arbeiten werden nach ihrer tatsächlichen Ausprägung klassifiziert: eine Erweiterung vorhandener Bierdienstlogik ist mindestens C; ein neues Benachrichtigungssystem oder eine Autodarts-Liveintegration ist B. Unveröffentlichte Planungen erhalten noch keine Release-Nummer.
