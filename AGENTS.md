<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Dearbloom Contributor Guide

Dearbloom is a mobile-first, Filipino-inspired memory garden where hosts invite loved ones to plant virtual flowers containing sealed, heartfelt text messages. The garden owner opens the messages on New Year's Day.

Tagline: Let your words bloom.

## Private reading

- Check garden or associated verified identity scope on every read. Keep verification optional. Recovery restores scope only. Preserve the immutable UTC instant and non-destructive rereading.
- Use the existing owner POST with private no-store responses. Never prefetch notes, log them, persist them in browser storage or place them in scene state. Abort late requests and clear the reader on exit and session changes.
- Preserve the lit bahay kubo, autonomous Keeper and keyboard-accessible list. Reading must work without WebGL or motion. Continue public exploration after closure. Test only with synthetic fixtures.

## Product Boundaries

- Focus on one core interaction: planting a flower with a text message. Memories, gratitude, encouragement, and wishes are writing prompts, not separate product modules.
- Require a valid creator email and offer optional verification after immediate creation. No accounts or passwords. Visitors need no email.
- Never merge unverified contacts. Linking needs garden authorization and inbox proof. A verified session may explicitly add a linked garden. Private codes restore one garden. Verified email restores only linked gardens. Neither email verification nor recovery replaces owner authorization or reveal checks.
- Public invites allow account-free planting. Each flower has one private plain text note and an optional private signature. Anonymous submissions store no sender. No visitor email, ownership or read access.
- Keep preview fixtures separate. Use [atomic planting](docs/architecture/contribution-engine.md) with stable roots across nine areas, a 200-flower ceiling, Neon uniqueness, intent-bound retries and durable abuse limits. Require Turnstile for new remote planting attempts. Celebrate only confirmed new placements.
- Stop accepting contributions at the immutable reveal instant using database time after contention. Client clocks cannot authorize a write or private read. At equality and thereafter, authorize [one private flower](docs/architecture/reveal-engine.md) per explicit request using fresh session scope and database time after locks. Never schedule bulk unlocks or add clock overrides.
- Preserve [stable public invitations](docs/architecture/public-routing.md). Keep gardens unlisted with no directory, no sitemap entries, generic localized noindex metadata and same-origin referrers. Anyone with the link can visit.
- Keep owner sharing behind scoped authorization with optional email verification. Share only the validated APP_URL plus localized invitation path and generic copy. Offer native sharing, clipboard and manual selection. Never include recovery data.
- Keep visitor reads credentialless and outside shared caches. Preserve the accessible list, public Keeper preferences and exploration when full or closed. Synchronize countdowns with trusted time independently of language. Revalidate at zero without unlocking messages. Keep private reading outside public routes and share cards.
- Enforce ownership verification and New Year's Day message restrictions on the server. Only authorized owners may read unlocked messages.
- Resolve January 1 midnight per garden using its IANA zone and season. Store one UTC instant, never silently reschedule, and enforce access with trusted server time and verified ownership. Asia/Manila is the 2027 demo only.
- Keep previews honest. Do not present unfinished functionality, simulated submissions, or placeholder data as operational.
- Do not introduce uploads, albums, traditional user accounts, separate mailboxes, wishing ponds, social feeds, direct messaging, real-time multiplayer, payments, controllable players, or unrelated game mechanics within the MVP.
- The bahay kubo, decorative Garden Keeper and environmental reactions support planting. Never imply online presence, grant access through scenery or add farming, progression, multiplayer or profile requirements.
- Implement only the requested task scope.

## Garden audio

- Keep [garden sounds](docs/architecture/audio-engine.md) optional and silent until explicit activation on every visit. Use one lazy browser manager with reusable area profiles, bounded voices, background suspension and exit cleanup. Preserve keyboard mute, separate levels, visual statuses, reduced-motion independence and fallback parity.
- Use only confirmed new plantings and authorized individual reads for success cues. Never send private data into audio or store anything beyond levels. No microphone, recording, uploads, automatic music, speech synthesis or audio services at runtime. Use versioned original or licensed static Worker assets. Record [provenance](docs/design/audio-asset-catalog.md), verify playback and report untested devices honestly.

