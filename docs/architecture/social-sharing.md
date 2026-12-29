# Garden sharing

## Access and freshness

The owner panel lazy-loads [the studio](../../src/features/cards/studio.tsx) on request. POST /api/owner accepts only the existing locale envelope and a strict card command with the invitation UUID. The same-origin check and session cookie are mandatory. [One query](../../src/features/cards/source.ts) requires active garden or linked identity scope. It returns name, aggregate flower count, garden zone, immutable instant, database statement time and closure. No email proof, mail provider, message join, tracking or schema change is needed. Deny missing scope. Keep every response private and no-store.

Read again on options changes, visibility or session changes, and while waiting at most a minute apart or sooner near midnight. Each image is a snapshot. Previously saved files can become outdated. The public contribution endpoint always checks occupancy and deadline again. A closed garden takes precedence over capacity. Before closure 200 flowers select exploration. Other open gardens invite planting. At equality and later show a celebration without claiming any message was opened.

## Local export

[The contract](../../src/features/cards/model.ts) rejects extra fields, impossible counts, mismatched schedules and unsupported options. It selects display strings, optional name and count, format, fixed dimensions and a neutral filename. Only an explicit QR selection adds the [canonical public invitation](public-routing.md) in the page language. Build it from server-approved APP_URL and the UUID. Never accept resource URLs or markup. No Keeper, welcome note, individual flower, private record, reading activity or dashboard content enters the renderer.

Draw local assets in Canvas 2D after decoding and loading fonts. Generate QR modules locally with qrcode-generator at M correction. Keep four blank modules per edge. Encode with [toBlob](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob) and use the same PNG File for preview, download and sharing. Dispose of the canvas, cancel outdated work and revoke Blob URLs on replacement or exit. Never upload or cache exports. Check [canShare](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/canShare) with the prepared file and invoke [Web Share](https://developer.mozilla.org/en-US/docs/Web/API/Web_Share_API) from a click. Ignore cancellation. Leave download and copy available on unsupported or denied devices.

## Crawler path

Use [Next metadata](https://nextjs.org/docs/app/getting-started/metadata-and-og-images) with validated runtime origin and localized route. A syntactically valid UUID can receive a canonical URL without confirming existence. Invalid IDs receive no canonical URL. Without configured origin omit absolute URLs. Never trust the Host header. Only the two generic static PNGs are public cache candidates. Outside services may retain prior previews. Keep invitation pages unlisted.

Next 16.5.3 provides [ImageResponse](https://nextjs.org/docs/app/api-reference/functions/image-response). vinext 1.4.9 delegates to @vercel/og through its own shim. Bundled images avoid server rendering, Worker font loading and WASM dependencies on the crawler path. Personalized public previews are outside this implementation.

See [layout guidance](../design/social-image-templates.md) and [security](../security/privacy-boundaries.md).

## Revealed flower stories

An owner who has opened a note can start a separate local export from the reader. Ordinary reading, public invitations, generic metadata and the invitation card studio never start this flow. No message is read before authorization. No new API, storage, permission, public URL or migration is needed.

- A single PNG uses the visible note. GIF review starts only after **Preview all notes** warns that this includes unread flowers. At most three requests run together. Each uses the same private no-store owner POST and database time as reading one flower. Do not use a bulk access flag. A denial or failed read stops the batch. Recheck access to the first included note before encoding.
- In memory, project only species and text. Omit the signature field, collapse whitespace and mask standalone matches of a supplied signature. This cannot guarantee anonymity in prose. Review the actual words, exclude sensitive notes and confirm permission. Changes to inclusion invalidate the confirmation. No background sharing or external processing.
- Draw original local artwork and text in Canvas 2D. Export one 1080 × 1920 PNG or encode up to 200 reviewed flowers at 540 × 960 with lazy-loaded gifenc 1.0.3 (MIT). The GIF loops, with a longer hold for more text. A single included flower receives a second sparkle frame. Use manual frame navigation for review. Keep native file sharing opt-in and retain download when unsupported.
- Cancel on exit, hidden page or session change. Release object URLs and temporary canvases. A saved file or third-party copy cannot be revoked. Test only with fictional text and signatures. Verify real file headers, omissions, cancellation, denial and mobile layouts separately from platform acceptance.
