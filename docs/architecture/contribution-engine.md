# Persistent visitor planting

An owner opens the visitor link in My gardens. Both `/g/[invite]` and `/fil/g/[invite]` render a localized shell. The browser sends the public invite UUID in a same-origin JSON POST to `/api/garden`, omitting credentials. Reads return the allowlisted garden, derived counts, server closure flag and optional public widget key. Missing invitations show recovery guidance. The owner view remains separate. The fictional preview sends nothing.

## Acceptance and retries

1. Validate the envelope, UUIDs, species, version 4 area and root, text and nullable signature. Resolve the internal ID from the invite. [Request protections](../security/contribution-security.md) apply even to owners.
2. For a completed request, compare layout, area, spot, species, exact note and nullable sender inside PostgreSQL. Return only the match decision to the service. Identical retries can succeed after closure, at capacity or with a spent proof. Changed intent under that key fails. No second copy, plaintext fingerprint or new secret is needed.
3. New requests require admission. In [one statement](../../src/features/persistence/services.ts), materialize the target garden row with FOR UPDATE. After the wait, accept only while clock_timestamp() is strictly before reveal_at. Insert into flowers with ON CONFLICT DO NOTHING. Feed only RETURNING ids into private_messages. The whole statement rolls back on failure. PostgreSQL constraints enforce all valid roots and prevent duplicate occupancy and request keys.
4. A loser checks the request again under a fresh statement snapshot to distinguish an identical concurrent write from a collision. Read current public occupancy after resolution. Return area, spot and species on success plus a compact occupancy snapshot for all nine areas. No contact or private note is returned. Safe responses can be lost after commit. Retry the same intent.
5. The visitor keeps a random UUIDv4 and draft in memory during retries. The submit lock suppresses double activation. Changed input or a newly confirmed spot gets a new key. On conflict clear the ghost, move to the next available area if needed, retain the note and require explicit selection and confirmation. At closing or capacity let the writer copy an unsent draft. Replays reconcile without a second bloom. Reloading loses draft and key. After an uncertain result check the original slot before starting another note.

Only the active area renders. On entry, area change, manual refresh and submission read fresh occupancy. Ignore superseded reads. Counts are snapshots, with no live subscription. Both the 3D canvas and the illustrated keyboard flow use this service. Only a created result triggers growth, Keeper and butterfly effects. Reduced motion keeps the confirmation text.

## Implementation references

The existing [Neon HTTP driver](https://neon.com/docs/serverless/serverless-driver) and [Drizzle](https://orm.drizzle.team/docs/overview) execute parameterized SQL. See [data-modifying statements](https://www.postgresql.org/docs/current/queries-with.html), [constraints](https://www.postgresql.org/docs/current/ddl-constraints.html) and [React Three Fiber](https://r3f.docs.pmnd.rs/). No schema or infrastructure change is needed beyond the existing migrations.

The complement of the planting time predicate controls owner reading at equality. See [individual reveal](../architecture/reveal-engine.md).
