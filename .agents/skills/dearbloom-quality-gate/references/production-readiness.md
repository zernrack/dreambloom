# Release checklist, smoke tests and rollback

Freeze a SHA. Run the sequential gate on isolated data, audit dependencies and client assets, verify real preview headers and origin, record simulated versus live evidence and assign operators. Separate approval for live inspection, configuration, migration, merge, smoke writes, email, rollback and launch. Block on critical or relevant high defects, incomplete recovery or a failed mandatory gate. Record Worker and database recovery separately.

Use the [operator plan](../../../../docs/operations/production-readiness.md), [migration controls](../../../../docs/operations/database-release.md) and [decision record](../../../../docs/releases/initial-release.md).
