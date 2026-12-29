# Architecture and Technical Decisions

## Proposed stack (not yet approved)

- Mobile: React Native + Expo, TypeScript strict mode, Expo Router or React Navigation (choose one after evaluation).
- API: NestJS on Node.js with REST endpoints and OpenAPI documentation.
- Persistence: PostgreSQL with Prisma migrations.
- Identity: Supabase Auth, with backend verification of access tokens and ownership enforcement.
- Tests: Jest, React Native Testing Library, Supertest; end-to-end mobile testing framework to be selected.
- CI: GitHub Actions for lint, typecheck, unit/integration tests, and secret scanning.

This stack favors interview-relevant full-stack experience. A Supabase-only backend is a faster alternative, but would reduce custom API development. Confirm current versions, interoperability, pricing, and operational requirements before installation.

## Logical modules

`auth`, `profiles`, `foods`, `food-search`, `nutrition-diary`, `goals`, `exercises`, `routines`, `workout-sessions`, `analytics`.

Mobile UI -> authenticated REST API -> domain services -> PostgreSQL. Third-party food lookup is accessed via a server-side adapter when provider credentials require protection.

## API design rules

- Version endpoints under `/api/v1`.
- Derive user identity from verified credentials, never from a client-supplied owner ID.
- Validate request schemas, paginate searches, use stable IDs and consistent error payloads.
- Make mutation failures explicit; avoid duplicate diary/session writes on retries (use idempotency where appropriate).
- Keep vendor-specific food schemas behind an adapter.

## Data and calculation rules

- Store timestamps in UTC; use a user-selected local date/time zone for daily diary grouping.
- Store weights and nutrients in canonical units (e.g., grams, kilograms) with documented precision; convert for display.
- Keep nutrient values per source basis (per 100 g or serving), plus serving mass only when known.
- Preserve logged-entry nutrient snapshots so changes in external food data do not rewrite history.
- Store routine templates separately from performed workout sessions.

## Security and privacy

- TLS, least privilege, authenticated APIs, ownership checks, input validation, dependency updates, and no secrets in source control.
- Define retention/deletion policy and document any third-party transfer of food or health-related data.
- Do not claim HIPAA compliance or medical suitability without a specific legal assessment.

## Open architecture decisions

1. Custom NestJS backend vs managed backend.
2. Food data provider, barcode coverage, license, cost, and fallback.
3. Exercise content source, image/video rights, and offline caching.
4. Offline-first vs online-first with draft preservation and conflict rules.
5. Hosting, observability, backups, deployment environments, and budget.
6. Minimum iOS/Android versions and app-store release requirements.

## Decision record template

**ADR-XXX:** Title | Status: Proposed/Accepted/Rejected | Context | Options | Decision | Consequences | Date.

## Approved decisions (2026-12-28)

- **ADR-001: Backend architecture** | Status: Accepted. Use a custom NestJS REST API on Node.js, PostgreSQL with Prisma migrations, and Supabase Auth for identity. NestJS verifies access tokens and always enforces server-side ownership.
- **ADR-002: Mobile navigation** | Status: Accepted. Use React Navigation in React Native/Expo rather than Expo Router.
- **ADR-003: Food data** | Status: Accepted provisionally. Use Open Food Facts through a server-side adapter. The database is available under ODbL and individual contents under DbCL; product photos require separate Creative Commons Attribution-ShareAlike 3.0 review. Attribution must link Open Food Facts or the specific product page. The provider is a fallback-unverified source and is not a medical or accuracy guarantee.
- **ADR-004: Exercise data and media** | Status: Accepted provisionally for text/data. Use Free Exercise DB exercise JSON for P0 development. The JSON data is covered by The Unlicense, but repository images explicitly may be copyrighted and require ownership review before production use. Do not copy or ship images until rights are verified.
- **ADR-005: Offline behavior** | Status: Accepted. Use an online-first model with locally persisted drafts. Unsaved changes survive restarts and must be retryable; the app must not silently discard them.
- **ADR-006: Release intent** | Status: Accepted. Portfolio-only initially; app-store publication remains a later explicit decision.
- **ADR-007: Platform support** | Status: Accepted. Target the latest Expo-supported iOS and Android releases plus the previous major release. Exact minimum versions will be confirmed after dependency compatibility testing.
- **ADR-008: Hosting and budget** | Status: Accepted. Local development first, with free or low-cost managed tiers for later deployment. No production SLA or dedicated backup operations are promised in P0.
- **ADR-009: Geographic scope** | Status: Accepted. Prioritize United States units and app-store conventions, while keeping canonical units and provider mappings market-neutral.
- **ADR-010: Numeric precision** | Status: Accepted. Store canonical nutrient and mass values with up to 6 decimal places. Use explicit decimal/rational-safe arithmetic and test display rounding; do not use floating-point-only calculations for deterministic nutrition totals.
- **ADR-011: Provider terms** | Status: Accepted. Open Food Facts terms must be linked in implementation documentation and rechecked before a public release. API rate limits, attribution, caching, and third-party image rights must be documented before barcode/search integration.
- **ADR-012: Deletion and retention** | Status: Accepted. Use soft deletion for personal records, with purge after 30 days unless account deletion requires immediate purge. Backup and provider retention constraints must be documented.
- **ADR-013: Meal categories** | Status: Accepted. P0 categories are Breakfast, Lunch, Dinner, and Snack. Custom categories are later backlog items.
- **ADR-014: Monorepo tooling** | Status: Accepted. Use npm workspaces for the root package, `mobile`, and `backend`.
- **ADR-015: End-to-end testing** | Status: Accepted. Evaluate Maestro after core flows exist; it is not required for Phase 0 skeleton delivery.
- **ADR-016: Diary time zones** | Status: Accepted. Preserve each diary entry's original local date; changing profile timezone does not rewrite historical diary dates.
- **ADR-017: Observability** | Status: Accepted. P0 uses local logs; add Sentry later with minimum-data collection and no private health records in logs.
- **ADR-018: Backups** | Status: Accepted. Use provider-managed backups for hosted development databases and document retention. Development data has no recovery guarantee.
- **ADR-019: Sentry scope** | Status: Accepted. No health, authentication tokens, request bodies, or personal identifiers may be sent to error monitoring.

