# Dearbloom persistence

The preview still uses fixtures. Only trusted internal callers can use the server-only store, selectors and services in `src/features/persistence`. The Task 5 owner POST handler operates on explicitly scoped projections. The guest POST handler supports planting. Only the protected owner open command retrieves an individual note.

## PostgreSQL schema

Drizzle defines schema `dearbloom` in `src/db/schema/garden.ts`. Gardens, flowers, messages and security records have creation instants. Rate rows hold only a bounded timestamp array. PostgreSQL generates UUIDs for gardens and flowers. The flower insert returns its UUID to the private insert.

- **gardens** has an internal primary key and independently generated unique public invite UUID, name (1–80), enchanted theme, layout 4, season (2000–9999), IANA zone and checked January 1 local midnight stored as timestamptz. The server computes [the instant](../security/reveal-policy.md). The invite grants no private access.
- Customization is a single row update on gardens. Empty welcome (0–300) or Keeper name (0–24) selects the localized demo default in presentation. Visibility is boolean. Skin, hair, shade, outfit, fabric, accessory and eyewear have individual text checks generated from the actual sanctuary presets. Typed columns allow PostgreSQL to reject unknown choices. Add a migration before expanding a preset set. No identity or scene runtime objects belong here.
- **flowers** references the garden's unique (id, layout) pair. Only the six canonical species and the nine exact area/spot lists in version 4 are accepted. The unique index on (garden_id, area, spot) covers ordered reads and arbitrates simultaneous claims. A second unique index on (garden_id, request_id) protects retries. Coordinates and localized names are derived in the UI. Before changing layouts retain the old version's constraints and mapping for existing gardens.
- **private_messages** uses the flower FK as its primary key, with required plain text (1–500) and nullable sender (1–48, null means anonymous). Both child relationships cascade on deletion. No delete route exists. Lengths count Unicode code points.

## Write and read guarantees

New gardens start empty. Six fictional flowers exist only in the preview. Zod validates strict inputs before the service writes. Drizzle submits one data-modifying CTE via Neon HTTP. Either failure rolls back both. The FK prevents orphan messages. Direct privileged inserts could create a flower without text, so all contribution writers must use this service.

[Task 6](contribution-engine.md) reuses both migrations. PostgreSQL compares the entire intent including the private fields on UUID reuse. A changed note or signature conflicts.

The public selector reads an explicit projection with one left join, excluding private rows and internal IDs. It returns canonical schedule, name, public customization, invite and ordered visual placements. Count comes from those rows and free capacity from the version's 200 configured locations minus count. A stale screen cannot override database constraints.

## Development migration record

Use only the development branch and a direct TLS URL independently matched to NEON_DEVELOPMENT_HOST. For the existing environment, see [setup](../../README.md). Never supply a production URL. The hostname check guards configuration mistakes and cannot discover branch identity by itself.

1. Generate with `bun run db:generate`. Review the SQL, snapshot and journal and run `bun run db:check` offline.
2. Run `bun run test:integration` with development credentials. The test applies the SQL to a unique generated schema and drops only that schema. A terminated process may require manual inspection. Keep migrations namespace-qualified and review future SQL before using this harness.
3. After target verification and authorization run `bun run db:migrate` on development. Drizzle tracks history under dearbloom_migrations. Never rewrite a recorded migration.

The initial 0000_numerous_stick migration creates the schema, three tables, checks, unique keys and foreign keys without dropping existing objects. Applied on development. Isolated tests verified collision, retry, rollback, FK, customization and public projection. Production needs a separately authorized release with migration review and recovery plan. No preview database or extra Neon branch is required.

## Ownership migration 0001_bent_bullseye

The additive migration adds an en/fil garden locale and five tables. No existing garden receives invented credentials, a guessed identity or a transfer. Legacy rows without ownership stay inaccessible to owner queries and require separate review. The default English locale does not establish ownership.

- identities has a unique verified mailbox, locale and audit instants. ownership has one row per garden, a nonunique candidate address, optional indexed identity FK with verification timestamp, contact version, unique creation key, unique active recovery digest, revision and rotation instant.
- sessions indexes expiry and uses a digest primary key. Its constraint requires one scope. challenges keys by flow digest and indexes mailbox/purpose and expiry. It binds association to garden, contact version and initiating session. Recovery can reference only a preexisting identity or an ineligible request. OTP, lifecycle and attempt rules are in [email verification](../security/email-verification.md).
- budgets serializes rolling admission using a hashed primary key and a bounded timestamp array. Rate admission commits independently of failed credentials.
- Server operations use [Neon](https://neon.com/docs) HTTP and [Drizzle](https://orm.drizzle.team/docs/overview) batch for creation and data-modifying CTEs for atomic challenge and recovery transitions. No interactive HTTP transactions. Changes to layout and schedule are absent from the edit schema.

Reviewed and applied on pinned development only. Production migration and real provider configuration remain pending.

Preserve the unique invite UUID across owner recovery, edits and planting. See [public routing](../architecture/public-routing.md).
