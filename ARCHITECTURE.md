# THE FORGE – Architekturübersicht

## Verifizierte Einstiegspunkte (2026-12-11)
- `index.html`: HTML-Einstieg, umfangreiche eingebettete CSS-Regeln; UI-Bereiche für Dashboard, Liga, Admin und Spieltag. Verweist auf `manifest.webmanifest`, `forge-app-icon.png` und `sw.js`.
- `sw.js`: Service Worker; skipWaiting, clients.claim und Navigation mit no-store.
- `manifest.webmanifest` und `forge-app-icon.png`: im HTML referenziert; Inhalt separat prüfen.

## Entwicklungsregeln
Die vollständige Dateiliste und weitere Modulzuordnungen sind noch nicht verifiziert. Bei Bedarf gezielt ergänzen. Große Dateien nicht komplett in den Chat ausgeben; auch einzelne CSS-Zeilen können sehr groß sein. Tool-Ergebnisse auf relevante Ausschnitte und Metadaten reduzieren. Kleine Änderungen lokal am betroffenen Bereich vorbereiten; falls die Schnittstelle nur vollständigen Dateiersatz unterstützt, Inhalte innerhalb der Verarbeitung halten und nicht in den Chat kopieren. Keine ungefragte Migration oder Refaktorierung. Login, Navigation, Saisonfilter und Update-Verhalten bei relevanten Änderungen testen. Dokumentation nach Änderungen aktualisieren.
