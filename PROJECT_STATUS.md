# THE FORGE – Projektstatus
Stand: 2026-12-11

PWA für die Schmiededarter. Saison 2026 mit historischen Spieltagen; Autodarts-Funktionen für 2027 vorgesehen, Freigabe erst nach erfolgreicher Integration. Spieler- und Adminbereiche, Liga, Archiv, Statistik und Bierdienst sind Entwicklungsbereiche. Formkurve nur für die laufende Saison. Aktuelle Repository-Version: 0.9.7.2 (Startup Cache Fix), in index.html und version.json verifiziert. Deployment und installiertes Gerät noch nicht verifiziert.

## Offen
- Neues rundes App-Icon mit Metallblech und schwarzem Hintergrund auf installiertem Gerät prüfen; zuletzt wurde noch das alte Icon angezeigt.
- Update-Dialog darf nicht bei jedem Start erneut erscheinen; Regression prüfen.
- Keine Layoutänderung ohne Auftrag.

## Arbeitsweise
Zuerst diese Datei und ARCHITECTURE.md lesen, bei UI-Aufgaben DESIGN_GUIDE.md. Nur betroffene Codebereiche abrufen; große/minifizierte Zeilen vor Ausgabe filtern. Änderungen klein halten, Tests und Commit prüfen, Status und CHANGELOG.md nach jedem Update ergänzen. Ungeprüfte Funktionen und Versionen ausdrücklich kennzeichnen. Keine Zugangsdaten oder Spielerdaten in Dokumentation aufnehmen.
