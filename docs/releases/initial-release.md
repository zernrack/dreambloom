# Dearbloom 0.1.0 · RC1

**NO-GO for deployment and public launch.** Prepared 28 December 2026. Phase A evidence and Phase B approval packet only. Subsequent read-only provider settings review is recorded below. No production database access, merge, final tag, production smoke or announcement. A successful PR build grants no permission. The original checklist was for the runtime and test tree at **f6b6a514471b1dbb94e498f083f86d0acdd98430** on release/task-11-production-readiness. Documentation follows in separate commits. Before approval record the final PR head and compare against this SHA. Re-run affected checks after any executable change. A merge SHA and deployed version must be recorded separately.

Base 41365d7e0cc6d72b368087325e6c77a13ed00fef includes security PR 19, sound PR 20 and wildlife PR 21. Frozen Bun 1.5.0 install checked 637 installs across 841 packages with no changes. Node 26.15.1, Next 16.5.3, vinext 1.4.9, @vinext/cloudflare 1.5.1, cf 1.4.0, compatibility 2026-12-25, Neon HTTP 1.2.2, drizzle-orm 0.45.4 and drizzle-kit 0.31.11. Journal through 0001. Audio v1 effects and v2 environments. No dependency or SQL changes.

Proposed release tag **v0.1.0** remains uncreated. Release notes for approval — create and customize an unlisted garden, invite guests to plant sealed flowers, recover access by garden code or verified email, open individual messages at the garden's New Year, save localized invitation or celebration cards, and optionally enable ambient sound. This candidate also requires a separate production Neon host pin. Never reuse the development pin.

## Decision record

PASS is scoped to the evidence column. FAIL blocks rollout. PENDING requires an action. NOT VERIFIED denotes missing evidence. NOT APPLICABLE covers features outside this release. Do not convert a pending live gate based on local tests.

| Gate                                                                       | Status         | Evidence or operator requirement                                                                                                                                                    |
| -------------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Owner scope, creation, profile, hybrid recovery and revocation             | PASS           | Isolated SQL and built Next browser journey, intercepted mail                                                                                                                       |
| Guest anonymity and contribution consistency                               | PASS           | Isolated development contention, replay, conflict, rollback, capacity and deadline tests                                                                                            |
| Owner-only opening and immutable scheduling                                | PASS           | Scoped SQL checks, early denial and rereading, eight-zone boundary matrix                                                                                                           |
| Local public/private separation                                            | PASS           | Synthetic canaries, no-store, isolated contexts, origin, secret and DTO checks. No production assurance                                                                             |
| Cards and optional audio                                                   | PASS           | Actual browser PNG dimensions, decoded QR, native share stubs, activation, visibility simulation, controls, decoding and silent fallback                                            |
| Database plan and development schema                                       | PASS           | Both checked-in migration hashes and timestamps match pinned development, eight tables, 19 indexes, eight FKs. SQL applied to disposable schemas. No populated production rehearsal |
| Worker and database rollback procedures                                    | PASS           | Written procedures only. Previous compatible version, exercise and staffing still required                                                                                          |
| Full Chrome browser suite                                                  | PASS           | First run 42/43 with a 390 px navigation timeout. Unchanged case passed three repeats, then all 43 passed on full rerun. Monitor intermittency                                      |
| Worker preview origin and metadata                                         | PASS           | Retest at 17350c9 below. Full provider and write checks remain pending.                                                                                                             |
| Worker preview persistence and protection                                  | PENDING        | Verify branch-specific development Neon pin, KV, Turnstile and email isolation before synthetic writes.                                                                             |
| Current critical or relevant high application findings                     | PASS           | None confirmed in scoped review. [Risk register](../security/threat-model.md). Stop immediately on any ownership, confidentiality, write-integrity or isolation failure             |
| Production target, history, privileges and backup                          | NOT VERIFIED   | DBA must identify branch, role and database, recovery window, restore feasibility, loss tolerance and capacity                                                                      |
| Production migrations                                                      | PENDING        | Obtain separate approval only if migrations are missing. Confirm exact journal and postconditions                                                                                   |
| Worker deployment control, production KV, routing, HTTPS and CDN isolation | NOT VERIFIED   | Inspect Git triggers, build settings, resource mapping, hostname, redirects, headers and cookie isolation                                                                           |
| Production Turnstile and Resend configuration                              | NOT VERIFIED   | Verify widget, secret scope, live host and sending domain. No real mail sent                                                                                                        |
| Controlled inbox delivery and production recovery                          | PENDING        | Approved recipient and authorization required. Check both locales and provider failures                                                                                             |
| Staffed support and privacy process                                        | NOT VERIFIED   | No confirmed mailbox, intake receipt, deletion procedure owner or escalation coverage. Block launch until resolved                                                                  |
| Monitoring, quotas, incident coverage and rollback target                  | PENDING        | Record operators, previous version, capacity headroom, alerts and runbook rehearsal                                                                                                 |
| Authorized deployment, smoke and public decision                           | PENDING        | Separate approvals. No owner or visitor production test yet                                                                                                                         |
| Additional music and dynamic OG                                            | NOT APPLICABLE | Silent fallback and generic localized static images remain supported                                                                                                                |

