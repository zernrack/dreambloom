# Public and private boundaries

The public invite is a locator only. Use the allowlist in [the data model](../architecture/data-model.md) and pass only visual slots and appearance to Three.js. Public greeting and Keeper name are untrusted plain text, separate from verified identity. Do not select private message content or sender in public reads. Keep private data out of HTML, RSC, public props, cache entries, analytics, metadata, social exports and logs. Services sanitize database errors. Do not log driver exceptions or SQL parameters.

Neither preview nor language choice creates identity. Preview drafts stay in memory and are discarded. Future creation (Task 5) must atomically establish the garden and separate private owner credential digest, issue expiring revocable sessions, authorize every mutation and deny access by invite alone. Optional verified email recovery (Task 10) needs single-use expiring digests and revocation. No registration, sessions or recovery tables exist today. Future private responses must bypass shared caches and enforce the [reveal policy](reveal-policy.md) even after midnight.

Use only development for isolated tests. Keep production credentials out of local, preview and build environments. Follow the [cache policy](../architecture/cache-policy.md).
