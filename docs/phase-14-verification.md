# Phase 14: Deployment documentation and handover

## Implemented

- Added `docs/deployment.md` covering Node server deployment, production
  environment, migration release steps, private resume storage, weekly
  scheduler integration, backup/recovery, smoke checks, and handover notes.
- Updated the README to reflect the current implementation milestone and link
  to deployment and phase documentation.
- Updated the Phase 13 verification note to record completed runtime grants
  and the successful database check under the normal Windows user context.

## Verification

- Reviewed the installed Next.js 16 deployment and self-hosting guides. The
  documented deployment uses the supported Node server build/start workflow;
  static export is not suitable for this database-backed app.
- `npm run db:check` passed: `MySQL connection verified.`
- No deployment, production migration, backup restore, scheduler invocation,
  or hosting-provider smoke test was performed. Those require provisioned
  deployment infrastructure and credentials.

## Remaining release gates

- Select and provision production hosting, MySQL, and persistent private resume
  storage; configure production secrets and least-privilege accounts.
- Configure a durable external scheduler and authorized platform integrations.
- Perform authenticated, responsive, cross-owner, file-access, and load checks
  in staging.
- Test database and resume-file backup restoration.
- Complete Phase 13 manual acceptance checks before initial release.

Phase 14 documentation is complete. Production deployment and final release
evaluation remain pending; this phase does not declare the application
production-ready.
- `npm run typecheck`, `npm run lint`, and `npm run build` passed after the documentation update.
- `npx prisma validate` passed; `npx prisma migrate status` reports 13 migrations and an up-to-date local database.
- `git diff --check` passed (only existing Git line-ending conversion notices).