## Share cards

- Keep [sharing](docs/architecture/social-sharing.md) user-initiated and scoped to authorized owners. No auto-posting or forced referrals. Preserve account-free visitors and optional creation after successful planting.
- Use original or licensed local artwork and bounded browser Canvas for Story and Square PNGs. Offer native file sharing with download and copy fallback. Encode only the canonical public link in optional QR codes. No uploads or persistent image storage.
- Derive invitation, full exploration and celebration from trusted availability. Localize counts and format the canonical date in the garden zone independently of card language.
- Keep generic public Open Graph images separate from scoped exports. Strictly project safe fields. Never capture dashboards, readers, notes, sender names, owner email or recovery credentials.

## Architecture and Style

- Read the installed Next.js guides before modifying framework-specific code. Verify vinext support for the APIs used.
- Use Bun, one bun.lock, strict TypeScript, named feature exports, PascalCase components, kebab-case files, and the `@/` import alias. Preserve LICENSE and the `src/` layout.
- Keep `src/app` responsible for routes, metadata, and composition. Route handlers and Server Actions should validate input, delegate business logic, and translate results into responses.
- Organize related components, hooks, configuration, and services under `src/features/<feature>`.
- Use selectors for reads, services for business logic and writes, schemas for external input, and contracts for internal data. Apply these conventions where useful instead of creating empty modules.
- Keep credentials, database access, and infrastructure operations in server-only modules. Keep business rules independent of React and storage implementations.
- Keep the database client in `src/db`; validate server bindings lazily in `src/lib/env`.
- Prefer Server Components and isolate browser behavior in focused Client Components.
- Use `src/components/ui` for shared shadcn/ui primitives and `src/app/globals.css` for shared Tailwind design tokens.
- Keep feature-specific animations and styles local. Extract helpers into `src/lib` only when genuinely reused.
- Avoid unnecessary dependencies, duplication, and premature abstractions. Use Zod for external input validation, ESLint and Prettier for code quality.

## UI, UX, and Art Direction

- Prioritize small touchscreens while supporting desktop layouts.
- Maintain a warm, nostalgic, magical, calm, and distinctly Filipino visual identity. Dearbloom should feel emotionally meaningful, not like a complex gardening simulator.
- Make the garden the focal point. Keep creation, flower selection, message composition, planting, and reveal simple to understand.
- Preserve the established design system, typography, and visual language. Avoid unnecessary redesigns.
- Use Kunchen Lavish (skill: `lavish`, CLI: `lavish-axi`) for significant UI/UX design, prototyping, and implementation review when available. Treat Lavish as a development tool, not a runtime dependency.
- Use shadcn/ui and Tailwind for interface components, Motion for interface animations, and Zustand only when shared client state is justified.
- Maintain keyboard operation, visible focus, descriptive labels, readable contrast, and reduced-motion support.
- Provide meaningful loading, empty, success, and error states. Provide accessible alternatives to canvas-only interactions.
- Keep the landing page lightweight and free of unnecessary canvas initialization or remote font downloads.
- Use original or appropriately licensed flower illustrations, textures, fonts, and decorative assets. Do not reproduce Ornami's distinctive artwork or reuse assets unless authorized and suitable for Dearbloom.

## 3D Retro Garden Development

- Use Three.js and React Three Fiber for the interactive garden. Use Drei only for a justified need. Render original low-poly geometry with pixel-art-inspired textures. Keep DOM typography crisp.
- Load the garden renderer only on routes and experiences that need it. Initialize browser-dependent rendering in focused Client Components.
- Keep scene rendering, bounded orbit controls, animation, deterministic world coordinates, validated XZ ground-plane placement, and business rules separate. Keep flower types, public placement data, and themes serializable.
- Prefer instanced geometry, shared materials, efficient asset loading, and bounded particle effects. Optimize for small screens and mobile GPU performance.
- Dispose of owned geometry, materials, textures, event listeners, animation loops, and renderer resources when scenes are destroyed.
- Provide touch-friendly selection, keyboard-accessible DOM controls and a non-WebGL fallback.
- Respect reduced-motion preferences and provide controls for nonessential ongoing animation where appropriate.
- Do not send private messages, sender identities that should remain sealed, or owner credentials in public scene data.
- Ensure crowded gardens remain usable and performant; do not render an unlimited number of expensive effects at once.
- Preserve nine areas and 200 planting locations. Keep interactive landmarks and preset-based Garden Keeper customization in serializable public contracts. Bound paths and reaction states, reuse mobile-friendly low-poly geometry and materials, and provide keyboard, fallback and reduced-motion equivalents. See `docs/design/living-garden.md`.
- Follow the `dearbloom-garden-engine` skill when available.

