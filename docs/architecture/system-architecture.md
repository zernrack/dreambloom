# Dearbloom system boundaries

The [baseline](../standards/dearbloom-baseline.md) defines the product. The Task 4 [language layer](internationalization.md) runs independently of the preview renderer.

- The Next.js App Router serves a public landing page and a fictional preview at `/preview/garden`. The vinext/Vite build targets Workers. Standard Next.js remains the fallback. The home link disables prefetch and only a mounted garden requests [the engine](garden-engine.md).
- The Worker renders the same public shell for every visitor. Workers Static Assets serves the locally bundled art, fonts and browser code. The existing vinext adapter uses `VINEXT_KV_CACHE` under the [cache policy](cache-policy.md). No garden snapshots, sprites, input or preview mutations go through application KV code.
- The preview discards notes locally. Invited guests use the same picker with [persistent planting](contribution-engine.md). Authorized owners can [read one flower at a time](reveal-engine.md) after planting closes. Private drafts live only in the form and retry state.
- A pure projection supplies public flower records with version 4 area-local XZ positions to a lazy Three.js and React Three Fiber renderer. HTML controls stay available across renderer failures. Neither renderer nor model imports infrastructure. The date label confers no access.

## Persistence handoff

Internal [Neon HTTP and Drizzle services](data-model.md) implement validated creation, customization, atomic placement with private text, and public selectors. The preview never calls them. [Ownership](../security/ownership-and-recovery.md) uses one private POST command endpoint, Neon batches and conditional SQL. [Email](email-delivery.md) is independent of creation. No owner data is embedded in static pages.

## Naming and deployment compatibility

Task 3.1 renamed Gunita to Dearbloom. The package is now `dearbloom`. The local checkout retains its original name. GitHub resolves the repository to `zernrack/dreambloom`. Earlier screenshots, measurements and the Lavish study filename `gunita.html` record the original review. New [mobile](../design/review/dearbloom-home390.png) and [desktop](../design/review/dearbloom-home1440.png) captures show the new wordmark.

The owner renamed the existing Cloudflare Worker to `dearbloom`. The explicit name in cloudflare.config.ts matches that Worker independently of the package name. Keep `VINEXT_KV_CACHE`, the build variables `GUNITA_KV_PREVIEW_ID` and `GUNITA_KV_PRODUCTION_ID`, and their isolation tests unchanged. Keep the logical names `gunita-cache-dev` (local simulation), `gunita-cache-preview` and `gunita-cache-production` from the [cache policy](cache-policy.md). Reuse existing resources. The initial provisioning instructions are for first-time setup only.

After any repository rename, verify the Git integration and preview build against the existing Worker.

## Decorative sanctuary

Garden owns the in-memory [visit and appearance](../design/living-garden.md). Garden holds the preview greeting separately from scene data. The porch DOM owns its uncommitted draft. The single canvas receives preset IDs, local effects and visual flowers. No identity, auth data or draft crosses this boundary. The saved view consumes the same public visual projection. All changes go through authorized services. The preview continues to operate entirely in memory.

The owner panel and visitor shell share one URL builder. Only the protected owner API returns management data. See [public routing](../architecture/public-routing.md).

## Garden cards

The [share studio](social-sharing.md) uses a scoped aggregate read and local Canvas export. Static social assets require no new Worker bindings.

## Operational boundaries

The [authorization matrix](../security/authorization-matrix.md) maps both API handlers to proof, scope and budget checks. Read the [risk register](../security/threat-model.md) before changing server projections, cache rules or provider ingress. Maintenance runs separately from requests and does not release messages.

[Audio](audio-engine.md) stays in the active garden client. It needs no database, private service or provider.
