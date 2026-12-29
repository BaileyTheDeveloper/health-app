# Health App: Nutrition + Workout Tracking

A cross-platform iOS and Android application combining a food diary, nutrition goals, barcode-assisted food lookup, exercise logging, and reusable workout routines. Inspired by the categories of functionality in MyFitnessPal and Hevy, without copying proprietary content or branding.

## Status

Planning. This repository is a specification and development scaffold, not a completed application.

## Start here

1. Read [Project Overview](docs/PROJECT_OVERVIEW.md) and [Requirements](docs/REQUIREMENTS.md).
2. Resolve the open decisions in [Architecture](docs/ARCHITECTURE.md).
3. Follow [Development Plan](docs/DEVELOPMENT_PLAN.md) one milestone at a time.
4. Apply [Testing](docs/TESTING.md) and [.github/copilot-instructions.md](.github/copilot-instructions.md).
5. Inspect any existing files in `markdowns/` before coding, if that directory is present. Treat conflicts as questions, not permission to overwrite requirements.

## Suggested stack (provisional)

React Native + Expo + TypeScript; NestJS + PostgreSQL + Prisma; Supabase Auth; REST APIs; Jest, React Native Testing Library, Supertest, and GitHub Actions. Confirm compatibility and service terms before implementation.

## Definition of done

A feature needs documented acceptance criteria, implementation, tests, and a working demonstration on target devices before being marked complete.

## Phase 0 local development

Requirements:

- Node.js 26 or later
- npm 9 or later
- Docker Desktop with WSL 2

Start the local database:

```sh
docker compose up -d
```

Install and run:

```sh
npm install
npm run start:backend
npm run start:mobile:web
```

Open `http://localhost:8081` for the Expo web preview. Use `npm run start:mobile` for Expo QR/device preview.

Quality checks:

```sh
npm run format
npm run typecheck
npm run lint
npm run test
npm run test:e2e --workspace=backend
npm run build
```

Copy `.env.example` files to `.env` and provide real local values only outside source control. The local PostgreSQL database is configured in `docker-compose.yml`. Mobile Jest and React Native Testing Library are configured with the Expo 58 preset.

## Phase 1 identity setup

Configure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env`, and `EXPO_PUBLIC_SUPABASE_URL` plus `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `mobile/.env`. The publishable mobile key is safe for client use. The Supabase service-role key must remain only in the backend environment and must never be committed or sent to the mobile app.

## Phase 2 preview

After authentication, open **Nutrition diary** from the Profile screen to:

- Create manual foods using a per-100-g or per-serving basis
- Log quantities in grams, ounces, or servings
- View daily calories, protein, carbs, and fat totals
- Delete diary entries

Text/food-provider search and barcode lookup are not implemented yet.

## Phase 3 preview

The Nutrition diary now includes:

- Open Food Facts text search and barcode lookup
- Manual provider-result import
- Owner-scoped favorite foods
- Reusable meal presets with fixed quantities
- Logging presets as independent diary entries

Provider outages and no-result states are explicit. Missing nutrients remain missing and are never fabricated.

## Phase 4 preview

The Workouts screen supports:

- Browsing a text-only exercise library
- Creating custom exercises
- Creating and starting three-set routines
- Starting blank workouts
- Recording performed reps and weight in the profile-selected KG or LB unit
- Completing sessions and viewing workout history

Routine edits do not overwrite completed workout session snapshots.

## Phase 5 preview

The remaining enhancements now include:

- Configurable rest countdown timers during workouts
- Workout and exercise notes
- Body-weight and water tracking
- Simple progress bars for body weight, water, and workout volume

Historical workout and tracking records remain owner-scoped.

## Phase 6 hardening

Before public release, review:

- `docs/RELEASE_CHECKLIST.md`
- `docs/DEVICE_MATRIX.md`
- `docs/OFFLINE_POLICY.md`

Public publication remains unauthorized until those items are approved and the critical issues are resolved.

