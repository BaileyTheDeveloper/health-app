# Repository-wide GitHub Copilot Instructions

## Mission
Build a maintainable cross-platform health and fitness mobile app, following `docs/PROJECT_OVERVIEW.md` and `docs/REQUIREMENTS.md`. Treat documentation as requirements, not as proof of implemented features.

## Operating rules
- Read the relevant docs and inspect the repository before making changes. If `markdowns/` exists, read applicable files and summarize conflicts or overlaps before proceeding.
- Do not invent existing APIs, credentials, datasets, assets, or completed functionality.
- Start by proposing a small implementation plan and identifying assumptions; ask for a decision when a choice changes cost, privacy, scope, or architecture.
- Work one approved milestone at a time. Do not silently add unrequested features.
- Prefer simple, maintainable solutions and established libraries over novel abstractions.
- Use TypeScript strict mode, explicit validation, consistent naming, and clear separation of UI, domain logic, API, and persistence.
- Never commit secrets. Use environment variables and documented `.env.example` files; enforce authorization server-side.
- Make nutritional calculations deterministic and test them, especially unit conversions, rounding, and missing values.
- Support accessibility, safe-area layouts, varying screen sizes, light/dark themes, and appropriate loading/error/empty states.
- Keep technical decisions and tradeoffs in `docs/ARCHITECTURE.md`; update requirements and data model when approved behavior changes.
- Run relevant formatting, lint, typecheck, and tests. Report what ran, what failed, and what could not be run. Never claim unverified success.

## Completion report for each change
Summarize changed files, behavior, tests and results, remaining risks, and suggested next milestone. Do not merge or deploy without authorization.

## Document priority
User's current instructions > approved requirements and decisions > repository-wide instructions > role-specific guidance. Surface contradictions instead of guessing.