## Database, Infrastructure, and Security

- Follow the [authorization matrix](docs/security/authorization-matrix.md). Deny by default. Require fresh server-side scope, validated origins, bounded schemas, least-privilege private modules and explicit projections. Keep recovery swaps atomic, identity linking explicit and one-time codes expiring and rate limited. Preserve account-free planting, proof checks, durable budgets and atomic idempotent writes.
- Classify findings in the [threat model](docs/security/threat-model.md), add regression tests and document unresolved blockers. Follow the [operator checklist](docs/operations/security.md) for redaction, dependency and secret reviews, retention and incident response. Never log credentials or private content. Never accept arbitrary remote export assets.

- Preserve the existing Next.js fallback, vinext, Vite, Cloudflare Workers, and deployment configurations.
- Use Neon PostgreSQL with Drizzle ORM and the Neon serverless HTTP driver for standard persistent application queries. Use an appropriate transaction strategy when multi-step writes require atomicity.
- Use only Neon development and production. Pin the direct development endpoint independently and isolate test schemas within development. Never use production for development, testing or previews. Use only explicitly isolated development resources for persistent previews. Never fall back to production.
- Default to English. Use typed English and Filipino dictionaries, locale-aware number and date formatting and Unicode code-point limits. Preserve authored text. Keep locale, visitor zone and garden schedule independent. Never require IP lookup. Include locale in shared keys for localized responses. See `docs/architecture/internationalization.md` and `docs/architecture/data-model.md`.
- Keep builds independent of live database access. Use version-controlled migrations, review generated SQL, and never rewrite previously applied migrations.
- Use database constraints and appropriate indexes to enforce integrity and support actual query patterns. Design retryable writes to avoid duplicate contributions.
- Neon PostgreSQL remains authoritative. Cloudflare Workers KV is approved only for the vinext persistent cache adapter and explicitly reviewed, non-sensitive public data. Treat it as disposable and eventually consistent. Isolate development, preview, and production namespaces with no production fallback.
- Keep private messages, sender details, owner credentials, sessions, recovery tokens, personalized responses, and authorization or reveal decisions out of all shared caches. Bypass framework caching on private paths and verify every private operation against authoritative state.
- Use Cloudflare Workers Static Assets for bundled garden artwork. Do not introduce D1, R2, Redis, Durable Objects, Queues, Cloudflare Images, or additional infrastructure without justification and explicit approval.
- Use Resend for localized transactional proof and recovery. Separate keys by environment and use fake mail in tests. Require Turnstile for remote creation, code redemption and email requests. No unauthorized provisioning. Render English and Filipino by path before hydration. Keep locale independent of reveal time. Keep generic localized Open Graph images in Workers Static Assets.
- Treat private flower messages, recovery tokens, and owner credentials as sensitive. Never send sealed content through HTML, RSC payloads, client props, API responses, cached previews, or scene data before authorized reveal.
- Individual rereads require valid owner scope and trusted reveal time regardless of email verification. Public invite links do not grant owner access.
- Use cryptographically secure credentials, securely stored token digests where applicable, and secure HTTP-only owner session cookies. Enforce expiration, revocation, scope, origin checks, durable abuse limits and atomic rotation. Store only digests of recovery and session secrets and keyed single-use OTP digests. Follow `docs/security/ownership-and-recovery.md`.
- Validate authorization on every private read and mutation. Apply appropriate CSRF defenses to authenticated mutations, render user-authored text safely, and enforce abuse controls for signed and anonymous submissions.
- Do not publicly cache private or personalized responses, including locked or unlocked message content. Keep invitation cards and public previews free of private content. Only the explicit [flower story](docs/architecture/social-sharing.md#revealed-flower-stories) flow may export revealed words with the submitted signature or “Anonymous” after preview. Exclude credentials and omitted notes.
- Keep server-side secrets and local environment files out of version control. Never expose them through `VITE_`, `NEXT_PUBLIC_`, client props, URLs, logs, or analytics.
- Provide reporting and authorized deletion capabilities when implemented. Keep data collection proportionate to the product.
- Keep the primary branch deployable. Do not change deployment adapters or provision new infrastructure without justification and approval.

## Agent Skills and Tool Selection

Discover available project and installed skills before implementation. Activate only the skills relevant to the current task. The following names are preferred routes, not a claim that each skill is already installed.

### Skill Routing

| Task                                        | Preferred Skill or Tool            |
| ------------------------------------------- | ---------------------------------- |
| React and Next.js development               | vercel-react-best-practices        |
| UI components and theming                   | shadcn                             |
| Accessibility and UX review                 | web-design-guidelines              |
| Visual design and significant UI/UX changes | lavish (CLI: lavish-axi)           |
| Dearbloom art direction                     | dearbloom-art-direction            |
| 3D garden rendering and interactions        | dearbloom-garden-engine            |
| Ownership and recovery                      | dearbloom-access-control           |
| New Year's message reveal                   | dearbloom-new-year-reveal          |
| Social sharing and image export             | dearbloom-social-sharing           |
| Code validation and delivery                | dearbloom-quality-gate             |
| Explicit vinext migration                   | migrate-to-vinext                  |
| Cloudflare infrastructure                   | Relevant Cloudflare skills         |
| Neon and Drizzle                            | Relevant installed database skills |
| GitHub operations                           | gh-axi                             |

### Skill Rules

- Select skills automatically according to their descriptions, availability, and task scope.
- Prefer project-specific conventions over generic skill guidance, subject to user instructions and security requirements.
- Avoid loading unrelated or overlapping skills unnecessarily.
- Activate `dearbloom-quality-gate` for all application code changes when available. If it does not exist, run the verification procedures in this guide directly.
- Use the `lavish` skill (CLI: `lavish-axi`) for significant UI/UX changes when available, including new screens, the design system, garden and flower interactions, or major animations. Prototype or review the design, implement it within the existing architecture, and review the result on mobile and desktop. Routine backend and minor nonvisual fixes do not require Lavish.
- Use `gh-axi` for supported GitHub operations when available, including PR inspection, authorized PR creation or updates, diff review, and CI verification. Local Git commands remain suitable for local repository inspection and commits.
- Never perform an unrelated migration simply because a migration skill is installed.
- Never invent tool commands, skill availability, or execution results. If a relevant skill is unavailable, disclose the limitation and follow existing repository conventions. Report the skills and tools actually used.
- Specialized tooling must not become an application runtime dependency.

## Skill References and Project Documentation

- Discover project-local skills under `.agents/skills/`.
- Read the relevant `SKILL.md` and follow its reference routing before implementation.
- Load specialized files under each skill's `references/` directory only when relevant to the assigned task.
- Use `docs/standards/dearbloom-baseline.md` as the shared product and architecture baseline.
- Use `docs/design/` for approved branding, design tokens, component conventions, and artwork specifications.
- Use `docs/product/` for user journeys and product behavior.
- Use `docs/architecture/cache-policy.md` for cache eligibility, KV isolation, invalidation, and deployment verification.
- Use `docs/architecture/` for technical decisions and system contracts.
- Use `docs/security/` for ownership, privacy, recovery, and reveal policies.
- Create or update documentation only when the relevant task establishes or changes a decision. Do not introduce empty placeholders or describe unimplemented features as operational.
- Reuse established design tokens, components, contracts, and architectural decisions in subsequent tasks.
- Keep shared decisions in their authoritative documentation rather than duplicating them across skills.
- Resolve contradictions between documentation, skill references, and implementation before proceeding.
- Distinguish proposed, implemented, and approved decisions. Do not invent approvals.
- Preserve external skills and their installation configurations.

## Verification

Use the actual scripts in package.json. Run required checks sequentially; in particular, never run Next.js and vinext builds or route type generation concurrently because they can share generated files under `.next`.

- `bun run lint`
- `bun run format:check`
- `bun run test`
- `bun run test:e2e` (according to README.md and task scope)
- `bun run build`
- `bun run build:vinext`
- `bun run typecheck`

For applicable changes:

- Review mobile and desktop layouts. Verify keyboard navigation, visible focus, touch targets, and reduced-motion behavior.
- Verify real WebGL rendering, raycasting, camera bounds, resource teardown, mobile performance and fallback behavior. Check route isolation and static asset loading in both Next.js and the vinext Worker build.
- Exercise the Workers runtime preview when modifying runtime behavior and the relevant environment is available and authorized.
- Add Vitest coverage for new business rules under `tests/unit`; isolate data used by integration and Playwright tests.
- Test invalid inputs, authorization failures, token expiry and revocation, duplicate submissions, and abuse controls when those features are implemented.
- Test message access immediately before, at, and after the configured reveal instant, including timezone conversion and attempts by unauthorized users.
- Verify the vinext KV adapter and VINEXT_KV_CACHE binding, isolated local, preview, and production targets, and rejection of production fallback. Exercise hits, misses, expiry, and invalidation where applicable. Verify private responses bypass shared caches and caching never decides ownership or reveal access.
- Check public and private response/cache boundaries. Verify that public scene data and social images contain no unauthorized private content.
- Verify live database connectivity only against an explicitly configured nonproduction environment. Keep mock and live test results distinct. Run db:check, test:integration and, after the Next build, test:ownership for ownership changes.

Never report skipped, failed, or unavailable checks as passing. Report remaining limitations and unverified behavior.

## Development and Delivery Workflow

For every implementation task:

1. Inspect the existing repository, Git status, and AGENTS.md. Preserve existing user changes.
2. Identify and activate relevant skills.
3. Create or reuse the appropriate feature branch within the authorized workflow.
4. Implement only the requested scope.
5. Review changes for regressions, security and privacy risks, and unrelated modifications.
6. Run required verification and quality-gate checks.
7. Commit using Conventional Commits when the requested implementation includes normal delivery; otherwise provide a suggested commit message.
8. A request to push a work branch also authorizes its pull request. After every authorized push, use `gh-axi` to create a PR against the appropriate base or update the existing open PR for that branch. Avoid duplicates. Report any blocker if GitHub access is unavailable.
9. Report the pull request URL, if created, skills used, validation results, technical decisions, and known limitations.

Do not ask for confirmation at every routine implementation step. Request clarification when requirements are genuinely ambiguous, an architectural change is significant, or an operation exceeds the authorized scope. Do not automatically begin subsequent tasks.

### Pull Request Requirements

Include:

- Summary of changes and key implementation decisions
- Skills used
- Verification and test results, including failures or skipped checks
- Screenshots or preview links for significant UI changes, when available
- Known limitations and unverified behavior
- Breaking changes, if applicable

### Release gates

- Keep the established MVP frozen unless a defined task or release blocker requires a change. Preserve guest planting, optional verification, scoped recovery, immutable owner-only reveal and opt-in audio.
- Maintain the [release record](docs/releases/initial-release.md), [environment and rollback plan](docs/operations/production-readiness.md), [database safeguards](docs/operations/database-release.md) and [incident and support procedures](docs/operations/security.md). Confirm independent pins and namespace isolation. Never migrate during builds.
- Treat main merges as potential production deployments. Require explicit scope for production access, changes, migration, deployment, smoke writes, sending, rollback and launch. Review SQL and confirm backups and recovery before migration.
- Block unresolved critical or relevant high findings, shared private data and failed mandatory checks. Keep evidence redacted. Run the sequential gate and actual Workers preview. Distinguish simulated providers, live verification and physical devices.

### Deployment Safety

- Use Cloudflare preview deployments for feature validation only with appropriate authorization and isolated nonproduction credentials.
- Preserve existing deployment configuration.
- Never merge into main, bypass branch protection, force-push shared branches, or initiate production deployment without explicit authorization.
- Never execute production migrations or destructive infrastructure changes without explicit approval.
- Never commit credentials, local environment files, or generated build artifacts.