## Seasonal gate

On 28 December the earliest tested deadline is less than four days away. Defer broad promotion for 2027. Prefer 1 December 2027 for the 2028 cycle subject to a fresh review, with at least two weeks for participation and incident remediation. Never move existing gardens. Preserve access for existing participants through their own deadlines. A different season requires an explicit future selection. Expired submissions fail with past.

| Garden midnight, 1 January 2027 | UTC               |
| ------------------------------- | ----------------- |
| Pacific/Kiritimati              | 31 Dec 2026 10:00 |
| Australia/Sydney                | 31 Dec 2026 13:00 |
| Asia/Tokyo                      | 31 Dec 2026 15:00 |
| Asia/Manila                     | 31 Dec 2026 16:00 |
| Asia/Kolkata                    | 31 Dec 2026 18:30 |
| Europe/London                   | 1 Jan 2027 00:00  |
| America/New_York                | 1 Jan 2027 05:00  |
| America/Los_Angeles             | 1 Jan 2027 08:00  |

PostgreSQL predicates tested at −1 ms, exactly midnight, +1 ms and +24 h. Eligible owners read only at and after midnight. Planting requires strictly earlier time plus all existing checks. Public exploration persists. Visitor clock, locale, timezone and recovery cannot override the stored instant. Exercise production only at natural eligibility.

## Evidence and risks

- Bun lint, format, 91 units, six isolated database tests and one Chrome ownership journey passed. Sequential Next and vinext builds, typecheck, Drizzle consistency and both deployment dry runs passed. cf preview dry run validates arguments only. Local Miniflare verified adapter miss, hit, 2,592,000 second TTL, stale/expired results, tag invalidation and skipped writes. It cannot identify a remote namespace.
- Chrome local vinext with synthetic fixtures. At 0/50/100/199/200 flowers, elapsed navigation to Three readiness was 961/777/811/796/788 ms and list interaction 44/41/42/40/41 ms. Single samples, no load test, mobile GPU, heap or percentile claim. Tested 320, 375, 390, 768 and 1440 px layouts. Review orientation, real keyboard, fallback, audio interruptions and share sheets on devices.
- Static client JS across chunks totals 2,098,693 bytes Next and 1,968,290 vinext, not initial transfer. Largest vinext client chunk 957.66 kB minified and 256.67 kB gzip triggered a warning. Track on real devices. Public assets total 2,915,792 bytes including 2,605,620 bytes of audio across 15 files. Zero passive audio expected. See [provenance](../design/audio-asset-catalog.md). No instrumental music.
- Both audits flag moderate fflate 0.7.3 under Satori. Full audit also flags development esbuild 0.18.20. No archive ingestion, dynamic OG or esbuild serve. See [dependency scope](../operations/security.md). Review upstream patches, inline bootstrap CSP, client performance and physical device gaps for explicit residual-risk acceptance before release. No automatic risk acceptance.
- Native Filipino review, desktop Safari, Firefox, handset rendering and audio, native sharing and third-party preview caching require manual validation. Missing physical review is material for a mobile-first product. Limit scope or postpone unless the owner accepts a tested fallback. No legal certification. Public copy explains required contact, optional verification, unlisted access, anonymous messages, local audio levels and manual support in context. Review consolidated retention and privacy disclosures with the responsible operator before launch.

