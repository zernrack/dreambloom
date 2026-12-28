# Authorization, rate limits and Turnstile

Map every JSON operation to scope and exact configured origin. Check current session expiry and revocation in SQL. Never merge equal candidates. Require a single winning redemption, purpose-bound expiring OTP, challenge and cross-flow budgets, neutral recovery and exact Siteverify action and host. Keep secrets and addresses out of logs.

Use the [shared guidance](../../../../docs/security/authorization-matrix.md) and [release checklist](../../../../docs/operations/security.md).

## Production identity checks

Require independent target pins, exact origin, scoped __Host- cookies and per-request scope. Verify real mail only with explicit recipient approval. Recheck single-use replacement, proof actions, failure paths and budgets after changes. Escalate recovery abuse without soliciting codes or bypassing verification.

Use the [operator plan](../../../../docs/operations/production-readiness.md), [migration controls](../../../../docs/operations/database-release.md) and [decision record](../../../../docs/releases/initial-release.md).
