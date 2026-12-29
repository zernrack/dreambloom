# Opening one flower

## Owner journey

Enter through My gardens. Before the stored instant, the owner sees the countdown and may inspect flowers and the bahay kubo. The calendar follows the garden zone. At zero the client requests an updated authorized list. An eligible garden welcomes its owner with light at the door and a Keeper celebration. Empty gardens remain explorable.

Select a planted flower from the scene, the spot list, the porch or Open your flowers. Previous and Next move through the stable area and spot order. Only Open flower requests a note. The responsive dialog displays the original text and optional signature. Anonymous contributions use a localized description. Movement is decorative. Keyboard and non-WebGL visitors with owner authorization use the same dialog and endpoint.

## Access decision

The existing POST /api/owner handler validates the configured origin, body size, session cookie and strict command. The open command takes a garden invitation UUID, area and spot. The invitation locates the garden. Authorization comes exclusively from the session. No client time, identity, eligibility flag or raw SQL is accepted.

[The server service](../../src/features/reveal/service.ts) uses one parameterized Drizzle statement via Neon HTTP.

1. Match the session digest and non-revoked state against current ownership. A garden session matches only that garden. A verified identity matches only associated ownership rows. Acquire shared row locks on the matched session and ownership before the time decision.
2. Sample PostgreSQL clock_timestamp() after contention. Require expiry strictly later than this sample. Apply the complement of the planting predicate to the stored reveal_at. At equality planting closes and private reading becomes eligible. The same owner can have other gardens still sealed.
3. Join the eligible garden and layout to one occupied area and spot, then its private message by flower ID. The existing unique key and message primary key suffice. Return only message and nullable sender. Unauthorized or missing gardens share a denial. An authorized early request returns sealed. Invalid placement and storage failures return fixed errors.

There is no scheduled release, unlock flag, read history, destructive action or end date. Recovery restores scope and never changes the [instant](../security/reveal-policy.md). Private retrieval needs no mail delivery. Reviewing an already delivered note requires protecting the device.

## Confidentiality and testing

Keep the server shell and public invitation free of private text, including after New Year. Never prefetch messages. Apply private no-store headers to all retrieval outcomes including failures. Do not store content in KV, logs, analytics, browser storage, URLs, scene data or public card payloads. The separate [flower story](social-sharing.md#revealed-flower-stories) flow reuses this single-note authorization on explicit owner request. Render text nodes with preserved line breaks. Discard the local letter on navigation, tab hiding, page exit, session-change notification or a new selection. Abort outstanding reads. Reload on restored pages. Every reread goes back to the server. Revocation blocks subsequent reads and cannot erase prior delivery.

Use disposable test schemas in development. Exercise the SQL predicate at fixed offsets and move only isolated synthetic schedules to a valid past season for browser testing. Do not expose clock overrides to the app. Check canaries across the public API, list, initial HTML and RSC, plus signed and unsigned reads and expired sessions. Test 0, 50, 100 and 200 flowers without prefetching. Never use customer messages for screenshots.

See [OWASP authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), [PostgreSQL clocks](https://www.postgresql.org/docs/current/functions-datetime.html), [HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching), [Neon](https://neon.com/docs) and [React Three Fiber](https://r3f.docs.pmnd.rs/).
