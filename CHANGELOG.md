# THE FORGE – Changelog

## 1.4.0.1 – 30.12.2026
- Reine Designkorrektur: Dashboard-Stimmenzahl, Prozentwert und Beteiligung auf 13 px mit ruhiger Schriftstärke gesetzt; keine Berechnungs- oder Datenänderungen. JS-Syntax geprüft; Sichttest offen.

## 1.4.0.0 – 30.12.2026
- Funktionspaket Saison 2027 & Voting Week: korrekte Einordnung statt reiner Design-Release-Nummer.
- Verbindliche vierstellige Versionssystematik in VERSIONING.md, bestehende Historie bleibt unverändert.
- Keine Funktions- oder Datenänderungen durch diesen Metadatenrelease.


## 1.3.0.13 – 30.12.2026
- Abstimmungsübersicht auf Admin- und Spieler-Dashboard als horizontales Balkendiagramm (bis zu drei führende Optionen; Prozentanteile bezogen auf alle abgegebenen Stimmen, Teilnahme bezogen auf Wahlberechtigte). Null-Stimmen-Fall und mehr als drei Optionen berücksichtigt. 9 lokale Berechnungschecks und JS-Syntaxprüfung bestanden; Sichtprüfung in installierter App offen. Keine Daten- oder Abstimmungsänderung.

## 1.3.0.12 – 30.12.2026
- Voting-Phase, Restlaufzeit und Deadline in voller Breite. Die Auswahlkacheln werden nach Katalog sortiert und bei identischer Phase/Optionen nicht neu aufgebaut. Dashboard zeigt zusammengefasste Teilnahme und bis zu drei führende Optionen für berechtigte Spieler sowie Admin. Sechs lokale Reihenfolge-/DOM-Identitätstests und JS-Syntaxprüfungen erfolgreich; realer Sichttest offen. Keine Änderung der Abstimmungsdaten, Fristen, Firebase-Regeln oder Worker-Logik.

## 1.3.0.11 – 30.12.2026
- Voting Control und reale, Worker-basierte Voting-Week-Kachel in Admin-/Spieler-App. Sonderfristen ausschließlich 2027-01-05 (02.01. und 05.01. 18 Uhr, sofortiger Losentscheid); reguläre Zyklen unverändert. Worker-Branch `feature/voting-week-2027` aktualisiert, 10 lokale Tests erfolgreich und HTTPS /health bestätigt. Echte Freigabe erfordert Admin-Aktion im Voting Control; Stimmen verbleiben im Worker und Firebase. Ergebnis liest offizielle modeDecisions. Push-Zustellung/Erinnerungen noch nicht angebunden; Zeitpunkte sind für Auftakt hinterlegt.

## 1.3.0.10 – 30.12.2026
- Die laufende Spieltagshistorie liest das aktive Saisonjahr, zeigt zu Saisonbeginn den Januar mit geplanten Terminen und belässt 2026 im Liga-Archiv. Historische Abschlusstabellen 2025/2026 sind in persönlichen Statistiken aufklappbar, ohne Navigation aus dem Profil. Statistik-Standardjahr folgt dem manuellen Saisonzeiger. Nur lesende UI-Änderungen; Syntax- und Filtertests erfolgreich, Live-Geräteprüfung offen.

## 1.3.0.9 – 30.12.2026
- Leeres vorhandenes 2027-Dokument wird als Platzhalter erkannt und transaktional mit Merge vorbereitet. Vorhandene historische Daten bleiben geschützt.
- Konkrete Freigabegründe für Vorbereitung/Aktivierung; Sicherungsstatus sichtbar. Saisonverwaltung direkt im Adminbereich, keine unnötigen Navigationsbuttons.
- 15 lokale Modell-/Schutzprüfungen und Syntaxprüfungen erfolgreich; realer Aktivierungstest offen.

