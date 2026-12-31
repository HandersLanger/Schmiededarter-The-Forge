# Saison 2027 – manuelle Übergangslösung (1.9.2.0)
Die bisherige 2026er Bedienung wird mit den saisongebundenen Dokumenten für 2027 verwendet.
- Admin: Aktueller Spieltag → Teilnehmer/Gäste → Gruppen einteilen → Start- und Anwurfreihenfolge → Siege erfassen → offiziellen Abschluss bestätigen.
- Entwürfe bleiben lokal auf dem Admin-Gerät; Live-Sitzungen besitzen eine eindeutige Sitzungs-ID. Kein paralleler Schreibzugriff eines zweiten Geräts. Spieltag erst am tatsächlichen Termin starten.
- Erster Spieltag per Los, danach Ligareihenfolge. Gäste erhalten keine Ligapunkte oder Titel.
- Eine Transaktion sichert den vorherigen Stand und schreibt Archiv und Ligatabelle. Unveränderten letzten Abschluss nur vor Monatsabschluss zurücksetzen.
- Offizielle Monatswertung: alle Termine erledigt oder abgesagt, Siege, dann Siegquote, dann administrativ bestätigter Decider. +5 einmalig. Bei nachträglicher Spieltagsabsage den Monatsabschluss im Admin prüfen.
- Autodarts soll später dieselbe Ergebnis-/Abschlusslogik speisen. Keine zusätzliche Dauerabfrage, kein neuer Dienst und keine neuen Firestore-Regeln erforderlich. Keine neuen Statistik-Pushs in diesem Release.
- Test: node --test statistics/manual-matchday.test.mjs. Vor produktivem Einsatz die Bedienung im Admin prüfen; keine fiktiven Ergebnisse in die echte Liga schreiben.
