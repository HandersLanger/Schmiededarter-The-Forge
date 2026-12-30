# THE FORGE – Projektstatus
Stand: 2026-12-30

PWA für die Schmiededarter. Saison 2026 mit historischen Spieltagen; Autodarts-Funktionen für 2027 vorgesehen, Freigabe erst nach erfolgreicher Integration. Spieler- und Adminbereiche, Liga, Archiv, Statistik und Bierdienst sind Entwicklungsbereiche. Formkurve nur für die laufende Saison. Aktuelle Repository-Version: 1.4.0.1 (dezente Voting-Diagrammbeschriftung). Geräteprüfung der letzten UI-Updates offen.

## Offen
- Neues rundes App-Icon mit Metallblech und schwarzem Hintergrund auf installiertem Gerät prüfen; zuletzt wurde noch das alte Icon angezeigt.
- Update-Dialog darf nicht bei jedem Start erneut erscheinen; Regression prüfen.
- Keine Layoutänderung ohne Auftrag.

## Arbeitsweise
Zuerst diese Datei, ARCHITECTURE.md und VERSIONING.md lesen; bei UI-Aufgaben DESIGN_GUIDE.md. Die Versionsklassifikation vor jedem Release ist verbindlich. Nur betroffene Codebereiche abrufen; große/minifizierte Zeilen vor Ausgabe filtern. Änderungen klein halten, Tests und Commit prüfen, Status und CHANGELOG.md nach jedem Update ergänzen. Ungeprüfte Funktionen und Versionen ausdrücklich kennzeichnen. Keine Zugangsdaten oder Spielerdaten in Dokumentation aufnehmen.

## Vorbereiteter Saisonabschluss 2026
- Neue Admin-Kachel Saisonabschluss Liga; erst nach Ergebnisprüfung und Eingabe des ersten Spieltags 2027 wird die Recap-Ansicht aktiviert. Kein Saisonabschluss durch Deployment.
- Der Abschluss schreibt nur das Feld seasonRecap im bestehenden Saisondokument, nicht die eigentliche Ligatabelle oder Historie. Veröffentlichung kann zurückgenommen werden.
- Isolierte Funktionstests für Freigabe, Rücknahme, Anzeige, Countdown und alle Joker erfolgreich. Produktions-Firestore-Berechtigungen für den neuen Abschluss-Schreibvorgang und Handy-Darstellung noch nicht live verifiziert.

## Automatischer Abschluss 2026 (1.3.0.1)
- Der reguläre Ligabetrieb endet am 22.12.; der 29.12. ist ausschließlich Turnier. Admin-Anmeldung prüft die bereits gespeicherten Ligaergebnisse und vergibt den Dezemberbonus höchstens einmal. Bei offener Entscheidung oder inkonsistenten Bestandsdaten bleibt der Abschluss offen und meldet den Grund.
- Nach erfolgreicher Prüfung wird der Recap automatisch veröffentlicht, sofern er nicht bewusst zurückgenommen wurde. Der Folgetermin kann später gesetzt werden.
- Syntaxprüfung und lokale Modul-/Integrationssimulationen erfolgreich. Keine Produktions-Firestore-Schreibvorgänge im Test, Geräteprüfung offen.

## 1.3.0.2 – Eigenständiger Monatsabschluss
- Monatsbonus auch ohne Saisonfreigabe. Automatische Ehrung im echten Dashboard, einmal nach Bestätigung pro Spieler und Gerät.
- Importzählung bis 08.12. geprüft (9 frühere Monatssiege) und als sichere Referenz berücksichtigt. Monatsstatus in Champion Control. Lokale Tests inklusive verweigerter Recap-Transaktion erfolgreich; Produktionsverbuchung noch offen.

## 1.3.0.3 – Recap-Freigabe
- Falschen Konflikt bei unveränderten Daten beseitigt; bei tatsächlichen Ergebnisänderungen wird die Vorschau neu geladen und Bestätigung zurückgesetzt. Konkurrierende automatische Recap-Veröffentlichung behandelt. Lokale Tests erfolgreich; Live-Firestore nicht getestet.

## 1.3.0.4 – Saisonabschluss Speicherfix
- Tatsächlich gemeldeten Firestore-Fehler „Nested arrays are not supported“ im Recap-Award-Datenformat beseitigt. Automatische/manuelle Veröffentlichung und Monatsanzeige mit kompatibler Datenstruktur lokal geprüft; produktive Verbuchung noch nicht verifiziert.


## 2026-12-30 – Saisonsteuerung 1.3.0.8
- Manueller Wechsel über separate, admin-authentifizierte Saisonsteuerung. Firebase-Datenänderung erst bei Admin-Bestätigung. Vorhandene 2027-Daten werden nicht überschrieben.
- Kader aus 2026 plus weitere Spielerprofile; 2027 startet mit Nullwerten, 2026 bleibt in Archiv und Gesamtstatistik. 43 vorläufige Dienstagstermine ohne Juli/August.
- Syntax/Planungslogik geprüft, Live-Firebase- und Geräteprüfung offen. 2027-Spieltagsabschluss, Bierdienst, Autodarts, Push- und Voting-Integration bleiben separate Aufgaben.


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

## 1.4.0.0 – 30.12.2026
Die Release-Nummer bildet nun den neuen Funktionsumfang ab. Versionssystematik in VERSIONING.md festgelegt; historische Release-Nummern bleiben unverändert. Versionsvergleich und JavaScript-Syntax geprüft. Keine Laufzeitlogik, Abstimmung oder Firebase-Daten geändert.


## 1.4.0.1 – 30.12.2026
Reine Designkorrektur: Dashboard-Stimmenzahl, Prozentwert und Beteiligung auf 13 px mit ruhiger Schriftstärke gesetzt; keine Berechnungs- oder Datenänderungen. JS-Syntax geprüft; Sichttest offen.
