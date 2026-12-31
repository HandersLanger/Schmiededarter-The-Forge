# THE FORGE 2.0.0.0-dev.2 – X01 simulator
- Open Testcenter → Autodarts Simulator. Choose a prepared local board and 2–5 local test profiles (or fictional defaults), then an X01 variant from the current catalog. One leg counts as one game in this simulator.
- Enter actual segments (S/D/T 1–20, Bull 25/50, Miss) or use the 180 shortcut if the current open visit permits it. Start scores 170/301/501, double/master IN/OUT. Bust rolls the visit back; actual darts still count. Start player rotates by leg.
- Correct the latest dart within the current leg, including a mistaken checkout or bust. Prior legs are immutable. Replaying the same event ID and content is ignored, a conflicting ID is rejected.
- Simulate disconnect, then use manual dart entry or record only a winner. In the latter case no performance record for that leg is exported. Reconnect resumes the virtual source.
- Testday completion calculates games, wins, +1 per win and +3 for daily winner, with explicit decider winner if tied. No extra games counted for decider. No monthly booking or multi-group play yet.
- JSON export contains normalized event IDs, session/leg/player context and result records. All records are simulator-only, unverified, unofficial. No claim about the actual Autodarts API shape. The live adapter must be verified later.
- Dedicated test localStorage key; no Firebase, credentials, FCM, API requests or changes to production code. Browser persistence, no cross-device sync. Export before reset. Existing dev.1 configuration is read-only.
- Tests: `node --test testcenter/simulator/engine.test.mjs testcenter/autodarts/control.test.mjs`.
