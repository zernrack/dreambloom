# Public garden invitations

## One address per garden

Keep the existing unique invite UUID for the garden’s lifetime. UUIDv4 has 122 random bits after version and variant fields. Retaining the native UUID column preserves every existing link without a migration. The invite is generated independently of the row ID, recovery code and session. No rotation, expiry, vanity slug or directory is provided.

[Link helpers](../../src/features/invitations/links.ts) combine the server-approved origin with `/g/[invite]` or `/fil/g/[invite]`. Use an exact origin without credentials, path, query or fragment. The server checks the request against that configuration. Never derive links from forward headers or the current owner page.

| Environment        | Configuration                                                                                                                                                                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Development        | Explicit loopback APP_URL including the port, matching the browser origin                                                                                                                                                                |
| Cloudflare preview | HTTPS APP_URL matching the individual preview. If omitted, the Worker derives its exact version URL from PREVIEW_VERSION for the Dearbloom account. Pin Neon development and allow the preview hostname on the preview Turnstile widget. |
| Production         | Existing custom domain by default. DEARBLOOM_PRODUCTION_DOMAIN is an optional build-time bare hostname for both the domain and HTTPS APP_URL. Domain changes require separate authorization.                                             |

A successful shell load or Worker build cannot verify bindings. Check the origin with a same-origin POST to /api/garden using an unknown well-formed invite. Expect the generic missing-garden response. A 403 can indicate an origin mismatch before Neon is contacted. Check [Cloudflare preview configuration](https://developers.cloudflare.com/workers/configuration/previews/) and runtime secrets separately from build variables.

## Sharing and privacy

An authorized owner can share immediately after acknowledging the recovery key, from My gardens or from their managed garden. Verification stays optional. Share only the localized invitation, brand title and public URL. [Native sharing](https://developer.mozilla.org/en-US/docs/Web/API/Web_Share_API) requires a user gesture on supported secure contexts. Cancellation is quiet. Keep [clipboard copying](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API) available and select the read-only URL on failure. Neither action confirms delivery.

Anyone who obtains or forwards the unlisted link can visit. Omit invitations from sitemaps, analytics, logs and discovery. Use generic localized metadata, [noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing), nofollow and a same-origin referrer policy. Use validated UUIDs and the configured origin for canonical metadata without a garden lookup. See [generic images and personal cards](social-sharing.md).

## Visitor state

Render a localized shell without owner data. Validate UUIDs before lookup. Send a bounded credentialless, same-origin POST with redirects disabled. Project only public configuration, occupancy, safe flower visuals, timing and public widget configuration. Keep both APIs outside shared caches. Malformed or missing links return a home action. Offer retry on service failure and block planting on stale reads. No read challenge is required. Monitor unusual read volume and review edge rate limits before launch.

Show the garden name and remaining places. Expand the welcome for the original plain text, visible Keeper and date in the garden zone plus the visitor equivalent when zones differ. Estimate remaining time from Neon statement time and elapsed monotonic browser time. Network delay and suspended devices can affect the estimate. Recheck at zero and on visibility return. Only [atomic planting](contribution-engine.md) decides acceptance. Full and closed gardens retain exploration in 3D and the accessible list. Neither state reveals messages. Reading requires [separate owner authorization](reveal-engine.md).

## Verification

Use two browser contexts. Copy from an unverified owner, open as a guest, plant, reload, then check owner occupancy. Verify denial of owner controls, private canaries in HTML/RSC and API responses, and independent invitations. Test Web Share with stubs separately from a physical device. Keep automated mail simulated. Validate remote origins and Turnstile separately on authorized previews.

## Search discovery

Only the homepage, fictional garden demo, support, privacy and terms pages in English and Filipino opt into indexing. New pages inherit noindex and nofollow. The public route list in `src/app/search.ts` drives the sitemap and reciprocal language links. Canonical URLs omit query strings. Home structured data describes the site only. Crawlers can read invitation noindex tags. Robots rules exclude API crawling and never grant access.

Use `APP_ENV=production` and the validated HTTPS `APP_URL` on the Worker. Set both at build time for a statically rendered Next.js fallback. Other environments or invalid origins suppress indexing and return an empty sitemap. After deployment, check the production homepage and /fil for self-canonicals and alternate links, confirm /robots.txt advertises /sitemap.xml with ten public entries, and submit the sitemap in the verified Search Console property. Never submit individual invitations.
