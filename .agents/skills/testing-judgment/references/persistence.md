# Persistence

Use an isolated instance of the actual storage engine when its behaviour determines the result. Keep fixtures out of shared data. Dispose of resources after the check.

For atomicity force a later write to fail after the first can succeed. Reuse the existing fixture. Check that the transaction ended and the original state is intact. Use another connection when commit visibility matters. A second reader alone can miss a pending transaction. Avoid copying schema setup for one case. For uniqueness start competing operations on separate connections with the same key and different payloads. Verify the agreed winner or rejection semantics and inspect for duplicates, lost updates and orphan rows. Avoid sleep-based timing.

For migrations verify representative existing rows survive an upgrade. Check a fresh install when the path differs. A one-time upgrade rehearsal can be enough. Keep a repeating test when a supported upgrade path or continuing invariant is at risk.
