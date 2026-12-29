# Test Strategy and Definition of Done

## Automated test layers
- **Unit:** nutrition scaling, unit conversions, rounding, goals, dates/time zones, routine/session snapshot behavior.
- **API integration:** authentication, authorization, schema validation, database writes, duplicate requests, and provider adapter failures.
- **Mobile component:** diary, search, barcode fallback, routines, logging, themes, empty/loading/error states.
- **End-to-end:** sign-up -> food log -> restart -> verify; create routine -> complete workout -> edit routine -> verify history; account isolation.

## Required edge cases
- Food with missing nutrient values, unknown serving weight, zero/negative/huge quantity, fractional servings, and different unit systems.
- Duplicate barcodes, no provider result, camera permission denied, provider timeout, offline entry and retry.
- Date boundary across time zones and daylight-saving changes.
- Workout with no sets, interrupted session, duplicate submission, custom exercise removal, and template changes after completion.
- Unauthorized read/write attempts using another account's IDs.
- Large font sizes, narrow screens, landscape where supported, screen readers, dark/light/system theme.

## Test data
Use clearly labeled synthetic fixtures; do not put real personal health data in tests, logs, or screenshots.

## Quality gates
- Formatting, linting, typechecking, and applicable automated tests pass in CI.
- Critical nutrition formulas and authorization paths have tests.
- New screens are manually checked on at least one iOS and one Android target before claiming cross-platform readiness.
- Known defects and untested environments are documented honestly.
- No credentials or private health records appear in repository or logs.

## Definition of done checklist
- [ ] Acceptance criteria met
- [ ] Tests added and passing, with exact commands/results recorded
- [ ] Error, empty, loading, and accessibility states reviewed
- [ ] Security/ownership checks verified
- [ ] Relevant docs and migrations updated
- [ ] Device/platform limitations disclosed
- [ ] Reviewer findings resolved or explicitly accepted
