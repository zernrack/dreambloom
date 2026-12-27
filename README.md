# Dearbloom

**Let your words bloom.**

Dearbloom is a mobile-first, Filipino-inspired memory garden. The planned experience lets someone share a garden link without registering. Visitors plant flowers containing text messages for the owner to read on New Year's Day. The landing page links to an interactive 3D Enchanted Garden preview at `/preview/garden`. It discards drafts and resets on reload. Persistent creation and passwordless management require configured runtime bindings. Guest submissions and reveal remain unavailable. See [journeys](docs/product/user-journeys.md) and the [garden specification](docs/design/garden-interaction-spec.md).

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

Copy `.env.example` to `.env.local` once for vinext, Next.js, Bun and Drizzle. Keep this file private. If migrating, preserve any unique values from `.dev.vars` before removing it. That file takes precedence in the local Worker. Configure each remote Worker separately with its own variables and secret.

| Server key   | Value                                                               |
| ------------ | ------------------------------------------------------------------- |
| APP_ENV      | Exactly development, preview or production                          |
| APP_URL      | Public HTTP(S) origin for this instance, including its local port   |
| DATABASE_URL | Private Neon PostgreSQL connection URL with user, host and database |

Use only Neon development and production. For local development and integration tests set APP_ENV=development and a direct development DATABASE_URL with sslmode=require. Independently copy the direct hostname from Neon development → Connect (pooling off) into NEON_DEVELOPMENT_HOST. Never use production locally. Static previews need no database. Persistent preview writes require a dedicated database and role within development.

Pass the complete Worker bindings object to `createDb(env)` in server code, or call `createDb(process.env)` in Next.js. The factory validates only that source with Zod, then constructs Drizzle over Neon serverless HTTP. Missing values fail at call time. Never merge binding sources, log connection URLs, serialize server configuration or use VITE_ or NEXT_PUBLIC_ for secrets.

### Development migrations

Run `bun run db:generate`, review SQL and metadata, then run `bun run db:check` offline. Only on verified development run `bun run test:integration` (random isolated schema) and `bun run db:migrate` for authorized changes. See [data model](docs/architecture/data-model.md) for the initial development migration.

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

1. Use the verified direct Neon development host and [migration workflow](docs/architecture/data-model.md). On an authorized development target review generated SQL, run `bun run db:check`, then `bun run db:migrate`. Never use production locally.
2. In `.env.local` set the exact vinext APP_URL (`http://localhost:3001` by default), DATABASE_URL, NEON_DEVELOPMENT_HOST and a random EMAIL_CHALLENGE_SECRET of at least 32 bytes. Local loopback development can explicitly set ALLOW_LOCAL_FORMS=yes. The `bun run dev` script overrides APP_URL for Next.js only with `http://localhost:3000`. For another port use `NEXT_DEV_ORIGIN=http://localhost:3002 bun run dev --port 3002`. Use development only.
3. Open /create, save the garden-specific recovery code and acknowledge it. /my-gardens manages the current scope. /recover accepts a private code once and displays its replacement, or challenges a previously verified address. Entering an email never grants ownership. Without a verified link, losing both the code and all sessions can mean permanent loss.
4. For real development mail set DEARBLOOM_MAIL_BINDINGS=development in the shell launching vinext. Set RESEND_API_KEY, RESEND_FROM_EMAIL and a single approved RESEND_TEST_RECIPIENT in the local secret file. Use a separate sending-only key, verified sender domain and disabled tracking. For real local Turnstile set DEARBLOOM_LOCAL_TURNSTILE=1 in the shell, remove the local exemption and provide both keys. See [email delivery](docs/architecture/email-delivery.md).
5. Run `bun run test:integration` on pinned development. After `bun run build`, run `PLAYWRIGHT_CHANNEL=chrome bun run test:ownership`. The latter starts an isolated Next server on loopback port 3215, intercepts Resend in the test process and exercises real HTTP and SQL. Both suites drop only their random schemas. Never run against production. The ordinary Playwright suite requires no database.

### Remote prerequisites

Keep KV IDs and the existing GitHub build commands. Static previews work without owner bindings. For a trusted preview only, provision a dedicated database and restricted role inside the existing development branch under separate authorization. Apply the reviewed migrations there. Configure a stable HTTPS preview origin and an allowed [Turnstile hostname](https://developers.cloudflare.com/turnstile/). Set the **build flag** DEARBLOOM_OWNER_BINDINGS=preview, and optionally DEARBLOOM_MAIL_BINDINGS=preview. Add matching **runtime secrets** APP_URL (the exact preview origin), DATABASE_URL, NEON_DEVELOPMENT_HOST, EMAIL_CHALLENGE_SECRET, TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY to the preview environment. For mail add the three Resend settings above. Never expose secrets as build flags. The config sets APP_ENV by target. Without these bindings protected actions fail closed. Keep untrusted PRs away from those credentials.

Production requires separate migration authorization, a production-specific origin, secrets, sender, widget and live delivery and abuse checks. Use production values for the two target flags only after approval. Production does not use the development hostname or test recipient. Review [recovery risk](docs/security/recovery-credentials.md), retention and session revocation before launch.