## 1.3.0.8 – 30.12.2026
- Admin-Saisonsteuerung mit Sicherung, Kader-Auswahl, getrenntem Vorbereiten und Aktivieren sowie späterem Ergänzen.
- Aktive Saison über `seasons/control` statt Kalenderjahr; 2026-Abschluss bleibt archiviert.
- 2027-Anlage nur bei leeren Zieldokumenten und geprüftem Abschluss; 43 vorläufige Kalendertage. Kein automatischer Datenwechsel durch Deployment.
- Syntaxprüfung und simulierte Planungs-/Schutzprüfungen erfolgreich; realer Firebase-End-to-End-Test durch Admin ausstehend. Spieltagserfassung, Bierdienst und Autodarts 2027 nicht freigegeben.

## 1.3.0.7 – 29.12.2026
- The Grand Score im Spieler-Dashboard: Live-Wertung, Teams, Rundenergebnisse, Joker, Anwurfreihenfolge und Siegerpodest.
- Transaktionale Veröffentlichung bestätigter Turnierdaten aus der Admin-App; keine Änderung an Ligadaten oder Wertungsregeln.

## 2026-12-23 – 1.3.0.4 Firebase Saisonabschluss Speicherfix
- Firestore-kompatibles Monatsauswertungsformat für beide Recap-Publikationspfade, vollständige Rückwandlung für das Pop-up.
- Syntaxprüfung und Regressionstests inklusive simulierter Firebase-Speicherrestriktion bestanden.

## 2026-12-23 – 1.3.0.3 Saisonabschluss Vorschau-Fix
- Sportdaten werden inhaltlich verglichen; Feldreihenfolge, JSON-Formatierung und sachfremde Änderungen blockieren die Freigabe nicht mehr.
- Echte Änderungen erfordern erneute Prüfung; parallele Recap-Veröffentlichung kann bestätigten Saisonstart übernehmen.
- Lokale Syntax- und Regressionstests bestanden.

## 2026-12-23 – 1.3.0.2 Eigenständiger Monatsabschluss
- Dezemberbonus und Monatsmarker unabhängig vom Saisonabschluss; getrennte Transaktionen.
- Automatisches Monatsfenster im Spieler-Dashboard, Bestätigung pro Profil/Gerät, erneutes Aufrufen über Monatskachel.
- Status und Retry im Champion Control. Tests mit blockierter Recap-Veröffentlichung bestanden.

## 2026-12-23 – 1.3.0.1 Monats- & Saisonabschluss
- Dezemberabschluss nach dem 22.12., Nachholung beim Admin-Start, Abgleich und transaktionaler Schutz vor doppelter Bonusvergabe; Abschlussturnier ohne Ligawertung.
- Automatischer Recap nach erfolgreicher Monatswertung, Folgetermin nachtragbar. Monatsanzeige und Ehrung aktualisiert, Design beibehalten.
- Lokale Syntax- und Regressionstests erfolgreich; Live-Firestore und installiertes Gerät noch nicht verifiziert.

## 2026-12-22 – 1.3.0.0 Season Recap & Joker-Freigabe
- Separates Liga-Saisonabschluss-Dashboard, Admin-Vorschau und explizite, widerrufbare Veröffentlichung eines Abschlusstabellen-Snapshots.
- Drei weitere Joker optional freigegeben; alle 29 Karten sind einzeln aktivierbar, 26 standardmäßig aktiv.
- Syntaxprüfung und isolierte Funktionstests erfolgreich; Live-Veröffentlichung der Saison und Geräteprüfung noch offen.

## 2026-12-11 – 0.9.7.3 Adaptive Icon Fix
- Separates maskable SVG mit schwarzem Hintergrund; bestehendes PNG bleibt erhalten.
- Manifest und Versionsangaben aktualisiert. Android/Brave-Installation noch zu testen.

## 2026-12-11 – Entwicklungsdokumentation
- Projektstatus, Designrichtlinien, Architekturübersicht und Changelog eingeführt.
- Keine Änderung am App-Code, an Spielerdaten oder an der App-Versionsnummer.
- Frühere Releases sind hier noch nicht rekonstruiert.

## Vorlage für weitere Updates
Datum / verifizierte Version / Commit / Änderungen / Tests / offene Punkte.

