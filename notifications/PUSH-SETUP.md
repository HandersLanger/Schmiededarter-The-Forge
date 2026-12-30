# Benachrichtigungen — Push-Pilot, Version 1.8.0.0

## Bereitstellung
1. Firebase-Projekt schmiededarter-the-forge, Projekteinstellungen > Cloud Messaging: FCM HTTP v1 API aktiv, Web Push certificate key pair erzeugen (vorhandenen Schlüssel weiterverwenden).
2. Google Cloud IAM > Service Accounts: separates Konto forge-fcm mit ausschließlich der Rolle Firebase Cloud Messaging API Admin (roles/firebasecloudmessaging.admin); JSON-Key nur in Cloudflare Runtime Secret speichern. Nicht in GitHub/Chat/Build-Variablen.
3. Cloudflare Workers & Pages > the-forge-worker > Settings > Variables and Secrets (Runtime):
   - Text FORGE_FCM_VAPID_KEY: öffentlicher Web-Push-Schlüssel.
   - Secret FORGE_FCM_SERVICE_ACCOUNT: vollständige JSON-Datei des FCM-Dienstkontos.
   - Text FORGE_PUSH_TEST_ENABLED: true.
   Vorhandene Worker-Variablen und Voting-Cron nicht entfernen.
4. Bestehende Firestore-Regeln stehen lassen; notifications/push-firestore-rules.fragment.txt innerhalb documents hinzufügen. Nur das vorhandene technische Worker-Konto darf Geräte-Token lesen oder schreiben.

## Pilot
Auf Hansi oder Admin anmelden, auf iOS PWA vom Home-Bildschirm öffnen. Mein Bereich > Benachrichtigungen: Push-Benachrichtigungen gewünscht, dieses Gerät verbinden, Browserberechtigung erlauben, Push-Test senden. FCM-Annahme ist nicht gleich Zustellung. Erneut im Hintergrund/geschlossen testen. Test auf ein Gerät pro Anfrage, min. 60 Sekunden Abstand. Andere Konten und automatischer Versand sind gesperrt. Kein Blaze-Wechsel geplant.

## Nach dem Test
Erst nach erfolgreichem realem Empfang: Gerätepflege (Token-Rotation, serverseitige Ablauf-/Logout-Sicherung, weitere Konten), echte Ereigniserzeugung, Opt-out-Abgleich unmittelbar vor Zustellung, deduplizierte Outbox, geplante Cron-Ereignisse und Popups. Keine produktiven Push-Ereignisse werden mit dieser Version gesendet.
