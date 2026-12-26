# Notification center test module

Standalone, isolated from the production dashboard, with local-only test storage keyed by a signed-in Forge UID or guest test mode. No Firestore writes, no real push requests, no automated cron scheduling. The test data is synthetic.

`node --test testcenter/notifications/notification-model.test.mjs`

## Future live connection
- Firestore per-user notification inbox and preferences, explicit security rules, server-only deterministic event IDs and deduplication.
- Actual background push delivery via a scoped service worker and authorized push sender; opt-in/permission/device subscription and unsubscribe/cleanup; no secret in GitHub or browser. Test permission and delivery before production integration.
- Scheduler in Europe/Berlin: attendance Friday 12:00 all, Monday 18:00 and Tuesday 12:00 missing; beer Monday 18:00 and Tuesday 17:00 current responsible, free round all. Takeover informs previous; replacement gets later reminder; after first reminder automated reassignment tells both unless a voluntary takeover (previous only). Registration popup is immediate, no push. No Game On, group-change or app-update message.
- Official daily/monthly close events, last matchday only monthly result, aggregate personal achievement messages, Voting Week phase start, 24-hour reminder for missing ballots, runoff, result.
- Recheck actual targeting, time boundaries, archived profiles, guests, retry and delivery behavior with isolated test data before enabling any real recipients. This UI is not a real scheduler or push backend.
