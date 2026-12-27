# One instant per garden

Creation suggests a browser timezone and lets the owner override it. Only season and validated IANA zone go into the server calculation. Named regional zones and UTC are supported. Reject country codes, offset strings, unknown zones and invalid seasons. No geolocation is needed.

The server resolves January 1 at local midnight with Intl. It samples offsets at three-hour intervals across 36 hours either side, projects candidate UTC instants back to local wall time and requires exactly one distinct match. Reject a skipped midnight or an ambiguous one and ask for a revised schedule. Check the schedule again in PostgreSQL. Runtime and database timezone data must agree. Review timezone data changes before deployment. Never silently recompute stored instants.

For 2027, Manila maps to 2026-12-31T16:00Z, Kathmandu to 2026-12-31T18:15Z and New York to 2027-01-01T05:00Z. The Manila demo displays December 31 at 11 am in New York. Every viewer of one garden shares its single instant.

Individual private reads require a fresh authorized owner session for that garden and trusted server time at or beyond reveal_at. Test before, exactly at and after, across viewer zones and stale public displays. Neither countdown, client clock, door animation, locale nor KV grants access. See [the owner read operation](../architecture/reveal-engine.md).

Creation rejects a passed January 1 without substituting another year on submission. Editors cannot change this schedule. Both garden and verified identity sessions need valid garden scope for private reads. Email verification is optional. No recovery, calendar, animation or cookie alone opens a sealed message.

[Planting](../architecture/contribution-engine.md) closes at equality. A matched completed retry can reconcile after midnight. Even then no response contains the note or sender.
