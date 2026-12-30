# THE FORGE – Architekturübersicht

## Verifizierte Einstiegspunkte (2026-12-11)
- `index.html`: HTML-Einstieg, umfangreiche eingebettete CSS-Regeln; UI-Bereiche für Dashboard, Liga, Admin und Spieltag. Verweist auf `manifest.webmanifest`, `forge-app-icon.png` und `sw.js`.
- `sw.js`: Service Worker; skipWaiting, clients.claim und Navigation mit no-store.
- `manifest.webmanifest` und `forge-app-icon.png`: im HTML referenziert; Inhalt separat prüfen.

## Entwicklungsregeln
Die vollständige Dateiliste und weitere Modulzuordnungen sind noch nicht verifiziert. Bei Bedarf gezielt ergänzen. Große Dateien nicht komplett in den Chat ausgeben; auch einzelne CSS-Zeilen können sehr groß sein. Tool-Ergebnisse auf relevante Ausschnitte und Metadaten reduzieren. Kleine Änderungen lokal am betroffenen Bereich vorbereiten; falls die Schnittstelle nur vollständigen Dateiersatz unterstützt, Inhalte innerhalb der Verarbeitung halten und nicht in den Chat kopieren. Keine ungefragte Migration oder Refaktorierung. Login, Navigation, Saisonfilter und Update-Verhalten bei relevanten Änderungen testen. Dokumentation nach Änderungen aktualisieren.

## Ergänzung 2026-12-22
- `season-recap.js`: isolierte Datenvalidierung, Saisonabschluss-Modell, Countdown und DOM-Ausgabe. `index.html` integriert die Liga-Admin-Vorschau und den offiziellen Abschluss als Transaktion auf `seasons/2026.seasonRecap` mit finalem Tabellen-Snapshot; keine neue Sammlung, keine automatische Veröffentlichung.
- `season-recap.test.mjs`: Modell-/DOM-Tests sowie simulierte Admin- und Spieler-Integration ohne echte Firestore-Schreibvorgänge.
- `season-final.js` und `season-final.test.mjs`: separater Turnierbereich The Grand Score, inklusive frei wählbarem Jokerpool.

## Ergänzung 2026-12-23
- `league-close.js`: isolierte Abschlussprüfung für Dezember 2026; transaktionale Nachholung auf Admin-Anmeldung, bei offiziellem Spieltagsabschluss und im Saisonabschluss-Menü. Marker `decemberClosure` im vorhandenen Historien-Payload; keine zusätzliche Sammlung. Historische Monatszählung wird vor der Bonusvergabe geprüft, bei Abweichung keine automatische Buchung. Die automatische Veröffentlichung respektiert eine explizite Rücknahme.
- `league-close.test.mjs`: Regressionstests für Kalendergrenze, 29.12., Nachholung, doppelte Bonusvergabe, Decider, widersprüchliche Bestandsdaten und Wiederöffnung. Bei fehlendem Folgetermin zeigt der Recap „Termin folgt“.

## 1.3.0.2 – Unabhängige Monatswertung
- Monatsabschluss und Saison-Recap laufen in separaten Transaktionen; Historienmarker und +5 werden atomar und zuerst gesichert. Ein Fehler im Recap kann den Monatsabschluss nicht mehr zurückrollen.
- Popup wird vom gespeicherten Historienmarker unabhängig vom Recap angesteuert, mit Wiederholung beim Dashboard-Wechsel und nach dem Intro, solange nicht bestätigt.

## 1.3.0.3 – Recap-Freigabe
- Vorschau liest Ligatabelle und Historie innerhalb derselben Lesetransaktion. Kanonischer Vergleich der sportlich relevanten Inhalte und der Monatsmarkierung erkennt tatsächliche Änderungen unabhängig von der Objektfeldreihenfolge. Parallele automatische Veröffentlichung erlaubt das Speichern des bestätigten Saisonstartdatums, ohne Ergebnisse zu überschreiben.

## 1.3.0.4 – Firestore-Datenformat
- `encodeRecapAward` speichert die Monatsauswertung mit `days: [{date, winners}]` anstelle nicht unterstützter verschachtelter Arrays. `decodeRecapAward` stellt das bestehende UI-Format wieder her. Beide Publikationspfade nutzen den Encoder. Tests simulieren Firestore-Array- und Undefined-Validierung.

