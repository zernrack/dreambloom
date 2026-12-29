# Public and private boundaries

The public invite is a locator only. Use the allowlist in [the data model](../architecture/data-model.md) and pass only visual slots and appearance to Three.js. Public greeting and Keeper name are untrusted plain text, separate from verified identity. Do not select private message content or sender in public reads. Keep private data out of HTML, RSC, public props, cache entries, analytics, metadata, social exports and logs. Services sanitize database errors. Do not log driver exceptions or SQL parameters.

Neither preview nor language choice creates identity. Preview drafts stay in memory and are discarded. [Private operations](ownership-and-recovery.md) use scoped server-side sessions. Only the authorized JSON channel returns management details. A linked garden-only session does not receive the verified contact. The creation and rotation response returns its private code once. Apply the [reveal policy](reveal-policy.md) independently for each selected flower.

Use only development for isolated tests. Keep production credentials out of local, preview and build environments. Follow the [cache policy](../architecture/cache-policy.md).

[Visitor writes](contribution-security.md) accept private text and an optional signature under a valid public invitation. Responses contain public occupancy or fixed errors. No reading rights follow a successful write.

An unlisted URL may be forwarded. Exclude it from discovery, third-party referrers and diagnostics. No owner privileges travel with it. See [public routing](../architecture/public-routing.md).

## Garden cards

[Invitation and celebration card generation](../architecture/social-sharing.md) excludes messages and sender names permanently, including after authorized reading. Reject extra fields. Never send the dashboard, private reader, owner addresses, recovery credentials or sessions to a rendering service.

See the [data inventory and retention windows](data-retention.md). Support links never attach a message, sender, public invitation or credential. Verify support ownership and manual review rules in the [response guide](../operations/security.md).

[Audio](../architecture/audio-engine.md) observes safe result categories without receiving identity, text or credentials. Only two numeric volume settings persist. The microphone prohibition remains in force.

## Optional post-reveal stories

Only an authorized owner can explicitly prepare a [flower story](../architecture/social-sharing.md#revealed-flower-stories). Use the submitted signature or “Anonymous” on each story slide. Never place a story on an invitation, CDN or public endpoint. The owner should get permission before sharing, especially for older notes planted under earlier privacy copy. The application cannot verify that permission, detect every identifying detail in prose or retract downloaded files. No previews are loaded automatically.
