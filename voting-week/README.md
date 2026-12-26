# THE FORGE – Voting Week (Entwicklungszweig)

Eigenständige Seite unter `/voting-week/`; kein Eingriff in Root-`index.html`, Service Worker, Saison- oder Turnierdaten. Der unveränderte Katalog (8 Kategorien, 23 Varianten) stammt aus Version 1.3.0.6. Die erste Abstimmung ist für Januar/Februar 2027 vorgesehen.

## Zeitplan Europe/Berlin

| Zeitpunkt | Vorgang |
|---|---|
| 28.12.2026 00:00 | Kategoriephase öffnet |
| 30.12.2026 18:00 | Kategoriephase endet |
| 31.12.2026 18:00 | spätestes Ende Kategorien-Stichwahl |
| 01.01.2027 00:00 | Variantenphase öffnet |
| 03.01.2027 18:00 | Variantenphase endet |
| 04.01.2027 18:00 | spätestes Ende Varianten-Stichwahl |
| 05.01.2027 19:30 | vorgesehener erster regulärer Spieltag |

Alle Deadlines serverseitig. Scheduler prüft alle fünf Minuten; beim Öffnen, Abstimmen und Admin-Zugriff werden Veränderungen sofort geprüft. Die Wahl ist unabhängig vom Saisondokument. Falls nur eine Option freigegeben ist, wird sie automatisch übernommen. Bei Gleichstand 24h Stichwahl; bei erneutem Gleichstand einmalige zufällige Auswahl. Bei null Stimmen muss Admin entscheiden; kein erfundenes Ergebnis. Änderungen an der freigegebenen Auswahl sind nach Start gesperrt.

## Vor Live-Freigabe
1. Firebase-Projekt und vorhandene Firestore-Regeln prüfen. Das Modul braucht eine getrennte Functions-Codebase, Blaze/Cloud Scheduler und Firebase CLI-Zugang. Keine Produktionsdaten wurden im lokalen Test geschrieben.
2. Bestehende Regeln **nicht ersetzen**. Das Fragment `firestore-rules.fragment.txt` zeigt den benötigten Schutz für `votingWeekCycles` (keine Client-Lese- oder Schreibrechte; auch keine überlappende großzügige Wildcard). `modeDecisions/voting-week-*` darf ebenfalls nicht von Clients geändert werden. Andere Collections unverändert lassen. Login-Verknüpfungen und Wählerliste vor Freigabe mit Admin abgleichen.
3. Im Repository-Root `firebase deploy --config firebase.voting-week.json --only functions:forge-voting-week --project <bestätigtes-projekt>` ausführen (vorausgesetzt aktuelle CLI und Berechtigung). Die Functions nutzen bestehende Firebase Auth. Keine Admin-Service-Account-Schlüssel im Repository.
4. Isoliert mit Test-/Staging-Projekt und mindestens einem registrierten Spieler, einem Admin und einem nicht berechtigten Konto prüfen. Bei fehlender Funktion bleibt die Kandidatenseite nicht betriebsfähig; keine lokale Scheinabstimmung.
5. Admin öffnet die Seite `/voting-week/?cycle=2027-01`, stellt Katalog und Datum ein, klickt Freigeben. Die Wählerliste aus aktiven, verknüpften Spieler-/Mitgliedsdokumenten (plus bestehendes Hansi-Profil) wird eingefroren. Admin-Konto stimmt nicht ab. Keine realen Stimmen vor 28.12. 00:00. Anschließend Link teilen.
6. Bei endgültigem Ergebnis schreibt Backend genau einmal einen offiziellen `modeDecisions/voting-week-2027-01`-Datensatz. Kein Schreiben an Liga, Archiv, Bierdienst oder Turnier. Bestehende Dashboard-Integration und Push-Versand folgen in separaten Updates.

Weitere Zyklen legt der Admin über `?cycle=2027-03` usw. mit bestätigtem ersten Dienstag an. Vorhandene Zyklen können nicht überschrieben werden. Die automatische Anlage weiterer Zyklen und optionale geräteübergreifende Push-/Inbox-Anbindung sind noch nicht umgesetzt.

## Tests
`node --test voting-week/tests/*.test.cjs` im Root. Node.js Syntaxcheck für Engine, Backend und Frontend. Keine Emulator- oder echten Geräte-/Firebase-Integrationstests in diesem Prüfstand. Dienstplan, Katalog, Änderbarkeit, Fristen, Wählerschutz, keine Teststimmen, Stichwahl, Losentscheid, fehlende Stimmen und wiederholter Abschluss abgedeckt.

Keine produktive Veröffentlichung ohne Prüfung der tatsächlichen Firestore-Regeln und Funktionsbereitstellung.
