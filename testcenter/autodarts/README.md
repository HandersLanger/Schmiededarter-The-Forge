# THE FORGE 2.0.0.0-dev.1
Local test-only Autodarts Control; not an Autodarts integration.

- Open Testcenter → Autodarts Control. Add, edit, pause or remove boards and add, edit or remove locally entered test-profile mappings. External IDs remain optional and unverified.
- Example data are fictional. No credentials, real Autodarts requests, Firebase reads/writes or Push messages. The page itself is publicly reachable like the other static GitHub Pages; no production data is loaded. Data remain in a dedicated localStorage key on that browser. Do not enter credentials.
- Export/import local JSON backups, inspect the bounded local change log or explicitly reset test data. Import whitelists supported fields and validates all entries before replacement.
- Live connection, verified identity binding to the active league roster, and real results are subsequent steps. No fabricated connection status.
- Test: `node --test testcenter/autodarts/control.test.mjs`.
- Dev branch: `feature/autodarts-2-0`; only isolated testcenter static files are mirrored to main so GitHub Pages can serve them. The 1.9.3.1 dashboard link and hide-admin-voting-chart changes are the sole changes to the existing app. No production season, rules, or worker changes.
