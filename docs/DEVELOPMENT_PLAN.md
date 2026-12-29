# Incremental Development Plan

## Workflow
For each milestone: review requirements -> propose implementation and acceptance criteria -> obtain approval for unresolved decisions -> implement -> run checks -> demonstrate -> update docs. Do not begin later milestones automatically.

### Phase 0: Decisions and setup
- Confirm stack, backend approach, release intent, data provider, media rights, offline policy, and budget.
- Initialize monorepo, TypeScript configs, formatting/linting, CI, environment templates, and development instructions.
- **Exit:** app and API skeleton run locally; CI passes; architecture decisions recorded.

### Phase 1: Identity and foundation
- Account flows, profile, settings, navigation, themes, authorization middleware, database migrations.
- **Exit:** users can sign in/out, manage settings, and cannot access each other's data.

### Phase 2: Nutrition core
- Goals, manual foods, text search adapter, diary, unit conversion, daily totals.
- **Exit:** food logs persist and pass calculation, validation, and ownership tests.

### Phase 3: Nutrition convenience
- Barcode lookup, favorites, meal presets, provider fallback and errors.
- **Exit:** lookup failure is recoverable; saved presets log correct quantities.

### Phase 4: Workout core
- Exercise library, custom exercises, routines, session logging, history.
- **Exit:** routine edits do not change completed sessions; logged sets persist.

### Phase 5: Enhancements
- Rest timers, records, notes, progress charts, optional weight/water tracking.
- **Exit:** each enhancement meets independently approved criteria.

### Phase 6: Hardening and release preparation
- Device matrix, accessibility, security/privacy review, performance, backups, error monitoring, release documentation.
- **Exit:** critical issues resolved; release checklist approved; no claim of publication until actually published.

## Backlog discipline
Record new ideas as P1/P2 proposals with user value, dependencies, complexity, and privacy/cost implications. Do not implement without approval.

## Suggested first Copilot task
"Read README.md, .github/copilot-instructions.md, and all docs. Inspect the repository and any markdowns/ directory. Summarize unresolved decisions and propose Phase 0 tasks only. Do not write application code until the architecture decisions are approved."
