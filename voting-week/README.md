# THE FORGE – Voting Week (Cloudflare / Spark)

Eigenständige Seite `/voting-week/`; Root-Dashboard, Service Worker, Saison- und Turnierdaten unverändert. Unveränderter Katalog (8 Kategorien, 23 Varianten) aus Version 1.3.0.6. Erste Abstimmung: Januar/Februar 2027.

## Zeitplan Europe/Berlin

| Zeitpunkt | Vorgang |
|---|---|
| 30.12.2026 00:00 | Kategoriephase öffnet |
| 02.01.2027 18:00 | Kategoriephase endet · Variantenphase öffnet |
| 05.01.2027 18:00 | Variantenphase endet |
| 05.01.2027 19:30 | vorgesehener erster regulärer Spieltag |

Alle Deadlines serverseitig. Cron prüft alle fünf Minuten. Beim Öffnen, Abstimmen und Admin-Zugriff werden Veränderungen sofort geprüft. Wählerliste und Katalog werden eingefroren. Nur eine Option: automatische Übernahme; Gleichstand Januar/Februar 2027: sofortiger Losentscheid. Ab März/April unveränderte Standardparameter: 24h Stichwahl, erneut Gleichstand: Losentscheid; null Stimmen: Admin-Entscheidung. Die Wahl ist unabhängig vom Saisondokument.

## Bereitstellung – Spark + Cloudflare Worker

1. Firebase Authentication: eigenes technisches E-Mail/Passwort-Konto anlegen (z. B. forge-worker@the-forge.invalid), nicht als Spieler verknüpfen, nicht als Admin berechtigen. Kontopasswort nur als Cloudflare Secret hinterlegen. UID kopieren, in `firestore-rules.fragment.txt` den Platzhalter ersetzen und die beiden bestehenden Abschnitte 06 und 13 gezielt aktualisieren. Nicht die gesamten produktiven Regeln ersetzen. Kein Service-Account-Generalschlüssel nötig.
2. Eigenen Cloudflare Worker `the-forge-worker` erstellen. GitHub-Quelle: dieser Feature-Zweig. Konfiguration aus `voting-week/worker/wrangler.toml`, Deploy-Befehl aus Repo-Root: `npx wrangler deploy --config voting-week/worker/wrangler.toml`. Alternativ mit Wrangler CLI in autorisiertem Cloudflare-Konto deployen. Keine Änderungen an Backstage.
3. Worker-Variablen setzen: `FIREBASE_WEB_API_KEY` (öffentlicher Wert aus bestehender firebase-config.js), `FORGE_WORKER_UID` (UID aus Schritt 1), `FORGE_WORKER_EMAIL` (technisches Konto). `FORGE_WORKER_PASSWORD` unbedingt als verschlüsseltes Secret. Keine Werte ins Repository schreiben. Cron Trigger alle fünf Minuten laut wrangler.toml.
4. Überprüfen, dass der Worker bereitgestellt ist, mit der korrekten Worker-URL `voting-week/worker-config.js` konfigurieren. Die eigentliche GitHub Pages Veröffentlichung erst nach isolierter Prüfung; derzeit ist die URL absichtlich leer. Test-/Staging-Projekt und/oder separater Testzyklus vor Produktionsfreigabe, ohne Liga zu verändern.
5. Admin öffnet `/voting-week/?cycle=2027-01`, stellt Katalog und Datum ein, klickt Freigeben. Wählerliste aus aktiven, verknüpften Spieler-/Mitgliedsdokumenten des aktivierten Saison-Kaders (plus Hansi nur bei Kaderzuordnung) wird eingefroren. Nur Adminkonto lädt die Wählerliste, technisch begrenztes Konto liest keine Spieler-/Mitgliedsdaten. Admin-Konto stimmt nicht ab. Keine realen Stimmen vor 30.12. 00:00 für den Auftakt. Falls ein früherer Zyklus existiert, kann nur eine noch nicht entschiedene erste Phase über den Admin-Button mit Stimmenerhalt umgestellt werden. /health zeigt die Worker-Version und die Auftaktfristen. Push ist noch nicht angebunden. Anschließend Link teilen.
6. Bei endgültigem Ergebnis werden der finale Zustand und genau ein offizieller `modeDecisions/voting-week-2027-01`-Datensatz atomar geschrieben. Keine Writes an Liga, Archiv, Bierdienst oder Turnier. Dashboard-Integration und Push-Versand folgen separat.

Weitere Zyklen legt der Admin über `?cycle=2027-03` usw. mit bestätigtem ersten Dienstag an. Vorhandene Zyklen können nicht überschrieben werden. Automatische Anlage weiterer Zyklen und Push-/Inbox-Anbindung sind noch offen.

Der ursprüngliche Entwurf mit Firebase Cloud Functions (firebase.voting-week.json und functions/index.cjs) bleibt als historische Alternative erhalten, wird **nicht bereitgestellt**. Kein Wechsel auf Blaze. Die Abstimmungsengine ist gemeinsam nutzbar.

## Verifikation und Sicherheit

`node --test voting-week/tests/*.test.*` prüft die Engine und die Worker-Schnittstelle mit simuliertem Firebase REST, einschließlich ungültiger/fehlender Anmeldung, fehlender Berechtigung, Fälschungsschutz, Frist, Wiederholung, Konflikt, atomarem Abschluss. Abhängigkeit von echter Firebase- und Cloudflare-Anbindung bleibt offen. Browser fragt nur sichtbar einmal pro Minute (bei Ablauf schneller); Cron alle fünf Minuten. Tatsächliche kostenlose Kontingente und CPU-Limits müssen in Cloudflare bei Testausführung geprüft werden.
