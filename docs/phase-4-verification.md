# Phase 4 verification

## Implemented

- Admin overview, account directory, subject catalog and audit history are
  protected by the server-side administrator guard.
- Admins can grant admin access to a student account. The action is confirmed
  in the UI and records the actor, target, and role change in `AuditLog`.
- Subject records support create, edit, soft archive, and restore. Each change
  and its before/after details are recorded in the audit log.
- The migration seeds the six approved learning subjects and adds generic audit
  targets while preserving existing user-targeted records.

## Verification status

- `npx prisma format`, `npx prisma validate`, and `npm run db:generate` passed.
- The additive Phase 4 migration applied to local `prepify_dev`; no migrations
  remain pending.
- `npm run typecheck`, `npm run lint`, `npm run build`, and `npm run db:check`
  passed.
- `/admin`, `/admin/users`, `/admin/subjects`, and `/admin/audit` redirected
  unauthenticated requests to sign-in.
- Granted `SELECT`, `INSERT`, and `UPDATE` on `prepify_dev.Subject` to
  `prepify_app`@`127.0.0.1`; Workbench reported success and `SHOW GRANTS`
  returned the account's grants.
- A runtime Prisma query through the application account read all six seeded
  subjects successfully. A temporary process-only Node `os.userInfo()` shim
  was needed for this local `tsx` environment issue; temporary files were
  removed after the check.

## Scope limits

- This phase only grants admin access; in-app demotion and account suspension
  are not included.
- Subject catalog management is the initial content-management domain. Unit,
  topic, resource, assessment, and moderation management remain in later work.
