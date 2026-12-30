# Benachrichtigungen — Stufe 1
- App: persönliche Inbox und kontoweite Push-Präferenzen, initial aus. Inbox lädt die neuesten 100 Nachrichten. Nur der Lesestatus ist durch Spieler änderbar.
- Firestore: notifications/firestore-rules.fragment.txt innerhalb der bestehenden documents-Regeln ergänzen.
- Worker: test-inbox auf /notifications, authentifizierte Forge-Mitglieder, eigener UID-Pfad, höchstens ein Test pro Minute, ohne FCM. Worker-Branch feature/voting-week-2027. Keine automatische Zustellung in dieser Stufe.
- Test: in Spieler-App als Hansi anmelden, Mein Bereich > Benachrichtigungen, Testnachricht senden; Zähler, Markierung als gelesen, Filter, Opt-out und zweites Gerät prüfen.
- Nächste Stufe: FCM-Web-Push-Zertifikat (öffentlicher VAPID-Schlüssel), zweckgebundenes FCM-Dienstkonto mit minimaler Sendeberechtigung, privater Schlüssel nur als Cloudflare Runtime Secret, gerätespezifische Registrierung/Entfernung, sichere eigene Test-Push. Erst danach produktive Regeln und Terminplan freigeben. Kein Blaze-Wechsel für diese Architektur vorgesehen.
- Die Cron- und Votinglogik wurde nicht geändert. Keine echten Push-Nachrichten an Mitglieder in Stufe 1.
