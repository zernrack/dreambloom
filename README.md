# Dearbloom

**Let your words bloom.**

Dearbloom is a mobile-first, Filipino-inspired memory garden. An owner can share a garden link without registering. Visitors plant flowers containing text messages for the owner to read on New Year's Day. The landing page links to an interactive 3D Enchanted Garden preview at `/preview/garden`. It discards drafts and resets on reload. Persistent creation and passwordless management require configured runtime bindings. Invited guests can plant with those bindings. Authorized owners can open individual flowers from New Year onward. See [journeys](docs/product/user-journeys.md) and the [garden specification](docs/design/garden-interaction-spec.md).

See [naming and deployment compatibility](docs/architecture/system-architecture.md#naming-and-deployment-compatibility) before changing repository or Worker settings.

The [garden engine](docs/architecture/garden-engine.md) uses Three.js and React Three Fiber, with a lightweight illustrated fallback. Drag to orbit, use the zoom controls or focus the garden and press arrow keys. Choose a flower and tap a ring or use List spots.

## Get started

Use Bun 1.5.0 and a recent Node.js runtime for the framework CLIs (verified with Node 26.15.1). From the repository root run

```sh
bun install --frozen-lockfile
bun run dev:vinext
```

Open [localhost:3001](http://localhost:3001). The homepage and builds work without credentials. For the original Next.js toolchain, run `bun run dev` and open [localhost:3000](http://localhost:3000).

The application uses Next.js App Router, strict TypeScript and Tailwind CSS. vinext and Vite target Cloudflare Workers. Workers Static Assets serves artwork. The vinext data adapter uses the simulated VINEXT_KV_CACHE binding locally. Prerendering, CDN adapters and image optimization remain unset. See the [cache policy and Dashboard setup](docs/architecture/cache-policy.md) before connecting GitHub or running any deployment. Remote builds require separate preview and production KV IDs. Vite uses PostCSS for Tailwind. Next.js uses its Turbopack rule and may statically render the landing page independently.

## Environment and Neon isolation

For the landing page and fictional garden, run `bun run dev:vinext` without credentials. For persistent ownership, use one private `.env.local` for vinext, Next.js, Bun and Drizzle. If you have an older `.dev.vars`, move any unique settings into `.env.local` before removing it. The Worker prioritizes that file.

```sh
# First setup only. Preserve an existing .env.local.
cp -n .env.example .env.local
chmod 600 .env.local
openssl rand -hex 32
```

1. Keep `APP_ENV=development` and `APP_URL=http://localhost:3001`. Paste the generated value into `EMAIL_CHALLENGE_SECRET` once. Keep it private.
2. In Neon select **development → Connect**, disable pooling and copy the direct connection string with `sslmode=require` into `DATABASE_URL`. Independently verify the direct hostname in Neon and set `NEON_DEVELOPMENT_HOST` to that hostname alone. Never use production locally.
3. For local forms without Turnstile, set `ALLOW_LOCAL_FORMS=yes` on loopback only. Leave the five Resend and Turnstile fields blank for everyday development. See [persistent ownership](#persistent-ownership) for provider testing.
4. Check the [development migrations](#development-migrations) before using a fresh database. Restart the dev server after changing settings. Open `/create` and check that `/my-gardens` loads without a configuration error.

Pass the complete Worker bindings object to `createDb(env)` in server code, or call `createDb(process.env)` in Next.js. The factory validates only that source with Zod, then constructs Drizzle over Neon serverless HTTP. Missing values fail at call time. Never merge binding sources, log connection URLs, serialize server configuration or use VITE_ or NEXT_PUBLIC_ for secrets.

### Development migrations

Run `bun run db:generate`, review SQL and metadata, then run `bun run db:check` offline. Only on verified development run `bun run test:integration` (random isolated schema) and `bun run db:migrate` for authorized changes. See [data model](docs/architecture/data-model.md) for the initial development migration.

### Production migrations

Use the [operator checklist](docs/operations/database-release.md) and a private `.env.migration.local` copied from `.env.migration.example`. The direct migration URL is separate from the Worker runtime URL. Run `bun run db:migrate:prod --check` offline. Only after confirming the target, backup, migration history and explicit approval, run `bun run db:migrate:prod`. Keep `bun run db:migrate` for development.

## Modular monolith

Create directories as their first implementation lands. The @/* alias resolves to src/*.

- `src/app/` owns routing, layouts and pages. Route handlers and Server Actions validate input and delegate.
- `src/components/` holds shared UI. Keep feature-specific UI and behavior in `src/features/<feature>/`.
- Features use selectors for reads, services for business rules and writes, Zod schemas for external input and contracts for internal data structures.
- `src/db/` owns server-only database access and the schema. `src/lib/env/` validates configuration. Reserve `src/lib/security/` and `src/lib/validation/` for shared controls and validators.
- `tests/unit/` uses Vitest with mocked infrastructure. Reserve `tests/integration/` for isolated integration tests. `tests/e2e/` uses Playwright.

## Commands and verification

Use `bun run` before each script name. In particular, `bun run test` invokes Vitest.

| Script                                   | Purpose                                                             |
| ---------------------------------------- | ------------------------------------------------------------------- |
| dev:vinext / build:vinext / start:vinext | Run locally, build the Worker, or preview the build                 |
| dev / build / start                      | Develop, build or serve with Next.js                                |
| typecheck                                | Generate Next.js route types and run TypeScript                     |
| lint                                     | Run ESLint                                                          |
| format / format:check                    | Write formatting or check it with Prettier                          |
| test / test:e2e                          | Run unit tests or the mobile and desktop garden tests               |
| db:generate / db:migrate                 | Generate SQL or apply reviewed development migrations               |
| deploy:vinext                            | Existing remote deployment script. Excluded from local verification |

Run lint, format:check, test, test:e2e, build, build:vinext and typecheck sequentially. For browser tests, install Chromium once with `bunx --no-install playwright install chromium`, then run `bun run test:e2e`. Alternatively use `PLAYWRIGHT_CHANNEL=chrome bun run test:e2e` with installed Chrome. Playwright starts vinext on port 3199 and checks responsive layouts, placement, draft privacy, keyboard interaction and reduced motion. Only the separate integration and ownership suites need development credentials. Use the landing selector or garden area menu to switch [languages](docs/architecture/internationalization.md).

## Persistent ownership

1. Complete [local setup](#environment-and-neon-isolation) and run `bun run dev:vinext`. The Next.js fallback `bun run dev` sets its own origin to `http://localhost:3000`. For another port use `NEXT_DEV_ORIGIN=http://localhost:3002 bun run dev --port 3002`.
2. Open /create, save the garden-specific recovery code and acknowledge it. /my-gardens manages the current scope. /recover accepts a private code once and displays its replacement, or challenges a previously verified address. Entering an email never grants ownership. Without a verified link, losing both the code and all sessions can mean permanent loss.
3. For real development mail set RESEND_API_KEY, RESEND_FROM_EMAIL and a single approved RESEND_TEST_RECIPIENT in the local secret file. Use a separate sending-only key, verified sender domain and disabled tracking. For real local Turnstile set DEARBLOOM_LOCAL_TURNSTILE=1 in the shell, remove the local exemption and provide both keys. See [email delivery](docs/architecture/email-delivery.md).
4. Run `bun run test:integration` on pinned development. After `bun run build`, run `PLAYWRIGHT_CHANNEL=chrome bun run test:ownership`. The latter starts an isolated Next server on loopback port 3215, intercepts Resend in the test process and exercises real HTTP and SQL. Both suites drop only their random schemas. Never run against production. The ordinary Playwright suite requires no database.

### Optional ownership settings

The server defaults to 30-day sessions (`OWNER_SESSION_DAYS`), 10-minute codes (`EMAIL_CODE_MINUTES`), five attempts per code (`EMAIL_CODE_ATTEMPTS`) and 60 seconds between sends (`EMAIL_RESEND_SECONDS`). Leave these unset for normal development. The current vinext Worker uses the defaults because these overrides have no Worker bindings.

### Remote prerequisites

Use the existing [Workers Builds commands](docs/architecture/cache-policy.md) for `dearbloom`. Keep `.env.local` on your machine. Configure each target independently.

**Build variables.** Cloudflare selects persistence automatically. Both KV IDs are required for remote builds. A staffed NEXT_PUBLIC_SUPPORT_EMAIL is required for launch. Remove obsolete `DEARBLOOM_OWNER_BINDINGS` and `DEARBLOOM_MAIL_BINDINGS` build flags after upgrading.

| Variable                  | Trusted preview         | Production (main only)  |
| ------------------------- | ----------------------- | ----------------------- |
| `GUNITA_KV_PREVIEW_ID`    | Preview namespace ID    | Preview namespace ID    |
| `GUNITA_KV_PRODUCTION_ID` | Production namespace ID | Production namespace ID |

Both IDs are checked for isolation. Only the selected namespace is bound. The Worker sets `APP_ENV` automatically. Preview targets use `preview` even in Vite production mode. Only Workers Builds on `main` can select `production`. Local vinext development uses `development`, while local production builds and dry runs disable persistence. Keep runtime secrets separate for each target. Missing runtime settings can prevent deployment or cause API errors.

**Runtime bindings.** Production config defaults to the `dearbloom.app` custom domain with the default production `workers.dev` address disabled and preview URLs enabled. The config supplies `APP_URL=https://dearbloom.app` as plain text. Keep the matching Dashboard text value. Verify the active hostname before changing it and avoid forced deployments.

The remaining runtime secrets for persistent ownership belong on the corresponding Worker or preview base. Never put them in build variables or expose them to untrusted PRs. Never set `ALLOW_LOCAL_FORMS` remotely.

| Runtime key                                       | Trusted preview                                       | Production                                 |
| ------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------ |
| `APP_URL`                                         | Optional exact HTTPS alias, otherwise version URL     | Managed by config (text)                   |
| `DATABASE_URL`                                    | Dedicated database and restricted role in development | Production database                        |
| `NEON_DEVELOPMENT_HOST`                           | Verified direct development hostname                  | Omit                                       |
| `NEON_PRODUCTION_HOST`                            | Omit                                                  | Verified direct production hostname        |
| `EMAIL_CHALLENGE_SECRET`                          | Fresh 32-byte secret                                  | Separate fresh 32-byte secret              |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`      | Preview hostname widget                               | Live hostname widget                       |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` (mail only) | Development sending key and verified sender           | Production sending key and verified sender |
| `RESEND_TEST_RECIPIENT` (mail only)               | One approved recipient                                | Omit                                       |

Mail is optional. Set the Resend secrets directly on the target Worker to enable it. Existing previews need their own updates after changes to Previews Base. Without mail, use the private recovery code. Garden creation and planting still require their other bindings.

Before enabling writes, obtain authorization for the isolated preview database and role within development, apply reviewed migrations there and configure [Turnstile](https://developers.cloudflare.com/turnstile/). Use the same exact origin for testing as `APP_URL`. Per-commit URLs with a different host will fail origin checks. Rebuild after changing build variables. On the trusted preview verify creation, reload and code rotation with synthetic data. Test email only with the approved recipient.

Pin NEON_PRODUCTION_HOST to the independently verified direct hostname. Runtime DATABASE_URL may use that exact host or the corresponding endpoint with a single `-pooler` suffix before its first dot. Use a separate direct connection for migrations before any approved deployment. A missing or mixed pin prevents database access. Production requires separate migration approval, live provider and abuse checks, and review of [recovery risk](docs/security/recovery-credentials.md), retention and session revocation. Never run development migration commands against production.

## Invitations and visitor planting

After saving your recovery code, choose **Share garden**. You can also share from My gardens or the managed garden without verifying email. The link is unlisted. Anyone who receives it can visit and forward it. Keep the recovery code private. Supported browsers offer native sharing over HTTPS. Use **Copy link** or select the URL manually if browser permissions or support prevent sharing.

Set an exact loopback `APP_URL` locally. Each preview needs its own matching HTTPS origin (explicit `APP_URL` or Cloudflare version binding when absent), development database pin and allowed Turnstile hostname. Production defaults to dearbloom.app, subject to operator verification. Optional build variable `DEARBLOOM_PRODUCTION_DOMAIN` sets the bare production hostname. See [public routing and preview checks](docs/architecture/public-routing.md).

Expand the garden name to read the welcome and see the garden’s New Year date. The countdown follows the stored instant across visitor timezones. Full and closed gardens remain explorable. Invitations use generic noindex metadata. No invitation migration is required.

Open **My gardens → Open visitor link** to visit `/g/[invite]` or `/fil/g/[invite]`. Anyone with the public link can plant without email while space and time remain. Pick a species and spot, write a plain text note and optionally sign. The default is anonymous. Only an authorized owner can open a message at New Year. Owners may share the words without the signature after review. Never share the recovery code.

[Persistent planting](docs/architecture/contribution-engine.md) requires migrations through [0003_keeper_styles](docs/operations/database-release.md) before deploying the expanded Keeper hairstyles and outfits. Update the isolated migration confirmation to `dearbloom:0003` only after reviewing the target and backup. New gardens start empty with 200 locations across nine areas. Planting closes at the stored UTC instant for January 1 midnight in the selected garden zone. Preview samples stay local.

Use the persistence bindings above with the exact allowed origin, pinned development database and Turnstile action `plant`. See [write protections](docs/security/contribution-security.md). Resend is unnecessary for planting. Run `bun run db:check`, `bun run test:integration`, `PLAYWRIGHT_CHANNEL=chrome bun run test:e2e`, then after a Next build `PLAYWRIGHT_CHANNEL=chrome bun run test:ownership` for real isolated planting and fake email. Set PLANT_METRICS=yes for local fixture timings. Validate remote proof and persistence separately before launch.

## New Year reading

At January 1 midnight in the garden’s selected IANA zone, new planting ends permanently. PostgreSQL compares trusted time to the stored UTC instant on every read. At or after that instant a valid owner can choose **My gardens → Open your flowers**, visit the bahay kubo, select a flower and choose **Open flower**. Reread any time. Unverified sessions and private recovery codes after redemption cover one garden. Verified identity sessions cover their associated gardens, each on its own schedule.

Public links stay explorable without reading access. The private POST returns a single note and nullable sender with browser and CDN caching disabled. See [reveal architecture](docs/architecture/reveal-engine.md).

Run `bun run test`, `bun run test:e2e`, `bun run test:integration`, then `bun run build` and `bun run test:ownership`. Use the pinned development settings above. Tests create disposable schemas, simulate mail and change only fixture dates. Set `REVEAL_SCREENSHOTS=yes` for synthetic Chrome captures. No new bindings or migrations are required. Verify existing schema, isolated preview origin, Turnstile and owner recovery before release. Production deployment and migrations require separate authorization.

## Flower stories

After **Open flower**, choose **Story for this flower** for a 1080 × 1920 PNG or **All flowers · GIF** for a 540 × 960 animated story. **Preview all notes** also reads unopened flowers. Use the flower selector or Previous and Next to review them. Clear **Include** to leave a note out. Check for names and personal details, get permission, then confirm and create the file. Signatures are omitted. Download or use the device share sheet if supported. Nothing is posted automatically.

Large GIFs may take time, exceed app limits or lose animation on import. Saved copies are outside Dearbloom’s control. See [privacy and implementation](docs/architecture/social-sharing.md#revealed-flower-stories). Run `PLAYWRIGHT_CHANNEL=chrome bun run test:e2e tests/e2e/flower-stories.spec.ts` with fictional responses.

## Garden share cards

Choose **Share garden → Make a share card**. Authorized owners can download a Story (1080 × 1920) or Square (1080 × 1080) PNG without verifying email. Choose English or Filipino and toggle the garden name, flower count and QR. The date uses the garden timezone. Open gardens invite planting, full gardens invite exploration, and closed gardens celebrate the new year. Messages, signatures, email and private credentials are always excluded.

The preview and download use the same locally generated PNG. On supported secure browsers, **Share image** opens the system chooser. Otherwise save the file and attach it manually. Mobile save behavior varies. PNGs have no clickable link. Use **Copy link** for a sticker or enable the optional QR for the same public link. Compression can affect scanning.

Use the existing exact runtime `APP_URL` for each environment. Localized 1200 × 630 generic Open Graph images are bundled under `/social`. External services can cache previews. No extra binding, mail setup or migration is required. See [sharing architecture](docs/architecture/social-sharing.md).

Run `bun run test` and `PLAYWRIGHT_CHANNEL=chrome bun run test:e2e cards.spec --workers=1`. Set `CARD_SAMPLES=yes` for synthetic downloads in .lavish/cards9. The browser tests decode the QR and simulate native file sharing. Use the pinned development tests above for real owner authorization.

## Security and support

See the [threat model](docs/security/threat-model.md), [authorization and quota matrix](docs/security/authorization-matrix.md), [data inventory](docs/security/data-retention.md) and [release and incident checklist](docs/operations/security.md). Owner access requires current server authorization. Save each replacement key privately. Neither recovery nor a verified address changes the reveal instant. Never send credentials, verification codes or private messages to support.

Use exact APP_URL and separately pinned development Neon credentials for each preview. Register the matching Turnstile host for create, redeem, send and plant. Use separate sending-only Resend credentials and one approved nonproduction recipient. Neon limits email requests per client, address and application. New plantings are limited to 12 per client per garden in ten minutes alongside wider limits. A shared connection can reach a limit. Wait before retrying.

Visit `/support`, `/privacy` and `/terms` (or prefix with `/fil`). Find these links in page footers and the garden areas menu. Deletion requests require manual review and ownership checks. These pages do not initiate a deletion, submit a report or read garden data.

Set NEXT_PUBLIC_SUPPORT_EMAIL to a monitored public address at build time. Rebuild and check both locales. Reporting opens a blank email in the user's mail client. Without a configured and staffed inbox, reporting is unavailable and launch is blocked. Before release confirm dashboard isolation, migrations, no-store behavior, challenge and mail delivery, operator alerts and maintenance. Run both Bun audits and the offline secret check after both builds. See the checklist for remaining transitive advisories and CSP limitations.

## Garden lighting

Select the garden area name at the top to see its local time. Lighting follows the garden’s local time automatically across all nine areas, including simple view. It never changes the reveal date, message access or planting deadline.

## Garden sounds

Every visit starts silent. In a garden, use the speaker to enable or mute playback. Garden sounds opens keyboard-accessible ambience and effect levels, initially 40% and 55%. The device remembers only levels when storage is available. The same controls work in simple view. Sound follows the current area, nighttime in Home meadow, lit porch, chime, newly confirmed planting and authorized private opening. There is no background music. Garden access never depends on sound.

Each of the nine clearings has its own bird calls and environmental mix. Three birds, five bees and drifting pollen follow the scene’s pause and reduced-motion controls. The [Web Audio engine](docs/architecture/audio-engine.md) requests local MP3s after activation. Browser support requires Web Audio and MP3 decoding. Playback may need another explicit gesture after interruption. Physical phone playback needs device review. Next and Workers serve the versioned public/audio/v2 loops and public/audio/v1 effects as static assets with no special service or secrets. Document source, authorization, attribution and measurements in the [catalog](docs/design/audio-asset-catalog.md) before replacing files.

Run `bun run test` and `PLAYWRIGHT_CHANNEL=chrome bun run test:e2e tests/e2e/audio.spec.ts` for lifecycle and actual browser decoding and loop checks. Run the isolated ownership suite after the Next build to check contribution and reading integration. Use headphones or speakers for a separate listening pass.

## Optional creator support

Set `NEXT_PUBLIC_SUPPORT_QR_URL` at build time to the direct public HTTPS URL of a bank-issued **receiving** QR image. Use a [public R2 custom domain](https://developers.cloudflare.com/r2/buckets/public-buckets/) in production, e.g. `https://assets.example.org/tips/receive-v1.png`. Use a dedicated public location and never expose private files, credentials, QR login codes or signed URLs. Check which recipient details are visible before publishing. Use PNG, JPEG or WebP, simple path segments without spaces, no query or fragment, and a new filename on replacement. Before uploading, scan the trusted original, verify the intended recipient, and run `shasum -a 256 "/path/to/qr-v1.png"` on macOS. Set `NEXT_PUBLIC_SUPPORT_QR_SHA256` to just the 64 hexadecimal characters in the build settings. Never derive the trusted value from the deployed bucket. Both settings are public. Copy just the digest with `shasum -a 256 "/path/to/qr-v1.png" | awk '{print $1}' | tr -d '\n' | pbcopy`. The builds also strip a single shasum filename before bundling. Avoid putting local paths in public variables. Rebuild after changes. Missing or malformed settings hide both buttons.

For cross-origin images, allow GET from the exact site origin (e.g. `https://dearbloom.app`) in the [R2 CORS policy](https://developers.cloudflare.com/r2/buckets/cors/). Preserve any existing rules. Ensure cached responses carry the new CORS headers. Serve the original PNG, JPEG or WebP bytes, up to 2 MiB, with the matching Content-Type, without redirects or image transformations. A new filename and fingerprint are required when changing the image.

Opening the dialog fetches the public image without credentials or a referrer. The browser checks SHA-256 before displaying those same bytes inline. No separate image link or unverified fallback. A mismatch or failed fetch shows a localized error. This protects against image replacement at the asset host, not a compromised application build or a mistaken recipient. The QR remains public. No transfers, payment verification or tracking run inside Dearbloom. Help and abuse reports still use the separate Support link.

## Release operations

Read the [candidate gates](docs/releases/initial-release.md), [operator setup, smoke checks and Worker rollback](docs/operations/production-readiness.md), [database migration and restore procedure](docs/operations/database-release.md) and [incident checklist](docs/operations/security.md). Install with `bun install --frozen-lockfile`. The default migration config remains development-only. Never run migrations in CI or use production for testing. A main merge can publish a Worker. Verify the exact preview origin, provider isolation, monitoring, recovery, support and release authorization before approving rollout. Live domain ownership, email delivery and physical handset behavior require independent validation.
