# Environment isolation

Use only direct pinned development and new test schemas. Never bind previews to production. Check local exemptions are impossible on deployed origins. See `docs/architecture/data-model.md`.

Apply [Security regression and release checks](security-audit-matrix.md) when reviewing environment isolation.

At release, check [release checklist, smoke tests and rollback](production-readiness.md).