## Phase 1 implementation (2026-12-28)

- Supabase access tokens are verified against the project JWKS endpoint in the NestJS API.
- The mobile app persists Supabase sessions with AsyncStorage and supports sign-up, sign-in, password recovery, sign-out, profile preferences, and account-deletion requests.
- PostgreSQL stores `UserProfile` and `NutritionGoal` records with owner-scoped auth subjects, soft deletion, and 6-decimal goal values.
- Complete authentication-account deletion requires `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env`. This value must remain server-only and must not be added to mobile or source-control files.

## Phase 2 manual foods and diary (2026-12-28)

- Manual foods use per-100-g or per-serving nutrient bases with nullable serving mass and nutrients.
- Diary entries preserve immutable food snapshots and computed nutrient snapshots.
- Canonical quantity and nutrients use PostgreSQL Decimal values and decimal.js scaling.
- Serving quantities require known serving mass where mass conversion is needed; unknown serving mass is never inferred.
- Daily totals are recalculated from active, owner-scoped diary entries.
- Text search and barcode lookup remain deferred to Phase 3.

## Phase 3 nutrition convenience (2026-12-28)

- Open Food Facts text and barcode lookup is server-side through a vendor adapter.
- Provider lookup is timeout-bounded and returns explicit unavailable/no-result states.
- Imported provider foods are owner-neutral shared records with provenance; diary entries retain snapshots.
- Favorites are owner-scoped and unique per user and food.
- Meal presets contain fixed food quantities and units; logging a preset creates independent diary entries.
- Provider data may contain missing nutrients and is never completed with invented values.

## Phase 4 workout core (2026-12-29)

- Exercises include a text-only built-in library and owner-scoped custom exercises.
- Routines contain ordered exercises and planned sets; editing or deleting a routine does not alter completed session snapshots.
- Workout sessions snapshot exercise names, muscles, and instructions at start time.
- Performed sets preserve reps, kilograms, completion state, and set order.
- Workout history is owner-scoped and remains available after routine or exercise template changes.

## Phase 5 personal records (2026-12-29)

- Personal records are derived only from completed workout sessions and completed sets.
- The app tracks maximum completed weight, maximum reps and the weight at that max-reps set, and estimated 1RM.
- Estimated 1RM uses the Epley formula: weight × (1 + reps / 30).
- Records remain exercise- and user-specific and are recalculated from historical snapshots.

## Phase 5 remaining enhancements (2026-12-29)

- Rest timers use a profile-configurable seconds duration and run locally during active workouts.
- Workout session notes and session-exercise notes are owner-scoped text fields.
- Progress displays simple accessible bars for body weight, water, and workout volume.
- Body weight is stored in kilograms with local dates and one entry per profile/date.
- Water is stored in milliliters with local dates and one entry per profile/date.
- Switching body-weight display units does not rewrite canonical kilogram storage.

## Text-only media policy (2026-12-29)

- Textual exercise descriptions and instructions are stored in PostgreSQL and may be edited by users.
- No images, videos, or rich media are to be used in exercise or routine templates.
- Media rights and sourcing are to be determined for any future inclusion of non-text content.

## Workout mass units (2026-12-29)

- The profile `KG`/`LB` preference controls workout input and display units.
- Workout target weights and performed-set weights are converted to kilograms before API storage.
- Personal-record calculations and routine templates use canonical kilograms.
- Switching preferences does not rewrite historical kilogram values.

## Phase 6 hardening (2026-12-29)

- API requests use Helmet security headers, strict validation, and configured throttling.
- CORS is allowlisted by environment rather than accepting every origin.
- Release, offline, and device matrix checklists define remaining manual validation.
- Public publication remains unauthorized until critical issues and the release checklist are approved.
