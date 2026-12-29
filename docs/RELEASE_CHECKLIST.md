# Phase 6 Release Checklist

## Release status

Status: **Not approved for public publication**. Portfolio preview and local demonstration are in scope.

## Security and privacy

- [ ] Supabase email provider and confirmation settings reviewed
- [ ] Service-role key confirmed server-only
- [ ] HTTPS required for hosted environments
- [ ] CORS origins restricted to approved environments
- [ ] API throttling enabled
- [ ] Security headers enabled
- [ ] Secrets absent from Git history and logs
- [ ] Account deletion and 30-day soft-deletion behavior reviewed
- [ ] Open Food Facts attribution and terms reviewed
- [ ] Exercise text-media rights reviewed; no external images shipped

## Offline behavior

- [ ] Unsaved changes remain visible and retryable
- [ ] Network failures do not silently discard drafts
- [ ] Sync/conflict behavior documented for future offline-first work

## Accessibility and device readiness

- [ ] Small-screen, font-scaling, and safe-area checks completed
- [ ] Light, dark, and system themes reviewed
- [ ] Touch targets and accessible labels reviewed
- [ ] Keyboard/focus behavior reviewed on web
- [ ] At least one iOS target manually checked
- [ ] At least one Android target manually checked

## Quality gates

- [ ] Formatting passes
- [ ] Lint passes
- [ ] Strict typecheck passes
- [ ] Backend unit tests pass
- [ ] Backend E2E tests pass
- [ ] Mobile component tests pass
- [ ] Critical nutrition and authorization tests pass
- [ ] Database migrations are reversible or documented
- [ ] Known defects and untested environments are documented
- [ ] Dependency audit blockers reviewed: production findings require breaking Prisma/Expo upgrade decisions

## Operations

- [ ] Backup/restore procedure documented
- [ ] Hosted database retention confirmed
- [ ] Error monitoring decision recorded
- [ ] Environment variables documented
- [ ] Deployment procedure documented
- [ ] Public publication remains unauthorized until this checklist is approved