## 1.3.0.7 – The Grand Score: Spieleransicht
- `grand-score-live.js` und `grand-score-live.css`: ausschließlich lesende Turnieransicht (Dashboard, Live-Wertung, eigene Teammarkierung, Teams, Rundenergebnisse, Podium); nutzt die vorhandene Saison-2026-Lesebeobachtung.
- `season-final.js` bleibt die alleinige lokale Wertungsquelle. Nur die bestätigte öffentliche Projektion wird mit `eventId` und `revision` als JSON-String im Feld `seasons/2026.grandScoreLiveJson` transaktional veröffentlicht. Lokaler Rohscore, Teilnehmerauswahl und nicht gewählte Joker bleiben lokal. Keine zusätzliche Sammlung oder Ligaänderung.
- Neuanlage, erneutes Öffnen, Rundenabschluss, Rücknahme, Jokerwahl und bestätigtes Zurücksetzen synchronisieren; Konfliktprüfung verhindert das Überschreiben eines neueren bzw. fremden Events. Bei Netzwerkfehlern bleibt das Turnier lokal spielbar, die Synchronisierung wird wiederholt. Ein leerer Entwurf löscht niemals veröffentlichte Daten.
- `grand-score-live.test.mjs`: Projektion, Synchronisierungsgrenzen, Konflikte, Reset, Wiedergabe, Rundenergebnisse, Navigation und Integration; reale Firebase-Verbindung muss auf dem Admin-Gerät geprüft werden.



## Saisonsteuerung 2027 (30.12.2026)
- `season-control.mjs` enthält explizite, deterministische Prüfungen und Planung. `testcenter/season-rollover/index.html` ist die Admin-Saisonsteuerung, mit lokaler JSON-Sicherung und transaktionalen Firestore-Schreibvorgängen. `seasons/control.activeSeason` ist die manuelle Saisonreferenz (Default 2026). `seasons/2027` enthält den Kader (rows und roster), `seasons/2027/history/calendar-2027` die vorläufige Terminliste. Nur die autorisierte Admin-Sitzung kann über die Oberfläche Änderungen auslösen.
- Der 2026-Abschluss wird gelesen, nicht kopiert oder zurückgesetzt. Anwendung bleibt für Autodarts/Bierdienst und tatsächliche Spieltagserfassung 2027 in Vorbereitung; die Kader-Mitgliedschaft im Teilnahme-Frontend ersetzt keine Firestore-Sicherheitsregel. End-to-End-Test mit Live-Firebase ausstehend.


## 1.3.0.9 – 30.12.2026
Leere 2027-Platzhalter mit Einstellungen werden per Merge übernommen, sofern keinerlei vorhandener Kader, Ergebnis-, Historien- oder Bierdienstdaten erkannt werden. Die Saisonsteuerung läuft im eingebetteten Adminbereich. Sperrgründe und Sicherungsstatus sind sichtbar. Keine produktive Datenänderung durch Deployment; Live-Test ausstehend.


## 1.3.0.10 – 30.12.2026
Die laufende Spieltagshistorie liest das aktive Saisonjahr, zeigt zu Saisonbeginn den Januar mit geplanten Terminen und belässt 2026 im Liga-Archiv. Historische Abschlusstabellen 2025/2026 sind in persönlichen Statistiken aufklappbar, ohne Navigation aus dem Profil. Statistik-Standardjahr folgt dem manuellen Saisonzeiger. Nur lesende UI-Änderungen; Syntax- und Filtertests erfolgreich, Live-Geräteprüfung offen.


## 1.3.0.11 – 30.12.2026
Voting Control und reale, Worker-basierte Voting-Week-Kachel in Admin-/Spieler-App. Sonderfristen ausschließlich 2027-01-05 (02.01. und 05.01. 18 Uhr, sofortiger Losentscheid); reguläre Zyklen unverändert. Worker-Branch `feature/voting-week-2027` aktualisiert, 10 lokale Tests erfolgreich und HTTPS /health bestätigt. Echte Freigabe erfordert Admin-Aktion im Voting Control; Stimmen verbleiben im Worker und Firebase. Ergebnis liest offizielle modeDecisions. Push-Zustellung/Erinnerungen noch nicht angebunden; Zeitpunkte sind für Auftakt hinterlegt.


## 1.3.0.12 – 30.12.2026
Voting-Phase, Restlaufzeit und Deadline in voller Breite. Die Auswahlkacheln werden nach Katalog sortiert und bei identischer Phase/Optionen nicht neu aufgebaut. Dashboard zeigt zusammengefasste Teilnahme und bis zu drei führende Optionen für berechtigte Spieler sowie Admin. Sechs lokale Reihenfolge-/DOM-Identitätstests und JS-Syntaxprüfungen erfolgreich; realer Sichttest offen. Keine Änderung der Abstimmungsdaten, Fristen, Firebase-Regeln oder Worker-Logik.


## 1.3.0.13 – 30.12.2026
Abstimmungsübersicht auf Admin- und Spieler-Dashboard als horizontales Balkendiagramm (bis zu drei führende Optionen; Prozentanteile bezogen auf alle abgegebenen Stimmen, Teilnahme bezogen auf Wahlberechtigte). Null-Stimmen-Fall und mehr als drei Optionen berücksichtigt. 9 lokale Berechnungschecks und JS-Syntaxprüfung bestanden; Sichtprüfung in installierter App offen. Keine Daten- oder Abstimmungsänderung.


## Releaseklassifikation
Die vierstellige Versionssystematik in `VERSIONING.md` ist vor jedem Update zu beachten. `APP_VERSION` und `version.json` sind gemeinsam zu aktualisieren.