## Sign-off

Use [operator setup, rollback and smoke](../operations/production-readiness.md), [database readiness](../operations/database-release.md) and [incident response](../operations/security.md). Record UTC, candidate, environment, approver, operator, redacted evidence and outcome per row. GO FOR AUTHORIZED PRODUCTION VALIDATION requires passing nonproduction gates and scoped approval. GO FOR PUBLIC LAUNCH requires every mandatory live gate and separate permission. Otherwise NO-GO.

## Preview evidence and retest

[PR 22](https://github.com/zernrack/dreambloom/pull/22) built 4c2b024689d7b714b868214a9fe9b17f7117970f with documentation-only changes from the runtime SHA. [Preview garden](https://cc190c51-dearbloom.rackhold.workers.dev/preview/garden). See the PR for the latest head and retest after documentation changes. The frozen install and offline scan passed (618 tracked paths, 45 Next and 112 Worker asset entries). No live credentials or user records were inspected.

- PASS for HTTPS preview shells, sampled Filipino initial language, noindex invitations, both 1200 × 630 PNG files, private no-store owner shells, API error headers and frame, CSP, referrer, permissions and MIME controls. Both Playwright Chrome and WebKit tapped through at 390 px, reached Three and resized to 1366 px. All 15 MP3s matched local bytes with audio/mpeg and public revalidation. Both browsers measured signal after activation and stopped on mute. Chrome switched through all nine areas. Physical playback remains untested.
- Historical failure before 17350c9 for both same-origin empty JSON POSTs on /api/owner and /api/garden, repeated 403 instead of expected validation 400. Unrelated origins correctly rejected. Both synthetic invitation paths lacked canonical and og:image for ordinary requests and a crawler user agent. No live content requests or preview writes. This is consistent with an invalid or mismatched APP_URL. Actual dashboard cause is unverified.
- Check the **individual trusted preview** in Workers for this branch. Use its current exact HTTPS APP_URL, never a wildcard, and register the same bare host for preview Turnstile. Confirm APP_ENV=preview, development endpoint, role and restricted database, separate KV and controlled mail. Verify ordinary and crawler HTML, malformed same-origin 400 versus cross-origin 403, then authorized disposable owner/guest writes and multi-session cache separation before clearing the gate. Do not relax host checks or assume a previous hash still applies.

## Read-only follow-up and preview fix

- At 17350c9, [Worker preview](https://3ca9111b-dearbloom.rackhold.workers.dev) passed both EN and FIL canonical and OG image checks, including 1200 × 630 assets. Empty same-origin JSON returned 400 twice on each API, cross-origin returned 403, all private no-store. No preview writes. Prefer the version metadata binding when no stable preview alias exists. Recheck every new build.
- Confirmed dearbloom.app HTTPS and Worker production origin, production KV binding presence, encrypted NEON_PRODUCTION_HOST name and public support build address. Runtime accepts either the pinned direct endpoint or its exact pooled sibling. Both migration paths still require direct TLS. No live database URL, credential value or journal was read.
- Neon shows development and production and a six-hour history window. Reconfirm recoverability and target before migration. Resend shows verified sending, Turnstile shows a managed widget. Runtime key pairing, real flows and email delivery are still pending.
- Cloudflare MX records now exist. Confirm receipt at hello@dearbloom.app, escalation ownership, privacy and terms review, and native Filipino copy before sign-off. Monitor support inbox and review deletion requests manually. Do not request secrets or message contents.
